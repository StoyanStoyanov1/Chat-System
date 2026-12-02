import { NotFoundException } from '@nestjs/common';

import { Message } from '../../domain/entities/message.entity';
import { InMemoryMessageRepository } from '../../infrastructure/repositories/in-memory-message.repository';
import { UpdateMessageUseCase } from './update-message.use-case';

describe('UpdateMessageUseCase', () => {
  let repository: InMemoryMessageRepository;
  let useCase: UpdateMessageUseCase;

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
    useCase = new UpdateMessageUseCase(repository);
  });

  it('should update the content of an existing message', async () => {
    const message = Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Original content',
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    await repository.save(message);

    const result = await useCase.execute({
      id: 'message-1',
      content: 'Updated content',
    });

    expect(result.id).toBe('message-1');
    expect(result.content).toBe('Updated content');

    const savedMessage = await repository.findById('message-1');

    expect(savedMessage).not.toBeNull();
    expect(savedMessage?.content).toBe('Updated content');
  });

  it('should throw NotFoundException when the message does not exist', async () => {
    await expect(
      useCase.execute({
        id: 'non-existing-id',
        content: 'Updated content',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should reject invalid message content', async () => {
    const message = Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Original content',
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    await repository.save(message);

    await expect(
      useCase.execute({
        id: 'message-1',
        content: '   ',
      }),
    ).rejects.toThrow();

    const savedMessage = await repository.findById('message-1');

    expect(savedMessage?.content).toBe('Original content');
  });
});
