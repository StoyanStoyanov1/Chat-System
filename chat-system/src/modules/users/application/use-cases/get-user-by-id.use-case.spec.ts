import { NotFoundException } from '@nestjs/common';
import { User } from '../../domain/entities/user.entity';
import { InMemoryUserRepository } from '../../infrastructure/repositories/in-memory-user.repository';
import { GetUserByIdUseCase } from './get-user-by-id.use-case';

describe('GetUserByIdUseCase', () => {
  let repository: InMemoryUserRepository;
  let useCase: GetUserByIdUseCase;

  beforeEach(() => {
    repository = new InMemoryUserRepository();
    useCase = new GetUserByIdUseCase(repository);
  });

  it('should return an existing user', async () => {
    const user = User.create({
      id: 'user-1',
      username: 'example_123',
      email: 'example@example.com',
      passwordHash: 'test-password-hash',
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    await repository.save(user);

    await expect(useCase.execute(user.id)).resolves.toBe(user);
  });

  it('should throw NotFoundException for a missing user', async () => {
    await expect(useCase.execute('missing-user')).rejects.toThrow(NotFoundException);
  });
});
