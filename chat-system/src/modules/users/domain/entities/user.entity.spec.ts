import { InvalidUsernameError } from '../errors/invalid-username.error';
import { User } from './user.entity';

describe('User Entity', () => {
  const createdAt = new Date('2026-01-01T10:00:00.000Z');

  function createUser(username = 'example_123'): User {
    return User.create({
      id: 'user-1',
      username,
      email: 'example@example.com',
      passwordHash: 'test-password-hash',
      createdAt: new Date(createdAt.getTime()),
    });
  }

  describe('create', () => {
    it('should create a user with valid properties', () => {
      const user = createUser();

      expect(user.id).toBe('user-1');
      expect(user.username).toBe('example_123');
      expect(user.email).toBe('example@example.com');
      expect(user.passwordHash).toBe('test-password-hash');
      expect(user.createdAt).toEqual(createdAt);
      expect(user.updatedAt).toEqual(createdAt);
    });

    it('should reject a username shorter than 3 characters', () => {
      expect(() => createUser('ab')).toThrow(InvalidUsernameError);
    });

    it('should reject a username longer than 30 characters', () => {
      expect(() => createUser('a'.repeat(31))).toThrow(InvalidUsernameError);
    });

    it('should reject special characters in username', () => {
      expect(() => createUser('john@doe')).toThrow(InvalidUsernameError);
    });

    it('should trim surrounding username whitespace', () => {
      const user = createUser('  example_123  ');

      expect(user.username).toBe('example_123');
    });

    it('should reject an empty username', () => {
      expect(() => createUser('')).toThrow(InvalidUsernameError);
    });

    it('should normalize email to lowercase', () => {
      const user = User.create({
        id: 'user-2',
        username: 'example_456',
        email: 'EXAMPLE@EXAMPLE.COM',
        passwordHash: 'test-password-hash',
        createdAt,
      });

      expect(user.email).toBe('example@example.com');
    });

    it('should reject an empty password hash', () => {
      expect(() =>
        User.create({
          id: 'user-1',
          username: 'example_123',
          email: 'example@example.com',
          passwordHash: '',
          createdAt,
        }),
      ).toThrow('Password hash cannot be empty');
    });

    it('should protect createdAt from external mutations', () => {
      const user = createUser();
      const date = user.createdAt;

      date.setFullYear(2030);

      expect(user.createdAt).toEqual(createdAt);
    });
  });

  describe('changeUsername', () => {
    it('should change a valid username and update the timestamp', () => {
      const user = createUser();
      const changedAt = new Date('2026-01-02T10:00:00.000Z');

      user.changeUsername('new_example', changedAt);

      expect(user.username).toBe('new_example');
      expect(user.updatedAt).toEqual(changedAt);
    });

    it('should not change the user if the new username is invalid', () => {
      const user = createUser();

      expect(() => user.changeUsername('a!', new Date('2026-01-02T10:00:00.000Z'))).toThrow(
        InvalidUsernameError,
      );

      expect(user.username).toBe('example_123');
      expect(user.updatedAt).toEqual(createdAt);
    });

    it('should not update timestamp when username is unchanged', () => {
      const user = createUser();

      user.changeUsername('example_123', new Date('2026-01-03T10:00:00.000Z'));

      expect(user.username).toBe('example_123');
      expect(user.updatedAt).toEqual(createdAt);
    });

    it('should protect updatedAt from external mutations', () => {
      const user = createUser();
      const date = user.updatedAt;

      date.setFullYear(2030);

      expect(user.updatedAt).toEqual(createdAt);
    });
  });
});
