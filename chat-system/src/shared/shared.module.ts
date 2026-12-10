import { Global, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { EVENT_PUBLISHER } from './application/tokens/event-publisher.token';
import { NestEventPublisher } from './infrastructure/events/nest-event-publisher';

@Global()
@Module({
  imports: [EventEmitterModule.forRoot()],
  providers: [{ provide: EVENT_PUBLISHER, useClass: NestEventPublisher }],
  exports: [EVENT_PUBLISHER],
})
export class SharedModule {}
