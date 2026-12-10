import type { DomainEvent } from '../../../../shared/domain/events/domain-event';
import type { Message } from '../entities/message.entity';

export class MessageCreatedEvent implements DomainEvent {
  static readonly eventName = 'message.created';

  readonly name = MessageCreatedEvent.eventName;

  constructor(readonly message: Message) {}
}
