import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.schema';
import { PrismaModule } from './database/prisma.module';
import { UsersModule } from './modules/users/users.module';
import { HealthModule } from './modules/health/health.module';
import { MessagesModule } from './modules/messages/messages.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { ChatOperationsModule } from './modules/chat-operations/chat-operations.module';
import { AuthModule } from './modules/auth/auth.module';
import { exceptionFilterProviders } from './shared/presentation/filters/exception-filter.providers';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
    PrismaModule,
    HealthModule,
    ConversationsModule,
    MessagesModule,
    ChatOperationsModule,
    UsersModule,
    AuthModule,
  ],
  providers: [...exceptionFilterProviders],
})
export class AppModule {}
