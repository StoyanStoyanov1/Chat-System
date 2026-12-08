import { Inject, Injectable } from '@nestjs/common';

import type { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';
import { CONVERSATION_REPOSITORY } from '../tokens/conversation-repository.token';

@Injectable()
export class GetUserConversationsUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
  ) {}

  execute(userId: string): Promise<Conversation[]> {
    return this.conversationRepository.findByParticipantId(userId);
  }
}
