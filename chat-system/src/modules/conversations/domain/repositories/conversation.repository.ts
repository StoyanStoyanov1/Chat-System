import type { Conversation } from '../entities/conversation.entity';

export interface ConversationRepository {
  save(conversation: Conversation): Promise<void>;

  findById(id: string): Promise<Conversation | null>;

  findByParticipantId(participantId: string): Promise<Conversation[]>;

  deleteById(id: string): Promise<boolean>;
}
