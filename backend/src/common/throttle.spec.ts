import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Throttle, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';

@Controller('limited')
class LimitedController {
  @Get()
  @Throttle({ short: { limit: 2, ttl: 60_000 } })
  read() {
    return { ok: true };
  }
}

@Controller('open')
class OpenController {
  @Get()
  read() {
    return { ok: true };
  }
}

describe('rate limiting', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ name: 'short', ttl: 60_000, limit: 100 }],
          errorMessage: 'Too many requests. Please try again later.',
        }),
      ],
      controllers: [LimitedController, OpenController],
      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers with 429 once a throttled route exceeds its limit', async () => {
    const server = app.getHttpServer();

    await request(server).get('/limited').expect(200);
    await request(server).get('/limited').expect(200);
    const blocked = await request(server).get('/limited').expect(429);

    expect(blocked.body.message).toBe(
      'Too many requests. Please try again later.',
    );
  });

  it('leaves routes without an override on the global limit', async () => {
    await request(app.getHttpServer()).get('/open').expect(200);
  });
});
