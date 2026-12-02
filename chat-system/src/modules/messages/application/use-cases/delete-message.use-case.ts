import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import type { MessageRepository } from '../../domain/repositories/message.repository';
import { MESSAGE_REPOSITORY } from '../tokens/message-repository.token';

@Injectable()
export class DeleteMessageUseCase {
  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const deleted = await this.messageRepository.deleteById(id);

    if (!deleted) {
      throw new NotFoundException('Message not found');
    }
  }
}
