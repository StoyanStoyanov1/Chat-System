import type { Server } from 'node:http';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

interface PageBody {
  items: { id: string }[];
  nextCursor: string | null;
}

function toPageBody(body: unknown): PageBody {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('items' in body) ||
    !Array.isArray(body.items) ||
    !('nextCursor' in body)
  ) {
    throw new Error('Expected a page body with items and nextCursor');
  }

  return body as PageBody;
}

describe('Message pagination (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let jwtService: JwtService;
  let prisma: PrismaService;
  let firstUserId: string;
  let secondUserId: string;

  const baseTime = new Date('2026-01-01T10:00:00.000Z').getTime();

  const messageId = (index: number): string =>
    `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;

  const accessToken = (userId: string): string => jwtService.sign({ sub: userId });

  async function createConversationWithMessages(
    messages: { index: number; offsetSeconds: number }[],
  ): Promise<string> {
    const response = await request(httpServer)
      .post('/conversations')
      .send({ participantIds: [firstUserId, secondUserId] })
      .expect(201);

    const conversationId = (response.body as { id: string }).id;

    await prisma.message.createMany({
      data: messages.map(({ index, offsetSeconds }) => {
        const createdAt = new Date(baseTime + offsetSeconds * 1000);

        return {
          id: messageId(index),
          conversationId,
          senderId: firstUserId,
          content: `Message ${index}`,
          createdAt,
          updatedAt: createdAt,
        };
      }),
    });

    return conversationId;
  }

  function getPage(conversationId: string, query: Record<string, string | number> = {}) {
    return request(httpServer)
      .get(`/conversations/${conversationId}/messages`)
      .query(query)
      .set('Authorization', `Bearer ${accessToken(firstUserId)}`);
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
      }),
    );

    await app.init();

    httpServer = app.getHttpServer() as Server;
    jwtService = app.get(JwtService);
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(app);

    firstUserId = (await createTestUser(app)).id;
    secondUserId = (await createTestUser(app)).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('should return the newest messages first with a next cursor', async () => {
    const conversationId = await createConversationWithMessages([
      { index: 1, offsetSeconds: 0 },
      { index: 2, offsetSeconds: 1 },
      { index: 3, offsetSeconds: 2 },
    ]);

    const response = await getPage(conversationId, { limit: 2 }).expect(200);
    const page = toPageBody(response.body);

    expect(page.items.map((item) => item.id)).toEqual([messageId(3), messageId(2)]);
    expect(page.nextCursor).not.toBeNull();
  });

  it('should walk every page without gaps or duplicates, including equal timestamps', async () => {
    const conversationId = await createConversationWithMessages([
      { index: 1, offsetSeconds: 0 },
      { index: 2, offsetSeconds: 1 },
      { index: 3, offsetSeconds: 2 },
      { index: 4, offsetSeconds: 2 },
      { index: 5, offsetSeconds: 3 },
    ]);

    const collected: string[] = [];
    let before: string | undefined;

    for (let guard = 0; guard < 10; guard += 1) {
      const query: Record<string, string | number> = { limit: 2 };

      if (before !== undefined) {
        query.before = before;
      }

      const response = await getPage(conversationId, query).expect(200);
      const page = toPageBody(response.body);

      collected.push(...page.items.map((item) => item.id));

      if (page.nextCursor === null) {
        break;
      }

      before = page.nextCursor;
    }

    expect(collected).toEqual([
      messageId(5),
      messageId(4),
      messageId(3),
      messageId(2),
      messageId(1),
    ]);
  });

  it('should return no next cursor when everything fits in one page', async () => {
    const conversationId = await createConversationWithMessages([
      { index: 1, offsetSeconds: 0 },
      { index: 2, offsetSeconds: 1 },
    ]);

    const response = await getPage(conversationId).expect(200);
    const page = toPageBody(response.body);

    expect(page.items).toHaveLength(2);
    expect(page.nextCursor).toBeNull();
  });

  it.each([['0'], ['101'], ['abc'], ['1.5']])('should reject limit %s with 400', async (limit) => {
    const conversationId = await createConversationWithMessages([{ index: 1, offsetSeconds: 0 }]);

    await getPage(conversationId, { limit }).expect(400);
  });

  it('should reject an invalid cursor with 400', async () => {
    const conversationId = await createConversationWithMessages([{ index: 1, offsetSeconds: 0 }]);

    const response = await getPage(conversationId, { before: 'not-a-cursor' }).expect(400);

    expect(response.body).toHaveProperty('error', 'InvalidCursorError');
  });
});
