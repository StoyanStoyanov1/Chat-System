import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module';
import type { Env } from './config/env.schema';
import { configureSecurity } from './shared/presentation/http/configure-security';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );
  app.enableShutdownHooks();

  const config = app.get(ConfigService<Env, true>);

  configureSecurity(app, config.get('CORS_ORIGINS', { infer: true }));

  await app.listen(config.get('PORT', { infer: true }), '127.0.0.1');
}

void bootstrap();
