import { NotFoundException } from '@nestjs/common';

import { Conversation } from '../../domain/entities/conversation.entity';
import { InMemoryConversationRepository } from '../../infrastructure/repositories/in-memory-conversation.repository';
import { DeleteConversationUseCase } from './delete-conversation.use-case';

describe('DeleteConversationUseCase', () => {
  let repository: InMemoryConversationRepository;
  let useCase: DeleteConversationUseCase;

  beforeEach(() => {
    repository = new InMemoryConversationRepository();
    useCase = new DeleteConversationUseCase(repository);
  });

  it('should delete an existing conversation', async () => {
    const conversation = Conversation.create({
      id: 'conversation-1',
      participantIds: ['user-1', 'user-2'],
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    await repository.save(conversation);

    await useCase.execute('conversation-1');

    const result = await repository.findById('conversation-1');

    expect(result).toBeNull();
  });

  it('should throw NotFoundException when the conversation does not exist', async () => {
    await expect(useCase.execute('non-existing-id')).rejects.toThrow(NotFoundException);
  });

  it('should remove the deleted conversation from participant results', async () => {
    const firstConversation = Conversation.create({
      id: 'conversation-1',
      participantIds: ['user-1', 'user-2'],
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    const secondConversation = Conversation.create({
      id: 'conversation-2',
      participantIds: ['user-1', 'user-3'],
      createdAt: new Date('2026-01-01T11:00:00.000Z'),
    });

    await repository.save(firstConversation);
    await repository.save(secondConversation);

    await useCase.execute('conversation-1');

    const conversations = await repository.findByParticipantId('user-1');

    expect(conversations).toEqual([secondConversation]);
  });
});
