import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import type { User } from '../users/user.entity.js';
import {
  BoardAccessGuard,
  canManageMembers,
  type BoardRequest,
} from './board-access.guard.js';
// Imported as a value: Nest needs the class at runtime to validate the body.
import { CreateInvitationDto } from './boards.dto.js';
import { InvitationsService } from './invitations.service.js';

@Controller()
@UseGuards(JwtAuthGuard)
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Post('boards/:boardId/invitations')
  @UseGuards(BoardAccessGuard)
  create(
    @Param('boardId') boardId: string,
    @Body() dto: CreateInvitationDto,
    @CurrentUser() user: User,
    @Req() request: BoardRequest,
  ) {
    if (!canManageMembers(request.boardRole)) {
      throw new ForbiddenException('Only owners and admins can invite members');
    }
    return this.invitations.create(boardId, dto, user);
  }

  @Get('invitations')
  list(@CurrentUser() user: User) {
    return this.invitations.list(user);
  }

  @Post('invitations/:invitationId/accept')
  accept(
    @Param('invitationId') invitationId: string,
    @CurrentUser() user: User,
  ) {
    return this.invitations.accept(invitationId, user);
  }

  @Post('invitations/:invitationId/decline')
  decline(
    @Param('invitationId') invitationId: string,
    @CurrentUser() user: User,
  ) {
    return this.invitations.decline(invitationId, user);
  }
}
