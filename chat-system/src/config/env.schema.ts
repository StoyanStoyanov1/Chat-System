import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3004),
    DATABASE_URL: z.url(),
    TEST_DATABASE_URL: z.url().optional(),
    JWT_SECRET: z.string().min(32),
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
