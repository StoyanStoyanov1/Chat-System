import type { Message } from '../entities/message.entity';

export interface MessageRepository {
  save(message: Message): Promise<void>;

  findById(id: string): Promise<Message | null>;

  findByConversationId(conversationId: string): Promise<Message[]>;

  deleteById(id: string): Promise<boolean>;

  deleteByConversationId(conversationId: string): Promise<number>;
}
