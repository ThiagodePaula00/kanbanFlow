import {
  createParamDecorator,
  type ExecutionContext,
} from '@nestjs/common';
import type { User } from '../users/user.entity.js';

export type AuthenticatedRequest = {
  user: User;
  headers?: Record<string, string | string[] | undefined>;
};

/** Injects the user loaded by `JwtAuthGuard` into a controller handler. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): User => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);
