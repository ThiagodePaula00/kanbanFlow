import { UsersService } from './users.service.js';

const buildService = () => {
  const users = {
    find: vi.fn(async () => [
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
    ]),
  };
  return { service: new UsersService(users as never), users };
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
    expect(users.find).not.toHaveBeenCalled();
  });

  it('excludes the current user from the results', async () => {
    const { service } = buildService();

    const results = await service.search('alex', 'user-1');

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('user-2');
  });
});
