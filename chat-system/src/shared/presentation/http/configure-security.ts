import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';

import { CorsIoAdapter } from '../../infrastructure/websocket/cors-io-adapter';

export function configureSecurity(app: INestApplication, origins: string[]): void {
  app.use(helmet());
  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    maxAge: 600,
  });
  app.useWebSocketAdapter(new CorsIoAdapter(app, origins));
}
