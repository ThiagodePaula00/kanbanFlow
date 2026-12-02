import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { UsersService } from './users.service.js';

const rows = [
  {
    id: 'user-1',
    name: 'Alex Morgan',
    email: 'alex@example.com',
    avatar: null,
  },
  {
    id: 'user-2',
    name: 'Jamie Lee',
    email: 'jamie@example.com',
    avatar: 'https://example.com/avatar.png',
  },
];

const buildService = (options: { rows?: unknown[]; user?: unknown } = {}) => {
  const qb = {
    addSelect: vi.fn(),
    where: vi.fn(),
    andWhere: vi.fn(),
    orderBy: vi.fn(),
    take: vi.fn(),
    getMany: vi.fn(async () => options.rows ?? rows),
    getOne: vi.fn(async () => options.user ?? null),
  };
  qb.addSelect.mockReturnValue(qb);
  qb.where.mockReturnValue(qb);
  qb.andWhere.mockReturnValue(qb);
  qb.orderBy.mockReturnValue(qb);
  qb.take.mockReturnValue(qb);

  const users = {
    createQueryBuilder: vi.fn(() => qb),
    delete: vi.fn(async () => ({ affected: 1 })),
  };
  return { service: new UsersService(users as never), users, qb };
};

describe('UsersService.search', () => {
  it('returns identification fields without email addresses', async () => {
    const { service } = buildService();

    const results = await service.search('alex', 'current-user');

    expect(results).toEqual([
      {
        id: 'user-1',
        name: 'Alex Morgan',
        avatar: null,
        initials: 'AM',
      },
      {
        id: 'user-2',
        name: 'Jamie Lee',
        avatar: 'https://example.com/avatar.png',
        initials: 'JL',
      },
    ]);
    expect(results[0]).not.toHaveProperty('email');
  });

  it('returns nothing for terms shorter than two characters', async () => {
    const { service, users } = buildService();

    await expect(service.search(' a ', 'current-user')).resolves.toEqual([]);
    expect(users.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('only searches users who share a board with the caller', async () => {
    const { service, qb } = buildService();

    await service.search('alex', 'current-user');

    const [sql, parameters] = qb.andWhere.mock.calls[0] as [
      string,
      { currentUserId: string },
    ];
    expect(sql).toContain('board_members');
    expect(parameters).toEqual({ currentUserId: 'current-user' });
  });

  it('escapes LIKE wildcards in the search term', async () => {
    const { service, qb } = buildService();

    await service.search('50%_off', 'current-user');

    const [, parameters] = qb.where.mock.calls[0] as [
      string,
      { term: string },
    ];
    expect(parameters.term).toBe('%50\\%\\_off%');
  });

  it('excludes the current user from the results', async () => {
    const { service } = buildService();

    const results = await service.search('alex', 'user-1');

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('user-2');
  });
});

describe('UsersService.remove', () => {
  const account = async (password: string) => ({
    id: 'user-1',
    name: 'Alex Morgan',
    email: 'alex@example.com',
    password: await hash(password, 4),
  });

  it('deletes the account when the current password matches', async () => {
    const user = await account('correct-horse');
    const { service, users } = buildService({ user });

    await service.remove('user-1', 'correct-horse');

    expect(users.delete).toHaveBeenCalledWith({ id: 'user-1' });
  });

  it('rejects a wrong password and deletes nothing', async () => {
    const user = await account('correct-horse');
    const { service, users } = buildService({ user });

    await expect(service.remove('user-1', 'wrong')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(users.delete).not.toHaveBeenCalled();
  });

  it('fails closed when the account no longer exists', async () => {
    const { service, users } = buildService({ user: null });

    await expect(service.remove('user-1', 'anything')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(users.delete).not.toHaveBeenCalled();
  });
});
