import type { Message } from '../../domain/entities/message.entity';
import type {
  MessageCursor,
  MessagePage,
  MessagePageQuery,
  MessageRepository,
} from '../../domain/repositories/message.repository';

function compareNewestFirst(first: Message, second: Message): number {
  const byDate = second.createdAt.getTime() - first.createdAt.getTime();

  if (byDate !== 0) {
    return byDate;
  }

  return second.id < first.id ? -1 : second.id > first.id ? 1 : 0;
}

function isOlderThan(message: Message, cursor: MessageCursor): boolean {
  const messageTime = message.createdAt.getTime();
  const cursorTime = cursor.createdAt.getTime();

  return messageTime < cursorTime || (messageTime === cursorTime && message.id < cursor.id);
}

export class InMemoryMessageRepository implements MessageRepository {
  private readonly messages = new Map<string, Message>();

  save(message: Message): Promise<void> {
    this.messages.set(message.id, message);

    return Promise.resolve();
  }

  findById(id: string): Promise<Message | null> {
    const message = this.messages.get(id) ?? null;

    return Promise.resolve(message);
  }

  findByConversationId(conversationId: string): Promise<Message[]> {
    const messages = Array.from(this.messages.values()).filter(
      (message) => message.conversationId === conversationId,
    );

    return Promise.resolve(messages);
  }

  findPageByConversationId(conversationId: string, query: MessagePageQuery): Promise<MessagePage> {
    const { before, limit } = query;

    const newestFirst = Array.from(this.messages.values())
      .filter((message) => message.conversationId === conversationId)
      .sort(compareNewestFirst);

    const candidates =
      before === null ? newestFirst : newestFirst.filter((message) => isOlderThan(message, before));

    return Promise.resolve({
      items: candidates.slice(0, limit),
      hasMore: candidates.length > limit,
    });
  }

  deleteById(id: string): Promise<boolean> {
    return Promise.resolve(this.messages.delete(id));
  }

  deleteByConversationId(conversationId: string): Promise<number> {
    let deletedCount = 0;

    for (const [id, message] of this.messages.entries()) {
      if (message.conversationId === conversationId) {
        this.messages.delete(id);
        deletedCount += 1;
      }
    }

    return Promise.resolve(deletedCount);
  }
}
