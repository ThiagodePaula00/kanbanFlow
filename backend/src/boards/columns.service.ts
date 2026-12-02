import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { touchBoard } from '../common/board-timestamp.js';
import { toColumnView } from '../common/mappers.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import type { User } from '../users/user.entity.js';
import { ActivitiesService } from './activities.service.js';
import { Board } from './board.entity.js';
import { BoardColumn } from './column.entity.js';
import type { CreateColumnDto, UpdateColumnDto } from './boards.dto.js';

@Injectable()
export class ColumnsService {
  constructor(
    @InjectRepository(BoardColumn)
    private readonly columns: Repository<BoardColumn>,
    private readonly activities: ActivitiesService,
    private readonly realtime: RealtimeService,
    @InjectRepository(Board)
    private readonly boards: Repository<Board>,
  ) {}

  async resolve(
    boardId: string,
    input: { columnId?: string; column?: string },
  ) {
    if (input.columnId) {
      const column = await this.columns.findOne({
        where: { id: input.columnId, boardId },
      });
      if (column) return column;
    }

    const reference = input.column?.trim();
    if (!reference) return null;

    return this.columns
      .createQueryBuilder('col')
      .where('col.board_id = :boardId', { boardId })
      .andWhere(
        '(LOWER(col.title) = LOWER(:reference) OR col.id::text = :reference)',
        { reference },
      )
      .getOne();
  }

  async require(
    boardId: string,
    input: { columnId?: string; column?: string },
  ) {
    const column = await this.resolve(boardId, input);
    if (!column) throw new NotFoundException('Column not found');
    return column;
  }

  async first(boardId: string) {
    const column = await this.columns.findOne({
      where: { boardId },
      order: { position: 'ASC' },
    });
    if (!column) throw new NotFoundException('This board has no columns');
    return column;
  }

  async nextPosition(boardId: string) {
    const raw = await this.columns
      .createQueryBuilder('col')
      .select('MAX(col.position)', 'max')
      .where('col.board_id = :boardId', { boardId })
      .getRawOne<{ max: string | null }>();

    return (Number(raw?.max) || 0) + 1000;
  }

  async create(boardId: string, dto: CreateColumnDto, actor: User) {
    const column = await this.columns.save(
      this.columns.create({
        boardId,
        title: dto.title.trim(),
        position: await this.nextPosition(boardId),
        color: dto.color ?? null,
      }),
    );

    await touchBoard(this.boards, boardId);
    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'column.created',
      message: `${actor.name} added the column “${column.title}”`,
    });

    const view = toColumnView(column);
    this.realtime.emit(boardId, 'column:created', view);
    return view;
  }

  async update(
    boardId: string,
    columnId: string,
    dto: UpdateColumnDto,
    actor: User,
  ) {
    const column = await this.columns.findOne({
      where: { id: columnId, boardId },
    });
    if (!column) throw new NotFoundException('Column not found');

    const previousTitle = column.title;
    let changed = false;

    if (dto.title !== undefined) {
      const title = dto.title.trim();
      if (title !== column.title) {
        column.title = title;
        changed = true;
      }
    }
    if (dto.position !== undefined && dto.position !== column.position) {
      column.position = dto.position;
      changed = true;
    }
    if (dto.color !== undefined) {
      const color = dto.color || null;
      if (color !== column.color) {
        column.color = color;
        changed = true;
      }
    }

    if (!changed) return toColumnView(column);

    const saved = await this.columns.save(column);
    await touchBoard(this.boards, boardId);

    if (dto.title && dto.title.trim() !== previousTitle) {
      await this.activities.log({
        boardId,
        userId: actor.id,
        action: 'column.updated',
        message: `${actor.name} renamed “${previousTitle}” to “${saved.title}”`,
      });
    }

    const view = toColumnView(saved);
    this.realtime.emit(boardId, 'column:updated', view);
    return view;
  }

  async move(boardId: string, columnId: string, index: number, actor: User) {
    const moved = await this.columns.manager.transaction(async (manager) => {
      const ordered = await manager.find(BoardColumn, {
        where: { boardId },
        order: { position: 'ASC' },
      });
      const fromIndex = ordered.findIndex((column) => column.id === columnId);
      if (fromIndex === -1) throw new NotFoundException('Column not found');
      const [column] = ordered.splice(fromIndex, 1);
      const targetIndex = Math.max(0, Math.min(index, ordered.length));
      ordered.splice(targetIndex, 0, column);
      if (fromIndex === targetIndex) return null;

      ordered.forEach((item, position) => {
        item.position = (position + 1) * 1000;
      });
      return manager.save(BoardColumn, ordered);
    });

    if (!moved) {
      return this.columns
        .find({
          where: { boardId },
          order: { position: 'ASC' },
        })
        .then((columns) => columns.map(toColumnView));
    }

    await touchBoard(this.boards, boardId);
    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'column.reordered',
      message: `${actor.name} reordered the columns`,
      metadata: { columnId },
    });

    const views = moved.map(toColumnView);
    const updatedColumn = views.find((view) => view.id === columnId);
    if (!updatedColumn) throw new NotFoundException('Column not found');
    this.realtime.emit(boardId, 'column:updated', updatedColumn);
    return views;
  }

  async remove(boardId: string, columnId: string, actor: User) {
    const column = await this.columns.findOne({
      where: { id: columnId, boardId },
    });
    if (!column) throw new NotFoundException('Column not found');

    await this.columns.remove(column);
    await touchBoard(this.boards, boardId);
    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'column.deleted',
      message: `${actor.name} deleted the column “${column.title}”`,
    });

    this.realtime.emit(boardId, 'column:deleted', { id: columnId });
    return { id: columnId };
  }
}
