import { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';
import { InMemoryConversationRepository } from '../../infrastructure/repositories/in-memory-conversation.repository';
import { InMemoryEventPublisher } from '../../../../shared/infrastructure/events/in-memory-event-publisher';
import { ConversationCreatedEvent } from '../../domain/events/conversation-created.event';
import { CreateConversationUseCase } from './create-conversation.use-case';

describe('CreateConversationUseCase', () => {
  let repository: InMemoryConversationRepository;
  let publisher: InMemoryEventPublisher;
  let useCase: CreateConversationUseCase;

  beforeEach(() => {
    repository = new InMemoryConversationRepository();
    publisher = new InMemoryEventPublisher();
    useCase = new CreateConversationUseCase(repository, publisher);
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

    const failingUseCase = new CreateConversationUseCase(failingRepository, publisher);

    await expect(
      failingUseCase.execute({
        participantIds: ['user-1', 'user-2'],
      }),
    ).rejects.toThrow('Database connection failed');

    expect(publisher.published).toEqual([]);
  });

  it('should publish a ConversationCreatedEvent after saving', async () => {
    const result = await useCase.execute({
      participantIds: ['user-1', 'user-2'],
    });

    expect(publisher.published).toHaveLength(1);
    expect(publisher.published[0]).toBeInstanceOf(ConversationCreatedEvent);
    expect(publisher.published[0]).toMatchObject({
      name: 'conversation.created',
      conversationId: result.id,
      participantIds: ['user-1', 'user-2'],
    });
  });

  it('should not publish an event when validation fails', async () => {
    await expect(useCase.execute({ participantIds: ['user-1'] })).rejects.toThrow();

    expect(publisher.published).toEqual([]);
  });
});
