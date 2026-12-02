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
});
