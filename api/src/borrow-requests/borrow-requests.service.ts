import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BorrowStatus, Prisma, WaitlistStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) throw new NotFoundException('Book not found');
    const open = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: book.id, status: { in: [BorrowStatus.REQUESTED, BorrowStatus.APPROVED, BorrowStatus.BORROWED, BorrowStatus.OVERDUE] } },
    });
    if (open) throw new ConflictException('You already have an active request for this book');
    if (book.availableCopies < 1) throw new ConflictException('No copies are currently available. Join the waitlist from the book page.');
    return this.prisma.borrowRequest.create({
      data: { userId, bookId: book.id, bookTitle: book.title, bookAuthor: book.author },
    });
  }

  findAll() {
    return this.prisma.borrowRequest.findMany({
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
      orderBy: { requestDate: 'desc' },
    });
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({ where: { userId }, orderBy: { requestDate: 'desc' } });
  }

  async joinWaitlist(userId: number, bookId: number) {
    const join = this.prisma.$transaction(async (tx) => {
      const book = await tx.book.findUnique({ where: { id: bookId } });
      if (!book) throw new NotFoundException('Book not found');
      if (book.availableCopies > 0) throw new ConflictException('Copies are available; submit a borrow request instead');
      const existing = await tx.waitlistEntry.findFirst({ where: { userId, bookId, status: WaitlistStatus.WAITING } });
      if (existing) throw new ConflictException('You are already on this book’s waitlist');
      const open = await tx.borrowRequest.findFirst({
        where: { userId, bookId, status: { in: [BorrowStatus.REQUESTED, BorrowStatus.APPROVED, BorrowStatus.BORROWED, BorrowStatus.OVERDUE] } },
      });
      if (open) throw new ConflictException('You already have an active request for this book');
      return tx.waitlistEntry.create({ data: { userId, bookId } });
    });
    try {
      return await join;
    } catch (error) {
      // The partial unique index rejects a second WAITING entry created at the same moment.
      if ((error as { code?: string }).code === 'P2002') throw new ConflictException('You are already on this book’s waitlist');
      throw error;
    }
  }

  findMyWaitlist(userId: number) {
    return this.prisma.waitlistEntry.findMany({
      where: { userId }, include: { book: true }, orderBy: { createdAt: 'desc' },
    });
  }

  async cancelWaitlist(userId: number, id: number) {
    const entry = await this.prisma.waitlistEntry.findFirst({ where: { id, userId } });
    if (!entry) throw new NotFoundException('Waitlist entry not found');
    if (entry.status !== WaitlistStatus.WAITING) throw new ConflictException('This waitlist entry is already closed');
    // Conditional update, so a promotion happening at the same moment is not overwritten.
    const changed = await this.prisma.waitlistEntry.updateMany({
      where: { id, userId, status: WaitlistStatus.WAITING }, data: { status: WaitlistStatus.CANCELLED },
    });
    if (!changed.count) throw new ConflictException('This waitlist entry is already closed');
    return this.prisma.waitlistEntry.findUniqueOrThrow({ where: { id } });
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException('Borrow request not found');
    if (request.status === BorrowStatus.RETURNED || request.status === BorrowStatus.CANCELLED) {
      throw new ConflictException('This borrow request is already closed');
    }
    const now = new Date();
    const allowedTransitions: Record<BorrowStatus, BorrowStatus[]> = {
      [BorrowStatus.REQUESTED]: [BorrowStatus.APPROVED, BorrowStatus.CANCELLED],
      [BorrowStatus.APPROVED]: [BorrowStatus.BORROWED, BorrowStatus.CANCELLED],
      [BorrowStatus.BORROWED]: [BorrowStatus.RETURNED, BorrowStatus.OVERDUE],
      [BorrowStatus.OVERDUE]: [BorrowStatus.RETURNED],
      [BorrowStatus.RETURNED]: [],
      [BorrowStatus.CANCELLED]: [],
    };
    if (!allowedTransitions[request.status].includes(dto.status)) {
      throw new BadRequestException(`Cannot change a ${request.status} request to ${dto.status}`);
    }
    const data: Prisma.BorrowRequestUpdateInput = { status: dto.status };

    if (dto.status === BorrowStatus.APPROVED) {
      if (request.status !== BorrowStatus.REQUESTED) throw new BadRequestException('Only requested items can be approved');
      data.dueDate = dto.dueDate ? new Date(dto.dueDate) : new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    } else if (dto.dueDate) {
      data.dueDate = new Date(dto.dueDate);
    }

    if (dto.status === BorrowStatus.BORROWED) {
      if (request.status !== BorrowStatus.APPROVED) throw new BadRequestException('Only approved requests can be marked borrowed');
    }

    if (dto.status === BorrowStatus.OVERDUE && (!request.dueDate || request.dueDate >= now)) {
      throw new BadRequestException('A request can only be marked overdue after its due date');
    }

    if (dto.status === BorrowStatus.RETURNED) {
      if (!request.dueDate) throw new BadRequestException('A due date is required before a request can be returned');
      data.returnDate = now;
      data.fineAmount = calculateFine(request.dueDate, now);
      data.status = BorrowStatus.RETURNED;
    }

    const returning = dto.status === BorrowStatus.RETURNED
      && (request.status === BorrowStatus.BORROWED || request.status === BorrowStatus.OVERDUE);
    const releasingHold = dto.status === BorrowStatus.CANCELLED && request.reserved;
    if (dto.status === BorrowStatus.BORROWED || dto.status === BorrowStatus.CANCELLED) data.reserved = false;

    return this.prisma.$transaction(async (tx) => {
      // A reserved request already had its copy taken off the shelf at promotion.
      if (dto.status === BorrowStatus.BORROWED && !request.reserved) {
        const taken = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (!taken.count) throw new ConflictException('No copies are currently available');
      }
      const changed = await tx.borrowRequest.updateMany({ where: { id, status: request.status }, data });
      if (!changed.count) throw new ConflictException('This borrow request changed while you were updating it');
      if (returning || releasingHold) await this.releaseCopy(tx, request.bookId);
      return tx.borrowRequest.findUniqueOrThrow({ where: { id } });
    });
  }

  // Puts a copy back, then holds it for the oldest waiting patron if there is one.
  private async releaseCopy(tx: Prisma.TransactionClient, bookId: number) {
    await tx.book.update({ where: { id: bookId }, data: { availableCopies: { increment: 1 } } });
    for (;;) {
      const next = await tx.waitlistEntry.findFirst({
        where: { bookId, status: WaitlistStatus.WAITING },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: { book: true },
      });
      if (!next) return;
      const promoted = await tx.waitlistEntry.updateMany({
        where: { id: next.id, status: WaitlistStatus.WAITING }, data: { status: WaitlistStatus.FULFILLED },
      });
      if (!promoted.count) continue; // they left the queue just now; try the next person
      await tx.book.update({ where: { id: bookId }, data: { availableCopies: { decrement: 1 } } });
      await tx.borrowRequest.create({
        data: { userId: next.userId, bookId, bookTitle: next.book.title, bookAuthor: next.book.author, reserved: true },
      });
      return;
    }
  }
}
