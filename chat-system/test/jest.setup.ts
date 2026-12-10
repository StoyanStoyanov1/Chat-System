import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

if (existsSync('.env')) {
  for (const [key, value] of Object.entries(parseEnv(readFileSync('.env', 'utf8')))) {
    process.env[key] ??= value;
  }
}

process.env.JWT_SECRET = 'e2e-test-secret-with-at-least-32-characters';
process.env.DATABASE_URL ??=
  'postgresql://chat_system:local-dev-only-password@localhost:5432/chat_system?schema=public';
process.env.TEST_DATABASE_URL ??=
  'postgresql://chat_system:local-dev-only-password@localhost:5432/chat_system_test?schema=public';
process.env.THROTTLE_TTL_MS = '60000';
process.env.THROTTLE_LIMIT = '100000';
process.env.THROTTLE_AUTH_LIMIT = '100000';
process.env.THROTTLE_MESSAGES_LIMIT = '100000';
