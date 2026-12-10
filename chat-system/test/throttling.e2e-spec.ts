import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getOptionsToken } from '@nestjs/throttler';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import type { Env } from '../src/config/env.schema';
import { createThrottlerOptions } from '../src/shared/presentation/throttling/throttler-options.factory';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

type Limits = {
  THROTTLE_LIMIT: number;
  THROTTLE_AUTH_LIMIT: number;
  THROTTLE_MESSAGES_LIMIT: number;
};

async function createApp(limits: Limits): Promise<INestApplication> {
  const values: Record<string, number> = { THROTTLE_TTL_MS: 60_000, ...limits };
  const config = { get: (key: string) => values[key] } as unknown as ConfigService<Env, true>;

  const moduleFixture = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(getOptionsToken())
    .useValue(createThrottlerOptions(config))
    .compile();
  const app = moduleFixture.createNestApplication();

  await app.init();

  return app;
}

describe('Throttling (e2e)', () => {
  describe('auth endpoints', () => {
    let app: INestApplication;
    let httpServer: Server;

    beforeAll(async () => {
      app = await createApp({
        THROTTLE_LIMIT: 1000,
        THROTTLE_AUTH_LIMIT: 3,
        THROTTLE_MESSAGES_LIMIT: 1000,
      });
      httpServer = app.getHttpServer() as Server;
    });

    afterAll(async () => {
      await app.close();
    });

    it('should return 429 on login after the limit is exceeded', async () => {
      const attempt = () =>
        request(httpServer)
          .post('/auth/login')
          .send({ email: 'nobody@example.com', password: 'wrong-password' });

      for (let index = 0; index < 3; index += 1) {
        const response = await attempt();

        expect(response.status).not.toBe(429);
      }

      const blocked = await attempt();

      expect(blocked.status).toBe(429);
      expect(blocked.headers['retry-after-auth']).toBeDefined();
    });

    it('should count register separately from login', async () => {
      const attempt = () => request(httpServer).post('/auth/register').send({});

      for (let index = 0; index < 3; index += 1) {
        const response = await attempt();

        expect(response.status).not.toBe(429);
      }

      await attempt().expect(429);
    });

    it('should not limit other endpoints when the auth limit is reached', async () => {
      await request(httpServer).get('/health').expect(200);
    });
  });

  describe('default limit', () => {
    let app: INestApplication;
    let httpServer: Server;

    beforeAll(async () => {
      app = await createApp({
        THROTTLE_LIMIT: 3,
        THROTTLE_AUTH_LIMIT: 1000,
        THROTTLE_MESSAGES_LIMIT: 1000,
      });
      httpServer = app.getHttpServer() as Server;
    });

    afterAll(async () => {
      await app.close();
    });

    it('should return 429 on any endpoint after the default limit is exceeded', async () => {
      for (let index = 0; index < 3; index += 1) {
        await request(httpServer).get('/health').expect(200);
      }

      await request(httpServer).get('/health').expect(429);
    });
  });

  describe('message sending', () => {
    let app: INestApplication;
    let httpServer: Server;
    let jwtService: JwtService;
    let firstUserId: string;
    let secondUserId: string;
    let conversationId: string;

    const send = (userId: string) =>
      request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${jwtService.sign({ sub: userId })}`)
        .send({ conversationId, content: 'Hello' });

    beforeAll(async () => {
      app = await createApp({
        THROTTLE_LIMIT: 1000,
        THROTTLE_AUTH_LIMIT: 1000,
        THROTTLE_MESSAGES_LIMIT: 3,
      });
      httpServer = app.getHttpServer() as Server;
      jwtService = app.get(JwtService);

      await resetDatabase(app);

      firstUserId = (await createTestUser(app)).id;
      secondUserId = (await createTestUser(app)).id;

      const response = await request(httpServer)
        .post('/conversations')
        .send({ participantIds: [firstUserId, secondUserId] })
        .expect(201);

      conversationId = (response.body as { id: string }).id;
    });

    afterAll(async () => {
      await app.close();
    });

    it('should limit message sending per user, not per IP', async () => {
      for (let index = 0; index < 3; index += 1) {
        await send(firstUserId).expect(201);
      }

      await send(firstUserId).expect(429);
      await send(secondUserId).expect(201);
    });

    it('should not limit reading messages with the sending limit', async () => {
      await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${jwtService.sign({ sub: firstUserId })}`)
        .expect(200);
    });
  });
});
