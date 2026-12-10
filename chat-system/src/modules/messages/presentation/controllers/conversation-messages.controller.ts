import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { GetConversationMessagesUseCase } from '../../application/use-cases/get-conversation-messages.use-case';
import { GetMessagesQueryDto } from '../dto/get-messages-query.dto';
import { ConversationParticipantGuard } from '../guards/conversation-participant.guard';

@Controller('conversations')
export class ConversationMessagesController {
  constructor(private readonly getConversationMessagesUseCase: GetConversationMessagesUseCase) {}

  @Get(':conversationId/messages')
  @UseGuards(JwtAuthGuard, ConversationParticipantGuard)
  async findByConversation(
    @Param('conversationId') conversationId: string,
    @Query() query: GetMessagesQueryDto,
  ) {
    const page = await this.getConversationMessagesUseCase.execute(conversationId, query);

    return {
      items: page.items.map((message) => ({
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        content: message.content,
        createdAt: message.createdAt,
        editedAt: message.editedAt,
      })),
      nextCursor: page.nextCursor,
    };
  }
}
