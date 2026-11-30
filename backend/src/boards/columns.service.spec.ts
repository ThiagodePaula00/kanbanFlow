import { ColumnsService } from './columns.service.js';
import type { BoardColumn } from './column.entity.js';

const column = (): BoardColumn =>
  ({
    id: 'column-1',
    boardId: 'board-1',
    title: 'To Do',
    position: 1000,
    color: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  }) as BoardColumn;

const buildService = () => {
  let current = column();
  const columns = {
    findOne: vi.fn(async () => current),
    create: vi.fn((value: Partial<BoardColumn>) => value as BoardColumn),
    save: vi.fn(async (value: BoardColumn) => {
      current = value;
      return value;
    }),
    remove: vi.fn(async () => undefined),
    createQueryBuilder: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getRawOne: vi.fn(async () => ({ max: null })),
    })),
  };
  const activities = { log: vi.fn(async () => ({})) };
  const realtime = { emit: vi.fn() };
  const boards = { update: vi.fn(async () => ({ affected: 1 })) };

  const service = new ColumnsService(
    columns as never,
    activities as never,
    realtime as never,
    boards as never,
  );

  return { service, columns, activities, boards };
};

const actor = { id: 'user-1', name: 'Actor' } as never;

describe('ColumnsService board timestamps', () => {
  it('bumps the board when a column is created', async () => {
    const context = buildService();

    await context.service.create('board-1', { title: 'Review' }, actor);

    expect(context.boards.update).toHaveBeenCalled();
  });

  it('bumps the board when a column is updated', async () => {
    const context = buildService();

    await context.service.update(
      'board-1',
      'column-1',
      { title: 'Doing' },
      actor,
    );

    expect(context.columns.save).toHaveBeenCalled();
    expect(context.boards.update).toHaveBeenCalled();
  });

  it('does not save or bump the board when nothing changed', async () => {
    const context = buildService();

    await context.service.update(
      'board-1',
      'column-1',
      { title: 'To Do' },
      actor,
    );

    expect(context.columns.save).not.toHaveBeenCalled();
    expect(context.boards.update).not.toHaveBeenCalled();
    expect(context.activities.log).not.toHaveBeenCalled();
  });

  it('bumps the board when a column is deleted', async () => {
    const context = buildService();

    await context.service.remove('board-1', 'column-1', actor);

    expect(context.columns.remove).toHaveBeenCalled();
    expect(context.boards.update).toHaveBeenCalled();
  });
});
