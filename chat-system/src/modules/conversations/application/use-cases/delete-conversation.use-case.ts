import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import type { ConversationRepository } from '../../domain/repositories/conversation.repository';
import { CONVERSATION_REPOSITORY } from '../tokens/conversation-repository.token';

@Injectable()
export class DeleteConversationUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const deleted = await this.conversationRepository.deleteById(id);

    if (!deleted) {
      throw new NotFoundException('Conversation not found');
    }
  }
}
