import { InvalidUsernameError } from '../errors/invalid-username.error';

export interface CreateUserProps {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly createdAt: Date;
}

export class User {
  private static readonly USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

  private readonly _id: string;
  private _username: string;
  private readonly _email: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: CreateUserProps) {
    this._id = props.id;
    this._username = User.validateUsername(props.username);
    this._email = props.email;
    this._createdAt = new Date(props.createdAt);
    this._updatedAt = new Date(props.createdAt);
  }

  static create(props: CreateUserProps): User {
    return new User(props);
  }

  get id(): string {
    return this._id;
  }

  get username(): string {
    return this._username;
  }

  get email(): string {
    return this._email;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  changeUsername(username: string, changedAt: Date): void {
    const validatedUsername = User.validateUsername(username);

    if (validatedUsername === this._username) {
      return;
    }

    this._username = validatedUsername;
    this._updatedAt = new Date(changedAt);
  }

  private static validateUsername(username: string): string {
    const normalizedUsername = username.trim();

    if (!User.USERNAME_PATTERN.test(normalizedUsername)) {
      throw new InvalidUsernameError();
    }

    return normalizedUsername;
  }
}