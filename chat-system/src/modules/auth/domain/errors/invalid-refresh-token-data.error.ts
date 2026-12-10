import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvalidRefreshTokenDataError extends DomainError {
  readonly kind = 'invalid';

  constructor(reason: string) {
    super(`Invalid refresh token data: ${reason}`);
  }
}
