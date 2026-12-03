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
    if (book.availableCopies < 1) throw new ConflictException('No copies are currently available');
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
    return this.prisma.$transaction(async (tx) => {
      const book = await tx.book.findUnique({ where: { id: bookId } });
      if (!book) throw new NotFoundException('Book not found');
      if (book.availableCopies > 0) throw new ConflictException('Copies are available; submit a borrow request instead');
      const existing = await tx.waitlistEntry.findFirst({ where: { userId, bookId, status: WaitlistStatus.WAITING } });
      if (existing) throw new ConflictException('You are already on this book’s waitlist');
      return tx.waitlistEntry.create({ data: { userId, bookId } });
    });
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
    return this.prisma.waitlistEntry.update({ where: { id }, data: { status: WaitlistStatus.CANCELLED } });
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

    return this.prisma.$transaction(async (tx) => {
      if (dto.status === BorrowStatus.BORROWED) {
        const changed = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (!changed.count) throw new ConflictException('No copies are currently available');
      }
      if (dto.status === BorrowStatus.RETURNED && (request.status === BorrowStatus.BORROWED || request.status === BorrowStatus.OVERDUE)) {
        await tx.book.update({ where: { id: request.bookId }, data: { availableCopies: { increment: 1 } } });
      }
      const changed = await tx.borrowRequest.updateMany({ where: { id, status: request.status }, data });
      if (!changed.count) throw new ConflictException('This borrow request changed while you were updating it');
      if (dto.status === BorrowStatus.RETURNED && (request.status === BorrowStatus.BORROWED || request.status === BorrowStatus.OVERDUE)) {
        const next = await tx.waitlistEntry.findFirst({
          where: { bookId: request.bookId, status: WaitlistStatus.WAITING }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          include: { book: true },
        });
        if (next) {
          const promoted = await tx.waitlistEntry.updateMany({ where: { id: next.id, status: WaitlistStatus.WAITING }, data: { status: WaitlistStatus.FULFILLED } });
          if (promoted.count) {
            await tx.book.update({ where: { id: request.bookId }, data: { availableCopies: { decrement: 1 } } });
            await tx.borrowRequest.create({
              data: { userId: next.userId, bookId: next.bookId, bookTitle: next.book.title, bookAuthor: next.book.author },
            });
          }
        }
      }
      return tx.borrowRequest.findUniqueOrThrow({ where: { id } });
    });
  }
}
