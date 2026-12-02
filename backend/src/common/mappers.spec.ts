import type { Activity } from '../boards/activity.entity.js';
import { toActivityView } from './mappers.js';

const activity = {
  id: 'activity-1',
  boardId: 'board-1',
  userId: 'user-1',
  action: 'task.created',
  message: 'Alex Morgan created “Ship the beta”',
  metadata: { taskId: 'task-1' },
  createdAt: new Date('2026-01-02T03:04:05.000Z'),
  user: {
    id: 'user-1',
    name: 'Alex Morgan',
    email: 'alex@example.com',
    avatar: null,
    password: 'bcrypt-hash',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  },
} as unknown as Activity;

describe('toActivityView', () => {
  it('includes the board id so clients can scope live events', () => {
    expect(toActivityView(activity).boardId).toBe('board-1');
  });

  it('never exposes the acting user password hash', () => {
    const view = toActivityView(activity);

    expect(view.user?.name).toBe('Alex Morgan');
    expect(view.user).not.toHaveProperty('password');
  });

  it('maps the activity payload the client renders', () => {
    const view = toActivityView(activity);

    expect(view).toMatchObject({
      id: 'activity-1',
      action: 'task.created',
      message: 'Alex Morgan created “Ship the beta”',
      metadata: { taskId: 'task-1' },
    });
    expect(view.at).toEqual(activity.createdAt);
  });
});
