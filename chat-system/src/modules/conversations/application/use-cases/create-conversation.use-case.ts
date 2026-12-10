import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { EVENT_PUBLISHER } from '../../../../shared/application/tokens/event-publisher.token';
import type { EventPublisher } from '../../../../shared/application/event-publisher';
import { Conversation } from '../../domain/entities/conversation.entity';
import { ConversationCreatedEvent } from '../../domain/events/conversation-created.event';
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
    @Inject(EVENT_PUBLISHER)
    private readonly eventPublisher: EventPublisher,
  ) {}

  async execute(input: CreateConversationInput): Promise<Conversation> {
    const conversation = Conversation.create({
      id: randomUUID(),
      participantIds: input.participantIds,
      createdAt: new Date(),
    });

    await this.conversationRepository.save(conversation);

    this.eventPublisher.publish(
      new ConversationCreatedEvent(conversation.id, conversation.participantIds),
    );

    return conversation;
  }
}
