import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '../src/app.module';
import { REFRESH_TOKEN_REPOSITORY } from '../src/modules/auth/application/tokens/refresh-token-repository.token';
import { RefreshToken } from '../src/modules/auth/domain/entities/refresh-token.entity';
import type { RefreshTokenRepository } from '../src/modules/auth/domain/repositories/refresh-token.repository';
import { PrismaService } from '../src/database/prisma.service';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

describe('Prisma refresh token repository (e2e)', () => {
  let app: INestApplication;
  let repository: RefreshTokenRepository;
  let userId: string;

  const now = new Date('2026-01-02T10:00:00.000Z');

  function createToken(familyId = randomUUID(), owner = userId): RefreshToken {
    const id = randomUUID();

    return RefreshToken.create({
      id,
      userId: owner,
      familyId,
      tokenHash: `hash-${id}`,
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
      expiresAt: new Date('2026-01-31T10:00:00.000Z'),
    });
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    repository = app.get<RefreshTokenRepository>(REFRESH_TOKEN_REPOSITORY, { strict: false });
  });

  beforeEach(async () => {
    await resetDatabase(app);

    userId = (await createTestUser(app)).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('should save a token and find it by hash', async () => {
    const token = createToken();

    await repository.save(token);

    const found = await repository.findByHash(token.tokenHash);

    expect(found?.id).toBe(token.id);
    expect(found?.userId).toBe(userId);
    expect(found?.familyId).toBe(token.familyId);
    expect(found?.expiresAt).toEqual(token.expiresAt);
    expect(found?.usedAt).toBeNull();
    expect(found?.revokedAt).toBeNull();
  });

  it('should return null for an unknown hash', async () => {
    await expect(repository.findByHash('missing')).resolves.toBeNull();
  });

  it('should consume a token only once, even for parallel attempts', async () => {
    const token = createToken();

    await repository.save(token);

    const results = await Promise.all([
      repository.consume(token.id, now),
      repository.consume(token.id, now),
      repository.consume(token.id, now),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);

    const found = await repository.findByHash(token.tokenHash);

    expect(found?.usedAt).toEqual(now);
  });

  it('should not consume a revoked token', async () => {
    const token = createToken();

    await repository.save(token);
    await repository.revokeFamily(token.familyId, now);

    await expect(repository.consume(token.id, now)).resolves.toBe(false);
  });

  it('should revoke only the tokens of one family', async () => {
    const family = randomUUID();
    const first = createToken(family);
    const second = createToken(family);
    const other = createToken();

    await repository.save(first);
    await repository.save(second);
    await repository.save(other);

    await repository.revokeFamily(family, now);

    expect((await repository.findByHash(first.tokenHash))?.isRevoked()).toBe(true);
    expect((await repository.findByHash(second.tokenHash))?.isRevoked()).toBe(true);
    expect((await repository.findByHash(other.tokenHash))?.isRevoked()).toBe(false);
  });

  it('should revoke all tokens of one user and keep other users untouched', async () => {
    const otherUserId = (await createTestUser(app)).id;
    const mine = createToken();
    const theirs = createToken(randomUUID(), otherUserId);

    await repository.save(mine);
    await repository.save(theirs);

    await repository.revokeAllForUser(userId, now);

    expect((await repository.findByHash(mine.tokenHash))?.isRevoked()).toBe(true);
    expect((await repository.findByHash(theirs.tokenHash))?.isRevoked()).toBe(false);
  });

  it('should delete tokens together with their user', async () => {
    const token = createToken();

    await repository.save(token);
    await app.get(PrismaService).user.delete({ where: { id: userId } });

    await expect(repository.findByHash(token.tokenHash)).resolves.toBeNull();
  });
});
