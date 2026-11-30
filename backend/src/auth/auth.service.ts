import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { QueryFailedError } from 'typeorm';
import { toUserView } from '../common/mappers.js';
import { UsersService } from '../users/users.service.js';
import type { User } from '../users/user.entity.js';
import type { LoginDto, RegisterDto } from './auth.dto.js';

/** PostgreSQL unique-constraint violation (duplicate email). */
const isUniqueViolation = (error: unknown) => {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string };
  }).driverError;
  return driverError?.code === '23505';
};

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already in use');

    let user: User;
    try {
      user = await this.users.create({
        name: dto.name.trim(),
        email: dto.email,
        password: await hash(dto.password, 10),
      });
    } catch (error) {
      // The pre-check above is racy: a concurrent request can insert the same
      // email between the lookup and this insert. Translate the constraint.
      if (isUniqueViolation(error)) {
        throw new ConflictException('Email already in use');
      }
      throw error;
    }

    return this.session(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByEmail(dto.email, true);
    const valid = user
      ? await compare(dto.password, user.password)
      : false;

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.session(user);
  }

  private async session(user: User) {
    const token = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      name: user.name,
    });

    return { user: toUserView(user), token };
  }
}
