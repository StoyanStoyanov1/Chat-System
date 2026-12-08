import { Inject, Injectable } from '@nestjs/common';

import type { MessageRepository } from '../../domain/repositories/message.repository';
import { MESSAGE_REPOSITORY } from '../tokens/message-repository.token';

@Injectable()
export class DeleteMessagesByConversationUseCase {
  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
  ) {}

  execute(conversationId: string): Promise<number> {
    return this.messageRepository.deleteByConversationId(conversationId);
  }
}
