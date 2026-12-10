import { EventEmitter2 } from '@nestjs/event-emitter';

import type { DomainEvent } from '../../domain/events/domain-event';
import { NestEventPublisher } from './nest-event-publisher';

describe('NestEventPublisher', () => {
  it('should deliver the event to listeners registered under its name', () => {
    const emitter = new EventEmitter2();
    const publisher = new NestEventPublisher(emitter);
    const received: DomainEvent[] = [];

    emitter.on('something.happened', (event: DomainEvent) => received.push(event));

    const event: DomainEvent = { name: 'something.happened' };

    publisher.publish(event);

    expect(received).toEqual([event]);
  });

  it('should not deliver the event to listeners of other events', () => {
    const emitter = new EventEmitter2();
    const publisher = new NestEventPublisher(emitter);
    const listener = jest.fn();

    emitter.on('other.event', listener);

    publisher.publish({ name: 'something.happened' });

    expect(listener).not.toHaveBeenCalled();
  });
});
