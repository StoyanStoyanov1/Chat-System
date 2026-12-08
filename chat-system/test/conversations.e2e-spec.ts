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

describe('ConversationsController (e2e)', () => {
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

  it('POST /conversations - should create a conversation', async () => {
    const response = await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-1', 'user-2'],
      })
      .expect(201);

    const body: unknown = response.body;

    expect(body).toHaveProperty('id');
    expect(body).toHaveProperty('participantIds', ['user-1', 'user-2']);
    expect(body).toHaveProperty('createdAt');
  });

  it('POST /conversations - should reject fewer than two participants', async () => {
    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-1'],
      })
      .expect(400);
  });

  it('POST /conversations - should reject duplicate participants', async () => {
    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-1', 'user-1'],
      })
      .expect(400);
  });

  it('POST /conversations - should reject whitespace participant ids', async () => {
    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-1', '   '],
      })
      .expect(400);
  });

  it('POST /conversations - should reject non-string participant ids', async () => {
    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-1', 123],
      })
      .expect(400);
  });

  it('POST /conversations - should reject missing participantIds', async () => {
    await request(httpServer).post('/conversations').send({}).expect(400);
  });

  it('POST /conversations - should reject unknown fields', async () => {
    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-1', 'user-2'],
        isAdmin: true,
      })
      .expect(400);
  });

  it('GET /conversations/:id - should return an existing conversation', async () => {
    const createResponse = await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-1', 'user-2'],
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created conversation to have a string id');
    }

    const conversationId = createdBody.id;

    const getResponse = await request(httpServer)
      .get(`/conversations/${conversationId}`)
      .expect(200);

    const retrievedBody: unknown = getResponse.body;

    expect(retrievedBody).toHaveProperty('id', conversationId);
    expect(retrievedBody).toHaveProperty('participantIds', ['user-1', 'user-2']);
    expect(retrievedBody).toHaveProperty('createdAt');
  });

  it('GET /conversations/:id - should return 404 for a missing conversation', async () => {
    const response = await request(httpServer).get('/conversations/non-existing-id').expect(404);

    const body: unknown = response.body;

    expect(body).toHaveProperty('statusCode', 404);
    expect(body).toHaveProperty('message', 'Conversation not found');
  });

  it('GET /users/:userId/conversations - should return conversations for a user', async () => {
    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-list-1', 'user-list-2'],
      })
      .expect(201);

    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-list-1', 'user-list-3'],
      })
      .expect(201);

    const response = await request(httpServer).get('/users/user-list-1/conversations').expect(200);

    const body: unknown = response.body;

    if (!Array.isArray(body)) {
      throw new Error('Expected an array of conversations');
    }

    expect(body).toHaveLength(2);
    expect(body[0]).toHaveProperty('participantIds', ['user-list-1', 'user-list-2']);
    expect(body[1]).toHaveProperty('participantIds', ['user-list-1', 'user-list-3']);
  });

  it('GET /users/:userId/conversations - should return an empty array for a user with no conversations', async () => {
    const response = await request(httpServer)
      .get('/users/user-without-conversations/conversations')
      .expect(200);

    const body: unknown = response.body;

    expect(body).toEqual([]);
  });

  it('GET /users/:userId/conversations - should exclude unrelated conversations', async () => {
    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-filter-1', 'user-filter-2'],
      })
      .expect(201);

    await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['user-other-1', 'user-other-2'],
      })
      .expect(201);

    const response = await request(httpServer)
      .get('/users/user-filter-1/conversations')
      .expect(200);

    const body: unknown = response.body;

    if (!Array.isArray(body)) {
      throw new Error('Expected an array of conversations');
    }

    expect(body).toHaveLength(1);
    expect(body[0]).toHaveProperty('participantIds', ['user-filter-1', 'user-filter-2']);
  });

  it('DELETE /conversations/:id - should delete an existing conversation', async () => {
    const createResponse = await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['delete-user-1', 'delete-user-2'],
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created conversation to have a string id');
    }

    const conversationId = createdBody.id;

    const deleteResponse = await request(httpServer)
      .delete(`/conversations/${conversationId}`)
      .expect(204);

    expect(deleteResponse.text).toBe('');

    await request(httpServer).get(`/conversations/${conversationId}`).expect(404);
  });

  it('DELETE /conversations/:id - should return 404 for a missing conversation', async () => {
    const response = await request(httpServer)
      .delete('/conversations/non-existing-delete-id')
      .expect(404);

    const body: unknown = response.body;

    expect(body).toHaveProperty('statusCode', 404);
    expect(body).toHaveProperty('message', 'Conversation not found');
  });

  it('DELETE /conversations/:id - should remove the conversation from user results', async () => {
    const createResponse = await request(httpServer)
      .post('/conversations')
      .send({
        participantIds: ['delete-list-user-1', 'delete-list-user-2'],
      })
      .expect(201);

    const createdBody: unknown = createResponse.body;

    if (
      typeof createdBody !== 'object' ||
      createdBody === null ||
      !('id' in createdBody) ||
      typeof createdBody.id !== 'string'
    ) {
      throw new Error('Expected created conversation to have a string id');
    }

    await request(httpServer).delete(`/conversations/${createdBody.id}`).expect(204);

    const response = await request(httpServer)
      .get('/users/delete-list-user-1/conversations')
      .expect(200);

    const body: unknown = response.body;

    expect(body).toEqual([]);
  });

});
