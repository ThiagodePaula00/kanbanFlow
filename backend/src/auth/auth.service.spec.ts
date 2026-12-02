import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AuthService } from './auth.service.js';

const uniqueViolation = () =>
  Object.assign(Object.create(QueryFailedError.prototype), {
    driverError: { code: '23505' },
  }) as QueryFailedError;

const buildService = () => {
  const users = {
    findByEmail: vi.fn(async (): Promise<unknown> => null),
    findById: vi.fn(async (): Promise<unknown> => ({
      id: 'user-1',
      name: 'Alex',
      email: 'alex@example.com',
      avatar: null,
    })),
    create: vi.fn(async (data: { name: string; email: string }) => ({
      id: 'user-1',
      ...data,
      avatar: null,
    })),
  };
  const jwt = {
    signAsync: vi.fn(async (payload: { typ: string }) =>
      payload.typ === 'access' ? 'access-token' : 'refresh-token',
    ),
    verifyAsync: vi.fn(),
  };
  const service = new AuthService(users as never, jwt as never);
  return { service, users, jwt };
};

const dto = {
  name: 'Alex',
  email: 'alex@example.com',
  password: 'password123',
};

describe('AuthService.register', () => {
  it('rejects an email that already exists', async () => {
    const { service, users } = buildService();
    users.findByEmail.mockResolvedValueOnce({ id: 'existing' });

    await expect(service.register(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(users.create).not.toHaveBeenCalled();
  });

  it('maps a concurrent unique violation to 409 instead of 500', async () => {
    const { service, users } = buildService();
    users.create.mockRejectedValueOnce(uniqueViolation());

    await expect(service.register(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('preserves unexpected database errors', async () => {
    const { service, users } = buildService();
    const outage = new Error('database unavailable');
    users.create.mockRejectedValueOnce(outage);

    await expect(service.register(dto)).rejects.toBe(outage);
  });

  it('returns the profile plus an access and a refresh token', async () => {
    const { service, jwt } = buildService();

    const session = await service.register(dto);

    expect(session.user.email).toBe('alex@example.com');
    expect(session.accessToken).toBe('access-token');
    expect(session.refreshToken).toBe('refresh-token');
    expect(jwt.signAsync).toHaveBeenCalledTimes(2);
  });
});

describe('AuthService.refresh', () => {
  it('rejects a missing refresh token', async () => {
    const { service } = buildService();
    await expect(service.refresh(null)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects an invalid or expired refresh token', async () => {
    const { service, jwt } = buildService();
    jwt.verifyAsync.mockRejectedValueOnce(new Error('jwt expired'));

    await expect(service.refresh('stale')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuses to exchange an access token', async () => {
    const { service, jwt, users } = buildService();
    jwt.verifyAsync.mockResolvedValueOnce({ sub: 'user-1', typ: 'access' });

    await expect(service.refresh('access-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(users.findById).not.toHaveBeenCalled();
  });

  it('rejects a refresh token whose user is gone', async () => {
    const { service, jwt, users } = buildService();
    jwt.verifyAsync.mockResolvedValueOnce({ sub: 'user-1', typ: 'refresh' });
    users.findById.mockResolvedValueOnce(null);

    await expect(service.refresh('refresh-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rotates both tokens for a valid refresh token', async () => {
    const { service, jwt } = buildService();
    jwt.verifyAsync.mockResolvedValueOnce({ sub: 'user-1', typ: 'refresh' });

    const session = await service.refresh('refresh-token');

    expect(session.user.id).toBe('user-1');
    expect(session.accessToken).toBe('access-token');
    expect(session.refreshToken).toBe('refresh-token');
    expect(jwt.signAsync).toHaveBeenCalledTimes(2);
  });
});
