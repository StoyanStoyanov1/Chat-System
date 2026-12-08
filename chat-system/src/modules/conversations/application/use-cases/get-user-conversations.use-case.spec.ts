import { Conversation } from '../../domain/entities/conversation.entity';
import { InMemoryConversationRepository } from '../../infrastructure/repositories/in-memory-conversation.repository';
import { GetUserConversationsUseCase } from './get-user-conversations.use-case';

describe('GetUserConversationsUseCase', () => {
  let repository: InMemoryConversationRepository;
  let useCase: GetUserConversationsUseCase;

  beforeEach(() => {
    repository = new InMemoryConversationRepository();
    useCase = new GetUserConversationsUseCase(repository);
  });

  function createConversation(id: string, participantIds: string[]): Conversation {
    return Conversation.create({
      id,
      participantIds,
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });
  }

  it('should return all conversations for a user', async () => {
    const firstConversation = createConversation('conversation-1', ['user-1', 'user-2']);

    const secondConversation = createConversation('conversation-2', ['user-1', 'user-3']);

    await repository.save(firstConversation);
    await repository.save(secondConversation);

    const result = await useCase.execute('user-1');

    expect(result).toHaveLength(2);
    expect(result).toContain(firstConversation);
    expect(result).toContain(secondConversation);
  });

  it('should return an empty array when the user has no conversations', async () => {
    const result = await useCase.execute('unknown-user');

    expect(result).toEqual([]);
  });

  it('should exclude conversations where the user is not a participant', async () => {
    const includedConversation = createConversation('conversation-1', ['user-1', 'user-2']);

    const excludedConversation = createConversation('conversation-2', ['user-3', 'user-4']);

    await repository.save(includedConversation);
    await repository.save(excludedConversation);

    const result = await useCase.execute('user-1');

    expect(result).toEqual([includedConversation]);
    expect(result).not.toContain(excludedConversation);
  });
});
