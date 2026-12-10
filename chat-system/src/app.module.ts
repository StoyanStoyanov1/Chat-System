import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { envSchema, type Env } from './config/env.schema';
import { PrismaModule } from './database/prisma.module';
import { UsersModule } from './modules/users/users.module';
import { HealthModule } from './modules/health/health.module';
import { MessagesModule } from './modules/messages/messages.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { ChatOperationsModule } from './modules/chat-operations/chat-operations.module';
import { AuthModule } from './modules/auth/auth.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { createThrottlerOptions } from './shared/presentation/throttling/throttler-options.factory';
import { SharedModule } from './shared/shared.module';
import { exceptionFilterProviders } from './shared/presentation/filters/exception-filter.providers';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => createThrottlerOptions(config),
    }),
    SharedModule,
    PrismaModule,
    HealthModule,
    ConversationsModule,
    MessagesModule,
    ChatOperationsModule,
    UsersModule,
    AuthModule,
    RealtimeModule,
  ],
  providers: [...exceptionFilterProviders, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
