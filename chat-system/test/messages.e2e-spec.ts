import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';

describe('MessagesController (e2e)', () => {
  let app: INestApplication;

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
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /messages - should create a message', async () => {
    const response = await request(app.getHttpServer())
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello ChatSystem!',
      })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello ChatSystem!',
      createdAt: expect.any(String),
    });
  });

  it('POST /messages - should reject whitespace content', async () => {
    await request(app.getHttpServer())
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: '   ',
      })
      .expect(400);
  });

  it('POST /messages - should reject invalid content type', async () => {
    await request(app.getHttpServer())
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 123,
      })
      .expect(400);
  });

  it('POST /messages - should reject missing conversationId', async () => {
    await request(app.getHttpServer())
      .post('/messages')
      .send({
        senderId: 'user-1',
        content: 'Hello!',
      })
      .expect(400);
  });

  it('POST /messages - should reject unknown fields', async () => {
    await request(app.getHttpServer())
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
    await request(app.getHttpServer())
      .post('/messages')
      .send({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'a'.repeat(2001),
      })
      .expect(400);
  });
});
