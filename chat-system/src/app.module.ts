import { Module } from '@nestjs/common';

import {HealthModule} from './modules/health/health.module';
import {MessagesModule} from './modules/messages/messages.module';
@Module({
  imports: [MessagesModule, HealthModule],
})
export class AppModule {}
