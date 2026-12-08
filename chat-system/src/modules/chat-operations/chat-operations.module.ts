import { Module } from '@nestjs/common';

import { ConversationsModule } from '../conversations/conversations.module';
import { MessagesModule } from '../messages/messages.module';
import { DeleteConversationWithMessagesUseCase } from './application/use-cases/delete-conversation-with-messages.use-case';
import { ChatOperationsController } from './presentation/controllers/chat-operations.controller';

@Module({
  imports: [ConversationsModule, MessagesModule],
  controllers: [ChatOperationsController],
  providers: [DeleteConversationWithMessagesUseCase],
})
export class ChatOperationsModule {}
