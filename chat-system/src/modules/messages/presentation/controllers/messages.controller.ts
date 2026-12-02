import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';

import { CreateMessageUseCase } from '../../application/use-cases/create-message.use-case';
import { GetMessageByIdUseCase } from '../../application/use-cases/get-message-by-id.use-case';
import { CreateMessageDto } from '../dto/create-message.dto';

@Controller('messages')
export class MessagesController {
  constructor(
    private readonly createMessageUseCase: CreateMessageUseCase,
    private readonly getMessageByIdUseCase: GetMessageByIdUseCase,
  ) {}

  @Post()
  async create(@Body() dto: CreateMessageDto) {
    const message = await this.createMessageUseCase.execute({
      conversationId: dto.conversationId,
      senderId: dto.senderId,
      content: dto.content,
    });

    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      createdAt: message.createdAt,
    };
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    const message = await this.getMessageByIdUseCase.execute(id);

    if (message === null) {
      throw new NotFoundException('Message not found');
    }

    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      createdAt: message.createdAt,
    };
  }
}
