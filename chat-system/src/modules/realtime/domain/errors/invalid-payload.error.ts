import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvalidPayloadError extends DomainError {
  readonly kind = 'invalid';

  constructor(details: string[]) {
    super(`Invalid payload: ${details.join('; ')}`);
  }
}
