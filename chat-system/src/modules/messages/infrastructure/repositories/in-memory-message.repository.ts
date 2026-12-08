import type { Message } from '../../domain/entities/message.entity';
import type { MessageRepository } from '../../domain/repositories/message.repository';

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
