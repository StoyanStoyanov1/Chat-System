import { InvalidUsernameError } from '../errors/invalid-username.error';

export interface CreateUserProps {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly createdAt: Date;
}

export class User {
  private constructor(
    private readonly _id: string,
    private _username: string,
    private readonly _email: string,
    private readonly _passwordHash: string,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
  ) {}

  static create(props: CreateUserProps): User {
    if (typeof props.id !== 'string' || !props.id.trim()) {
      throw new Error('User id cannot be empty');
    }

    const username = User.validateUsername(props.username);

    if (typeof props.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(props.email.trim())) {
      throw new Error('Invalid email address');
    }

    if (typeof props.passwordHash !== 'string' || !props.passwordHash.trim()) {
      throw new Error('Password hash cannot be empty');
    }

    if (!(props.createdAt instanceof Date) || Number.isNaN(props.createdAt.getTime())) {
      throw new Error('Invalid user creation date');
    }

    const createdAt = new Date(props.createdAt.getTime());

    return new User(
      props.id.trim(),
      username,
      props.email.trim().toLowerCase(),
      props.passwordHash,
      createdAt,
      new Date(createdAt.getTime()),
    );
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

  get passwordHash(): string {
    return this._passwordHash;
  }

  get createdAt(): Date {
    return new Date(this._createdAt.getTime());
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt.getTime());
  }

  changeUsername(username: string, changedAt: Date): void {
    const validatedUsername = User.validateUsername(username);

    if (
      !(changedAt instanceof Date) ||
      Number.isNaN(changedAt.getTime()) ||
      changedAt.getTime() < this._updatedAt.getTime()
    ) {
      throw new Error('Invalid user update date');
    }

    if (validatedUsername === this._username) {
      return;
    }

    this._username = validatedUsername;
    this._updatedAt = new Date(changedAt.getTime());
  }

  private static validateUsername(username: string): string {
    if (typeof username !== 'string') {
      throw new InvalidUsernameError();
    }

    const normalizedUsername = username.trim();

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(normalizedUsername)) {
      throw new InvalidUsernameError();
    }

    return normalizedUsername;
  }
}
