import { InvalidRefreshTokenDataError } from '../errors/invalid-refresh-token-data.error';

export interface RefreshTokenProps {
  readonly id: string;
  readonly userId: string;
  readonly familyId: string;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly createdAt: Date;
  readonly usedAt?: Date | null;
  readonly revokedAt?: Date | null;
}

export class RefreshToken {
  private readonly _id: string;
  private readonly _userId: string;
  private readonly _familyId: string;
  private readonly _tokenHash: string;
  private readonly _expiresAt: Date;
  private readonly _createdAt: Date;
  private _usedAt: Date | null;
  private _revokedAt: Date | null;

  private constructor(props: RefreshTokenProps) {
    this._id = RefreshToken.requireText(props.id, 'id');
    this._userId = RefreshToken.requireText(props.userId, 'userId');
    this._familyId = RefreshToken.requireText(props.familyId, 'familyId');
    this._tokenHash = RefreshToken.requireText(props.tokenHash, 'tokenHash');
    this._createdAt = RefreshToken.requireDate(props.createdAt, 'createdAt');
    this._expiresAt = RefreshToken.requireDate(props.expiresAt, 'expiresAt');
    this._usedAt = props.usedAt == null ? null : RefreshToken.requireDate(props.usedAt, 'usedAt');
    this._revokedAt =
      props.revokedAt == null ? null : RefreshToken.requireDate(props.revokedAt, 'revokedAt');

    if (this._expiresAt.getTime() <= this._createdAt.getTime()) {
      throw new InvalidRefreshTokenDataError('expiresAt must be after createdAt');
    }
  }

  static create(props: RefreshTokenProps): RefreshToken {
    return new RefreshToken(props);
  }

  get id(): string {
    return this._id;
  }

  get userId(): string {
    return this._userId;
  }

  get familyId(): string {
    return this._familyId;
  }

  get tokenHash(): string {
    return this._tokenHash;
  }

  get expiresAt(): Date {
    return new Date(this._expiresAt.getTime());
  }

  get createdAt(): Date {
    return new Date(this._createdAt.getTime());
  }

  get usedAt(): Date | null {
    return this._usedAt === null ? null : new Date(this._usedAt.getTime());
  }

  get revokedAt(): Date | null {
    return this._revokedAt === null ? null : new Date(this._revokedAt.getTime());
  }

  isUsed(): boolean {
    return this._usedAt !== null;
  }

  isRevoked(): boolean {
    return this._revokedAt !== null;
  }

  isExpired(now: Date): boolean {
    return now.getTime() >= this._expiresAt.getTime();
  }

  isActive(now: Date): boolean {
    return !this.isUsed() && !this.isRevoked() && !this.isExpired(now);
  }

  markUsed(at: Date): void {
    if (this._usedAt === null) {
      this._usedAt = new Date(RefreshToken.requireDate(at, 'usedAt').getTime());
    }
  }

  revoke(at: Date): void {
    if (this._revokedAt === null) {
      this._revokedAt = new Date(RefreshToken.requireDate(at, 'revokedAt').getTime());
    }
  }

  private static requireText(value: string, field: string): string {
    const normalized = value.trim();

    if (normalized.length === 0) {
      throw new InvalidRefreshTokenDataError(`${field} must not be empty`);
    }

    return normalized;
  }

  private static requireDate(value: Date, field: string): Date {
    if (Number.isNaN(value.getTime())) {
      throw new InvalidRefreshTokenDataError(`${field} must be a valid date`);
    }

    return new Date(value.getTime());
  }
}
