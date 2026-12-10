import { Message } from '../../domain/entities/message.entity';
import { InMemoryMessageRepository } from './in-memory-message.repository';

describe('InMemoryMessageRepository', () => {
  let repository: InMemoryMessageRepository;

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
  });

  const createMessage = (
    id: string,
    conversationId = 'conversation-1',
    content = 'Hello',
  ): Message => {
    return Message.create({
      id,
      conversationId,
      senderId: 'user-1',
      content,
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });
  };

  it('should save and find a message by id', async () => {
    const message = createMessage('message-1');

    await repository.save(message);

    const foundMessage = await repository.findById('message-1');

    expect(foundMessage).toBe(message);
  });

  it('should return null for a non-existent message', async () => {
    const foundMessage = await repository.findById('unknown-id');

    expect(foundMessage).toBeNull();
  });

  it('should find messages by conversation id', async () => {
    const message1 = createMessage('message-1', 'conversation-1');
    const message2 = createMessage('message-2', 'conversation-2');
    const message3 = createMessage('message-3', 'conversation-1');

    await repository.save(message1);
    await repository.save(message2);
    await repository.save(message3);

    const messages = await repository.findByConversationId('conversation-1');

    expect(messages).toHaveLength(2);
    expect(messages).toEqual([message1, message3]);
  });

  it('should return an empty array when conversation has no messages', async () => {
    const message = createMessage('message-1', 'conversation-1');

    await repository.save(message);

    const messages = await repository.findByConversationId('conversation-2');

    expect(messages).toEqual([]);
  });

  it('should replace a message with an existing id', async () => {
    const originalMessage = createMessage('message-1', 'conversation-1', 'Original content');

    const replacementMessage = createMessage('message-1', 'conversation-1', 'Replacement content');

    await repository.save(originalMessage);
    await repository.save(replacementMessage);

    const foundMessage = await repository.findById('message-1');

    expect(foundMessage).toBe(replacementMessage);
    expect(foundMessage?.content).toBe('Replacement content');
  });

  it('should store messages with different ids independently', async () => {
    const message1 = createMessage('message-1');
    const message2 = createMessage('message-2');

    await repository.save(message1);
    await repository.save(message2);

    expect(await repository.findById('message-1')).toBe(message1);
    expect(await repository.findById('message-2')).toBe(message2);
  });

  describe('findPageByConversationId', () => {
    const createAt = (id: string, isoDate: string): Message =>
      Message.create({
        id,
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello',
        createdAt: new Date(isoDate),
      });

    it('should return messages newest first and mark that more exist', async () => {
      await repository.save(createAt('message-1', '2026-01-01T10:00:00.000Z'));
      await repository.save(createAt('message-2', '2026-01-01T10:00:01.000Z'));
      await repository.save(createAt('message-3', '2026-01-01T10:00:02.000Z'));

      const page = await repository.findPageByConversationId('conversation-1', {
        limit: 2,
        before: null,
      });

      expect(page.items.map((message) => message.id)).toEqual(['message-3', 'message-2']);
      expect(page.hasMore).toBe(true);
    });

    it('should return only messages older than the cursor', async () => {
      await repository.save(createAt('message-1', '2026-01-01T10:00:00.000Z'));
      await repository.save(createAt('message-2', '2026-01-01T10:00:01.000Z'));
      await repository.save(createAt('message-3', '2026-01-01T10:00:02.000Z'));

      const page = await repository.findPageByConversationId('conversation-1', {
        limit: 10,
        before: { createdAt: new Date('2026-01-01T10:00:01.000Z'), id: 'message-2' },
      });

      expect(page.items.map((message) => message.id)).toEqual(['message-1']);
      expect(page.hasMore).toBe(false);
    });

    it('should break ties on the same timestamp by id', async () => {
      await repository.save(createAt('message-a', '2026-01-01T10:00:00.000Z'));
      await repository.save(createAt('message-b', '2026-01-01T10:00:00.000Z'));

      const page = await repository.findPageByConversationId('conversation-1', {
        limit: 10,
        before: { createdAt: new Date('2026-01-01T10:00:00.000Z'), id: 'message-b' },
      });

      expect(page.items.map((message) => message.id)).toEqual(['message-a']);
    });
  });
});
