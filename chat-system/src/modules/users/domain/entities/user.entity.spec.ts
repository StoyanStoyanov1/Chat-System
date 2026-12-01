import { User } from './user.entity';
import { InvalidUsernameError } from '../errors/invalid-username.error';

describe('User Entity', () => {
  const createdAt = new Date('2026-01-01T10:00:00.000Z');

  const createUser = (username = 'stoyan_123'): User => {
    return User.create({
      id: 'user-1',
      username,
      email: 'stoyan@example.com',
      createdAt,
    });
  };

  describe('create', () => {
    it('should create a user with valid properties', () => {
      const user = createUser();

      expect(user.id).toBe('user-1');
      expect(user.username).toBe('stoyan_123');
      expect(user.email).toBe('stoyan@example.com');
      expect(user.createdAt).toEqual(createdAt);
      expect(user.updatedAt).toEqual(createdAt);
    });

    it('should reject a username shorter than 3 characters', () => {
      expect(() => createUser('ab')).toThrow(InvalidUsernameError);
    });

    it('should reject a username longer than 30 characters', () => {
      expect(() => createUser('a'.repeat(31))).toThrow(
        InvalidUsernameError,
      );
    });

    it('should reject special characters', () => {
      expect(() => createUser('john@doe')).toThrow(
        InvalidUsernameError,
      );
    });

    it('should trim surrounding whitespace', () => {
      const user = createUser('  stoyan_123  ');

      expect(user.username).toBe('stoyan_123');
    });
  });

  describe('changeUsername', () => {
    it('should change a valid username and update the timestamp', () => {
      const user = createUser();
      const changedAt = new Date('2026-01-02T10:00:00.000Z');

      user.changeUsername('new_username', changedAt);

      expect(user.username).toBe('new_username');
      expect(user.updatedAt).toEqual(changedAt);
    });

    it('should not change the user if the new username is invalid', () => {
      const user = createUser();

      expect(() => user.changeUsername('a!', new Date())).toThrow(
        InvalidUsernameError,
      );

      expect(user.username).toBe('stoyan_123');
      expect(user.updatedAt).toEqual(createdAt);
    });

    it('should not update timestamp when username is unchanged', () => {
      const user = createUser();

      user.changeUsername('stoyan_123', new Date('2026-01-03'));

      expect(user.updatedAt).toEqual(createdAt);
    });
  });
});