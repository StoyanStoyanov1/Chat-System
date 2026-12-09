import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { GetConversationByIdUseCase } from '../use-cases/get-conversation-by-id.use-case';

@Injectable()
export class ConversationAccessPolicy {
  constructor(private readonly getConversationByIdUseCase: GetConversationByIdUseCase) {}

  async assertParticipant(conversationId: string, userId: string): Promise<void> {
    const conversation = await this.getConversationByIdUseCase.execute(conversationId);

    if (conversation === null) {
      throw new NotFoundException('Conversation not found');
    }

    if (!conversation.participantIds.includes(userId)) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }
  }
}
