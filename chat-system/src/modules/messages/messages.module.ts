import { Module } from '@nestjs/common';

import { MESSAGE_REPOSITORY } from './application/tokens/message-repository.token';
import { CreateMessageUseCase } from './application/use-cases/create-message.use-case';
import { InMemoryMessageRepository } from './infrastructure/repositories/in-memory-message.repository';
import { MessagesController } from './presentation/controllers/messages.controller';

@Module({
  controllers: [MessagesController],
  providers: [
    CreateMessageUseCase,
    {
      provide: MESSAGE_REPOSITORY,
      useClass: InMemoryMessageRepository,
    },
  ],
})
export class MessagesModule {}
