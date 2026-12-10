import { InvalidCursorError } from '../domain/errors/invalid-cursor.error';
import type { Message } from '../domain/entities/message.entity';
import type { MessageCursor } from '../domain/repositories/message.repository';

export function encodeMessageCursor(message: Message): string {
  const payload = JSON.stringify({
    createdAt: message.createdAt.toISOString(),
    id: message.id,
  });

  return Buffer.from(payload, 'utf8').toString('base64url');
}

export function decodeMessageCursor(value: string): MessageCursor {
  let parsed: unknown;

  try {
    parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
  } catch {
    throw new InvalidCursorError();
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('createdAt' in parsed) ||
    !('id' in parsed) ||
    typeof parsed.createdAt !== 'string' ||
    typeof parsed.id !== 'string' ||
    parsed.id.length === 0
  ) {
    throw new InvalidCursorError();
  }

  const createdAt = new Date(parsed.createdAt);

  if (Number.isNaN(createdAt.getTime())) {
    throw new InvalidCursorError();
  }

  return { createdAt, id: parsed.id };
}
