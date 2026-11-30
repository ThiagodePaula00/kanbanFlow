import { ForbiddenException } from '@nestjs/common';
import type { BoardRole } from '../common/enums.js';
import { BoardRole as Role } from '../common/enums.js';
import { BoardsService } from './boards.service.js';
import type { BoardMember } from './board-member.entity.js';
import type { Board } from './board.entity.js';

type Membership = Partial<BoardMember> & {
  boardId: string;
  userId: string;
  role: BoardRole;
};

const board = (): Board =>
  ({
    id: 'board-1',
    title: 'Launch',
    ownerId: 'owner-1',
    updatedAt: new Date(0),
  }) as Board;

const buildService = (options: {
  board: Board;
  memberships: Membership[];
  emails?: Record<string, { id: string; name: string; email: string }>;
}) => {
  const memberships = options.memberships;

  const boards = {
    findOne: vi.fn(async () => options.board),
    save: vi.fn(async (value: Board) => value),
    update: vi.fn(async () => ({ affected: 1 })),
  };

  const members = {
    findOne: vi.fn(
      async ({
        where,
      }: {
        where: { boardId: string; userId: string };
        relations?: unknown;
      }) =>
        memberships.find(
          (item) =>
            item.boardId === where.boardId && item.userId === where.userId,
        ) ?? null,
    ),
    create: vi.fn((value: Membership) => value),
    save: vi.fn(async (value: Membership) => {
      const index = memberships.findIndex(
        (item) =>
          item.boardId === value.boardId && item.userId === value.userId,
      );
      if (index >= 0) memberships[index] = value;
      else memberships.push(value);
      return value;
    }),
    remove: vi.fn(async (value: Membership) => value),
  };

  const users = {
    findByEmail: vi.fn(async (email: string) => {
      const found = options.emails?.[email];
      return found
        ? { ...found, avatar: null, password: undefined }
        : null;
    }),
  };

  const activities = { log: vi.fn(async () => ({})) };
  const realtime = { emit: vi.fn() };

  const service = new BoardsService(
    boards as never,
    members as never,
    {} as never,
    {} as never,
    {} as never,
    users as never,
    activities as never,
    realtime as never,
    {} as never,
  );

  return { service, boards, members, users, activities };
};

const actor = {
  id: 'admin-1',
  name: 'Admin',
  email: 'admin@example.com',
  avatar: null,
} as never;

const owner = {
  id: 'owner-1',
  name: 'Owner',
  email: 'owner@example.com',
  avatar: null,
} as never;

const target = {
  id: 'user-2',
  name: 'Target',
  email: 'target@example.com',
};

describe('BoardsService.addMember ownership rules', () => {
  it('rejects an admin promoting another user to owner', async () => {
    const context = buildService({
      board: board(),
      memberships: [
        { boardId: 'board-1', userId: 'owner-1', role: Role.Owner },
        { boardId: 'board-1', userId: 'admin-1', role: Role.Admin },
      ],
      emails: { 'target@example.com': target },
    });

    await expect(
      context.service.addMember(
        'board-1',
        { email: 'target@example.com', role: Role.Owner },
        actor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(context.members.save).not.toHaveBeenCalled();
    expect(context.boards.save).not.toHaveBeenCalled();
  });

  it('rejects an admin promoting themselves to owner', async () => {
    const context = buildService({
      board: board(),
      memberships: [
        { boardId: 'board-1', userId: 'owner-1', role: Role.Owner },
        { boardId: 'board-1', userId: 'admin-1', role: Role.Admin },
      ],
      emails: {
        'admin@example.com': {
          id: 'admin-1',
          name: 'Admin',
          email: 'admin@example.com',
        },
      },
    });

    await expect(
      context.service.addMember(
        'board-1',
        { email: 'admin@example.com', role: Role.Owner },
        actor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(context.members.save).not.toHaveBeenCalled();
  });

  it('rejects an admin changing the current owner role', async () => {
    const context = buildService({
      board: board(),
      memberships: [
        { boardId: 'board-1', userId: 'owner-1', role: Role.Owner },
        { boardId: 'board-1', userId: 'admin-1', role: Role.Admin },
      ],
      emails: {
        'owner@example.com': {
          id: 'owner-1',
          name: 'Owner',
          email: 'owner@example.com',
        },
      },
    });

    await expect(
      context.service.addMember(
        'board-1',
        { email: 'owner@example.com', role: Role.Member },
        actor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lets the owner transfer ownership and demotes the previous owner', async () => {
    const current = board();
    const context = buildService({
      board: current,
      memberships: [
        { boardId: 'board-1', userId: 'owner-1', role: Role.Owner },
        { boardId: 'board-1', userId: 'user-2', role: Role.Member },
      ],
      emails: { 'target@example.com': target },
    });

    const view = await context.service.addMember(
      'board-1',
      { email: 'target@example.com', role: Role.Owner },
      owner,
    );

    expect(context.boards.save).toHaveBeenCalled();
    expect(current.ownerId).toBe('user-2');
    expect(
      context.members.save.mock.calls.some(
        ([member]: [Membership]) =>
          member.userId === 'owner-1' && member.role === Role.Admin,
      ),
    ).toBe(true);
    expect(view.role).toBe(Role.Owner);
  });

  it('lets the owner add a regular member without transferring ownership', async () => {
    const context = buildService({
      board: board(),
      memberships: [
        { boardId: 'board-1', userId: 'owner-1', role: Role.Owner },
      ],
      emails: { 'target@example.com': target },
    });

    const view = await context.service.addMember(
      'board-1',
      { email: 'target@example.com' },
      owner,
    );

    expect(view.role).toBe(Role.Member);
    expect(context.boards.findOne).toHaveBeenCalled();
    expect(context.boards.save).not.toHaveBeenCalled();
    expect(context.boards.update).toHaveBeenCalled();
  });

  it('rejects a regular member inviting users', async () => {
    const context = buildService({
      board: board(),
      memberships: [
        { boardId: 'board-1', userId: 'owner-1', role: Role.Owner },
        { boardId: 'board-1', userId: 'admin-1', role: Role.Member },
      ],
      emails: { 'target@example.com': target },
    });

    await expect(
      context.service.addMember(
        'board-1',
        { email: 'target@example.com' },
        actor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
