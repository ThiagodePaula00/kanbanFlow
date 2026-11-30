import { ConflictException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AuthService } from './auth.service.js';

const uniqueViolation = () =>
  Object.assign(Object.create(QueryFailedError.prototype), {
    driverError: { code: '23505' },
  }) as QueryFailedError;

const buildService = () => {
  const users = {
    findByEmail: vi.fn(async (): Promise<unknown> => null),
    create: vi.fn(async (data: { name: string; email: string }) => ({
      id: 'user-1',
      ...data,
      avatar: null,
    })),
  };
  const jwt = { signAsync: vi.fn(async () => 'signed-token') };
  const service = new AuthService(users as never, jwt as never);
  return { service, users };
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

  it('registers a new user and returns a session', async () => {
    const { service } = buildService();

    const session = await service.register(dto);

    expect(session.token).toBe('signed-token');
    expect(session.user.email).toBe('alex@example.com');
  });
});
