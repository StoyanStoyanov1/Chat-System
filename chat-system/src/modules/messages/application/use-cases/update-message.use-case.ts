import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import type { Message } from '../../domain/entities/message.entity';
import type { MessageRepository } from '../../domain/repositories/message.repository';
import { MESSAGE_REPOSITORY } from '../tokens/message-repository.token';

export interface UpdateMessageInput {
  readonly id: string;
  readonly content: string;
}

@Injectable()
export class UpdateMessageUseCase {
  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
  ) {}

  async execute(input: UpdateMessageInput): Promise<Message> {
    const message = await this.messageRepository.findById(input.id);

    if (message === null) {
      throw new NotFoundException('Message not found');
    }

    message.edit(input.content, new Date());

    await this.messageRepository.save(message);

    return message;
  }
}
