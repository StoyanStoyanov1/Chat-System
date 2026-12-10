import { InvalidRefreshTokenDataError } from '../errors/invalid-refresh-token-data.error';
import { RefreshToken, type RefreshTokenProps } from './refresh-token.entity';

describe('RefreshToken', () => {
  const createdAt = new Date('2026-01-01T10:00:00.000Z');
  const expiresAt = new Date('2026-01-31T10:00:00.000Z');

  function props(overrides: Partial<RefreshTokenProps> = {}): RefreshTokenProps {
    return {
      id: 'token-1',
      userId: 'user-1',
      familyId: 'family-1',
      tokenHash: 'hash-1',
      createdAt,
      expiresAt,
      ...overrides,
    };
  }

  describe('create', () => {
    it('should create an active token', () => {
      const token = RefreshToken.create(props());

      expect(token.id).toBe('token-1');
      expect(token.userId).toBe('user-1');
      expect(token.familyId).toBe('family-1');
      expect(token.tokenHash).toBe('hash-1');
      expect(token.usedAt).toBeNull();
      expect(token.revokedAt).toBeNull();
      expect(token.isActive(new Date('2026-01-02T10:00:00.000Z'))).toBe(true);
    });

    it.each(['id', 'userId', 'familyId', 'tokenHash'] as const)(
      'should reject an empty %s',
      (field) => {
        expect(() => RefreshToken.create(props({ [field]: '   ' }))).toThrow(
          InvalidRefreshTokenDataError,
        );
      },
    );

    it('should reject an invalid date', () => {
      expect(() => RefreshToken.create(props({ createdAt: new Date('invalid') }))).toThrow(
        InvalidRefreshTokenDataError,
      );
    });

    it('should reject an expiry that is not after the creation time', () => {
      expect(() => RefreshToken.create(props({ expiresAt: createdAt }))).toThrow(
        InvalidRefreshTokenDataError,
      );
    });

    it('should not expose internal dates for mutation', () => {
      const token = RefreshToken.create(props());

      token.expiresAt.setFullYear(2000);

      expect(token.expiresAt).toEqual(expiresAt);
    });
  });

  describe('state', () => {
    it('should be expired exactly at the expiry time', () => {
      const token = RefreshToken.create(props());

      expect(token.isExpired(new Date(expiresAt.getTime() - 1))).toBe(false);
      expect(token.isExpired(expiresAt)).toBe(true);
    });

    it('should not be active after being used', () => {
      const token = RefreshToken.create(props());

      token.markUsed(new Date('2026-01-02T10:00:00.000Z'));

      expect(token.isUsed()).toBe(true);
      expect(token.isActive(new Date('2026-01-03T10:00:00.000Z'))).toBe(false);
    });

    it('should not be active after being revoked', () => {
      const token = RefreshToken.create(props());

      token.revoke(new Date('2026-01-02T10:00:00.000Z'));

      expect(token.isRevoked()).toBe(true);
      expect(token.isActive(new Date('2026-01-03T10:00:00.000Z'))).toBe(false);
    });

    it('should keep the first usage and revocation times', () => {
      const token = RefreshToken.create(props());
      const first = new Date('2026-01-02T10:00:00.000Z');

      token.markUsed(first);
      token.markUsed(new Date('2026-01-03T10:00:00.000Z'));
      token.revoke(first);
      token.revoke(new Date('2026-01-03T10:00:00.000Z'));

      expect(token.usedAt).toEqual(first);
      expect(token.revokedAt).toEqual(first);
    });
  });
});
