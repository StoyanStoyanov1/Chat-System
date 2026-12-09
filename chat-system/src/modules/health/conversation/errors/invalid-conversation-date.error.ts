export class InvalidConversationDateError extends Error {
  constructor() {
    super('Conversation date is invalid or earlier than the previous update.');

    this.name = 'InvalidConversationDateError';
  }
}
