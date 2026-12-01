export class InvalidMessageDateError extends Error {
  constructor() {
    super('Message date is invalid or earlier than the previous update.');
    this.name = 'InvalidMessageDateError';
  }
}
