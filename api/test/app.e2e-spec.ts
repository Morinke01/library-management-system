import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { BorrowRequestsService } from '../src/borrow-requests/borrow-requests.service';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Borrow request routes (e2e)', () => {
  let app: INestApplication<App>;
  const borrowRequests = {
    joinWaitlist: jest.fn(),
    findMyWaitlist: jest.fn(),
    findMine: jest.fn(),
    findAll: jest.fn(),
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = 'e2e-test-secret';
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService).useValue({})
      .overrideProvider(BorrowRequestsService).useValue(borrowRequests)
      .overrideGuard(JwtAuthGuard).useValue({
        canActivate: (context) => {
          context.switchToHttp().getRequest().user = { userId: 42, role: 'PATRON' };
          return true;
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  beforeEach(() => jest.clearAllMocks());

  it('accepts an authenticated patron joining a book waitlist', async () => {
    borrowRequests.joinWaitlist.mockResolvedValue({ id: 7, bookId: 3, userId: 42, status: 'WAITING' });

    await request(app.getHttpServer())
      .post('/borrow-requests/waitlist')
      .send({ bookId: 3 })
      .expect(201)
      .expect(({ body }) => expect(body).toMatchObject({ id: 7, bookId: 3, userId: 42, status: 'WAITING' }));

    expect(borrowRequests.joinWaitlist).toHaveBeenCalledWith(42, 3);
  });

  it('returns only the authenticated patron’s waitlist entries', async () => {
    borrowRequests.findMyWaitlist.mockResolvedValue([{ id: 7, userId: 42, status: 'WAITING' }]);

    await request(app.getHttpServer())
      .get('/borrow-requests/waitlist/mine')
      .expect(200)
      .expect(({ body }) => expect(body).toEqual([{ id: 7, userId: 42, status: 'WAITING' }]));

    expect(borrowRequests.findMyWaitlist).toHaveBeenCalledWith(42);
  });

  it('blocks a patron from viewing all patrons’ borrow requests', async () => {
    await request(app.getHttpServer()).get('/borrow-requests').expect(403);
    expect(borrowRequests.findAll).not.toHaveBeenCalled();
  });

  afterAll(async () => app.close());
});
