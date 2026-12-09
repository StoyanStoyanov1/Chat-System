import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CreateUserUseCase } from '../../../users/application/use-cases/create-user.use-case';
import { GetUserByEmailUseCase } from '../../../users/application/use-cases/get-user-by-email.use-case';
import { InMemoryUserRepository } from '../../../users/infrastructure/repositories/in-memory-user.repository';
import { Argon2PasswordHasher } from '../../infrastructure/security/argon2-password-hasher';
import { LoginUseCase } from './login.use-case';
import { RegisterUseCase } from './register.use-case';

describe('Auth Use Cases', () => {
  let registerUseCase: RegisterUseCase;
  let loginUseCase: LoginUseCase;
  let repository: InMemoryUserRepository;

  const input = {
    username: 'example_123',
    email: 'example@example.com',
    password: 'SecurePassword123!',
  };

  beforeEach(() => {
    repository = new InMemoryUserRepository();

    const passwordHasher = new Argon2PasswordHasher();
    const createUserUseCase = new CreateUserUseCase(repository);
    const getUserByEmailUseCase = new GetUserByEmailUseCase(repository);

    const jwtService = new JwtService({
      secret: 'unit-test-secret-with-at-least-32-characters',
      signOptions: {
        expiresIn: '15m',
      },
    });

    registerUseCase = new RegisterUseCase(createUserUseCase, passwordHasher);

    loginUseCase = new LoginUseCase(getUserByEmailUseCase, passwordHasher, jwtService);
  });

  it('should register a user with a hashed password', async () => {
    const user = await registerUseCase.execute(input);

    expect(user.username).toBe('example_123');
    expect(user.email).toBe('example@example.com');
    expect(user.passwordHash).not.toBe(input.password);
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it('should reject duplicate email registration', async () => {
    await registerUseCase.execute(input);

    await expect(
      registerUseCase.execute({
        ...input,
        username: 'another_example',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should reject duplicate username registration', async () => {
    await registerUseCase.execute(input);

    await expect(
      registerUseCase.execute({
        ...input,
        email: 'another@example.com',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should log in with valid credentials', async () => {
    await registerUseCase.execute(input);

    const result = await loginUseCase.execute({
      email: input.email,
      password: input.password,
    });

    expect(result.tokenType).toBe('Bearer');
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.accessToken.split('.')).toHaveLength(3);
  });

  it('should reject an incorrect password', async () => {
    await registerUseCase.execute(input);

    await expect(
      loginUseCase.execute({
        email: input.email,
        password: 'IncorrectPassword123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject an unknown email', async () => {
    await expect(
      loginUseCase.execute({
        email: 'missing@example.com',
        password: input.password,
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
