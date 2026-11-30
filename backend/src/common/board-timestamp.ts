import type { Repository } from 'typeorm';
import type { Board } from '../boards/board.entity.js';

/**
 * Marks a board as changed after a related mutation (task, column or member).
 * `Repository.update` does not trigger `@UpdateDateColumn`, so the timestamp is
 * set explicitly.
 */
export const touchBoard = (boards: Repository<Board>, boardId: string) =>
  boards.update({ id: boardId }, { updatedAt: new Date() });
