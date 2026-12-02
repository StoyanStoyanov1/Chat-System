import type { Server } from 'node:http';

import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';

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

function isMessageArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

describe('MessagesController (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;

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

    const server: unknown = app.getHttpServer();

    if (!isHttpServer(server)) {
      throw new Error('Expected HTTP Server instance');
    }

    httpServer = server;
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /messages - should create a message', async () => {
    const response = await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello ChatSystem!',
      })
      .expect(201);

    const body: unknown = response.body;

    expect(body).toHaveProperty('id');
    expect(body).toHaveProperty('conversationId', 'conversation-1');
    expect(body).toHaveProperty('senderId', 'user-1');
    expect(body).toHaveProperty('content', 'Hello ChatSystem!');
    expect(body).toHaveProperty('createdAt');
  });

  it('POST /messages - should reject whitespace content', async () => {
    await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: '   ',
      })
      .expect(400);
  });

  it('POST /messages - should reject invalid content type', async () => {
    await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 123,
      })
      .expect(400);
  });

  it('POST /messages - should reject missing conversationId', async () => {
    await request(httpServer)
      .post('/messages')
      .send({
        senderId: 'user-1',
        content: 'Hello!',
      })
      .expect(400);
  });

  it('POST /messages - should reject unknown fields', async () => {
    await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello!',
        isAdmin: true,
      })
      .expect(400);
  });

  it('POST /messages - should reject content longer than 2000 characters', async () => {
    await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'a'.repeat(2001),
      })
      .expect(400);
  });

  it('GET /messages/:id - should return an existing message', async () => {
    const createResponse = await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-get-by-id',
        senderId: 'user-1',
        content: 'Hello from GET test',
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created message to have a string id');
    }

    const messageId = createdBody.id;

    const getResponse = await request(httpServer).get(`/messages/${messageId}`).expect(200);

    const retrievedBody: unknown = getResponse.body;

    expect(retrievedBody).toHaveProperty('id', messageId);
    expect(retrievedBody).toHaveProperty('conversationId', 'conversation-get-by-id');
    expect(retrievedBody).toHaveProperty('senderId', 'user-1');
    expect(retrievedBody).toHaveProperty('content', 'Hello from GET test');
    expect(retrievedBody).toHaveProperty('createdAt');
  });

  it('GET /messages/:id - should return 404 for a missing message', async () => {
    const response = await request(httpServer).get('/messages/non-existing-message-id').expect(404);

    const body: unknown = response.body;

    expect(body).toHaveProperty('statusCode', 404);
    expect(body).toHaveProperty('message', 'Message not found');
  });

  it('GET /conversations/:conversationId/messages - should return an empty array when no messages exist', async () => {
    const response = await request(httpServer)
      .get('/conversations/empty-conversation/messages')
      .expect(200);

    const body: unknown = response.body;

    expect(body).toEqual([]);
  });

  it('GET /conversations/:conversationId/messages - should return conversation messages', async () => {
    const conversationId = 'conversation-list-test';

    await request(httpServer)
      .post('/messages')
      .send({
        conversationId,
        senderId: 'user-1',
        content: 'First message',
      })
      .expect(201);

    await request(httpServer)
      .post('/messages')
      .send({
        conversationId,
        senderId: 'user-2',
        content: 'Second message',
      })
      .expect(201);

    const response = await request(httpServer)
      .get(`/conversations/${conversationId}/messages`)
      .expect(200);

    const body: unknown = response.body;

    if (!isMessageArray(body)) {
      throw new Error('Expected an array of messages');
    }

    expect(body).toHaveLength(2);
    expect(body[0]).toHaveProperty('conversationId', conversationId);
    expect(body[0]).toHaveProperty('senderId', 'user-1');
    expect(body[0]).toHaveProperty('content', 'First message');
    expect(body[0]).toHaveProperty('id');
    expect(body[0]).toHaveProperty('createdAt');

    expect(body[1]).toHaveProperty('conversationId', conversationId);
    expect(body[1]).toHaveProperty('senderId', 'user-2');
    expect(body[1]).toHaveProperty('content', 'Second message');
    expect(body[1]).toHaveProperty('id');
    expect(body[1]).toHaveProperty('createdAt');
  });

  it('GET /conversations/:conversationId/messages - should exclude messages from other conversations', async () => {
    await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-filter-test',
        senderId: 'user-1',
        content: 'Included message',
      })
      .expect(201);

    await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'another-conversation',
        senderId: 'user-2',
        content: 'Excluded message',
      })
      .expect(201);

    const response = await request(httpServer)
      .get('/conversations/conversation-filter-test/messages')
      .expect(200);

    const body: unknown = response.body;

    if (!isMessageArray(body)) {
      throw new Error('Expected an array of messages');
    }

    expect(body).toHaveLength(1);
    expect(body[0]).toHaveProperty('conversationId', 'conversation-filter-test');
    expect(body[0]).toHaveProperty('content', 'Included message');
  });

  it('PATCH /messages/:id - should update an existing message', async () => {
    const createResponse = await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-update-test',
        senderId: 'user-1',
        content: 'Original content',
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created message to have a string id');
    }

    const messageId = createdBody.id;

    const updateResponse = await request(httpServer)
      .patch(`/messages/${messageId}`)
      .send({
        content: 'Updated content',
      })
      .expect(200);

    const updatedBody: unknown = updateResponse.body;

    expect(updatedBody).toHaveProperty('id', messageId);
    expect(updatedBody).toHaveProperty('content', 'Updated content');
    expect(updatedBody).toHaveProperty('conversationId', 'conversation-update-test');
    expect(updatedBody).toHaveProperty('senderId', 'user-1');

    const getResponse = await request(httpServer).get(`/messages/${messageId}`).expect(200);

    const retrievedBody: unknown = getResponse.body;

    expect(retrievedBody).toHaveProperty('content', 'Updated content');
  });

  it('PATCH /messages/:id - should return 404 for a missing message', async () => {
    const response = await request(httpServer)
      .patch('/messages/non-existing-update-id')
      .send({
        content: 'Updated content',
      })
      .expect(404);

    const body: unknown = response.body;

    expect(body).toHaveProperty('statusCode', 404);
    expect(body).toHaveProperty('message', 'Message not found');
  });

  it('PATCH /messages/:id - should reject whitespace content', async () => {
    const createResponse = await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-invalid-update',
        senderId: 'user-1',
        content: 'Original content',
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created message to have a string id');
    }

    const messageId = createdBody.id;

    await request(httpServer)
      .patch(`/messages/${messageId}`)
      .send({
        content: '   ',
      })
      .expect(400);

    const getResponse = await request(httpServer).get(`/messages/${messageId}`).expect(200);

    const retrievedBody: unknown = getResponse.body;

    expect(retrievedBody).toHaveProperty('content', 'Original content');
  });

  it('PATCH /messages/:id - should reject unknown fields', async () => {
    await request(httpServer)
      .patch('/messages/any-message-id')
      .send({
        content: 'Updated content',
        senderId: 'another-user',
      })
      .expect(400);
  });


  it('DELETE /messages/:id - should delete an existing message', async () => {
    const createResponse = await request(httpServer)
      .post('/messages')
      .send({
        conversationId: 'conversation-delete-test',
        senderId: 'user-1',
        content: 'Message to delete',
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created message to have a string id');
    }

    const messageId = createdBody.id;

    const deleteResponse = await request(httpServer).delete(`/messages/${messageId}`).expect(204);

    expect(deleteResponse.text).toBe('');

    await request(httpServer).get(`/messages/${messageId}`).expect(404);
  });

  it('DELETE /messages/:id - should return 404 for a missing message', async () => {
    const response = await request(httpServer)
      .delete('/messages/non-existing-delete-id')
      .expect(404);

    const body: unknown = response.body;

    expect(body).toHaveProperty('statusCode', 404);
    expect(body).toHaveProperty('message', 'Message not found');
  });

  it('DELETE /messages/:id - should remove the message from conversation results', async () => {
    const conversationId = 'conversation-delete-list-test';

    const createResponse = await request(httpServer)
      .post('/messages')
      .send({
        conversationId,
        senderId: 'user-1',
        content: 'Message to remove',
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created message to have a string id');
    }

    await request(httpServer).delete(`/messages/${createdBody.id}`).expect(204);

    const response = await request(httpServer)
      .get(`/conversations/${conversationId}/messages`)
      .expect(200);

    const body: unknown = response.body;

    expect(body).toEqual([]);
  });


});
