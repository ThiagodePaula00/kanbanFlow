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
  const secondColumn = column();
  secondColumn.id = 'column-2';
  secondColumn.title = 'In Progress';
  secondColumn.position = 2000;
  const columnRows = [current, secondColumn];
  const manager = {
    find: vi.fn(async () => columnRows),
    save: vi.fn(async (_entity: unknown, values: BoardColumn[]) => {
      values.forEach((value, index) => {
        columnRows[index] = value;
        if (value.id === current.id) current = value;
      });
      return values;
    }),
    transaction: vi.fn(async (callback: (manager: typeof manager) => unknown) =>
      callback(manager),
    ),
  };
  const columns = {
    manager,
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

  return { service, columns, activities, realtime, boards, columnRows };
};

const actor = { id: 'user-1', name: 'Actor' } as never;

describe('ColumnsService board timestamps', () => {
  it('reorders columns and renumbers their positions', async () => {
    const context = buildService();

    await context.service.move('board-1', 'column-2', 0, actor);

    expect(context.columnRows.map((item) => [item.id, item.position])).toEqual([
      ['column-2', 1000],
      ['column-1', 2000],
    ]);
    expect(context.boards.update).toHaveBeenCalled();
    expect(context.realtime.emit).toHaveBeenCalledWith(
      'board-1',
      'column:updated',
      expect.objectContaining({ id: 'column-2', position: 1000 }),
    );
  });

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
