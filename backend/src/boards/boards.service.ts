import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { touchBoard } from '../common/board-timestamp.js';
import { BoardRole } from '../common/enums.js';
import {
  toBoardView,
  toColumnView,
  toMemberView,
  toTaskView,
  toUserView,
} from '../common/mappers.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { ActivitiesService } from './activities.service.js';
import { Activity } from './activity.entity.js';
import { canManageMembers } from './board-access.guard.js';
import { BoardMember } from './board-member.entity.js';
import { Board } from './board.entity.js';
import { BoardColumn } from './column.entity.js';
import { Task } from './task.entity.js';
import type { AddMemberDto, CreateBoardDto, UpdateBoardDto } from './boards.dto.js';

const DEFAULT_COLUMNS = ['To Do', 'In Progress', 'Review', 'Done'];

@Injectable()
export class BoardsService {
  constructor(
    @InjectRepository(Board)
    private readonly boards: Repository<Board>,
    @InjectRepository(BoardMember)
    private readonly members: Repository<BoardMember>,
    @InjectRepository(BoardColumn)
    private readonly columns: Repository<BoardColumn>,
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
    @InjectRepository(Activity)
    private readonly activities: Repository<Activity>,
    private readonly users: UsersService,
    private readonly activitiesService: ActivitiesService,
    private readonly realtime: RealtimeService,
    private readonly dataSource: DataSource,
  ) {}

  async list(user: User) {
    const boards = await this.boards
      .createQueryBuilder('board')
      .innerJoin(BoardMember, 'membership', 'membership.board_id = board.id')
      .where('membership.user_id = :userId', { userId: user.id })
      .orderBy('board.updated_at', 'DESC')
      .getMany();

    if (!boards.length) return [];
    const ids = boards.map((board) => board.id);

    const [taskCounts, memberCounts] = await Promise.all([
      this.tasks
        .createQueryBuilder('task')
        .select('task.board_id', 'boardId')
        .addSelect('COUNT(*)', 'count')
        .where('task.board_id IN (:...ids)', { ids })
        .groupBy('task.board_id')
        .getRawMany<{ boardId: string; count: string }>(),
      this.members
        .createQueryBuilder('member')
        .select('member.board_id', 'boardId')
        .addSelect('COUNT(*)', 'count')
        .where('member.board_id IN (:...ids)', { ids })
        .groupBy('member.board_id')
        .getRawMany<{ boardId: string; count: string }>(),
    ]);

    const taskMap = new Map(taskCounts.map((row) => [row.boardId, Number(row.count)]));
    const memberMap = new Map(
      memberCounts.map((row) => [row.boardId, Number(row.count)]),
    );

    return boards.map((board) =>
      toBoardView(board, {
        taskCount: taskMap.get(board.id) ?? 0,
        memberCount: memberMap.get(board.id) ?? 0,
        isOwner: board.ownerId === user.id,
      }),
    );
  }

  async create(user: User, dto: CreateBoardDto) {
    const board = await this.dataSource.transaction(async (manager) => {
      const created = await manager.save(
        manager.create(Board, {
          title: dto.title.trim(),
          description: dto.description?.trim() || null,
          color: dto.color ?? null,
          ownerId: user.id,
        }),
      );

      await manager.save(
        manager.create(BoardMember, {
          boardId: created.id,
          userId: user.id,
          role: BoardRole.Owner,
        }),
      );

      await manager.save(
        DEFAULT_COLUMNS.map((title, index) =>
          manager.create(BoardColumn, {
            boardId: created.id,
            title,
            position: (index + 1) * 1000,
          }),
        ),
      );

      await manager.save(
        manager.create(Activity, {
          boardId: created.id,
          userId: user.id,
          action: 'board.created',
          message: `${user.name} created the board`,
          metadata: { title: created.title },
        }),
      );

      return created;
    });

    return toBoardView(board, {
      taskCount: 0,
      memberCount: 1,
      isOwner: true,
    });
  }

  async detail(boardId: string, userId: string) {
    const board = await this.boards.findOne({ where: { id: boardId } });
    if (!board) throw new NotFoundException('Board not found');

    const [columns, tasks, members, activity] = await Promise.all([
      this.columns.find({
        where: { boardId },
        order: { position: 'ASC' },
      }),
      this.tasks.find({
        where: { boardId },
        relations: { assignee: true, column: true },
        order: { position: 'ASC' },
      }),
      this.members.find({
        where: { boardId },
        relations: { user: true },
        order: { joinedAt: 'ASC' },
      }),
      this.activitiesService.list(boardId),
    ]);

    return {
      board: toBoardView(board, {
        taskCount: tasks.length,
        memberCount: members.length,
        isOwner: board.ownerId === userId,
      }),
      columns: columns.map(toColumnView),
      tasks: tasks.map(toTaskView),
      members: members.map(toMemberView),
      activity,
    };
  }

