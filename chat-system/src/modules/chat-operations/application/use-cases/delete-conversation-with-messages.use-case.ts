import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import { DeleteConversationUseCase } from '../../../conversations/application/use-cases/delete-conversation.use-case';
import { GetConversationByIdUseCase } from '../../../conversations/application/use-cases/get-conversation-by-id.use-case';
import { DeleteMessagesByConversationUseCase } from '../../../messages/application/use-cases/delete-messages-by-conversation.use-case';

@Injectable()
export class DeleteConversationWithMessagesUseCase {
  constructor(
    private readonly getConversationByIdUseCase: GetConversationByIdUseCase,

    @Inject(DeleteMessagesByConversationUseCase)
    private readonly deleteMessagesByConversationUseCase: DeleteMessagesByConversationUseCase,

    private readonly deleteConversationUseCase: DeleteConversationUseCase,
  ) {}

  async execute(conversationId: string): Promise<void> {
    const conversation = await this.getConversationByIdUseCase.execute(conversationId);

    if (conversation === null) {
      throw new NotFoundException('Conversation not found');
    }

    await this.deleteMessagesByConversationUseCase.execute(conversationId);

    await this.deleteConversationUseCase.execute(conversationId);
  }
}
