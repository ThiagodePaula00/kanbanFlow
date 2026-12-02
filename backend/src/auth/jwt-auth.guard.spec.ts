import { UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';

type Headers = Record<string, string>;

const contextFor = (headers: Headers = {}) => {
  const request: { headers: Headers; user?: unknown } = { headers };
  return {
    request,
    switchToHttp: () => ({ getRequest: () => request }),
  } as never;
};

const requestOf = (context: unknown) =>
  (context as { request: { user?: unknown } }).request;

const jwtError = (name: string) => Object.assign(new Error(name), { name });

const buildGuard = () => {
  const jwt = {
    verifyAsync: vi.fn(async () => ({
      sub: 'user-1',
      email: 'user@example.com',
      name: 'User',
      typ: 'access',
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
  it('rejects requests without a cookie or bearer token', async () => {
    const { guard } = buildGuard();
    await expect(guard.canActivate(contextFor())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects expired tokens as unauthorized', async () => {
    const { guard, jwt } = buildGuard();
    jwt.verifyAsync.mockRejectedValueOnce(jwtError('TokenExpiredError'));

    await expect(
      guard.canActivate(contextFor({ cookie: 'kf_access=expired' })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects malformed tokens as unauthorized', async () => {
    const { guard, jwt } = buildGuard();
    jwt.verifyAsync.mockRejectedValueOnce(jwtError('JsonWebTokenError'));

    await expect(
      guard.canActivate(contextFor({ authorization: 'Bearer malformed' })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('preserves unexpected internal errors', async () => {
    const { guard, jwt } = buildGuard();
    const outage = new Error('database unavailable');
    jwt.verifyAsync.mockRejectedValueOnce(outage);

    await expect(
      guard.canActivate(contextFor({ cookie: 'kf_access=token' })),
    ).rejects.toBe(outage);
  });

  it('rejects tokens whose subject no longer exists', async () => {
    const { guard, users } = buildGuard();
    users.findById.mockResolvedValueOnce(null);

    await expect(
      guard.canActivate(contextFor({ cookie: 'kf_access=token' })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a refresh token used as a session token', async () => {
    const { guard, jwt, users } = buildGuard();
    jwt.verifyAsync.mockResolvedValueOnce({ sub: 'user-1', typ: 'refresh' });

    await expect(
      guard.canActivate(contextFor({ cookie: 'kf_access=refresh-token' })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(users.findById).not.toHaveBeenCalled();
  });

  it('authenticates from the httpOnly cookie and loads the user', async () => {
    const { guard, jwt, users } = buildGuard();
    const context = contextFor({
      cookie: 'theme=dark; kf_access=cookie-token; kf_refresh=other',
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwt.verifyAsync).toHaveBeenCalledWith('cookie-token');
    expect(users.findById).toHaveBeenCalledWith('user-1');
    expect(requestOf(context).user).toEqual({ id: 'user-1' });
  });

  it('still accepts a bearer token for scripts and tooling', async () => {
    const { guard, jwt } = buildGuard();
    const context = contextFor({ authorization: 'Bearer script-token' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwt.verifyAsync).toHaveBeenCalledWith('script-token');
  });
});
