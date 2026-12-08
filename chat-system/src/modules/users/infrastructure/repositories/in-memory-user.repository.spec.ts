import { User } from '../../domain/entities/user.entity';
import { InMemoryUserRepository } from './in-memory-user.repository';

describe('InMemoryUserRepository', () => {
  let repository: InMemoryUserRepository;

  function createUser(
    id = 'user-1',
    username = 'example_123',
    email = 'example@example.com',
  ): User {
    return User.create({
      id,
      username,
      email,
      passwordHash: 'test-password-hash',
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });
  }

  beforeEach(() => {
    repository = new InMemoryUserRepository();
  });

  describe('save', () => {
    it('should save a user', async () => {
      const user = createUser();

      await repository.save(user);

      const savedUser = await repository.findById(user.id);

      expect(savedUser).toBe(user);
    });

    it('should update an existing user with the same id', async () => {
      const originalUser = createUser();
      const updatedUser = createUser('user-1', 'example_456', 'updated@example.com');

      await repository.save(originalUser);
      await repository.save(updatedUser);

      const savedUser = await repository.findById('user-1');

      expect(savedUser).toBe(updatedUser);
    });
  });

  describe('findById', () => {
    it('should find a user by id', async () => {
      const user = createUser();

      await repository.save(user);

      const result = await repository.findById('user-1');

      expect(result).toBe(user);
    });

    it('should return null when the user does not exist', async () => {
      const result = await repository.findById('missing-user');

      expect(result).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('should find a user by email', async () => {
      const user = createUser();

      await repository.save(user);

      const result = await repository.findByEmail('example@example.com');

      expect(result).toBe(user);
    });

    it('should find a user regardless of email casing', async () => {
      const user = createUser();

      await repository.save(user);

      const result = await repository.findByEmail(' EXAMPLE@EXAMPLE.COM ');

      expect(result).toBe(user);
    });

    it('should return null when the email does not exist', async () => {
      const result = await repository.findByEmail('missing@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findByUsername', () => {
    it('should find a user by username', async () => {
      const user = createUser();

      await repository.save(user);

      const result = await repository.findByUsername('example_123');

      expect(result).toBe(user);
    });

    it('should trim surrounding whitespace when searching by username', async () => {
      const user = createUser();

      await repository.save(user);

      const result = await repository.findByUsername('  example_123  ');

      expect(result).toBe(user);
    });

    it('should return null when the username does not exist', async () => {
      const result = await repository.findByUsername('missing_user');

      expect(result).toBeNull();
    });
  });

  describe('repository isolation', () => {
    it('should start with an empty collection', async () => {
      const firstRepository = new InMemoryUserRepository();
      const secondRepository = new InMemoryUserRepository();

      await firstRepository.save(createUser());

      expect(await firstRepository.findById('user-1')).not.toBeNull();
      expect(await secondRepository.findById('user-1')).toBeNull();
    });
  });
});
