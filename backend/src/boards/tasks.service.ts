import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { touchBoard } from '../common/board-timestamp.js';
import { TaskPriority } from '../common/enums.js';
import {
  normalizePriority,
  parseDueDate,
  toTaskView,
} from '../common/mappers.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import type { User } from '../users/user.entity.js';
import { ActivitiesService } from './activities.service.js';
import { BoardMember } from './board-member.entity.js';
import { Board } from './board.entity.js';
import { Task } from './task.entity.js';
import { ColumnsService } from './columns.service.js';
import type {
  CreateTaskDto,
  MoveTaskDto,
  TaskQueryDto,
  UpdateTaskDto,
} from './boards.dto.js';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
    @InjectRepository(BoardMember)
    private readonly members: Repository<BoardMember>,
    private readonly columns: ColumnsService,
    private readonly activities: ActivitiesService,
    private readonly realtime: RealtimeService,
    @InjectRepository(Board)
    private readonly boards: Repository<Board>,
  ) {}

  async list(boardId: string, query: TaskQueryDto = {}) {
    const qb = this.tasks
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.column', 'col')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .where('task.board_id = :boardId', { boardId })
      .orderBy('col.position', 'ASC')
      .addOrderBy('task.position', 'ASC');

    const priority = normalizePriority(query.priority);
    if (priority) qb.andWhere('task.priority = :priority', { priority });
    if (query.assigneeId) {
      qb.andWhere('task.assignee_id = :assigneeId', {
        assigneeId: query.assigneeId,
      });
    }
    if (query.columnId) {
      qb.andWhere('task.column_id = :columnId', { columnId: query.columnId });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        new Brackets((where) => {
          where
            .where('task.title ILIKE :term', { term: `%${query.search}%` })
            .orWhere('task.description ILIKE :term', {
              term: `%${query.search}%`,
            });
        }),
      );
    }

    const tasks = await qb.getMany();
    return tasks.map(toTaskView);
  }

  async create(boardId: string, dto: CreateTaskDto, actor: User) {
    // A supplied column must exist; the first column is only a default when the
    // client deliberately omits the column identifier.
    const column =
      dto.columnId !== undefined || dto.column !== undefined
        ? await this.columns.require(boardId, dto)
        : await this.columns.first(boardId);

    const assigneeId = await this.resolveAssignee(
      boardId,
      dto.assigneeId,
      dto.owner,
    );

    const due = dto.due ?? dto.dueDate;

    const task = await this.tasks.save(
      this.tasks.create({
        boardId,
        columnId: column.id,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        priority: normalizePriority(dto.priority) ?? TaskPriority.Medium,
        dueDate: parseDueDate(due),
        assigneeId,
        createdById: actor.id,
        position: await this.nextPosition(column.id),
      }),
    );

    await touchBoard(this.boards, boardId);
    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'task.created',
      message: `${actor.name} added “${task.title}” to ${column.title}`,
      metadata: { taskId: task.id, columnId: column.id },
    });

    const view = await this.view(task.id);
    this.realtime.emit(boardId, 'task:created', view);
    return view;
  }

  async update(
    boardId: string,
    taskId: string,
    dto: UpdateTaskDto,
    actor: User,
  ) {
    const task = await this.require(boardId, taskId);
    let changed = false;

    if (dto.title !== undefined) {
      const title = dto.title.trim();
      if (title !== task.title) {
        task.title = title;
        changed = true;
      }
    }
    if (dto.description !== undefined) {
      const description = dto.description?.trim() || null;
      if (description !== task.description) {
        task.description = description;
        changed = true;
      }
    }
    if (dto.priority !== undefined) {
      const priority = normalizePriority(dto.priority) ?? task.priority;
      if (priority !== task.priority) {
        task.priority = priority;
        changed = true;
      }
    }

    const movedColumn =
      dto.columnId !== undefined || dto.column !== undefined
        ? await this.columns.require(boardId, dto)
        : null;
    if (movedColumn && movedColumn.id !== task.columnId) {
      task.columnId = movedColumn.id;
      task.position = await this.nextPosition(movedColumn.id);
      changed = true;
    }

    if (dto.due !== undefined || dto.dueDate !== undefined) {
      const dueDate = parseDueDate(dto.due ?? dto.dueDate);
      if ((dueDate?.getTime() ?? null) !== (task.dueDate?.getTime() ?? null)) {
        task.dueDate = dueDate;
        changed = true;
      }
    }

    if (dto.assigneeId !== undefined) {
      if (dto.assigneeId === null) {
        if (task.assigneeId !== null) {
          task.assigneeId = null;
          changed = true;
        }
      } else {
        const assigneeId = await this.resolveAssignee(boardId, dto.assigneeId);
        if (!assigneeId) {
          throw new BadRequestException(
            'Assignee must be a member of this board',
          );
        }
        if (assigneeId !== task.assigneeId) {
          task.assigneeId = assigneeId;
          changed = true;
        }
      }
    } else if (dto.owner !== undefined) {
      const assigneeId = await this.resolveAssignee(
        boardId,
        undefined,
        dto.owner,
        null,
      );
      if (assigneeId !== task.assigneeId) {
        task.assigneeId = assigneeId;
        changed = true;
      }
    }

    if (dto.position !== undefined && dto.position !== task.position) {
      task.position = dto.position;
      changed = true;
    }

    if (!changed) return this.view(task.id);

    await this.tasks.save(task);
    await touchBoard(this.boards, boardId);
    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'task.updated',
      message: `${actor.name} updated “${task.title}”`,
      metadata: { taskId: task.id },
    });

    const view = await this.view(task.id);
    this.realtime.emit(boardId, 'task:updated', view);
    return view;
  }

  async move(boardId: string, taskId: string, dto: MoveTaskDto, actor: User) {
    const task = await this.require(boardId, taskId);
    const target = await this.columns.require(boardId, dto);
    const changedColumn = target.id !== task.columnId;
    let reordered = false;
    if (dto.index !== undefined) {
      reordered = await this.tasks.manager.transaction(async (manager) => {
        const targetTasks = await manager.find(Task, {
          where: { columnId: target.id },
          order: { position: 'ASC' },
        });
        const originalOrder = targetTasks.map((item) => item.id);
        const nextOrder = targetTasks.filter((item) => item.id !== task.id);
        const index = Math.max(0, Math.min(dto.index!, nextOrder.length));
        nextOrder.splice(index, 0, task);

        const orderChanged =
          originalOrder.length !== nextOrder.length ||
          originalOrder.some((id, position) => id !== nextOrder[position]?.id);
        if (!changedColumn && !orderChanged) return false;

        nextOrder.forEach((item, position) => {
          item.columnId = target.id;
          item.position = (position + 1) * 1000;
        });
        await manager.save(Task, nextOrder);
        return true;
      });
      if (!reordered) return this.view(task.id);
    } else {
      const position = dto.position ?? (await this.nextPosition(target.id));
      if (!changedColumn && position === task.position) {
        return this.view(task.id);
      }

      task.columnId = target.id;
      task.position = position;
      await this.tasks.save(task);
    }

    await touchBoard(this.boards, boardId);

    if (changedColumn) {
      await this.activities.log({
        boardId,
        userId: actor.id,
        action: 'task.moved',
        message: `${actor.name} moved “${task.title}” to ${target.title}`,
        metadata: { taskId: task.id, columnId: target.id },
      });
    }

    const view = await this.view(task.id);
    if (reordered) {
      const orderedTasks = await this.tasks.find({
        where: { columnId: target.id },
        order: { position: 'ASC' },
        relations: { column: true, assignee: true },
      });
      const orderedViews = orderedTasks.map(toTaskView);
      this.realtime.emit(boardId, 'tasks:reordered', orderedViews);
      const movedView = orderedViews.find((item) => item.id === task.id);
      if (!movedView)
        throw new NotFoundException('Task not found after reorder');
      this.realtime.emit(boardId, 'task:moved', movedView);
    } else {
      this.realtime.emit(boardId, 'task:moved', view);
    }
    return view;
  }

  async remove(boardId: string, taskId: string, actor: User) {
    const task = await this.require(boardId, taskId);
    await this.tasks.remove(task);
    await touchBoard(this.boards, boardId);

    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'task.deleted',
      message: `${actor.name} deleted “${task.title}”`,
      metadata: { taskId },
    });

    this.realtime.emit(boardId, 'task:deleted', { id: taskId });
    return { id: taskId };
  }

  private async require(boardId: string, taskId: string) {
    const task = await this.tasks.findOne({ where: { id: taskId, boardId } });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  private async view(taskId: string) {
    const task = await this.tasks.findOne({
      where: { id: taskId },
      relations: { column: true, assignee: true },
    });
    if (!task) throw new NotFoundException('Task not found');
    return toTaskView(task);
  }

  private async nextPosition(columnId: string) {
    const raw = await this.tasks
      .createQueryBuilder('task')
      .select('MAX(task.position)', 'max')
      .where('task.column_id = :columnId', { columnId })
      .getRawOne<{ max: string | null }>();
    return (Number(raw?.max) || 0) + 1000;
  }

  /**
   * Resolves an assignee from an explicit id, a member name, or the actor.
   * Unknown names fall back to unassigned instead of failing the request.
   */
  private async resolveAssignee(
    boardId: string,
    assigneeId?: string,
    owner?: string,
    fallbackUserId?: string | null,
  ) {
    if (assigneeId) {
      const membership = await this.members.findOne({
        where: { boardId, userId: assigneeId },
      });
      return membership?.userId ?? null;
    }

    const name = owner?.trim();
    if (name) {
      const membership = await this.members
        .createQueryBuilder('member')
        .leftJoinAndSelect('member.user', 'assigneeUser')
        .where('member.board_id = :boardId', { boardId })
        .andWhere('LOWER(assigneeUser.name) = LOWER(:name)', { name })
        .getOne();
      if (membership) return membership.userId;
    }

    return fallbackUserId ?? null;
  }
}
