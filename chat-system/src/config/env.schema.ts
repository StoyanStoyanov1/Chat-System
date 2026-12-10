import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3004),
    DATABASE_URL: z.url(),
    TEST_DATABASE_URL: z.url().optional(),
    JWT_SECRET: z.string().min(32),
  })
  .refine((env) => env.NODE_ENV !== 'test' || env.TEST_DATABASE_URL !== undefined, {
    message: 'TEST_DATABASE_URL is required when NODE_ENV is "test"',
    path: ['TEST_DATABASE_URL'],
  });

export type Env = z.infer<typeof envSchema>;
