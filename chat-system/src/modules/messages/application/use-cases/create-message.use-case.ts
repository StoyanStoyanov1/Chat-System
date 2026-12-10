import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { EVENT_PUBLISHER } from '../../../../shared/application/tokens/event-publisher.token';
import type { EventPublisher } from '../../../../shared/application/event-publisher';
import { GetConversationByIdUseCase } from '../../../conversations/application/use-cases/get-conversation-by-id.use-case';
import { Message } from '../../domain/entities/message.entity';
import { MessageCreatedEvent } from '../../domain/events/message-created.event';
import type { MessageRepository } from '../../domain/repositories/message.repository';
import { MESSAGE_REPOSITORY } from '../tokens/message-repository.token';

export interface CreateMessageInput {
  readonly conversationId: string;
  readonly senderId: string;
  readonly content: string;
}

@Injectable()
export class CreateMessageUseCase {
  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
    private readonly getConversationByIdUseCase: GetConversationByIdUseCase,
    @Inject(EVENT_PUBLISHER)
    private readonly eventPublisher: EventPublisher,
  ) {}

  async execute(input: CreateMessageInput): Promise<Message> {
    const conversation = await this.getConversationByIdUseCase.execute(input.conversationId);

    if (conversation === null) {
      throw new NotFoundException('Conversation not found');
    }

    if (!conversation.participantIds.includes(input.senderId)) {
      throw new ForbiddenException('Sender is not a participant in this conversation');
    }

    const message = Message.create({
      id: randomUUID(),
      conversationId: input.conversationId,
      senderId: input.senderId,
      content: input.content,
      createdAt: new Date(),
    });

    await this.messageRepository.save(message);

    this.eventPublisher.publish(new MessageCreatedEvent(message));

    return message;
  }
}
