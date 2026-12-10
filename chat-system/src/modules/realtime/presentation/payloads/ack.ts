import type { MessagePayload } from './message-payload';

export interface AckError {
  code: string;
  message: string;
}

export type SendMessageAck = { ok: true; message: MessagePayload } | { ok: false; error: AckError };
