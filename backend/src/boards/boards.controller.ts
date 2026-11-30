import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  CurrentUser,
} from '../common/current-user.decorator.js';
import type { User } from '../users/user.entity.js';
import { ActivitiesService } from './activities.service.js';
import {
  BoardAccessGuard,
  canManageMembers,
  type BoardRequest,
} from './board-access.guard.js';
import {
  AddMemberDto,
  CreateBoardDto,
  UpdateBoardDto,
} from './boards.dto.js';
import { BoardsService } from './boards.service.js';

@Controller('boards')
@UseGuards(JwtAuthGuard)
export class BoardsController {
  constructor(
    private readonly boards: BoardsService,
    private readonly activities: ActivitiesService,
  ) {}

  @Get()
  list(@CurrentUser() user: User) {
    return this.boards.list(user);
  }

  @Post()
  create(@Body() dto: CreateBoardDto, @CurrentUser() user: User) {
    return this.boards.create(user, dto);
  }

  @Get(':boardId')
  @UseGuards(BoardAccessGuard)
  detail(@Param('boardId') boardId: string, @CurrentUser() user: User) {
    return this.boards.detail(boardId, user.id);
  }

  @Patch(':boardId')
  @UseGuards(BoardAccessGuard)
  update(@Param('boardId') boardId: string, @Body() dto: UpdateBoardDto) {
    return this.boards.update(boardId, dto);
  }

  @Delete(':boardId')
  @UseGuards(BoardAccessGuard)
  remove(@Param('boardId') boardId: string, @CurrentUser() user: User) {
    return this.boards.remove(boardId, user);
  }

  @Get(':boardId/activity')
  @UseGuards(BoardAccessGuard)
  activity(@Param('boardId') boardId: string) {
    return this.activities.list(boardId);
  }

  @Post(':boardId/members')
  @UseGuards(BoardAccessGuard)
  addMember(
    @Param('boardId') boardId: string,
    @Body() dto: AddMemberDto,
    @Req() request: BoardRequest,
  ) {
    if (!canManageMembers(request.boardRole)) {
      throw new ForbiddenException('Only owners and admins can invite members');
    }
    return this.boards.addMember(boardId, dto, request.user);
  }

  @Delete(':boardId/members/:userId')
  @UseGuards(BoardAccessGuard)
  removeMember(
    @Param('boardId') boardId: string,
    @Param('userId') userId: string,
    @Req() request: BoardRequest,
  ) {
    if (!canManageMembers(request.boardRole)) {
      throw new ForbiddenException('Only owners and admins can remove members');
    }
    return this.boards.removeMember(boardId, userId, request.user);
  }
}
