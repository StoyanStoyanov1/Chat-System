import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvalidIdError extends DomainError {
  readonly kind = 'invalid';

  constructor(field: string) {
    super(`${field} must not be empty.`);
  }
}
