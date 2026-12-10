import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvalidMessageDateError extends DomainError {
  readonly kind = 'invalid';

  constructor() {
    super('Message date is invalid or earlier than the previous update.');
  }
}
