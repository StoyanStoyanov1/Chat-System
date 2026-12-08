import { Inject, Injectable } from '@nestjs/common';

import type { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';
import { CONVERSATION_REPOSITORY } from '../tokens/conversation-repository.token';

@Injectable()
export class GetConversationByIdUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
  ) {}

  execute(id: string): Promise<Conversation | null> {
    return this.conversationRepository.findById(id);
  }
}
