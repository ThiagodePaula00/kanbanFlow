import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { touchBoard } from '../common/board-timestamp.js';
import { BoardRole, InvitationStatus } from '../common/enums.js';
import {
  toInvitationView,
  toMemberView,
} from '../common/mappers.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { ActivitiesService } from './activities.service.js';
import { BoardMember } from './board-member.entity.js';
import { Board } from './board.entity.js';
import type { CreateInvitationDto } from './boards.dto.js';
import { Invitation } from './invitation.entity.js';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(Invitation)
    private readonly invitations: Repository<Invitation>,
    @InjectRepository(Board)
    private readonly boards: Repository<Board>,
    @InjectRepository(BoardMember)
    private readonly members: Repository<BoardMember>,
    private readonly users: UsersService,
    private readonly activities: ActivitiesService,
    private readonly realtime: RealtimeService,
  ) {}

  /** Sends an invitation; the invitee must accept before joining the board. */
  async create(boardId: string, dto: CreateInvitationDto, actor: User) {
    const board = await this.boards.findOne({ where: { id: boardId } });
    if (!board) throw new NotFoundException('Board not found');

    if (dto.role === BoardRole.Owner) {
      throw new ForbiddenException(
        'Ownership cannot be transferred through an invitation',
      );
    }

    const invitee = await this.users.findByEmail(dto.email);
    if (!invitee) throw new NotFoundException('No user with that email');
    if (invitee.id === actor.id) {
      throw new ForbiddenException('You are already on this board');
    }

    const membership = await this.members.findOne({
      where: { boardId, userId: invitee.id },
    });
    if (membership) throw new ConflictException('User is already a member');

    const pending = await this.invitations.findOne({
      where: {
        boardId,
        inviteeId: invitee.id,
        status: InvitationStatus.Pending,
      },
      relations: { board: true, inviter: true },
    });
    if (pending) {
      // Re-inviting is idempotent, but the role picked this time still wins so
      // an admin cannot silently stay a plain member.
      const role = dto.role ?? BoardRole.Member;
      if (pending.role !== role) {
        pending.role = role;
        await this.invitations.save(pending);
      }
      return toInvitationView(pending);
    }

    const saved = await this.invitations.save(
      this.invitations.create({
        boardId,
        inviterId: actor.id,
        inviteeId: invitee.id,
        role: dto.role ?? BoardRole.Member,
        status: InvitationStatus.Pending,
        respondedAt: null,
      }),
    );

    const created = await this.invitations.findOne({
      where: { id: saved.id },
      relations: { board: true, inviter: true },
    });
    const view = toInvitationView(created ?? saved);

    this.realtime.notifyUser(invitee.id, 'invitation:created', view);
    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'member.invited',
      message: `${actor.name} invited ${invitee.name}`,
      metadata: { userId: invitee.id },
    });

    return view;
  }

  /** Pending invitations addressed to the signed-in user. */
  async list(user: User) {
    const rows = await this.invitations.find({
      where: { inviteeId: user.id, status: InvitationStatus.Pending },
      relations: { board: true, inviter: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return rows.map(toInvitationView);
  }

  async accept(invitationId: string, user: User) {
    const invitation = await this.requireInvitation(invitationId, user.id);
    if (invitation.status !== InvitationStatus.Pending) {
      throw new ConflictException('This invitation was already answered');
    }

    if (!invitation.board) throw new NotFoundException('Board not found');

    const membership = await this.members.findOne({
      where: { boardId: invitation.boardId, userId: user.id },
    });
    if (!membership) {
      await this.members.save(
        this.members.create({
          boardId: invitation.boardId,
          userId: user.id,
          role: invitation.role,
        }),
      );
    }

    invitation.status = InvitationStatus.Accepted;
    invitation.respondedAt = new Date();
    await this.invitations.save(invitation);
    await touchBoard(this.boards, invitation.boardId);

    await this.activities.log({
      boardId: invitation.boardId,
      userId: user.id,
      action: 'member.joined',
      message: `${user.name} accepted the invitation and joined the board`,
      metadata: { userId: user.id },
    });

    const member = await this.members.findOne({
      where: { boardId: invitation.boardId, userId: user.id },
      relations: { user: true },
    });
    if (member) {
      this.realtime.emit(
        invitation.boardId,
        'member:added',
        toMemberView(member),
      );
    }

    return toInvitationView(invitation);
  }

  async decline(invitationId: string, user: User) {
    const invitation = await this.requireInvitation(invitationId, user.id);
    if (invitation.status !== InvitationStatus.Pending) {
      throw new ConflictException('This invitation was already answered');
    }

    invitation.status = InvitationStatus.Declined;
    invitation.respondedAt = new Date();
    await this.invitations.save(invitation);
    return toInvitationView(invitation);
  }

  private async requireInvitation(invitationId: string, userId: string) {
    const invitation = await this.invitations.findOne({
      where: { id: invitationId },
      relations: { board: true, inviter: true },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.inviteeId !== userId) {
      throw new ForbiddenException('This invitation is not yours');
    }
    return invitation;
  }
}
