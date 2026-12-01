import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { PublicUser, UserRecord } from './user.interface.js';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  created_at: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly database: DatabaseService) {}

  findByEmail(email: string): UserRecord | null {
    const row = this.database.connection
      .prepare(
        `SELECT id, name, email, password_hash, role, created_at
         FROM users
         WHERE lower(email) = lower(?)`,
      )
      .get(email.trim()) as UserRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  findById(id: number): PublicUser | null {
    const row = this.database.connection
      .prepare(
        `SELECT id, name, email, password_hash, role, created_at
         FROM users
         WHERE id = ?`,
      )
      .get(id) as UserRow | undefined;

    return row ? this.toPublicUser(this.mapRow(row)) : null;
  }

  create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role?: string;
  }): PublicUser {
    const result = this.database.connection
      .prepare(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES (?, ?, ?, ?)`,
      )
      .run(
        input.name.trim(),
        input.email.trim().toLowerCase(),
        input.passwordHash,
        input.role ?? 'user',
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load created user');
    }
    return created;
  }

  toPublicUser(user: UserRecord): PublicUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }

  private mapRow(row: UserRow): UserRecord {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    };
  }
}
