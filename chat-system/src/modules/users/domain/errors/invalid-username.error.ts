import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvalidUsernameError extends DomainError {
  readonly kind = 'invalid';

  constructor() {
    super('Username must be 3-30 characters and contain only letters, numbers or underscores');
  }
}