  async update(boardId: string, dto: UpdateBoardDto) {
    const board = await this.requireBoard(boardId);
    if (dto.title !== undefined) board.title = dto.title.trim();
    if (dto.description !== undefined) {
      board.description = dto.description.trim() || null;
    }
    if (dto.color !== undefined) board.color = dto.color || null;

    const saved = await this.boards.save(board);
    const view = toBoardView(saved);
    this.realtime.emit(boardId, 'board:updated', view);
    return view;
  }

  async remove(boardId: string, user: User) {
    const board = await this.requireBoard(boardId);
    if (board.ownerId !== user.id) {
      throw new ForbiddenException('Only the owner can delete this board');
    }
    await this.boards.remove(board);
    this.realtime.emit(boardId, 'board:deleted', { id: boardId });
    return { id: boardId };
  }

  async addMember(boardId: string, dto: AddMemberDto, actor: User) {
    const board = await this.requireBoard(boardId);
    const actorRole = await this.actorRole(board, actor.id);

    // The route guard already restricts this endpoint, but the service keeps
    // its own check so ownership rules cannot be bypassed by another caller.
    if (!canManageMembers(actorRole)) {
      throw new ForbiddenException('Only owners and admins can invite members');
    }

    if (dto.role === BoardRole.Owner && actorRole !== BoardRole.Owner) {
      throw new ForbiddenException('Only the board owner can transfer ownership');
    }

    const user = await this.users.findByEmail(dto.email);
    if (!user) throw new NotFoundException('No user with that email');

    const existing = await this.members.findOne({
      where: { boardId, userId: user.id },
    });

    // Changing the current owner's role is the same as transferring ownership
    // away from them; only the owner may do that, and only to a new owner.
    if (existing?.role === BoardRole.Owner && dto.role !== BoardRole.Owner) {
      throw new ForbiddenException('Ownership can only be transferred to another owner');
    }

    const role = dto.role ?? existing?.role ?? BoardRole.Member;
    const roleChanged = !existing || existing.role !== role;
    const ownershipTransferred =
      role === BoardRole.Owner && board.ownerId !== user.id;

    if (ownershipTransferred) {
      const currentOwner = await this.members.findOne({
        where: { boardId, userId: board.ownerId },
      });
      if (currentOwner) {
        currentOwner.role = BoardRole.Admin;
        await this.members.save(currentOwner);
      }

      board.ownerId = user.id;
      await this.boards.save(board);
    }

    if (existing) {
      existing.role = role;
      await this.members.save(existing);
    } else {
      await this.members.save(
        this.members.create({ boardId, userId: user.id, role }),
      );
    }

    // Membership changes are board activity, so bump the board timestamp.
    if (roleChanged || ownershipTransferred) await this.touch(boardId);

    await this.activitiesService.log({
      boardId,
      userId: actor.id,
      action: 'member.added',
      message: `${actor.name} added ${user.name} to the board`,
      metadata: { userId: user.id },
    });

    const member = await this.members.findOne({
      where: { boardId, userId: user.id },
      relations: { user: true },
    });

    const view = member
      ? toMemberView(member)
      : { ...toUserView(user), role };

    this.realtime.emit(boardId, 'member:added', view);
    return view;
  }

  async removeMember(boardId: string, userId: string, actor: User) {
    const board = await this.requireBoard(boardId);
    if (board.ownerId === userId) {
      throw new ForbiddenException('The owner cannot be removed');
    }

    const membership = await this.members.findOne({
      where: { boardId, userId },
      relations: { user: true },
    });
    if (!membership) throw new NotFoundException('Member not found');

    await this.members.remove(membership);
    await this.touch(boardId);
    await this.activitiesService.log({
      boardId,
      userId: actor.id,
      action: 'member.removed',
      message: `${actor.name} removed ${membership.user?.name ?? 'a member'}`,
      metadata: { userId },
    });
    this.realtime.emit(boardId, 'member:removed', { id: userId });
    return { id: userId };
  }

  async requireBoard(boardId: string) {
    const board = await this.boards.findOne({ where: { id: boardId } });
    if (!board) throw new NotFoundException('Board not found');
    return board;
  }

  /** Bumps `updated_at` after a mutation that did not save the board itself. */
  private async touch(boardId: string) {
    await touchBoard(this.boards, boardId);
  }

  private async actorRole(board: Board, userId: string) {
    if (board.ownerId === userId) return BoardRole.Owner;
    const membership = await this.members.findOne({
      where: { boardId: board.id, userId },
    });
    return membership?.role;
  }
}
