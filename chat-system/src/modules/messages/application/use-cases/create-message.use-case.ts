import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { Message } from '../../domain/entities/message.entity';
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
  ) {}

  async execute(input: CreateMessageInput): Promise<Message> {
    const message = Message.create({
      id: randomUUID(),
      conversationId: input.conversationId,
      senderId: input.senderId,
      content: input.content,
      createdAt: new Date(),
    });

    await this.messageRepository.save(message);

    return message;
  }
}
