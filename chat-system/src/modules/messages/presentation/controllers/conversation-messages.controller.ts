import { Controller, Get, Param } from '@nestjs/common';

import { GetConversationMessagesUseCase } from '../../application/use-cases/get-conversation-messages.use-case';

@Controller('conversations/:conversationId/messages')
export class ConversationMessagesController {
  constructor(private readonly getConversationMessagesUseCase: GetConversationMessagesUseCase) {}

  @Get()
  async findAll(@Param('conversationId') conversationId: string) {
    const messages = await this.getConversationMessagesUseCase.execute(conversationId);

    return messages.map((message) => ({
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      createdAt: message.createdAt,
    }));
  }
}
