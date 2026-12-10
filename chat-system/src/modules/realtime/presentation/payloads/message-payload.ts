import type { Message } from '../../../messages/domain/entities/message.entity';

export interface MessagePayload {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  editedAt: string | null;
}

export function toMessagePayload(message: Message): MessagePayload {
  return {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
    editedAt: message.editedAt === null ? null : message.editedAt.toISOString(),
  };
}
