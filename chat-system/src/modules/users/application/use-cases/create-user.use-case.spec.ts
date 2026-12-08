import { ConflictException } from '@nestjs/common';
import { InMemoryUserRepository } from '../../infrastructure/repositories/in-memory-user.repository';
import { CreateUserUseCase } from './create-user.use-case';

describe('CreateUserUseCase', () => {
  let repository: InMemoryUserRepository;
  let useCase: CreateUserUseCase;

  const input = {
    username: 'example_123',
    email: 'example@example.com',
    passwordHash: 'test-password-hash',
  };

  beforeEach(() => {
    repository = new InMemoryUserRepository();
    useCase = new CreateUserUseCase(repository);
  });

  it('should create and save a user', async () => {
    const user = await useCase.execute(input);
    const savedUser = await repository.findById(user.id);

    expect(user.id).toEqual(expect.any(String));
    expect(user.username).toBe('example_123');
    expect(user.email).toBe('example@example.com');
    expect(savedUser).toBe(user);
  });

  it('should normalize the email before saving', async () => {
    const user = await useCase.execute({
      ...input,
      email: ' EXAMPLE@EXAMPLE.COM ',
    });

    expect(user.email).toBe('example@example.com');
  });

  it('should reject an already registered email', async () => {
    await useCase.execute(input);

    await expect(
      useCase.execute({
        ...input,
        username: 'another_example',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should reject an already registered username', async () => {
    await useCase.execute(input);

    await expect(
      useCase.execute({
        ...input,
        email: 'another@example.com',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should not save a user when email is already registered', async () => {
    await useCase.execute(input);

    await expect(
      useCase.execute({
        ...input,
        username: 'another_example',
      }),
    ).rejects.toThrow(ConflictException);

    const otherUser = await repository.findByUsername('another_example');

    expect(otherUser).toBeNull();
  });

  it('should not save a user when username is already registered', async () => {
    await useCase.execute(input);

    await expect(
      useCase.execute({
        ...input,
        email: 'another@example.com',
      }),
    ).rejects.toThrow(ConflictException);

    const otherUser = await repository.findByEmail('another@example.com');

    expect(otherUser).toBeNull();
  });
});
