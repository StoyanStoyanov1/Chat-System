import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import type { EventPublisher } from '../../application/event-publisher';
import type { DomainEvent } from '../../domain/events/domain-event';

@Injectable()
export class NestEventPublisher implements EventPublisher {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  publish(event: DomainEvent): void {
    this.eventEmitter.emit(event.name, event);
  }
}
