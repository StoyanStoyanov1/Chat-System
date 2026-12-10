import type { DomainEvent } from '../../../../shared/domain/events/domain-event';

export class ConversationCreatedEvent implements DomainEvent {
  static readonly eventName = 'conversation.created';

  readonly name = ConversationCreatedEvent.eventName;

  constructor(
    readonly conversationId: string,
    readonly participantIds: readonly string[],
  ) {}
}
