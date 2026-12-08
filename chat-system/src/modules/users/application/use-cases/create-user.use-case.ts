import { randomUUID } from 'node:crypto';
import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { User } from '../../domain/entities/user.entity';
import type { UserRepository } from '../../domain/repositories/user.repository';
import { USER_REPOSITORY } from '../tokens/user-repository.token';

export interface CreateUserInput {
  username: string;
  email: string;
  passwordHash: string;
}

@Injectable()
export class CreateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(input: CreateUserInput): Promise<User> {
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim();

    const existingEmail = await this.userRepository.findByEmail(email);

    if (existingEmail !== null) {
      throw new ConflictException('Email already exists');
    }

    const existingUsername = await this.userRepository.findByUsername(username);

    if (existingUsername !== null) {
      throw new ConflictException('Username already exists');
    }

    const user = User.create({
      id: randomUUID(),
      username,
      email,
      passwordHash: input.passwordHash,
      createdAt: new Date(),
    });

    await this.userRepository.save(user);

    return user;
  }
}
