import { Conversation } from '../../domain/entities/conversation.entity';
import { InMemoryConversationRepository } from '../../infrastructure/repositories/in-memory-conversation.repository';
import { GetConversationByIdUseCase } from './get-conversation-by-id.use-case';

describe('GetConversationByIdUseCase', () => {
  let repository: InMemoryConversationRepository;
  let useCase: GetConversationByIdUseCase;

  beforeEach(() => {
    repository = new InMemoryConversationRepository();
    useCase = new GetConversationByIdUseCase(repository);
  });

  it('should return an existing conversation by id', async () => {
    const conversation = Conversation.create({
      id: 'conversation-1',
      participantIds: ['user-1', 'user-2'],
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    await repository.save(conversation);

    const result = await useCase.execute('conversation-1');

    expect(result).toBe(conversation);
  });

  it('should return null when the conversation does not exist', async () => {
    const result = await useCase.execute('non-existing-id');

    expect(result).toBeNull();
  });

  it('should return the correct conversation when multiple exist', async () => {
    const firstConversation = Conversation.create({
      id: 'conversation-1',
      participantIds: ['user-1', 'user-2'],
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    const secondConversation = Conversation.create({
      id: 'conversation-2',
      participantIds: ['user-3', 'user-4'],
      createdAt: new Date('2026-01-01T11:00:00.000Z'),
    });

    await repository.save(firstConversation);
    await repository.save(secondConversation);

    const result = await useCase.execute('conversation-2');

    expect(result).toBe(secondConversation);
    expect(result).not.toBe(firstConversation);
  });
});
