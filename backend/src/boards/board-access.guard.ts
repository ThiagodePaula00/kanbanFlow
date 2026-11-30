import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  AuthenticatedRequest,
} from '../common/current-user.decorator.js';
import { BoardRole } from '../common/enums.js';
import { BoardMember } from './board-member.entity.js';

export type BoardRequest = AuthenticatedRequest & {
  params: Record<string, string>;
  boardId: string;
  boardRole: BoardRole;
};

@Injectable()
export class BoardAccessGuard implements CanActivate {
  constructor(
    @InjectRepository(BoardMember)
    private readonly members: Repository<BoardMember>,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<BoardRequest>();
    const boardId = request.params?.boardId ?? request.params?.id;
    if (!boardId) throw new NotFoundException('Board not found');

    const membership = await this.members.findOne({
      where: { boardId, userId: request.user.id },
    });

    if (!membership) throw new NotFoundException('Board not found');

    request.boardId = boardId;
    request.boardRole = membership.role;
    return true;
  }
}

export const canManageMembers = (role?: BoardRole) =>
  role === BoardRole.Owner || role === BoardRole.Admin;
