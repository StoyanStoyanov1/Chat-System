import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';

import { CreateConversationUseCase } from '../../application/use-cases/create-conversation.use-case';
import { DeleteConversationUseCase } from '../../application/use-cases/delete-conversation.use-case';
import { GetConversationByIdUseCase } from '../../application/use-cases/get-conversation-by-id.use-case';
import { CreateConversationDto } from '../dto/create-conversation.dto';

@Controller('conversations')
export class ConversationsController {
  constructor(
    private readonly createConversationUseCase: CreateConversationUseCase,
    private readonly getConversationByIdUseCase: GetConversationByIdUseCase,
    private readonly deleteConversationUseCase: DeleteConversationUseCase,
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
  async findById(@Param('id') id: string) {
    const conversation = await this.getConversationByIdUseCase.execute(id);

    if (conversation === null) {
      throw new NotFoundException('Conversation not found');
    }

    return {
      id: conversation.id,
      participantIds: conversation.participantIds,
      createdAt: conversation.createdAt,
    };
  }

}
