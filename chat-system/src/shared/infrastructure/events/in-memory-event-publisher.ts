import type { EventPublisher } from '../../application/event-publisher';
import type { DomainEvent } from '../../domain/events/domain-event';

export class InMemoryEventPublisher implements EventPublisher {
  readonly published: DomainEvent[] = [];

  publish(event: DomainEvent): void {
    this.published.push(event);
  }
}
