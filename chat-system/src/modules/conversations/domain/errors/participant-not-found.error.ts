import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class ParticipantNotFoundError extends DomainError {
  readonly kind = 'not_found';

  constructor() {
    super('One or more conversation participants do not exist');
  }
}
