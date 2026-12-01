import { InvalidContentError } from '../../errors/invalid-content.error';
import { InvalidIdError } from '../../errors/invalid-message-id.error';
import { InvalidMessageDateError } from '../../errors/invalid-message-date.error';

export interface CreateMessageProps {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly content: string;
  readonly createdAt: Date;
}

export class Message {
  private readonly _id: string;
  private readonly _conversationId: string;
  private readonly _senderId: string;
  private _content: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: CreateMessageProps) {
    const id = Message.validateId(props.id, 'id');
    const conversationId = Message.validateId(props.conversationId, 'conversationId');
    const senderId = Message.validateId(props.senderId, 'senderId');
    const content = Message.validateContent(props.content);
    const createdAt = Message.validateDate(props.createdAt);

    this._id = id;
    this._conversationId = conversationId;
    this._senderId = senderId;
    this._content = content;
    this._createdAt = createdAt;
    this._updatedAt = new Date(createdAt);
  }

  static create(props: CreateMessageProps): Message {
    return new Message(props);
  }

  get id(): string {
    return this._id;
  }

  get conversationId(): string {
    return this._conversationId;
  }

  get senderId(): string {
    return this._senderId;
  }

  get content(): string {
    return this._content;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  edit(newContent: string, editedAt: Date): void {
    const validatedContent = Message.validateContent(newContent);
    const validatedDate = Message.validateDate(editedAt);

    if (validatedDate.getTime() < this._updatedAt.getTime()) {
      throw new InvalidMessageDateError();
    }

    if (validatedContent === this._content) {
      return;
    }

    this._content = validatedContent;
    this._updatedAt = validatedDate;
  }

  private static validateId(value: string, field: string): string {
    const normalizedId = value.trim();

    if (normalizedId.length === 0) {
      throw new InvalidIdError(field);
    }

    return normalizedId;
  }

  private static validateContent(content: string): string {
    const normalizedContent = content.trim();

    if (normalizedContent.length === 0 || normalizedContent.length > 2000) {
      throw new InvalidContentError();
    }

    return normalizedContent;
  }

  private static validateDate(date: Date): Date {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      throw new InvalidMessageDateError();
    }

    return new Date(date);
  }
}
