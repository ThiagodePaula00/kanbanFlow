import { Column as TypeOrmColumn, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Board } from './board.entity.js';
import { Task } from './task.entity.js';
import type { Board as BoardEntity } from './board.entity.js';
import type { Task as TaskEntity } from './task.entity.js';

@Entity('columns')
export class BoardColumn {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @TypeOrmColumn({ name: 'board_id', type: 'uuid' })
  boardId: string;

  @TypeOrmColumn({ length: 120 })
  title: string;

  /** Spaced by 1000 so a card can be reordered without reindexing the column. */
  @TypeOrmColumn({ type: 'integer', default: 1000 })
  position: number;

  @TypeOrmColumn({ type: 'varchar', nullable: true, length: 32 })
  color: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Board, (board) => board.columns, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'board_id' })
  board: Relation<BoardEntity>;

  @OneToMany(() => Task, (task) => task.column)
  tasks: Relation<TaskEntity[]>;
}
