import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvalidContentError extends DomainError {
  readonly kind = 'invalid';

  constructor() {
    super('Message content must be between 1 and 2000 characters.');
  }
}
