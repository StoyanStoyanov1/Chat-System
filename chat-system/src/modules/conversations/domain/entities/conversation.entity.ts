export interface CreateConversationProps {
  readonly id: string;
  readonly participantIds: string[];
  readonly createdAt: Date;
}

export class Conversation {
  private constructor(
    private readonly _id: string,
    private readonly _participantIds: string[],
    private readonly _createdAt: Date,
  ) {}

  static create(props: CreateConversationProps): Conversation {
    if (typeof props.id !== 'string' || !props.id.trim()) {
      throw new Error('Conversation id cannot be empty');
    }

    if (!Array.isArray(props.participantIds)) {
      throw new Error('Conversation participants must be an array');
    }

    if (props.participantIds.length < 2) {
      throw new Error('Conversation must have at least two participants');
    }

    for (const participantId of props.participantIds) {
      if (typeof participantId !== 'string' || !participantId.trim()) {
        throw new Error('Participant id cannot be empty');
      }
    }

    if (new Set(props.participantIds).size !== props.participantIds.length) {
      throw new Error('Conversation participants must be unique');
    }

    if (!(props.createdAt instanceof Date) || Number.isNaN(props.createdAt.getTime())) {
      throw new Error('Invalid conversation creation date');
    }

    return new Conversation(
      props.id,
      [...props.participantIds],
      new Date(props.createdAt.getTime()),
    );
  }

  get id(): string {
    return this._id;
  }

  get participantIds(): string[] {
    return [...this._participantIds];
  }

  get createdAt(): Date {
    return new Date(this._createdAt.getTime());
  }
}
