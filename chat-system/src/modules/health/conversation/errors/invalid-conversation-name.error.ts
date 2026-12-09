export class InvalidConversationNameError extends Error {
  constructor() {
    super('Conversation name must be between 3 and 50 characters.');

    this.name = 'InvalidConversationNameError';
  }
}
