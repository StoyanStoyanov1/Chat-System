import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';
import { CONVERSATION_REPOSITORY } from '../tokens/conversation-repository.token';

export interface CreateConversationInput {
  readonly participantIds: string[];
}

@Injectable()
export class CreateConversationUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
  ) {}

  async execute(input: CreateConversationInput): Promise<Conversation> {
    const conversation = Conversation.create({
      id: randomUUID(),
      participantIds: input.participantIds,
      createdAt: new Date(),
    });

    await this.conversationRepository.save(conversation);

    return conversation;
  }
}
