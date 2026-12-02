import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TaskPriority } from '../common/enums.js';
import { TasksService } from './tasks.service.js';
import type { Task } from './task.entity.js';

const task = (): Task =>
  ({
    id: 'task-1',
    boardId: 'board-1',
    columnId: 'column-1',
    title: 'Ship it',
    description: null,
    priority: TaskPriority.Medium,
    dueDate: null,
    assigneeId: 'member-1',
    createdById: 'user-1',
    position: 1000,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  }) as Task;

const buildService = (memberships: { userId: string }[] = []) => {
  let current = task();
  const secondTask = task();
  secondTask.id = 'task-2';
  secondTask.title = 'Review it';
  secondTask.position = 2000;
  const taskRows = [current, secondTask];
  const manager = {
    find: vi.fn(
      async (_entity: unknown, options: { where: { columnId: string } }) =>
        taskRows.filter((item) => item.columnId === options.where.columnId),
    ),
    save: vi.fn(async (_entity: unknown, values: Task[]) => {
      for (const value of values) {
        const index = taskRows.findIndex((item) => item.id === value.id);
        if (index >= 0) taskRows[index] = value;
        if (value.id === current.id) current = value;
      }
      return values;
    }),
    transaction: vi.fn(async (callback: (manager: typeof manager) => unknown) =>
      callback(manager),
    ),
  };
  const tasks = {
    manager,
    find: vi.fn(async ({ where }: { where: { columnId: string } }) =>
      taskRows.filter((item) => item.columnId === where.columnId),
    ),
    findOne: vi.fn(
      async ({ where }: { where: { id: string } }) =>
        taskRows.find((item) => item.id === where.id) ?? current,
    ),
    create: vi.fn((value: Partial<Task>) => value as Task),
    save: vi.fn(async (value: Task) => {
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
  const members = {
    findOne: vi.fn(
      async ({ where }: { where: { boardId: string; userId: string } }) =>
        memberships.find((item) => item.userId === where.userId)
          ? { ...where, role: 'member' }
          : null,
    ),
  };
  const column = { id: 'column-1', title: 'To Do' };
  const columns = {
    resolve: vi.fn(async () => column),
    require: vi.fn(async () => column),
    first: vi.fn(async () => column),
  };
  const activities = { log: vi.fn(async () => ({})) };
  const realtime = { emit: vi.fn() };
  const boards = { update: vi.fn(async () => ({ affected: 1 })) };

  const service = new TasksService(
    tasks as never,
    members as never,
    columns as never,
    activities as never,
    realtime as never,
    boards as never,
  );

  return {
    service,
    tasks,
    members,
    columns,
    activities,
    realtime,
    boards,
    taskRows,
  };
};

const actor = { id: 'user-1', name: 'Actor' } as never;

describe('TasksService.update assignee validation', () => {
  it('accepts an assignee who belongs to the board', async () => {
    const context = buildService([{ userId: 'member-2' }]);

    const view = await context.service.update(
      'board-1',
      'task-1',
      { assigneeId: 'member-2' },
      actor,
    );

    expect(view.assigneeId).toBe('member-2');
    expect(context.members.findOne).toHaveBeenCalledWith({
      where: { boardId: 'board-1', userId: 'member-2' },
    });
  });

  it('rejects an assignee who is not a board member', async () => {
    const context = buildService([]);

    await expect(
      context.service.update(
        'board-1',
        'task-1',
        { assigneeId: 'outsider' },
        actor,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(context.tasks.save).not.toHaveBeenCalled();
  });

  it('clears the assignee when null is sent', async () => {
    const context = buildService([{ userId: 'member-2' }]);

    const view = await context.service.update(
      'board-1',
      'task-1',
      { assigneeId: null },
      actor,
    );

    expect(view.assigneeId).toBeNull();
    expect(context.members.findOne).not.toHaveBeenCalled();
    expect(context.tasks.save).toHaveBeenCalled();
  });

  it('keeps the current assignee when the field is omitted', async () => {
    const context = buildService([]);

    const view = await context.service.update(
      'board-1',
      'task-1',
      { title: 'Renamed' },
      actor,
    );

    expect(view.assigneeId).toBe('member-1');
    expect(context.members.findOne).not.toHaveBeenCalled();
  });
});

describe('TasksService columns and board timestamps', () => {
  it('reorders tasks by index and persists spaced positions', async () => {
    const context = buildService([]);

    await context.service.move(
      'board-1',
      'task-1',
      { columnId: 'column-1', index: 1 },
      actor,
    );

    expect(context.taskRows.map((item) => [item.id, item.position])).toEqual([
      ['task-1', 2000],
      ['task-2', 1000],
    ]);
    expect(context.tasks.manager.save).toHaveBeenCalled();
    expect(context.realtime.emit).toHaveBeenCalledWith(
      'board-1',
      'task:moved',
      expect.objectContaining({ id: 'task-1', position: 2000 }),
    );
    expect(context.realtime.emit).toHaveBeenCalledWith(
      'board-1',
      'tasks:reordered',
      expect.arrayContaining([
        expect.objectContaining({ id: 'task-2', position: 1000 }),
        expect.objectContaining({ id: 'task-1', position: 2000 }),
      ]),
    );
  });

  it('rejects a task created with an unknown column', async () => {
    const context = buildService([]);
    context.columns.require.mockRejectedValueOnce(
      new NotFoundException('Column not found'),
    );

    await expect(
      context.service.create(
        'board-1',
        { title: 'Task', columnId: 'missing' },
        actor,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(context.columns.first).not.toHaveBeenCalled();
    expect(context.tasks.save).not.toHaveBeenCalled();
  });

  it('uses the first column only when no column is supplied', async () => {
    const context = buildService([]);

    await context.service.create('board-1', { title: 'Task' }, actor);

    expect(context.columns.first).toHaveBeenCalledWith('board-1');
    expect(context.columns.require).not.toHaveBeenCalled();
    expect(context.boards.update).toHaveBeenCalled();
  });

  it('bumps the board when a task is updated', async () => {
    const context = buildService([]);

    await context.service.update(
      'board-1',
      'task-1',
      { title: 'Renamed' },
      actor,
    );

    expect(context.boards.update).toHaveBeenCalledWith(
      { id: 'board-1' },
      { updatedAt: expect.any(Date) },
    );
  });

  it('does not save or bump the board when nothing changed', async () => {
    const context = buildService([]);

    await context.service.update(
      'board-1',
      'task-1',
      { title: 'Ship it' },
      actor,
    );

    expect(context.tasks.save).not.toHaveBeenCalled();
    expect(context.boards.update).not.toHaveBeenCalled();
    expect(context.activities.log).not.toHaveBeenCalled();
  });

  it('bumps the board when a task is deleted', async () => {
    const context = buildService([]);

    await context.service.remove('board-1', 'task-1', actor);

    expect(context.tasks.remove).toHaveBeenCalled();
    expect(context.boards.update).toHaveBeenCalled();
  });
});
