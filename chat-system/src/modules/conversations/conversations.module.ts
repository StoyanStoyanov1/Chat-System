import { Module } from '@nestjs/common';

import { CreateConversationUseCase } from './application/use-cases/create-conversation.use-case';
import { GetConversationByIdUseCase } from './application/use-cases/get-conversation-by-id.use-case';
import { GetUserConversationsUseCase } from './application/use-cases/get-user-conversations.use-case';
import { CONVERSATION_REPOSITORY } from './application/tokens/conversation-repository.token';
import { InMemoryConversationRepository } from './infrastructure/repositories/in-memory-conversation.repository';
import { ConversationsController } from './presentation/controllers/conversations.controller';
import { UserConversationsController } from './presentation/controllers/user-conversations.controller';
import { DeleteConversationUseCase } from './application/use-cases/delete-conversation.use-case';

@Module({
  controllers: [ConversationsController, UserConversationsController],
  providers: [
    CreateConversationUseCase,
    GetConversationByIdUseCase,
    GetUserConversationsUseCase,
    DeleteConversationUseCase,
    {
      provide: CONVERSATION_REPOSITORY,
      useClass: InMemoryConversationRepository,
    },
  ],
  exports: [CreateConversationUseCase, GetConversationByIdUseCase, DeleteConversationUseCase],
})
export class ConversationsModule {}
