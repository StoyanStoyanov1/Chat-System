import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { CreateMessageUseCase } from '../../application/use-cases/create-message.use-case';
import { DeleteMessageUseCase } from '../../application/use-cases/delete-message.use-case';
import { GetMessageByIdUseCase } from '../../application/use-cases/get-message-by-id.use-case';
import { UpdateMessageUseCase } from '../../application/use-cases/update-message.use-case';
import { CreateMessageDto } from '../dto/create-message.dto';
import { UpdateMessageDto } from '../dto/update-message.dto';

@Controller('messages')
export class MessagesController {
  constructor(
    private readonly createMessageUseCase: CreateMessageUseCase,
    private readonly getMessageByIdUseCase: GetMessageByIdUseCase,
    private readonly updateMessageUseCase: UpdateMessageUseCase,
    private readonly deleteMessageUseCase: DeleteMessageUseCase,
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

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateMessageDto) {
    const message = await this.updateMessageUseCase.execute({
      id,
      content: dto.content,
    });
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      createdAt: message.createdAt,
      editedAt: message.editedAt,
    };
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string): Promise<void> {
    await this.deleteMessageUseCase.execute(id);
  }
}
