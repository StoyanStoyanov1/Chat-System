import { Module } from '@nestjs/common';

import { CreateConversationUseCase } from './application/use-cases/create-conversation.use-case';
import { GetConversationByIdUseCase } from './application/use-cases/get-conversation-by-id.use-case';
import { GetUserConversationsUseCase } from './application/use-cases/get-user-conversations.use-case';
import { CONVERSATION_REPOSITORY } from './application/tokens/conversation-repository.token';
import { PrismaConversationRepository } from './infrastructure/repositories/prisma-conversation.repository';
import { ConversationsController } from './presentation/controllers/conversations.controller';
import { UserConversationsController } from './presentation/controllers/user-conversations.controller';
import { DeleteConversationUseCase } from './application/use-cases/delete-conversation.use-case';
import { ConversationAccessPolicy } from './application/policies/conversation-access.policy';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [ConversationsController, UserConversationsController],
  providers: [
    CreateConversationUseCase,
    GetConversationByIdUseCase,
    GetUserConversationsUseCase,
    DeleteConversationUseCase,
    ConversationAccessPolicy,
    {
      provide: CONVERSATION_REPOSITORY,
      useClass: PrismaConversationRepository,
    },
  ],
  exports: [
    CreateConversationUseCase,
    GetConversationByIdUseCase,
    GetUserConversationsUseCase,
    DeleteConversationUseCase,
    ConversationAccessPolicy,
  ],
})
export class ConversationsModule {}
