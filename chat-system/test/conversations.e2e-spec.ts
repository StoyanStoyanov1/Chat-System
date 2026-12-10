import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

describe('Conversations Authorization (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let jwtService: JwtService;

  let participantId: string;
  let secondParticipantId: string;
  let outsiderId: string;

  function createAccessToken(userId: string): string {
    return jwtService.sign({
      sub: userId,
    });
  }

  async function createConversation(): Promise<string> {
    const response = await request(httpServer)
      .post('/conversations')
      .send({
        name: 'Authorization Test Conversation',
        participantIds: [participantId, secondParticipantId],
      })
      .expect(201);

    const body: unknown = response.body;

    if (
      typeof body !== 'object' ||
      body === null ||
      !('id' in body) ||
      typeof body.id !== 'string'
    ) {
      throw new Error('Expected conversation creation response to contain an id');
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

    participantId = (await createTestUser(app)).id;
    secondParticipantId = (await createTestUser(app)).id;
    outsiderId = (await createTestUser(app)).id;

    httpServer = app.getHttpServer() as Server;
    jwtService = app.get(JwtService);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('GET /conversations/:id', () => {
    it('should return 401 without an access token', async () => {
      const conversationId = await createConversation();

      await request(httpServer).get(`/conversations/${conversationId}`).expect(401);
    });

    it('should return 401 with an invalid access token', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .get(`/conversations/${conversationId}`)
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should return 200 for a conversation participant', async () => {
      const conversationId = await createConversation();

      const accessToken = createAccessToken(participantId);

      await request(httpServer)
        .get(`/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });

    it('should allow another participant in the conversation', async () => {
      const conversationId = await createConversation();

      const accessToken = createAccessToken(secondParticipantId);

      await request(httpServer)
        .get(`/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });

    it('should return 403 for a user who is not a participant', async () => {
      const conversationId = await createConversation();

      const accessToken = createAccessToken(outsiderId);

      await request(httpServer)
        .get(`/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(403);
    });

    it('should return 404 for a missing conversation with a valid token', async () => {
      const accessToken = createAccessToken(participantId);

      await request(httpServer)
        .get('/conversations/non-existing-conversation')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('should return 404 after a conversation is deleted', async () => {
      const conversationId = await createConversation();

      await request(httpServer).delete(`/conversations/${conversationId}`).expect(204);

      const accessToken = createAccessToken(participantId);

      await request(httpServer)
        .get(`/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });
});
