import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../../src/database/prisma.service';

export interface TestUser {
  id: string;
  username: string;
  email: string;
}

export async function createTestUser(
  app: INestApplication,
  overrides: Partial<TestUser> = {},
): Promise<TestUser> {
  const prisma = app.get(PrismaService);
  const suffix = randomUUID().slice(0, 8);
  const now = new Date();

  const user = await prisma.user.create({
    data: {
      id: overrides.id ?? randomUUID(),
      username: overrides.username ?? `user_${suffix}`,
      email: overrides.email ?? `user_${suffix}@example.com`,
      passwordHash: 'not-a-real-hash',
      createdAt: now,
      updatedAt: now,
    },
  });

  return { id: user.id, username: user.username, email: user.email };
}
