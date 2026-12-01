import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  it('rejects a second booking that overlaps an existing reservation', async () => {
    const existingBooking = { id: 1 };
    const tx = {
      space: { findUnique: jest.fn().mockResolvedValue({ id: 7 }) },
      booking: {
        findFirst: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(existingBooking),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 1, ...data })),
      },
    };
    const prisma = {
      $transaction: jest.fn((callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx)),
    } as unknown as PrismaService;
    const service = new BookingsService(prisma);
    const firstBooking: CreateBookingDto = {
      spaceId: 7,
      date: '2026-12-03',
      startTime: '09:00',
      endTime: '10:00',
    };
    const overlappingBooking: CreateBookingDto = {
      spaceId: firstBooking.spaceId,
      date: firstBooking.date,
      startTime: '09:30',
      endTime: '10:30',
    };

    await service.create(12, firstBooking);
    await expect(service.create(15, overlappingBooking)).rejects.toBeInstanceOf(ConflictException);

    expect(tx.booking.findFirst).toHaveBeenCalledTimes(2);
    expect(tx.booking.create).toHaveBeenCalledTimes(1);
  });
});
