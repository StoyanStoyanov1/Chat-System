import { Conversation } from '../../domain/entities/conversation.entity';
import { InMemoryConversationRepository } from './in-memory-conversation.repository';

describe('InMemoryConversationRepository', () => {
  let repository: InMemoryConversationRepository;

  beforeEach(() => {
    repository = new InMemoryConversationRepository();
  });

  function createConversation(id: string, participantIds: string[]): Conversation {
    return Conversation.create({
      id,
      participantIds,
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });
  }

  it('should save and find a conversation by id', async () => {
    const conversation = createConversation('conversation-1', ['user-1', 'user-2']);

    await repository.save(conversation);

    const result = await repository.findById('conversation-1');

    expect(result).toBe(conversation);
  });

  it('should return null when a conversation does not exist', async () => {
    const result = await repository.findById('non-existing-id');

    expect(result).toBeNull();
  });

  it('should find conversations by participant id', async () => {
    const firstConversation = createConversation('conversation-1', ['user-1', 'user-2']);

    const secondConversation = createConversation('conversation-2', ['user-1', 'user-3']);

    const thirdConversation = createConversation('conversation-3', ['user-2', 'user-3']);

    await repository.save(firstConversation);
    await repository.save(secondConversation);
    await repository.save(thirdConversation);

    const result = await repository.findByParticipantId('user-1');

    expect(result).toHaveLength(2);
    expect(result).toContain(firstConversation);
    expect(result).toContain(secondConversation);
    expect(result).not.toContain(thirdConversation);
  });

  it('should return an empty array when a participant has no conversations', async () => {
    const result = await repository.findByParticipantId('unknown-user');

    expect(result).toEqual([]);
  });

  it('should delete an existing conversation', async () => {
    const conversation = createConversation('conversation-1', ['user-1', 'user-2']);

    await repository.save(conversation);

    const deleted = await repository.deleteById('conversation-1');
    const result = await repository.findById('conversation-1');

    expect(deleted).toBe(true);
    expect(result).toBeNull();
  });

  it('should return false when deleting a missing conversation', async () => {
    const deleted = await repository.deleteById('non-existing-id');

    expect(deleted).toBe(false);
  });

  it('should replace a conversation with the same id', async () => {
    const originalConversation = createConversation('conversation-1', ['user-1', 'user-2']);

    const updatedConversation = createConversation('conversation-1', ['user-1', 'user-3']);

    await repository.save(originalConversation);
    await repository.save(updatedConversation);

    const result = await repository.findById('conversation-1');

    expect(result).toBe(updatedConversation);
    expect(result?.participantIds).toEqual(['user-1', 'user-3']);
  });
});
