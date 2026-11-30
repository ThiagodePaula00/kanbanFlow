import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  CurrentUser,
} from '../common/current-user.decorator.js';
import type { User } from '../users/user.entity.js';
import { BoardAccessGuard } from './board-access.guard.js';
import {
  CreateTaskDto,
  MoveTaskDto,
  TaskQueryDto,
  UpdateTaskDto,
} from './boards.dto.js';
import { TasksService } from './tasks.service.js';

@Controller('boards/:boardId/tasks')
@UseGuards(JwtAuthGuard, BoardAccessGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  list(@Param('boardId') boardId: string, @Query() query: TaskQueryDto) {
    return this.tasks.list(boardId, query);
  }

  @Post()
  create(
    @Param('boardId') boardId: string,
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: User,
  ) {
    return this.tasks.create(boardId, dto, user);
  }

  @Patch(':taskId/move')
  move(
    @Param('boardId') boardId: string,
    @Param('taskId') taskId: string,
    @Body() dto: MoveTaskDto,
    @CurrentUser() user: User,
  ) {
    return this.tasks.move(boardId, taskId, dto, user);
  }

  @Patch(':taskId')
  update(
    @Param('boardId') boardId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: User,
  ) {
    return this.tasks.update(boardId, taskId, dto, user);
  }

  @Delete(':taskId')
  remove(
    @Param('boardId') boardId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: User,
  ) {
    return this.tasks.remove(boardId, taskId, user);
  }
}
