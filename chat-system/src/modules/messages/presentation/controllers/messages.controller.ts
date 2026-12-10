import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ThrottlerGuard } from '@nestjs/throttler';

import { ThrottlePolicy } from '../../../../shared/presentation/throttling/throttle-policy';
import { ConversationAccessPolicy } from '../../../conversations/application/policies/conversation-access.policy';
import { CurrentUserId } from '../../../auth/presentation/decorators/current-user-id.decorator';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CreateMessageUseCase } from '../../application/use-cases/create-message.use-case';
import { DeleteMessageUseCase } from '../../application/use-cases/delete-message.use-case';
import { GetMessageByIdUseCase } from '../../application/use-cases/get-message-by-id.use-case';
import { UpdateMessageUseCase } from '../../application/use-cases/update-message.use-case';
import { CreateMessageDto } from '../dto/create-message.dto';
import { UpdateMessageDto } from '../dto/update-message.dto';

@Controller('messages')
@UseGuards(JwtAuthGuard, ThrottlerGuard)
export class MessagesController {
  constructor(
    private readonly createMessageUseCase: CreateMessageUseCase,
    private readonly getMessageByIdUseCase: GetMessageByIdUseCase,
    private readonly updateMessageUseCase: UpdateMessageUseCase,
    private readonly deleteMessageUseCase: DeleteMessageUseCase,
    private readonly conversationAccessPolicy: ConversationAccessPolicy,
  ) {}

  @Post()
  @ThrottlePolicy('messages')
  async create(@Body() dto: CreateMessageDto, @CurrentUserId() senderId: string) {
    const message = await this.createMessageUseCase.execute({
      conversationId: dto.conversationId,
      senderId,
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
  async findById(@Param('id') id: string, @CurrentUserId() userId: string) {
    const message = await this.getMessageByIdUseCase.execute(id);

    if (message === null) {
      throw new NotFoundException('Message not found');
    }

    await this.conversationAccessPolicy.assertParticipant(message.conversationId, userId);

    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      createdAt: message.createdAt,
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateMessageDto,
    @CurrentUserId() userId: string,
  ) {
    const existingMessage = await this.getMessageByIdUseCase.execute(id);

    if (existingMessage === null) {
      throw new NotFoundException('Message not found');
    }

    await this.conversationAccessPolicy.assertParticipant(existingMessage.conversationId, userId);

    if (existingMessage.senderId !== userId) {
      throw new ForbiddenException('Only the message author can edit it');
    }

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
  async remove(@Param('id') id: string, @CurrentUserId() userId: string): Promise<void> {
    const message = await this.getMessageByIdUseCase.execute(id);

    if (message === null) {
      throw new NotFoundException('Message not found');
    }

    await this.conversationAccessPolicy.assertParticipant(message.conversationId, userId);

    if (message.senderId !== userId) {
      throw new ForbiddenException('Only the message author can delete it');
    }

    await this.deleteMessageUseCase.execute(id);
  }
}
