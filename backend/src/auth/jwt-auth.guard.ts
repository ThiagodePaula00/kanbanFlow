import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from '../common/current-user.decorator.js';
import { UsersService } from '../users/users.service.js';

type JwtPayload = { sub: string; email: string; name: string };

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

    if (!token) throw new UnauthorizedException('Missing bearer token');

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

    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Invalid token subject');
    request.user = user;
    return true;
  }

  private extractToken(request: {
    headers?: Record<string, string | string[] | undefined>;
  }) {
    const header = request.headers?.authorization;
    if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
      return null;
    }
    return header.slice(7).trim() || null;
  }
}
