import type { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';

export class InMemoryConversationRepository implements ConversationRepository {
  private readonly conversations = new Map<string, Conversation>();

  save(conversation: Conversation): Promise<void> {
    this.conversations.set(conversation.id, conversation);

    return Promise.resolve();
  }

  findById(id: string): Promise<Conversation | null> {
    return Promise.resolve(this.conversations.get(id) ?? null);
  }

  findByParticipantId(participantId: string): Promise<Conversation[]> {
    const conversations = [...this.conversations.values()].filter((conversation) =>
      conversation.participantIds.includes(participantId),
    );

    return Promise.resolve(conversations);
  }

  deleteById(id: string): Promise<boolean> {
    return Promise.resolve(this.conversations.delete(id));
  }
}
