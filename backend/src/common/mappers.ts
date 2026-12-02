import type { Board } from '../boards/board.entity.js';
import type { BoardMember } from '../boards/board-member.entity.js';
import type { BoardColumn } from '../boards/column.entity.js';
import type { Task } from '../boards/task.entity.js';
import type { Activity } from '../boards/activity.entity.js';
import type { Invitation } from '../boards/invitation.entity.js';
import { TaskPriority } from './enums.js';
import type { User } from '../users/user.entity.js';

export const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('') || '?';

const priorityLabels: Record<TaskPriority, string> = {
  [TaskPriority.Low]: 'Low',
  [TaskPriority.Medium]: 'Medium',
  [TaskPriority.High]: 'High',
  [TaskPriority.Urgent]: 'Urgent',
};

/** Accepts `high`, `High` or an empty value and returns a valid enum member. */
export const normalizePriority = (
  value?: string | null,
): TaskPriority | undefined => {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  return (Object.values(TaskPriority) as string[]).includes(normalized)
    ? (normalized as TaskPriority)
    : undefined;
};

export const toDateOnly = (date: Date | string | null) => {
  if (!date) return '';
  const value = typeof date === 'string' ? new Date(date) : date;
  return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
};

export const parseDueDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const date = new Date(
    value.length === 10 ? `${value}T12:00:00.000Z` : value,
  );
  return Number.isNaN(date.getTime()) ? null : date;
};

export const toUserView = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar ?? null,
  initials: initialsOf(user.name),
});

export const toBoardView = (
  board: Board,
  extras: { taskCount?: number; memberCount?: number; isOwner?: boolean } = {},
) => ({
  id: board.id,
  title: board.title,
  description: board.description ?? null,
  color: board.color ?? null,
  ownerId: board.ownerId,
  createdAt: board.createdAt,
  updatedAt: board.updatedAt,
  ...extras,
});

export const toColumnView = (column: BoardColumn) => ({
  id: column.id,
  title: column.title,
  // The web client identifies columns by `name`; keep both for compatibility.
  name: column.title,
  position: column.position,
  color: column.color ?? '',
});

export const toTaskView = (task: Task) => ({
  id: task.id,
  boardId: task.boardId,
  columnId: task.columnId,
  column: task.column?.title ?? '',
  title: task.title,
  description: task.description ?? null,
  priority: priorityLabels[task.priority] ?? 'Medium',
  due: toDateOnly(task.dueDate),
  dueDate: task.dueDate ? task.dueDate.toISOString() : null,
  assigneeId: task.assigneeId ?? null,
  owner: task.assignee?.name ?? 'Unassigned',
  initials: task.assignee ? initialsOf(task.assignee.name) : '—',
  position: task.position,
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
});

export const toMemberView = (member: BoardMember) => ({
  id: member.userId,
  userId: member.userId,
  name: member.user?.name ?? '',
  email: member.user?.email ?? '',
  avatar: member.user?.avatar ?? null,
  initials: initialsOf(member.user?.name ?? ''),
  role: member.role,
  joinedAt: member.joinedAt,
});

export const toInvitationView = (invitation: Invitation) => ({
  id: invitation.id,
  boardId: invitation.boardId,
  boardTitle: invitation.board?.title ?? '',
  boardColor: invitation.board?.color ?? null,
  role: invitation.role,
  status: invitation.status,
  createdAt: invitation.createdAt,
  inviter: invitation.inviter ? toUserView(invitation.inviter) : null,
});

export const toActivityView = (activity: Activity) => ({
  id: activity.id,
  boardId: activity.boardId,
  action: activity.action,
  message: activity.message,
  metadata: activity.metadata ?? null,
  at: activity.createdAt,
  createdAt: activity.createdAt,
  user: activity.user ? toUserView(activity.user) : null,
});
