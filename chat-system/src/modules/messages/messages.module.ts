import { Module } from '@nestjs/common';

import { MESSAGE_REPOSITORY } from './application/tokens/message-repository.token';
import { CreateMessageUseCase } from './application/use-cases/create-message.use-case';
import { GetMessageByIdUseCase } from './application/use-cases/get-message-by-id.use-case';
import { InMemoryMessageRepository } from './infrastructure/repositories/in-memory-message.repository';
import { MessagesController } from './presentation/controllers/messages.controller';

@Module({
  controllers: [MessagesController],
  providers: [
    CreateMessageUseCase,
    GetMessageByIdUseCase,
    {
      provide: MESSAGE_REPOSITORY,
      useClass: InMemoryMessageRepository,
    },
  ],
  exports: [CreateMessageUseCase, GetMessageByIdUseCase],
})
export class MessagesModule {}
