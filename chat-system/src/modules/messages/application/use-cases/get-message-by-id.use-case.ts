import { Inject, Injectable } from '@nestjs/common';

import type { Message } from '../../domain/entities/message.entity';
import type { MessageRepository } from '../../domain/repositories/message.repository';
import { MESSAGE_REPOSITORY } from '../tokens/message-repository.token';

@Injectable()
export class GetMessageByIdUseCase {
  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
  ) {}

  execute(id: string): Promise<Message | null> {
    return this.messageRepository.findById(id);
  }
}
