import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';

import { CreateConversationUseCase } from '../../application/use-cases/create-conversation.use-case';
import { DeleteConversationUseCase } from '../../application/use-cases/delete-conversation.use-case';
import { GetConversationByIdUseCase } from '../../application/use-cases/get-conversation-by-id.use-case';
import { CreateConversationDto } from '../dto/create-conversation.dto';
import { Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ConversationAccessPolicy } from '../../application/policies/conversation-access.policy';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../../../auth/presentation/guards/jwt-auth.guard';

@Controller('conversations')
export class ConversationsController {
  constructor(
    private readonly createConversationUseCase: CreateConversationUseCase,
    private readonly getConversationByIdUseCase: GetConversationByIdUseCase,
    private readonly deleteConversationUseCase: DeleteConversationUseCase,
    private readonly conversationAccessPolicy: ConversationAccessPolicy,
  ) {}

  @Post()
  async create(@Body() dto: CreateConversationDto) {
    const conversation = await this.createConversationUseCase.execute({
      participantIds: dto.participantIds,
    });

    return {
      id: conversation.id,
      participantIds: conversation.participantIds,
      createdAt: conversation.createdAt,
    };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getById(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    const userId = request.user?.sub;

    if (!userId) {
      throw new UnauthorizedException('Missing authenticated user');
    }

    await this.conversationAccessPolicy.assertParticipant(id, userId);

    const conversation = await this.getConversationByIdUseCase.execute(id);

    if (conversation === null) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }
}
