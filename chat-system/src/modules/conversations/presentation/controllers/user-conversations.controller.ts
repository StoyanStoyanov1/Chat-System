import { Controller, Get, Param } from '@nestjs/common';

import { GetUserConversationsUseCase } from '../../application/use-cases/get-user-conversations.use-case';

@Controller('users/:userId/conversations')
export class UserConversationsController {
  constructor(private readonly getUserConversationsUseCase: GetUserConversationsUseCase) {}

  @Get()
  async findAll(@Param('userId') userId: string) {
    const conversations = await this.getUserConversationsUseCase.execute(userId);

    return conversations.map((conversation) => ({
      id: conversation.id,
      participantIds: conversation.participantIds,
      createdAt: conversation.createdAt,
    }));
  }
}
