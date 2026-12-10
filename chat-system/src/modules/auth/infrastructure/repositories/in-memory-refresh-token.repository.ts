import { Injectable } from '@nestjs/common';

import { RefreshToken } from '../../domain/entities/refresh-token.entity';
import type { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';

@Injectable()
export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly tokens = new Map<string, RefreshToken>();

  save(token: RefreshToken): Promise<void> {
    this.tokens.set(token.id, this.copy(token));

    return Promise.resolve();
  }

  findByHash(tokenHash: string): Promise<RefreshToken | null> {
    for (const token of this.tokens.values()) {
      if (token.tokenHash === tokenHash) {
        return Promise.resolve(this.copy(token));
      }
    }

    return Promise.resolve(null);
  }

  consume(id: string, usedAt: Date): Promise<boolean> {
    const token = this.tokens.get(id);

    if (token === undefined || token.isUsed() || token.isRevoked()) {
      return Promise.resolve(false);
    }

    token.markUsed(usedAt);

    return Promise.resolve(true);
  }

  revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    for (const token of this.tokens.values()) {
      if (token.familyId === familyId) {
        token.revoke(revokedAt);
      }
    }

    return Promise.resolve();
  }

  revokeAllForUser(userId: string, revokedAt: Date): Promise<void> {
    for (const token of this.tokens.values()) {
      if (token.userId === userId) {
        token.revoke(revokedAt);
      }
    }

    return Promise.resolve();
  }

  private copy(token: RefreshToken): RefreshToken {
    return RefreshToken.create({
      id: token.id,
      userId: token.userId,
      familyId: token.familyId,
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
      createdAt: token.createdAt,
      usedAt: token.usedAt,
      revokedAt: token.revokedAt,
    });
  }
}
