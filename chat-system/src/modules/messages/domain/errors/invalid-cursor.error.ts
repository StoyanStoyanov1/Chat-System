import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvalidCursorError extends DomainError {
  readonly kind = 'invalid';

  constructor() {
    super('Pagination cursor is invalid.');
  }
}
