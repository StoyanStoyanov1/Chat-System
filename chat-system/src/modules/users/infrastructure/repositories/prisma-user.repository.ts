import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../../database/prisma.service';
import { DuplicateUserError } from '../../domain/errors/duplicate-user.error';
import { User } from '../../domain/entities/user.entity';
import type { UserRepository } from '../../domain/repositories/user.repository';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(user: User): Promise<void> {
    try {
      await this.prisma.user.upsert({
        where: { id: user.id },
        create: {
          id: user.id,
          username: user.username,
          email: user.email,
          passwordHash: user.passwordHash,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        update: {
          username: user.username,
          email: user.email,
          passwordHash: user.passwordHash,
          updatedAt: user.updatedAt,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new DuplicateUserError();
      }

      throw error;
    }
  }

  async findById(id: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { id } });

    return record === null ? null : this.toDomain(record);
  }

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    return record === null ? null : this.toDomain(record);
  }

  async findByUsername(username: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({
      where: { username: username.trim() },
    });

    return record === null ? null : this.toDomain(record);
  }

  private toDomain(record: {
    id: string;
    username: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
  }): User {
    return User.create({
      id: record.id,
      username: record.username,
      email: record.email,
      passwordHash: record.passwordHash,
      createdAt: record.createdAt,
    });
  }
}
