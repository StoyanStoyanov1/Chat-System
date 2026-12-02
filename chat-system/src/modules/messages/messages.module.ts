import { Module } from '@nestjs/common';

import { MESSAGE_REPOSITORY } from './application/tokens/message-repository.token';

import { CreateMessageUseCase } from './application/use-cases/create-message.use-case';
import { GetMessageByIdUseCase } from './application/use-cases/get-message-by-id.use-case';
import { InMemoryMessageRepository } from './infrastructure/repositories/in-memory-message.repository';
import { GetConversationMessagesUseCase } from './application/use-cases/get-conversation-messages.use-case';
import { UpdateMessageUseCase } from './application/use-cases/update-message.use-case';
import { DeleteMessageUseCase } from './application/use-cases/delete-message.use-case';

import { MessagesController } from './presentation/controllers/messages.controller';
import { ConversationMessagesController } from './presentation/controllers/conversation-messages.controller';

@Module({
  controllers: [
    MessagesController,
    ConversationMessagesController,
  ],
  providers: [
    CreateMessageUseCase,
    GetMessageByIdUseCase,
    GetConversationMessagesUseCase,
    UpdateMessageUseCase,
    DeleteMessageUseCase,
    {
      provide: MESSAGE_REPOSITORY,
      useClass: InMemoryMessageRepository,
    },
  ],
  exports: [CreateMessageUseCase, GetMessageByIdUseCase],
})
export class MessagesModule {}
