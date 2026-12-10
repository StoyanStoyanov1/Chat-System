import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../../src/database/prisma.service';

export async function resetDatabase(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);

  const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;

  if (!name.endsWith('_test')) {
    throw new Error(`Refusing to reset database "${name}": its name must end with "_test"`);
  }

  await prisma.$executeRaw`TRUNCATE TABLE "RefreshToken", "Message", "ConversationParticipant", "Conversation", "User" CASCADE`;
}
