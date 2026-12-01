import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    if (timeToMinutes(dto.endTime) <= timeToMinutes(dto.startTime)) {
      throw new BadRequestException('endTime must be later than startTime');
    }
    const date = new Date(`${dto.date.slice(0, 10)}T00:00:00.000Z`);
    const startTime = new Date(`1970-01-01T${dto.startTime}:00.000Z`);
    const endTime = new Date(`1970-01-01T${dto.endTime}:00.000Z`);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const space = await tx.space.findUnique({ where: { id: dto.spaceId } });
        if (!space) throw new NotFoundException('Space not found');
        const conflict = await tx.booking.findFirst({
          where: {
            spaceId: dto.spaceId,
            date,
            status: BookingStatus.CONFIRMED,
            startTime: { lt: endTime },
            endTime: { gt: startTime },
          },
        });
        if (conflict) throw new ConflictException('This space is already booked for that time');
        return tx.booking.create({ data: { userId, spaceId: dto.spaceId, date, startTime, endTime } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('This space was booked at the same time. Please choose another slot.');
      }
      throw error;
    }
  }

  findAll() {
    return this.prisma.booking.findMany({
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async cancel(id: number, status: BookingStatus) {
    if (status !== BookingStatus.CANCELLED) throw new BadRequestException('Bookings can only be cancelled');
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== BookingStatus.CONFIRMED) throw new ConflictException('This booking is already cancelled');
    const changed = await this.prisma.booking.updateMany({ where: { id, status: BookingStatus.CONFIRMED }, data: { status } });
    if (!changed.count) throw new ConflictException('This booking has already changed');
    return this.prisma.booking.findUniqueOrThrow({ where: { id } });
  }
}
