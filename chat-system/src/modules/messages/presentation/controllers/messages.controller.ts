import { Body, Controller, Post } from '@nestjs/common';

import { CreateMessageUseCase } from '../../application/use-cases/create-message.use-case';
import { CreateMessageDto } from '../dto/create-message.dto';

@Controller('messages')
export class MessagesController {
  constructor(private readonly createMessageUseCase: CreateMessageUseCase) {}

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
}
