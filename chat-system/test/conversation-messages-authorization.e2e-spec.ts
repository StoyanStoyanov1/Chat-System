import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

describe('Conversation Messages Authorization (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let jwtService: JwtService;

  let firstUserId: string;
  let secondUserId: string;
  let outsiderId: string;

  function accessToken(userId: string): string {
    return jwtService.sign({ sub: userId });
  }

  async function createConversation(): Promise<string> {
    const response = await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: [firstUserId, secondUserId],
      })
      .expect(201);

    const body: unknown = response.body;

    if (
      typeof body !== 'object' ||
      body === null ||
      !('id' in body) ||
      typeof body.id !== 'string'
    ) {
      throw new Error('Expected conversation response to contain an id');
    }

    return body.id;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    await resetDatabase(app);

    firstUserId = (await createTestUser(app)).id;
    secondUserId = (await createTestUser(app)).id;
    outsiderId = (await createTestUser(app)).id;

    httpServer = app.getHttpServer() as Server;
    jwtService = app.get(JwtService);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('GET /conversations/:conversationId/messages', () => {
    it('should return 401 without authentication', async () => {
      const conversationId = await createConversation();

      await request(httpServer).get(`/conversations/${conversationId}/messages`).expect(401);
    });

    it('should return 401 for an invalid token', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should allow the first participant', async () => {
      const conversationId = await createConversation();

      const response = await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .expect(200);

      expect(response.body).toEqual({ items: [], nextCursor: null });
    });

    it('should allow the second participant', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken(secondUserId)}`)
        .expect(200);
    });

    it('should return 403 for an outsider', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken(outsiderId)}`)
        .expect(403);
    });

    it('should return 404 for a missing conversation', async () => {
      await request(httpServer)
        .get('/conversations/missing-conversation/messages')
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .expect(404);
    });
  });
});
