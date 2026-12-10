import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const testUrl = process.env.TEST_DATABASE_URL;

if (!testUrl) {
  console.error('TEST_DATABASE_URL is not set');
  process.exit(1);
}

const databaseName = new URL(testUrl).pathname.slice(1);

if (!databaseName.endsWith('_test')) {
  console.error('TEST_DATABASE_URL must point to a database ending in "_test"');
  process.exit(1);
}

const result = spawnSync('npx', ['prisma', 'migrate', 'deploy'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: testUrl },
});

process.exit(result.status ?? 1);
