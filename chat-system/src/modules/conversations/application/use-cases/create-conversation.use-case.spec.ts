import { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';
import { InMemoryConversationRepository } from '../../infrastructure/repositories/in-memory-conversation.repository';
import { CreateConversationUseCase } from './create-conversation.use-case';

describe('CreateConversationUseCase', () => {
  let repository: InMemoryConversationRepository;
  let useCase: CreateConversationUseCase;

  beforeEach(() => {
    repository = new InMemoryConversationRepository();
    useCase = new CreateConversationUseCase(repository);
  });

  it('should create and save a valid conversation', async () => {
    const result = await useCase.execute({
      participantIds: ['user-1', 'user-2'],
    });

    expect(result).toBeInstanceOf(Conversation);
    expect(result.id).toBeTruthy();
    expect(result.participantIds).toEqual(['user-1', 'user-2']);
    expect(result.createdAt).toBeInstanceOf(Date);

    const savedConversation = await repository.findById(result.id);

    expect(savedConversation).toBe(result);
  });

  it('should reject a conversation with fewer than two participants', async () => {
    await expect(
      useCase.execute({
        participantIds: ['user-1'],
      }),
    ).rejects.toThrow('Conversation must have at least two participants');
  });

  it('should reject duplicate participants', async () => {
    await expect(
      useCase.execute({
        participantIds: ['user-1', 'user-1'],
      }),
    ).rejects.toThrow('Conversation participants must be unique');
  });

  it('should propagate repository errors', async () => {
    const repositoryError = new Error('Database connection failed');

    const failingRepository: ConversationRepository = {
      save: () => Promise.reject(repositoryError),
      findById: () => Promise.resolve(null),
      findByParticipantId: () => Promise.resolve([]),
      deleteById: () => Promise.resolve(false),
    };

    const failingUseCase = new CreateConversationUseCase(failingRepository);

    await expect(
      failingUseCase.execute({
        participantIds: ['user-1', 'user-2'],
      }),
    ).rejects.toThrow('Database connection failed');
  });
});
