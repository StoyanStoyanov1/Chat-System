import { Message } from '../../domain/entities/message.entity';
import { InvalidCursorError } from '../../domain/errors/invalid-cursor.error';
import { InMemoryMessageRepository } from '../../infrastructure/repositories/in-memory-message.repository';
import {
  DEFAULT_MESSAGES_PAGE_SIZE,
  GetConversationMessagesUseCase,
} from './get-conversation-messages.use-case';

describe('GetConversationMessagesUseCase', () => {
  let repository: InMemoryMessageRepository;
  let useCase: GetConversationMessagesUseCase;

  const baseTime = new Date('2026-01-01T10:00:00.000Z').getTime();

  const createMessage = (id: string, offsetSeconds: number, conversationId = 'conversation-1') =>
    Message.create({
      id,
      conversationId,
      senderId: 'user-1',
      content: `Content ${id}`,
      createdAt: new Date(baseTime + offsetSeconds * 1000),
    });

  const ids = (messages: Message[]): string[] => messages.map((message) => message.id);

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
    useCase = new GetConversationMessagesUseCase(repository);
  });

  it('should return an empty page when the conversation has no messages', async () => {
    const result = await useCase.execute('conversation-1');

    expect(result).toEqual({ items: [], nextCursor: null });
  });

  it('should return messages newest first', async () => {
    await repository.save(createMessage('message-1', 0));
    await repository.save(createMessage('message-2', 1));
    await repository.save(createMessage('message-3', 2));

    const result = await useCase.execute('conversation-1');

    expect(ids(result.items)).toEqual(['message-3', 'message-2', 'message-1']);
    expect(result.nextCursor).toBeNull();
  });

  it('should not return messages from other conversations', async () => {
    await repository.save(createMessage('message-1', 0));
    await repository.save(createMessage('message-2', 1, 'conversation-2'));

    const result = await useCase.execute('conversation-1');

    expect(ids(result.items)).toEqual(['message-1']);
  });

  it('should return a next cursor when more messages exist', async () => {
    await repository.save(createMessage('message-1', 0));
    await repository.save(createMessage('message-2', 1));
    await repository.save(createMessage('message-3', 2));

    const result = await useCase.execute('conversation-1', { limit: 2 });

    expect(ids(result.items)).toEqual(['message-3', 'message-2']);
    expect(result.nextCursor).not.toBeNull();
  });

  it('should return no next cursor when the page ends exactly at the last message', async () => {
    await repository.save(createMessage('message-1', 0));
    await repository.save(createMessage('message-2', 1));

    const result = await useCase.execute('conversation-1', { limit: 2 });

    expect(ids(result.items)).toEqual(['message-2', 'message-1']);
    expect(result.nextCursor).toBeNull();
  });

  it('should walk all pages without gaps or duplicates', async () => {
    for (let index = 1; index <= 5; index += 1) {
      await repository.save(createMessage(`message-${index}`, index));
    }

    const collected: string[] = [];
    let before: string | undefined;

    for (let guard = 0; guard < 10; guard += 1) {
      const page = await useCase.execute('conversation-1', { limit: 2, before });

      collected.push(...ids(page.items));

      if (page.nextCursor === null) {
        break;
      }

      before = page.nextCursor;
    }

    expect(collected).toEqual(['message-5', 'message-4', 'message-3', 'message-2', 'message-1']);
  });

  it('should keep messages with the same timestamp across a page boundary', async () => {
    await repository.save(createMessage('message-1', 0));
    await repository.save(createMessage('message-2', 1));
    await repository.save(createMessage('message-3', 1));
    await repository.save(createMessage('message-4', 2));

    const first = await useCase.execute('conversation-1', { limit: 2 });

    expect(ids(first.items)).toEqual(['message-4', 'message-3']);

    const second = await useCase.execute('conversation-1', {
      limit: 2,
      before: first.nextCursor ?? undefined,
    });

    expect(ids(second.items)).toEqual(['message-2', 'message-1']);
    expect(second.nextCursor).toBeNull();
  });

  it('should use the default page size when no limit is given', async () => {
    for (let index = 0; index < DEFAULT_MESSAGES_PAGE_SIZE + 1; index += 1) {
      await repository.save(createMessage(`message-${index}`, index));
    }

    const result = await useCase.execute('conversation-1');

    expect(result.items).toHaveLength(DEFAULT_MESSAGES_PAGE_SIZE);
    expect(result.nextCursor).not.toBeNull();
  });

  it('should reject an invalid cursor', async () => {
    await expect(useCase.execute('conversation-1', { before: 'not-a-cursor' })).rejects.toThrow(
      InvalidCursorError,
    );
  });
});
