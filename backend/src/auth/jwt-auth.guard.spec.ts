import { UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const requestFor = (authorization?: string) => ({
  headers: authorization ? { authorization } : {},
});

const contextFor = (authorization?: string) => {
  const request = requestFor(authorization);
  return {
    request,
    switchToHttp: () => ({ getRequest: () => request }),
  } as never;
};

const jwtError = (name: string) => Object.assign(new Error(name), { name });

const buildGuard = () => {
  const jwt = {
    verifyAsync: vi.fn(async () => ({
      sub: 'user-1',
      email: 'user@example.com',
      name: 'User',
    })),
  };
  const users = {
    findById: vi.fn(async (): Promise<{ id: string } | null> => ({
      id: 'user-1',
    })),
  };
  const guard = new JwtAuthGuard(jwt as never, users as never);
  return { guard, jwt, users };
};

describe('JwtAuthGuard', () => {
  it('rejects requests without a bearer token', async () => {
    const { guard } = buildGuard();
    await expect(guard.canActivate(contextFor())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects expired tokens as unauthorized', async () => {
    const { guard, jwt } = buildGuard();
    jwt.verifyAsync.mockRejectedValueOnce(jwtError('TokenExpiredError'));

    await expect(
      guard.canActivate(contextFor('Bearer expired')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects malformed tokens as unauthorized', async () => {
    const { guard, jwt } = buildGuard();
    jwt.verifyAsync.mockRejectedValueOnce(jwtError('JsonWebTokenError'));

    await expect(
      guard.canActivate(contextFor('Bearer malformed')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('preserves unexpected internal errors', async () => {
    const { guard, jwt } = buildGuard();
    const outage = new Error('database unavailable');
    jwt.verifyAsync.mockRejectedValueOnce(outage);

    await expect(
      guard.canActivate(contextFor('Bearer token')),
    ).rejects.toBe(outage);
  });

  it('rejects tokens whose subject no longer exists', async () => {
    const { guard, users } = buildGuard();
    users.findById.mockResolvedValueOnce(null);

    await expect(
      guard.canActivate(contextFor('Bearer token')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('loads the user and allows a valid token', async () => {
    const { guard, users } = buildGuard();
    const context = contextFor('Bearer valid');
    const request = (context as unknown as { request: { user?: unknown } })
      .request;

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(users.findById).toHaveBeenCalledWith('user-1');
    expect(request.user).toEqual({ id: 'user-1' });
  });
});
