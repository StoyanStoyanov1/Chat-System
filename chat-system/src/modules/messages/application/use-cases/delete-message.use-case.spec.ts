import { NotFoundException } from '@nestjs/common';

import { Message } from '../../domain/entities/message.entity';
import { InMemoryMessageRepository } from '../../infrastructure/repositories/in-memory-message.repository';
import { DeleteMessageUseCase } from './delete-message.use-case';

describe('DeleteMessageUseCase', () => {
  let repository: InMemoryMessageRepository;
  let useCase: DeleteMessageUseCase;

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
    useCase = new DeleteMessageUseCase(repository);
  });

  it('should delete an existing message', async () => {
    const message = Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello ChatSystem!',
      createdAt: new Date(),
    });

    await repository.save(message);

    await useCase.execute('message-1');

    const result = await repository.findById('message-1');

    expect(result).toBeNull();
  });

  it('should throw NotFoundException when the message does not exist', async () => {
    await expect(useCase.execute('non-existing-id')).rejects.toThrow(NotFoundException);
  });

  it('should not return a deleted message in conversation results', async () => {
    const message = Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello ChatSystem!',
      createdAt: new Date(),
    });

    await repository.save(message);

    await useCase.execute('message-1');

    const messages = await repository.findByConversationId('conversation-1');

    expect(messages).toEqual([]);
  });
});
