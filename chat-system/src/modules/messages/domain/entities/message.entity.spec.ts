import { Message } from './message.entity';
import { InvalidContentError } from '../errors/invalid-content.error';
import { InvalidIdError } from '../errors/invalid-message-id.error';
import { InvalidMessageDateError } from '../errors/invalid-message-date.error';

describe('Message Entity', () => {
  const createdAt = new Date('2026-01-01T10:00:00.000Z');

  const createMessage = (
    overrides: Partial<Parameters<typeof Message.create>[0]> = {},
  ): Message => {
    return Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello World',
      createdAt,
      ...overrides,
    });
  };

  describe('create', () => {
    it('should create a valid message', () => {
      const message = createMessage();

      expect(message.id).toBe('message-1');
      expect(message.conversationId).toBe('conversation-1');
      expect(message.senderId).toBe('user-1');
      expect(message.content).toBe('Hello World');
      expect(message.createdAt).toEqual(createdAt);
      expect(message.updatedAt).toEqual(createdAt);
    });

    it('should trim message content', () => {
      const message = createMessage({
        content: '  Hello World  ',
      });

      expect(message.content).toBe('Hello World');
    });

    it('should reject empty content', () => {
      expect(() => createMessage({ content: '' })).toThrow(InvalidContentError);
    });

    it('should reject whitespace-only content', () => {
      expect(() => createMessage({ content: '   ' })).toThrow(InvalidContentError);
    });

    it('should accept exactly 2000 characters', () => {
      const message = createMessage({
        content: 'a'.repeat(2000),
      });

      expect(message.content.length).toBe(2000);
    });

    it('should reject more than 2000 characters', () => {
      expect(() => createMessage({ content: 'a'.repeat(2001) })).toThrow(InvalidContentError);
    });

    it.each(['id', 'conversationId', 'senderId'] as const)('should reject an empty %s', (field) => {
      expect(() => createMessage({ [field]: '   ' })).toThrow(InvalidIdError);
    });

    it('should reject an invalid createdAt', () => {
      expect(() => createMessage({ createdAt: new Date('invalid') })).toThrow(
        InvalidMessageDateError,
      );
    });

    it('should protect createdAt from external mutation', () => {
      const message = createMessage();

      const date = message.createdAt;
      date.setFullYear(2030);

      expect(message.createdAt).toEqual(createdAt);
    });
  });

  describe('edit', () => {
    const editedAt = new Date('2026-01-02T10:00:00.000Z');

    it('should edit content and update timestamp', () => {
      const message = createMessage();

      message.edit('Updated message', editedAt);

      expect(message.content).toBe('Updated message');
      expect(message.updatedAt).toEqual(editedAt);
    });

    it('should not update timestamp for unchanged content', () => {
      const message = createMessage();

      message.edit('  Hello World  ', editedAt);

      expect(message.content).toBe('Hello World');
      expect(message.updatedAt).toEqual(createdAt);
    });

    it('should reject invalid content without changing state', () => {
      const message = createMessage();

      expect(() => message.edit('', editedAt)).toThrow(InvalidContentError);

      expect(message.content).toBe('Hello World');
      expect(message.updatedAt).toEqual(createdAt);
    });

    it('should reject an earlier edit date', () => {
      const message = createMessage();
      const earlierDate = new Date('2025-12-31T10:00:00.000Z');

      expect(() => message.edit('Updated', earlierDate)).toThrow(InvalidMessageDateError);

      expect(message.content).toBe('Hello World');
      expect(message.updatedAt).toEqual(createdAt);
    });

    it('should reject an invalid edit date', () => {
      const message = createMessage();

      expect(() => message.edit('Updated', new Date('invalid'))).toThrow(InvalidMessageDateError);

      expect(message.content).toBe('Hello World');
      expect(message.updatedAt).toEqual(createdAt);
    });

    it('should protect updatedAt from external mutation', () => {
      const message = createMessage();

      const date = message.updatedAt;
      date.setFullYear(2030);

      expect(message.updatedAt).toEqual(createdAt);
    });

    it('should initialize editedAt as null for a new message', () => {
      const message = Message.create({
        id: 'message-1',
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello!',
        createdAt: new Date('2026-01-01T10:00:00.000Z'),
      });

      expect(message.editedAt).toBeNull();
      expect(message.updatedAt).toEqual(message.createdAt);
    });

    it('should update editedAt when message content changes', () => {
      const message = Message.create({
        id: 'message-1',
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello!',
        createdAt: new Date('2026-01-01T10:00:00.000Z'),
      });

      const editedAt = new Date('2026-01-01T10:05:00.000Z');

      message.edit('Updated message', editedAt);

      expect(message.content).toBe('Updated message');
      expect(message.editedAt).toEqual(editedAt);
      expect(message.updatedAt).toEqual(editedAt);
      expect(message.createdAt).toEqual(new Date('2026-01-01T10:00:00.000Z'));
    });

    it('should not update editedAt when content remains unchanged', () => {
      const message = Message.create({
        id: 'message-1',
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello!',
        createdAt: new Date('2026-01-01T10:00:00.000Z'),
      });

      message.edit('Hello!', new Date('2026-01-01T10:05:00.000Z'));

      expect(message.editedAt).toBeNull();
      expect(message.updatedAt).toEqual(message.createdAt);
    });


  });
});
