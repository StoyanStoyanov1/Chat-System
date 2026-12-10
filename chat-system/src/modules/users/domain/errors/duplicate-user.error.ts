export class DuplicateUserError extends Error {
  constructor() {
    super('A user with this email or username already exists');

    this.name = 'DuplicateUserError';
  }
}
