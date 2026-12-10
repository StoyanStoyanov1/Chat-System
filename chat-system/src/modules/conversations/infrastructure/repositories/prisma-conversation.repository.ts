import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../../database/prisma.service';
import { ParticipantNotFoundError } from '../../domain/errors/participant-not-found.error';
import { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';

@Injectable()
export class PrismaConversationRepository implements ConversationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(conversation: Conversation): Promise<void> {
    try {
      await this.prisma.conversation.create({
        data: {
          id: conversation.id,
          createdAt: conversation.createdAt,
          participants: {
            create: conversation.participantIds.map((userId, position) => ({
              userId,
              position,
            })),
          },
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ParticipantNotFoundError();
      }

      throw error;
    }
  }

  async findById(id: string): Promise<Conversation | null> {
    const record = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: {
          orderBy: { position: 'asc' },
        },
      },
    });

    return record === null ? null : this.toDomain(record);
  }

  async findByParticipantId(participantId: string): Promise<Conversation[]> {
    const records = await this.prisma.conversation.findMany({
      where: {
        participants: {
          some: { userId: participantId },
        },
      },
      include: {
        participants: {
          orderBy: { position: 'asc' },
        },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    return records.map((record) => this.toDomain(record));
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.prisma.conversation.deleteMany({ where: { id } });

    return result.count > 0;
  }

  private toDomain(
    record: Prisma.ConversationGetPayload<{
      include: { participants: { orderBy: { position: 'asc' } } };
    }>,
  ): Conversation {
    return Conversation.create({
      id: record.id,
      participantIds: record.participants.map((participant) => participant.userId),
      createdAt: record.createdAt,
    });
  }
}
