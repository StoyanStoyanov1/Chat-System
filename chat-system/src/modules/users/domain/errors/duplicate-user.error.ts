import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class DuplicateUserError extends DomainError {
  readonly kind = 'conflict';

  constructor() {
    super('A user with this email or username already exists');
  }
}
