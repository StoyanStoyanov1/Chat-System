import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

function getId(body: unknown): string {
  if (typeof body !== 'object' || body === null || !('id' in body) || typeof body.id !== 'string') {
    throw new Error('Expected response body to contain a string id');
  }

  return body.id;
}

describe('Messages Authorization (e2e)', () => {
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

    return getId(body);
  }

  async function createMessage(
    conversationId: string,
    senderId = firstUserId,
    content = 'Test message',
  ): Promise<string> {
    const response = await request(httpServer)
      .post('/messages')
      .set('Authorization', `Bearer ${accessToken(senderId)}`)
      .send({
        conversationId,
        content,
      })
      .expect(201);

    const body: unknown = response.body;

    return getId(body);
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: false,
        },
      }),
    );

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

  describe('POST /messages', () => {
    it('should reject unauthenticated requests', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .send({
          conversationId,
          content: 'Hello',
        })
        .expect(401);
    });

    it('should reject invalid access tokens', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          conversationId,
          content: 'Hello',
        })
        .expect(401);
    });

    it('should use the authenticated user as sender', async () => {
      const conversationId = await createConversation();

      const response = await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .send({
          conversationId,
          content: 'Secure message',
        })
        .expect(201);

      expect(response.body).toHaveProperty('senderId', firstUserId);
      expect(response.body).toHaveProperty('conversationId', conversationId);
      expect(response.body).toHaveProperty('content', 'Secure message');
      expect(response.body).toHaveProperty('id');
    });

    it('should allow the second participant to send messages', async () => {
      const conversationId = await createConversation();

      const response = await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken(secondUserId)}`)
        .send({
          conversationId,
          content: 'Hello from second participant',
        })
        .expect(201);

      expect(response.body).toHaveProperty('senderId', secondUserId);
    });

    it('should reject users outside the conversation', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken(outsiderId)}`)
        .send({
          conversationId,
          content: 'Forbidden message',
        })
        .expect(403);
    });

    it('should reject senderId supplied by the client', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .send({
          conversationId,
          senderId: secondUserId,
          content: 'Spoofed message',
        })
        .expect(400);
    });
  });

  describe('GET /messages/:id', () => {
    it('should reject unauthenticated requests', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer).get(`/messages/${messageId}`).expect(401);
    });

    it('should allow a conversation participant to read messages', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      const response = await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(secondUserId)}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', messageId);
    });

    it('should reject users outside the conversation', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(outsiderId)}`)
        .expect(403);
    });

    it('should return 404 for a missing message', async () => {
      await request(httpServer)
        .get('/messages/missing-message')
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .expect(404);
    });
  });

  describe('PATCH /messages/:id', () => {
    it('should reject unauthenticated requests', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .patch(`/messages/${messageId}`)
        .send({ content: 'Updated' })
        .expect(401);
    });

    it('should allow the author to edit a message', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      const response = await request(httpServer)
        .patch(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .send({ content: 'Updated by author' })
        .expect(200);

      expect(response.body).toHaveProperty('id', messageId);
      expect(response.body).toHaveProperty('content', 'Updated by author');
      expect(response.body).toHaveProperty('editedAt');
    });

    it('should reject edits by another participant', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .patch(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(secondUserId)}`)
        .send({ content: 'Unauthorized edit' })
        .expect(403);
    });

    it('should reject edits by an outsider', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .patch(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(outsiderId)}`)
        .send({ content: 'Unauthorized edit' })
        .expect(403);
    });
  });

  describe('DELETE /messages/:id', () => {
    it('should reject unauthenticated requests', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer).delete(`/messages/${messageId}`).expect(401);
    });

    it('should reject deletion by another participant', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .delete(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(secondUserId)}`)
        .expect(403);
    });

    it('should reject deletion by an outsider', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .delete(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(outsiderId)}`)
        .expect(403);
    });

    it('should allow the author to delete a message', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .delete(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .expect(204);

      await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .expect(404);
    });
  });
});
