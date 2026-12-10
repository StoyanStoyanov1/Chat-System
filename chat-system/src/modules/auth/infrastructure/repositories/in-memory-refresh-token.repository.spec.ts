import { RefreshToken } from '../../domain/entities/refresh-token.entity';
import { InMemoryRefreshTokenRepository } from './in-memory-refresh-token.repository';

describe('InMemoryRefreshTokenRepository', () => {
  let repository: InMemoryRefreshTokenRepository;

  const usedAt = new Date('2026-01-02T10:00:00.000Z');

  function createToken(id: string, familyId = 'family-1', userId = 'user-1'): RefreshToken {
    return RefreshToken.create({
      id,
      userId,
      familyId,
      tokenHash: `hash-${id}`,
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
      expiresAt: new Date('2026-01-31T10:00:00.000Z'),
    });
  }

  beforeEach(() => {
    repository = new InMemoryRefreshTokenRepository();
  });

  it('should find a saved token by its hash', async () => {
    await repository.save(createToken('a'));

    const found = await repository.findByHash('hash-a');

    expect(found?.id).toBe('a');
  });

  it('should return null for an unknown hash', async () => {
    await expect(repository.findByHash('missing')).resolves.toBeNull();
  });

  it('should consume an active token only once', async () => {
    await repository.save(createToken('a'));

    await expect(repository.consume('a', usedAt)).resolves.toBe(true);
    await expect(repository.consume('a', usedAt)).resolves.toBe(false);

    const found = await repository.findByHash('hash-a');

    expect(found?.usedAt).toEqual(usedAt);
  });

  it('should not consume a missing token', async () => {
    await expect(repository.consume('missing', usedAt)).resolves.toBe(false);
  });

  it('should not consume a revoked token', async () => {
    await repository.save(createToken('a'));
    await repository.revokeFamily('family-1', usedAt);

    await expect(repository.consume('a', usedAt)).resolves.toBe(false);
  });

  it('should revoke only the tokens of one family', async () => {
    await repository.save(createToken('a', 'family-1'));
    await repository.save(createToken('b', 'family-1'));
    await repository.save(createToken('c', 'family-2'));

    await repository.revokeFamily('family-1', usedAt);

    expect((await repository.findByHash('hash-a'))?.isRevoked()).toBe(true);
    expect((await repository.findByHash('hash-b'))?.isRevoked()).toBe(true);
    expect((await repository.findByHash('hash-c'))?.isRevoked()).toBe(false);
  });

  it('should revoke all tokens of one user', async () => {
    await repository.save(createToken('a', 'family-1', 'user-1'));
    await repository.save(createToken('b', 'family-2', 'user-1'));
    await repository.save(createToken('c', 'family-3', 'user-2'));

    await repository.revokeAllForUser('user-1', usedAt);

    expect((await repository.findByHash('hash-a'))?.isRevoked()).toBe(true);
    expect((await repository.findByHash('hash-b'))?.isRevoked()).toBe(true);
    expect((await repository.findByHash('hash-c'))?.isRevoked()).toBe(false);
  });

  it('should not let callers change stored state through a returned token', async () => {
    await repository.save(createToken('a'));

    const found = await repository.findByHash('hash-a');
    found?.markUsed(usedAt);

    expect((await repository.findByHash('hash-a'))?.isUsed()).toBe(false);
  });
});
