import { Injectable } from '@nestjs/common';
import { User } from '../../domain/entities/user.entity';
import { UserRepository } from '../../domain/repositories/user.repository';

@Injectable()
export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  save(user: User): Promise<void> {
    this.users.set(user.id, user);

    return Promise.resolve();
  }

  findById(id: string): Promise<User | null> {
    return Promise.resolve(this.users.get(id) ?? null);
  }

  findByEmail(email: string): Promise<User | null> {
    const normalizedEmail = email.trim().toLowerCase();

    for (const user of this.users.values()) {
      if (user.email === normalizedEmail) {
        return Promise.resolve(user);
      }
    }

    return Promise.resolve(null);
  }

  findByUsername(username: string): Promise<User | null> {
    const normalizedUsername = username.trim();

    for (const user of this.users.values()) {
      if (user.username === normalizedUsername) {
        return Promise.resolve(user);
      }
    }

    return Promise.resolve(null);
  }
}
