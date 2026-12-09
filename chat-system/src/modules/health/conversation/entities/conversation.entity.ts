import { InvalidConversationNameError } from '../errors/invalid-conversation-name.error';
import { InvalidConversationDateError } from '../errors/invalid-conversation-date.error';

export interface CreateConversationProps {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Date;
}

export class Conversation {
  private readonly _id: string;
  private _name: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: CreateConversationProps) {
    const validatedName = Conversation.validateName(props.name);
    const validatedDate = Conversation.validateDate(props.createdAt);

    this._id = props.id;
    this._name = validatedName;
    this._createdAt = validatedDate;
    this._updatedAt = new Date(validatedDate);
  }

  static create(props: CreateConversationProps): Conversation {
    return new Conversation(props);
  }

  get id(): string {
    return this._id;
  }

  get name(): string {
    return this._name;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  rename(name: string, changedAt: Date): void {
    const validatedName = Conversation.validateName(name);
    const validatedDate = Conversation.validateDate(changedAt);

    if (validatedDate.getTime() < this._updatedAt.getTime()) {
      throw new InvalidConversationDateError();
    }

    if (validatedName === this._name) {
      return;
    }

    this._name = validatedName;
    this._updatedAt = validatedDate;
  }

  private static validateName(name: string): string {
    const normalizedName = name.trim();

    if (normalizedName.length < 3 || normalizedName.length > 50) {
      throw new InvalidConversationNameError();
    }

    return normalizedName;
  }

  private static validateDate(date: Date): Date {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      throw new InvalidConversationDateError();
    }

    return new Date(date);
  }
}
