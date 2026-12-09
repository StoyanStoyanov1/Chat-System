import { Inject, Injectable } from '@nestjs/common';
import { CreateUserUseCase } from '../../../users/application/use-cases/create-user.use-case';
import type { User } from '../../../users/domain/entities/user.entity';
import type { PasswordHasher } from '../contracts/password-hasher';
import { PASSWORD_HASHER } from '../tokens/password-hasher.token';

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
}

@Injectable()
export class RegisterUseCase {
  constructor(
    private readonly createUserUseCase: CreateUserUseCase,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(input: RegisterInput): Promise<User> {
    const passwordHash = await this.passwordHasher.hash(input.password);

    return this.createUserUseCase.execute({
      username: input.username,
      email: input.email,
      passwordHash,
    });
  }
}
