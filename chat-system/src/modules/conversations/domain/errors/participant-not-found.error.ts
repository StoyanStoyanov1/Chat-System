export class ParticipantNotFoundError extends Error {
  constructor() {
    super('One or more conversation participants do not exist');

    this.name = 'ParticipantNotFoundError';
  }
}
