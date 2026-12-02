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
import { ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL } from './auth.cookies.js';
import type { LoginDto, RegisterDto } from './auth.dto.js';

/** PostgreSQL unique-constraint violation (duplicate email). */
const isUniqueViolation = (error: unknown) => {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string };
  }).driverError;
  return driverError?.code === '23505';
};

type AccessPayload = {
  sub: string;
  email: string;
  name: string;
  /** Distinguishes session tokens from refresh tokens. */
  typ: 'access';
};

type RefreshPayload = {
  sub: string;
  typ: 'refresh';
};

export type AuthSession = {
  user: ReturnType<typeof toUserView>;
  accessToken: string;
  refreshToken: string;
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

  /**
   * Exchanges a valid refresh token for a new pair. Rotation keeps the 30-day
   * window sliding, so an active user is never asked to sign in again, while a
   * stolen access token expires in minutes.
   */
  async refresh(token: string | null) {
    if (!token) throw new UnauthorizedException('Missing refresh token');

    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // An access token must never be usable as a refresh token, and vice versa.
    if (payload.typ !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    return this.session(user);
  }

  private async session(user: User): Promise<AuthSession> {
    const access: AccessPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      typ: 'access',
    };
    const refresh: RefreshPayload = { sub: user.id, typ: 'refresh' };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(access, { expiresIn: ACCESS_TOKEN_TTL }),
      this.jwt.signAsync(refresh, { expiresIn: REFRESH_TOKEN_TTL }),
    ]);

    return { user: toUserView(user), accessToken, refreshToken };
  }
}
