import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

function isHttpServer(value: unknown): value is Server {
  return (
    typeof value === 'object' &&
    value !== null &&
    'listen' in value &&
    typeof value.listen === 'function' &&
    'address' in value &&
    typeof value.address === 'function'
  );
}

function getItems(body: unknown): unknown[] {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('items' in body) ||
    !Array.isArray(body.items)
  ) {
    throw new Error('Expected response body to contain an items array');
  }

  return body.items as unknown[];
}

function getId(body: unknown): string {
  if (typeof body !== 'object' || body === null || !('id' in body) || typeof body.id !== 'string') {
    throw new Error('Expected response body to contain a string id');
  }

  return body.id;
}

describe('Messages (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let jwtService: JwtService;
  let user1: string;
  let user2: string;
  let user3: string;
  let user4: string;

  function accessToken(userId = user1): string {
    return jwtService.sign({ sub: userId });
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

    user1 = (await createTestUser(app)).id;
    user2 = (await createTestUser(app)).id;
    user3 = (await createTestUser(app)).id;
    user4 = (await createTestUser(app)).id;

    jwtService = app.get(JwtService);

    const server: unknown = app.getHttpServer();

    if (!isHttpServer(server)) {
      throw new Error('Expected an HTTP server');
    }

    httpServer = server;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  async function createConversation(participantIds: string[] = [user1, user2]): Promise<string> {
    const response = await request(httpServer)
      .post('/conversations')
      .send({ participantIds })
      .expect(201);

    const body: unknown = response.body;

    return getId(body);
  }

  async function createMessage(
    conversationId: string,
    senderId = user1,
    content = 'Hello!',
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

  describe('POST /messages', () => {
    it('should create a message for an existing conversation', async () => {
      const conversationId = await createConversation();

      const response = await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId,
          content: 'Hello!',
        })
        .expect(201);

      const body: unknown = response.body;

      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('conversationId', conversationId);
      expect(body).toHaveProperty('senderId', user1);
      expect(body).toHaveProperty('content', 'Hello!');
      expect(body).toHaveProperty('createdAt');
    });

    it('should reject a message when the conversation does not exist', async () => {
      const response = await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId: 'missing-conversation',
          content: 'Hello!',
        })
        .expect(404);

      const body: unknown = response.body;

      expect(body).toHaveProperty('statusCode', 404);
      expect(body).toHaveProperty('message', 'Conversation not found');

      await request(httpServer)
        .get('/conversations/missing-conversation/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(404);
    });

    it('should reject empty message content', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId,
          content: '',
        })
        .expect(400);
    });

    it('should reject message content longer than 2000 characters', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId,
          content: 'a'.repeat(2001),
        })
        .expect(400);
    });

    it('should reject a missing conversationId', async () => {
      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          content: 'Hello!',
        })
        .expect(400);
    });

    it('should reject a senderId supplied by the client', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId,
          senderId: user2,
          content: 'Hello!',
        })
        .expect(400);
    });

    it('should reject a missing content field', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId,
        })
        .expect(400);
    });

    it('should reject unknown properties', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId,
          content: 'Hello!',
          unknownField: 'unexpected',
        })
        .expect(400);
    });

    it('should reject non-string message content', async () => {
      const conversationId = await createConversation();

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          conversationId,
          content: 123,
        })
        .expect(400);
    });
  });

  describe('GET /messages/:id', () => {
    it('should return an existing message', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      const response = await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toHaveProperty('id', messageId);
      expect(body).toHaveProperty('conversationId', conversationId);
      expect(body).toHaveProperty('senderId', user1);
      expect(body).toHaveProperty('content', 'Hello!');
    });

    it('should return 404 when the message does not exist', async () => {
      const response = await request(httpServer)
        .get('/messages/missing-message')
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(404);

      const body: unknown = response.body;

      expect(body).toHaveProperty('statusCode', 404);
    });
  });

  describe('GET /conversations/:conversationId/messages', () => {
    it('should return all messages for a conversation', async () => {
      const conversationId = await createConversation();

      const firstMessageId = await createMessage(conversationId, user1, 'First message');

      const secondMessageId = await createMessage(conversationId, user2, 'Second message');

      const response = await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      const items = getItems(response.body);

      expect(items).toHaveLength(2);
      expect(items[0]).toHaveProperty('id', secondMessageId);
      expect(items[0]).toHaveProperty('content', 'Second message');
      expect(items[1]).toHaveProperty('id', firstMessageId);
      expect(items[1]).toHaveProperty('content', 'First message');
      expect(response.body).toHaveProperty('nextCursor', null);
    });

    it('should return an empty array when the conversation has no messages', async () => {
      const conversationId = await createConversation();

      const response = await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      expect(response.body).toEqual({ items: [], nextCursor: null });
    });

    it('should exclude messages from other conversations', async () => {
      const firstConversationId = await createConversation();

      const secondConversationId = await createConversation([user3, user4]);

      const firstMessageId = await createMessage(
        firstConversationId,
        user1,
        'First conversation message',
      );

      await createMessage(secondConversationId, user3, 'Second conversation message');

      const response = await request(httpServer)
        .get(`/conversations/${firstConversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      const items = getItems(response.body);

      expect(items).toHaveLength(1);
      expect(items[0]).toHaveProperty('id', firstMessageId);
      expect(items[0]).toHaveProperty('conversationId', firstConversationId);
    });
  });

  describe('PATCH /messages/:id', () => {
    it('should update an existing message', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      const response = await request(httpServer)
        .patch(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          content: 'Updated message',
        })
        .expect(200);

      const body: unknown = response.body;

      expect(body).toHaveProperty('id', messageId);
      expect(body).toHaveProperty('content', 'Updated message');
      expect(body).toHaveProperty('editedAt');

      const getResponse = await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      const updatedBody: unknown = getResponse.body;

      expect(updatedBody).toHaveProperty('content', 'Updated message');
    });

    it('should reject empty message content', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      await request(httpServer)
        .patch(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          content: '',
        })
        .expect(400);
    });

    it('should return 404 when updating a missing message', async () => {
      const response = await request(httpServer)
        .patch('/messages/missing-update-message')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          content: 'Updated message',
        })
        .expect(404);

      const body: unknown = response.body;

      expect(body).toHaveProperty('statusCode', 404);
    });
  });

  describe('DELETE /messages/:id', () => {
    it('should delete an existing message', async () => {
      const conversationId = await createConversation();
      const messageId = await createMessage(conversationId);

      const deleteResponse = await request(httpServer)
        .delete(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(204);

      expect(deleteResponse.text).toBe('');

      await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(404);
    });

    it('should return 404 when deleting a missing message', async () => {
      const response = await request(httpServer)
        .delete('/messages/missing-delete-message')
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(404);

      const body: unknown = response.body;

      expect(body).toHaveProperty('statusCode', 404);
    });

    it('should remove a deleted message from conversation results', async () => {
      const conversationId = await createConversation();

      const firstMessageId = await createMessage(conversationId, user1, 'Message to delete');

      const secondMessageId = await createMessage(conversationId, user2, 'Message to keep');

      await request(httpServer)
        .delete(`/messages/${firstMessageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(204);

      const response = await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      const items = getItems(response.body);

      expect(items).toHaveLength(1);
      expect(items[0]).toHaveProperty('id', secondMessageId);
      expect(items[0]).toHaveProperty('content', 'Message to keep');
    });

    it('should reject a sender who is not a conversation participant', async () => {
      const conversationId = await createConversation([user1, user2]);

      const response = await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken(user3)}`)
        .send({
          conversationId,
          content: 'Unauthorized message',
        })
        .expect(403);

      const body: unknown = response.body;

      expect(body).toHaveProperty('statusCode', 403);

      const messagesResponse = await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      expect(messagesResponse.body).toEqual({ items: [], nextCursor: null });
    });
  });

  describe('Conversation deletion', () => {
    it('should delete conversation messages when the conversation is deleted', async () => {
      const conversationId = await createConversation();

      const messageId = await createMessage(conversationId, user1, 'Message to be deleted');

      await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(200);

      await request(httpServer).delete(`/conversations/${conversationId}`).expect(204);

      await request(httpServer)
        .get(`/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(404);

      await request(httpServer)
        .get(`/messages/${messageId}`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(404);

      await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken()}`)
        .expect(404);
    });
  });
});
