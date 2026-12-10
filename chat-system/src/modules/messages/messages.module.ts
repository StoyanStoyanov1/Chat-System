import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ConversationsModule } from '../conversations/conversations.module';

import { CreateMessageUseCase } from './application/use-cases/create-message.use-case';
import { DeleteMessageUseCase } from './application/use-cases/delete-message.use-case';
import { DeleteMessagesByConversationUseCase } from './application/use-cases/delete-messages-by-conversation.use-case';
import { GetConversationMessagesUseCase } from './application/use-cases/get-conversation-messages.use-case';
import { GetMessageByIdUseCase } from './application/use-cases/get-message-by-id.use-case';
import { UpdateMessageUseCase } from './application/use-cases/update-message.use-case';
import { MESSAGE_REPOSITORY } from './application/tokens/message-repository.token';

import { PrismaMessageRepository } from './infrastructure/repositories/prisma-message.repository';

import { ConversationMessagesController } from './presentation/controllers/conversation-messages.controller';
import { MessagesController } from './presentation/controllers/messages.controller';
import { ConversationParticipantGuard } from './presentation/guards/conversation-participant.guard';

@Module({
  imports: [ConversationsModule, AuthModule],
  controllers: [MessagesController, ConversationMessagesController],
  providers: [
    CreateMessageUseCase,
    GetMessageByIdUseCase,
    GetConversationMessagesUseCase,
    UpdateMessageUseCase,
    DeleteMessageUseCase,
    DeleteMessagesByConversationUseCase,
    ConversationParticipantGuard,
    {
      provide: MESSAGE_REPOSITORY,
      useClass: PrismaMessageRepository,
    },
  ],
  exports: [CreateMessageUseCase, DeleteMessagesByConversationUseCase],
})
export class MessagesModule {}
