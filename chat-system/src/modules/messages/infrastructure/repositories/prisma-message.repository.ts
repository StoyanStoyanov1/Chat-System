import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../database/prisma.service';
import { Message } from '../../domain/entities/message.entity';
import type {
  MessagePage,
  MessagePageQuery,
  MessageRepository,
} from '../../domain/repositories/message.repository';

@Injectable()
export class PrismaMessageRepository implements MessageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(message: Message): Promise<void> {
    await this.prisma.message.upsert({
      where: { id: message.id },
      create: {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        content: message.content,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt,
        editedAt: message.editedAt,
      },
      update: {
        content: message.content,
        updatedAt: message.updatedAt,
        editedAt: message.editedAt,
      },
    });
  }

  async findById(id: string): Promise<Message | null> {
    const record = await this.prisma.message.findUnique({ where: { id } });

    return record === null ? null : this.toDomain(record);
  }

  async findByConversationId(conversationId: string): Promise<Message[]> {
    const records = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    return records.map((record) => this.toDomain(record));
  }

  async findPageByConversationId(
    conversationId: string,
    query: MessagePageQuery,
  ): Promise<MessagePage> {
    const { before } = query;

    const records = await this.prisma.message.findMany({
      where: {
        conversationId,
        ...(before === null
          ? {}
          : {
              OR: [
                { createdAt: { lt: before.createdAt } },
                { createdAt: before.createdAt, id: { lt: before.id } },
              ],
            }),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });

    return {
      items: records.slice(0, query.limit).map((record) => this.toDomain(record)),
      hasMore: records.length > query.limit,
    };
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.prisma.message.deleteMany({ where: { id } });

    return result.count > 0;
  }

  async deleteByConversationId(conversationId: string): Promise<number> {
    const result = await this.prisma.message.deleteMany({ where: { conversationId } });

    return result.count;
  }

  private toDomain(record: {
    id: string;
    conversationId: string;
    senderId: string;
    content: string;
    createdAt: Date;
    editedAt: Date | null;
  }): Message {
    return Message.create({
      id: record.id,
      conversationId: record.conversationId,
      senderId: record.senderId,
      content: record.content,
      createdAt: record.createdAt,
      editedAt: record.editedAt,
    });
  }
}
