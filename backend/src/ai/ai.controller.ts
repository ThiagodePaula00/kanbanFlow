import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { BoardAccessGuard } from '../boards/board-access.guard.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import type { User } from '../users/user.entity.js';
import { BreakdownDto, GenerateTasksDto } from './ai.dto.js';
import { AiService } from './ai.service.js';

@Controller('boards/:boardId/ai')
@UseGuards(JwtAuthGuard, BoardAccessGuard)
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('generate-tasks')
  generate(
    @Param('boardId') boardId: string,
    @Body() dto: GenerateTasksDto,
    @CurrentUser() user: User,
  ) {
    return this.ai.generateTasks(boardId, dto, user);
  }

  @Post('breakdown')
  breakdown(@Param('boardId') boardId: string, @Body() dto: BreakdownDto) {
    return this.ai.breakdown(boardId, dto);
  }

  @Post('summary')
  summary(@Param('boardId') boardId: string) {
    return this.ai.summary(boardId);
  }
}
