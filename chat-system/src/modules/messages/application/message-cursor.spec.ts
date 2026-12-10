import { Message } from '../domain/entities/message.entity';
import { InvalidCursorError } from '../domain/errors/invalid-cursor.error';
import { decodeMessageCursor, encodeMessageCursor } from './message-cursor';

describe('message cursor', () => {
  const message = Message.create({
    id: 'message-1',
    conversationId: 'conversation-1',
    senderId: 'user-1',
    content: 'Hello',
    createdAt: new Date('2026-01-01T10:00:00.123Z'),
  });

  const encode = (value: unknown): string =>
    Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');

  it('should decode what it encoded', () => {
    const cursor = decodeMessageCursor(encodeMessageCursor(message));

    expect(cursor.id).toBe('message-1');
    expect(cursor.createdAt.toISOString()).toBe('2026-01-01T10:00:00.123Z');
  });

  it('should produce a url safe string', () => {
    expect(encodeMessageCursor(message)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([
    ['garbage', 'not-a-cursor'],
    ['empty string', ''],
    ['not an object', encode('text')],
    ['missing id', encode({ createdAt: '2026-01-01T10:00:00.000Z' })],
    ['empty id', encode({ createdAt: '2026-01-01T10:00:00.000Z', id: '' })],
    ['missing date', encode({ id: 'message-1' })],
    ['invalid date', encode({ createdAt: 'yesterday', id: 'message-1' })],
    ['wrong types', encode({ createdAt: 123, id: 456 })],
  ])('should reject %s', (_name, value) => {
    expect(() => decodeMessageCursor(value)).toThrow(InvalidCursorError);
  });
});
