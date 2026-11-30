import { BadRequestException } from '@nestjs/common';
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
  const tasks = {
    findOne: vi.fn(async () => current),
    save: vi.fn(async (value: Task) => {
      current = value;
      return value;
    }),
    remove: vi.fn(),
  };
  const members = {
    findOne: vi.fn(
      async ({ where }: { where: { boardId: string; userId: string } }) =>
        memberships.find((item) => item.userId === where.userId)
          ? { ...where, role: 'member' }
          : null,
    ),
  };
  const columns = { resolve: vi.fn(), require: vi.fn(), first: vi.fn() };
  const activities = { log: vi.fn(async () => ({})) };
  const realtime = { emit: vi.fn() };

  const service = new TasksService(
    tasks as never,
    members as never,
    columns as never,
    activities as never,
    realtime as never,
  );

  return { service, tasks, members };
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
