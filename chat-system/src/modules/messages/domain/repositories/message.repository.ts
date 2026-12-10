import type { Message } from '../entities/message.entity';

export interface MessageCursor {
  readonly createdAt: Date;
  readonly id: string;
}

export interface MessagePageQuery {
  readonly limit: number;
  readonly before: MessageCursor | null;
}

export interface MessagePage {
  readonly items: Message[];
  readonly hasMore: boolean;
}

export interface MessageRepository {
  save(message: Message): Promise<void>;

  findById(id: string): Promise<Message | null>;

  findByConversationId(conversationId: string): Promise<Message[]>;

  findPageByConversationId(conversationId: string, query: MessagePageQuery): Promise<MessagePage>;

  deleteById(id: string): Promise<boolean>;

  deleteByConversationId(conversationId: string): Promise<number>;
}
