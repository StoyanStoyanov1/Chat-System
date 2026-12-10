import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';

import type { Env } from '../config/env.schema';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService<Env, true>) {
    const isTestEnvironment = config.get('NODE_ENV', { infer: true }) === 'test';
    const databaseUrl = config.getOrThrow(
      isTestEnvironment ? 'TEST_DATABASE_URL' : 'DATABASE_URL',
      { infer: true },
    );

    if (isTestEnvironment) {
      const databaseName = new URL(databaseUrl).pathname.slice(1);

      if (!databaseName.endsWith('_test')) {
        throw new Error('TEST_DATABASE_URL must point to a database ending in "_test"');
      }
    }

    super({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
