import { Conversation } from './conversation.entity';
import { InvalidConversationNameError } from '../errors/invalid-conversation-name.error';
import { InvalidConversationDateError } from '../errors/invalid-conversation-date.error';

describe('Conversation Entity', () => {
  const createdAt = new Date('2026-01-01T10:00:00.000Z');

  const createConversation = (name = 'General'): Conversation => {
    return Conversation.create({
      id: 'conversation-1',
      name,
      createdAt,
    });
  };

  describe('create', () => {
    it('should create a conversation with valid properties', () => {
      const conversation = createConversation();

      expect(conversation.id).toBe('conversation-1');
      expect(conversation.name).toBe('General');
      expect(conversation.createdAt).toEqual(createdAt);
      expect(conversation.updatedAt).toEqual(createdAt);
    });

    it('should accept names containing spaces', () => {
      const conversation = createConversation('Backend Developers');

      expect(conversation.name).toBe('Backend Developers');
    });

    it('should accept names containing Cyrillic characters', () => {
      const conversation = createConversation('Общи приказки');

      expect(conversation.name).toBe('Общи приказки');
    });

    it('should trim surrounding whitespace', () => {
      const conversation = createConversation('  General  ');

      expect(conversation.name).toBe('General');
    });

    it('should reject names shorter than 3 characters', () => {
      expect(() => createConversation('ab')).toThrow(
        InvalidConversationNameError,
      );
    });

    it('should reject names longer than 50 characters', () => {
      expect(() => createConversation('a'.repeat(51))).toThrow(
        InvalidConversationNameError,
      );
    });

    it('should reject an empty name', () => {
      expect(() => createConversation('   ')).toThrow(
        InvalidConversationNameError,
      );
    });

    it('should reject an invalid createdAt date', () => {
      expect(() =>
        Conversation.create({
          id: 'conversation-1',
          name: 'General',
          createdAt: new Date('invalid'),
        }),
      ).toThrow(InvalidConversationDateError);
    });
  });

  describe('rename', () => {
    it('should update name and updatedAt', () => {
      const conversation = createConversation();
      const changedAt = new Date('2026-01-02T10:00:00.000Z');

      conversation.rename('Engineering', changedAt);

      expect(conversation.name).toBe('Engineering');
      expect(conversation.updatedAt).toEqual(changedAt);
    });

    it('should reject an invalid name without changing state', () => {
      const conversation = createConversation();
      const changedAt = new Date('2026-01-02T10:00:00.000Z');

      expect(() => conversation.rename('ab', changedAt)).toThrow(
        InvalidConversationNameError,
      );

      expect(conversation.name).toBe('General');
      expect(conversation.updatedAt).toEqual(createdAt);
    });

    it('should not update timestamp when name is unchanged', () => {
      const conversation = createConversation();
      const changedAt = new Date('2026-01-02T10:00:00.000Z');

      conversation.rename('General', changedAt);

      expect(conversation.name).toBe('General');
      expect(conversation.updatedAt).toEqual(createdAt);
    });

    it('should reject a date earlier than updatedAt', () => {
      const conversation = createConversation();
      const earlierDate = new Date('2025-12-31T10:00:00.000Z');

      expect(() =>
        conversation.rename('Engineering', earlierDate),
      ).toThrow(InvalidConversationDateError);

      expect(conversation.name).toBe('General');
      expect(conversation.updatedAt).toEqual(createdAt);
    });

    it('should reject an invalid changedAt date', () => {
      const conversation = createConversation();

      expect(() =>
        conversation.rename('Engineering', new Date('invalid')),
      ).toThrow(InvalidConversationDateError);

      expect(conversation.name).toBe('General');
      expect(conversation.updatedAt).toEqual(createdAt);
    });

    it('should prevent external mutation of timestamps', () => {
      const conversation = createConversation();

      const returnedDate = conversation.createdAt;
      returnedDate.setFullYear(2030);

      expect(conversation.createdAt).toEqual(createdAt);
    });
  });
});