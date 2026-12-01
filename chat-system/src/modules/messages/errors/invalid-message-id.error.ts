export class InvalidIdError extends Error {
  constructor(field: string) {
    super(`${field} must not be empty.`);
    this.name = 'InvalidIdError';
  }
}
