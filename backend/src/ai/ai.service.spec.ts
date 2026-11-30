import { AiService } from './ai.service.js';

const buildService = () => {
  const config = {
    get: vi.fn((key: string) =>
      key === 'GEMINI_API_KEY' ? undefined : undefined,
    ),
  };
  const board = {
    id: 'board-1',
    title: 'Launch',
    ownerId: 'owner-1',
  };
  const column = { id: 'column-1', boardId: 'board-1', title: 'To Do' };

  const boards = { update: vi.fn(async () => ({ affected: 1 })) };
  const columns = { find: vi.fn(async () => [column]) };
  const tasks = {
    findOne: vi.fn(async () => {
      throw new Error('generateTasks must not reload created tasks');
    }),
    find: vi.fn(async () => []),
    create: vi.fn((value: Record<string, unknown>) => value),
    save: vi.fn(async (value: Record<string, unknown>) => ({
      ...value,
      id: `task-${Math.random()}`,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    })),
    createQueryBuilder: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getRawOne: vi.fn(async () => ({ max: null })),
    })),
  };
  const columnsService = { require: vi.fn(async () => column) };
  const activities = { log: vi.fn(async () => ({})) };
  const realtime = { emit: vi.fn() };

  const service = new AiService(
    config as never,
    { findOne: vi.fn(async () => board), ...boards } as never,
    columns as never,
    tasks as never,
    columnsService as never,
    activities as never,
    realtime as never,
  );

  return { service, tasks, realtime, boards };
};

const actor = { id: 'user-1', name: 'Alex' } as never;

describe('AiService.generateTasks', () => {
  it('builds task views from saved entities without reloading each task', async () => {
    const { service, tasks, realtime } = buildService();

    const result = await service.generateTasks(
      'board-1',
      { goal: 'Launch the product', count: 3, columnId: 'column-1' },
      actor,
    );

    expect(tasks.findOne).not.toHaveBeenCalled();
    expect(result.tasks).toHaveLength(3);
    expect(result.tasks[0]).toMatchObject({
      columnId: 'column-1',
      column: 'To Do',
      assigneeId: null,
      owner: 'Unassigned',
      initials: '—',
    });
    expect(realtime.emit).toHaveBeenCalledTimes(3);
  });

  it('returns suggestions without persisting when no column is requested', async () => {
    const { service, tasks } = buildService();

    const result = await service.generateTasks(
      'board-1',
      { goal: 'Launch the product', count: 2 },
      actor,
    );

    expect(tasks.save).not.toHaveBeenCalled();
    expect(result.tasks).toHaveLength(2);
  });
});
