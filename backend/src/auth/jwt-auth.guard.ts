import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from '../common/current-user.decorator.js';
import { UsersService } from '../users/users.service.js';
import { ACCESS_TOKEN_COOKIE, readCookie } from './auth.cookies.js';

type JwtPayload = {
  sub: string;
  email: string;
  name: string;
  /** Session tokens carry `access`; refresh tokens must not authenticate. */
  typ?: string;
};

/**
 * `jsonwebtoken` exposes these subclasses without a stable import path in
 * `@nestjs/jwt`, so match their names to keep authentication errors distinct
 * from unexpected failures.
 */
const JWT_ERROR_NAMES = new Set([
  'JsonWebTokenError',
  'TokenExpiredError',
  'NotBeforeError',
]);

const isJwtTokenError = (error: unknown) =>
  error instanceof Error && JWT_ERROR_NAMES.has(error.name);

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) throw new UnauthorizedException('Missing session');

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch (error) {
      if (isJwtTokenError(error)) {
        throw new UnauthorizedException('Invalid or expired token');
      }
      // Database or configuration failures must not look like bad tokens.
      throw error;
    }

    if (payload.typ !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Invalid token subject');
    request.user = user;
    return true;
  }

  /**
   * Browser sessions use the httpOnly cookie. The bearer header stays
   * supported for scripts and API tooling, but the cookie is read first.
   */
  private extractToken(request: {
    headers?: Record<string, string | string[] | undefined>;
  }) {
    const cookie = readCookie(request.headers?.cookie, ACCESS_TOKEN_COOKIE);
    if (cookie) return cookie;

    const header = request.headers?.authorization;
    const value = Array.isArray(header) ? header[0] : header;
    if (typeof value !== 'string' || !value.startsWith('Bearer ')) {
      return null;
    }
    return value.slice(7).trim() || null;
  }
}
