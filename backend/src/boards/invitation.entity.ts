import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { BoardRole, InvitationStatus } from '../common/enums.js';
import { User } from '../users/user.entity.js';
import type { User as UserEntity } from '../users/user.entity.js';
import { Board } from './board.entity.js';
import type { Board as BoardEntity } from './board.entity.js';

/** A pending request for someone to join a board, answered by that person. */
@Entity('invitations')
export class Invitation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'board_id', type: 'uuid' })
  boardId: string;

  @Column({ name: 'inviter_id', type: 'uuid' })
  inviterId: string;

  @Column({ name: 'invitee_id', type: 'uuid' })
  inviteeId: string;

  @Column({ type: 'enum', enum: BoardRole, default: BoardRole.Member })
  role: BoardRole;

  @Column({
    type: 'enum',
    enum: InvitationStatus,
    default: InvitationStatus.Pending,
  })
  status: InvitationStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'responded_at', type: 'timestamptz', nullable: true })
  respondedAt: Date | null;

  @ManyToOne(() => Board, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'board_id' })
  board: Relation<BoardEntity>;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'inviter_id' })
  inviter: Relation<UserEntity>;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invitee_id' })
  invitee: Relation<UserEntity>;
}
