import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// Real guards, validation and services; only the database is mocked.
describe('Role checks and booking conflicts (e2e)', () => {
  let app: INestApplication<App>;
  let patron: string;
  let librarian: string;
  const tx = {
    space: { findUnique: jest.fn() },
    booking: { findFirst: jest.fn(), create: jest.fn() },
  };
  const prisma = {
    $transaction: jest.fn((callback) => callback(tx)),
    booking: { findMany: jest.fn() },
  };
  const slot = { spaceId: 1, date: '2027-01-15', startTime: '10:00', endTime: '11:00' };

  beforeAll(async () => {
    process.env.JWT_SECRET = 'e2e-test-secret';
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService).useValue(prisma)
      .compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const jwt = new JwtService({ secret: 'e2e-test-secret' });
    patron = `Bearer ${jwt.sign({ sub: 1, email: 'p@example.com', role: 'PATRON' })}`;
    librarian = `Bearer ${jwt.sign({ sub: 2, email: 'l@example.com', role: 'LIBRARIAN' })}`;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    tx.space.findUnique.mockResolvedValue({ id: 1 });
  });

  afterAll(async () => app.close());

  const librarianOnly = [
    ['post', '/books'],
    ['patch', '/books/1'],
    ['delete', '/books/1'],
    ['post', '/genres'],
    ['patch', '/genres/1'],
    ['delete', '/genres/1'],
    ['get', '/borrow-requests'],
    ['patch', '/borrow-requests/1'],
    ['get', '/bookings'],
    ['patch', '/bookings/1'],
  ] as const;

  it.each(librarianOnly)('forbids a patron: %s %s', async (method, url) => {
    await request(app.getHttpServer())[method](url).set('Authorization', patron).expect(403);
  });

  it.each(librarianOnly)('requires a login: %s %s', async (method, url) => {
    await request(app.getHttpServer())[method](url).expect(401);
  });

  it('lets a librarian view all bookings', async () => {
    prisma.booking.findMany.mockResolvedValue([]);
    await request(app.getHttpServer()).get('/bookings').set('Authorization', librarian).expect(200);
  });

  it('creates a booking when the slot is free', async () => {
    tx.booking.findFirst.mockResolvedValue(null);
    tx.booking.create.mockResolvedValue({ id: 1 });
    await request(app.getHttpServer()).post('/bookings').set('Authorization', patron).send(slot).expect(201);
  });

  it('rejects an overlapping booking', async () => {
    tx.booking.findFirst.mockResolvedValue({ id: 9 });
    await request(app.getHttpServer()).post('/bookings').set('Authorization', patron).send(slot).expect(409);
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('rejects an end time before the start time', async () => {
    await request(app.getHttpServer()).post('/bookings').set('Authorization', patron)
      .send({ ...slot, endTime: '09:00' }).expect(400);
  });

  it('rejects a badly formatted time', async () => {
    await request(app.getHttpServer()).post('/bookings').set('Authorization', patron)
      .send({ ...slot, startTime: '10am' }).expect(400);
  });
});
