import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BorrowRequestsService } from './borrow-requests.service';

describe('BorrowRequestsService waitlist', () => {
  it('rejects joining when copies are available', async () => {
    const tx = { book: { findUnique: jest.fn().mockResolvedValue({ id: 4, availableCopies: 1 }) } };
    const prisma = { $transaction: jest.fn((callback) => callback(tx)) } as unknown as PrismaService;
    const service = new BorrowRequestsService(prisma);

    await expect(service.joinWaitlist(2, 4)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects duplicate active entries for the same patron and book', async () => {
    const tx = {
      book: { findUnique: jest.fn().mockResolvedValue({ id: 4, availableCopies: 0 }) },
      waitlistEntry: { findFirst: jest.fn().mockResolvedValue({ id: 9 }) },
    };
    const prisma = { $transaction: jest.fn((callback) => callback(tx)) } as unknown as PrismaService;
    const service = new BorrowRequestsService(prisma);

    await expect(service.joinWaitlist(2, 4)).rejects.toBeInstanceOf(ConflictException);
  });

  it('promotes the oldest waiting patron when a borrowed copy is returned', async () => {
    const returnedRequest = { id: 12, userId: 5, bookId: 4, status: 'BORROWED', dueDate: new Date('2026-12-01T00:00:00Z') };
    const nextEntry = { id: 20, userId: 8, bookId: 4, book: { title: 'A Novel', author: 'An Author' } };
    const tx = {
      book: { update: jest.fn().mockResolvedValue({}) },
      borrowRequest: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue({ id: 22 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 12, status: 'RETURNED' }),
      },
      waitlistEntry: {
        findFirst: jest.fn().mockResolvedValue(nextEntry),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const prisma = {
      borrowRequest: { findUnique: jest.fn().mockResolvedValue(returnedRequest) },
      $transaction: jest.fn((callback) => callback(tx)),
    } as unknown as PrismaService;
    const service = new BorrowRequestsService(prisma);

    await service.update(12, { status: 'RETURNED' as never });

    expect(tx.waitlistEntry.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { bookId: 4, status: 'WAITING' },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }));
    expect(tx.waitlistEntry.updateMany).toHaveBeenCalledWith({ where: { id: 20, status: 'WAITING' }, data: { status: 'FULFILLED' } });
    expect(tx.borrowRequest.create).toHaveBeenCalledWith({ data: {
      userId: 8, bookId: 4, bookTitle: 'A Novel', bookAuthor: 'An Author', reserved: true,
    } });
  });

  function setup(request: object) {
    const tx = {
      book: { update: jest.fn(), updateMany: jest.fn().mockResolvedValue({ count: 0 }) },
      borrowRequest: { updateMany: jest.fn().mockResolvedValue({ count: 1 }), create: jest.fn(), findUniqueOrThrow: jest.fn() },
      waitlistEntry: { findFirst: jest.fn().mockResolvedValue(null), updateMany: jest.fn() },
    };
    const prisma = {
      borrowRequest: { findUnique: jest.fn().mockResolvedValue(request) },
      $transaction: jest.fn((callback) => callback(tx)),
    } as unknown as PrismaService;
    return { tx, service: new BorrowRequestsService(prisma) };
  }

  it('lets a reserved request be borrowed when no copies are on the shelf', async () => {
    const { tx, service } = setup({ id: 1, bookId: 4, status: 'APPROVED', reserved: true });

    await service.update(1, { status: 'BORROWED' as never });

    expect(tx.book.updateMany).not.toHaveBeenCalled();
    expect(tx.borrowRequest.updateMany).toHaveBeenCalled();
  });

  it('still refuses to lend an unreserved request when no copies are left', async () => {
    const { service } = setup({ id: 1, bookId: 4, status: 'APPROVED', reserved: false });

    await expect(service.update(1, { status: 'BORROWED' as never })).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns the copy to the shelf when a reserved request is cancelled and nobody is waiting', async () => {
    const { tx, service } = setup({ id: 1, bookId: 4, status: 'REQUESTED', reserved: true });

    await service.update(1, { status: 'CANCELLED' as never });

    expect(tx.book.update).toHaveBeenCalledWith({ where: { id: 4 }, data: { availableCopies: { increment: 1 } } });
    expect(tx.borrowRequest.create).not.toHaveBeenCalled();
  });

  it('does not add a copy when an unreserved request is cancelled', async () => {
    const { tx, service } = setup({ id: 1, bookId: 4, status: 'REQUESTED', reserved: false });

    await service.update(1, { status: 'CANCELLED' as never });

    expect(tx.book.update).not.toHaveBeenCalled();
  });

  it('rejects a second borrow request while one is still active', async () => {
    const create = jest.fn();
    const prisma = {
      book: { findUnique: jest.fn().mockResolvedValue({ id: 4, availableCopies: 1 }) },
      borrowRequest: { findFirst: jest.fn().mockResolvedValue({ id: 3 }), create },
    } as unknown as PrismaService;

    await expect(new BorrowRequestsService(prisma).create(2, { bookId: 4 })).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });
});
