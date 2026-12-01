export class InvalidContentError extends Error {
  constructor() {
    super('Message content must be between 1 and 2000 characters.');
    this.name = 'InvalidContentError';
  }
}
