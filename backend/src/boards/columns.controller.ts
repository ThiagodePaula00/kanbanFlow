import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import type { User } from '../users/user.entity.js';
import { BoardAccessGuard } from './board-access.guard.js';
import {
  CreateColumnDto,
  MoveColumnDto,
  UpdateColumnDto,
} from './boards.dto.js';
import { ColumnsService } from './columns.service.js';

@Controller('boards/:boardId/columns')
@UseGuards(JwtAuthGuard, BoardAccessGuard)
export class ColumnsController {
  constructor(private readonly columns: ColumnsService) {}

  @Post()
  create(
    @Param('boardId') boardId: string,
    @Body() dto: CreateColumnDto,
    @CurrentUser() user: User,
  ) {
    return this.columns.create(boardId, dto, user);
  }

  @Patch(':columnId/move')
  move(
    @Param('boardId') boardId: string,
    @Param('columnId') columnId: string,
    @Body() dto: MoveColumnDto,
    @CurrentUser() user: User,
  ) {
    return this.columns.move(boardId, columnId, dto.index, user);
  }

  @Patch(':columnId')
  update(
    @Param('boardId') boardId: string,
    @Param('columnId') columnId: string,
    @Body() dto: UpdateColumnDto,
    @CurrentUser() user: User,
  ) {
    return this.columns.update(boardId, columnId, dto, user);
  }

  @Delete(':columnId')
  remove(
    @Param('boardId') boardId: string,
    @Param('columnId') columnId: string,
    @CurrentUser() user: User,
  ) {
    return this.columns.remove(boardId, columnId, user);
  }
}
