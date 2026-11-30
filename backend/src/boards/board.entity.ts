import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../users/user.entity.js';
import { BoardColumn } from './column.entity.js';
import { Task } from './task.entity.js';
import type { User as UserEntity } from '../users/user.entity.js';
import type { BoardColumn as BoardColumnEntity } from './column.entity.js';
import type { Task as TaskEntity } from './task.entity.js';

@Entity('boards')
export class Board {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 160 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', nullable: true, length: 32 })
  color: string | null;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner: Relation<UserEntity>;

  @OneToMany(() => BoardColumn, (column) => column.board)
  columns: Relation<BoardColumnEntity[]>;

  @OneToMany(() => Task, (task) => task.board)
  tasks: Relation<TaskEntity[]>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
