export type DomainErrorKind = 'not_found' | 'conflict' | 'invalid';

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;

  protected constructor(message: string) {
    super(message);

    this.name = new.target.name;
  }
}
