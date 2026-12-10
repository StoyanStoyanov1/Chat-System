import { z } from 'zod';

import { isValidOrigin, parseCorsOrigins } from '../shared/presentation/http/cors-origins';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3004),
    DATABASE_URL: z.url(),
    TEST_DATABASE_URL: z.url().optional(),
    JWT_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).default(15),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).default(30),
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform(parseCorsOrigins)
      .refine((origins) => origins.every(isValidOrigin), {
        message:
          'CORS_ORIGINS must be a comma-separated list of origins like http://localhost:3000',
      }),
    THROTTLE_TTL_MS: z.coerce.number().int().min(1000).default(60_000),
    THROTTLE_LIMIT: z.coerce.number().int().min(1).default(100),
    THROTTLE_AUTH_LIMIT: z.coerce.number().int().min(1).default(5),
    THROTTLE_MESSAGES_LIMIT: z.coerce.number().int().min(1).default(30),
  })
  .refine((env) => env.NODE_ENV !== 'test' || env.TEST_DATABASE_URL !== undefined, {
    message: 'TEST_DATABASE_URL is required when NODE_ENV is "test"',
    path: ['TEST_DATABASE_URL'],
  });

export type Env = z.infer<typeof envSchema>;
