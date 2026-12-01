import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { UsersModule } from '../users/users.module.js';
import { ActivitiesModule } from './activities.module.js';
import { Activity } from './activity.entity.js';
import { BoardAccessGuard } from './board-access.guard.js';
import { BoardMember } from './board-member.entity.js';
import { Board } from './board.entity.js';
import { BoardsController } from './boards.controller.js';
import { BoardsService } from './boards.service.js';
import { BoardColumn } from './column.entity.js';
import { ColumnsController } from './columns.controller.js';
import { ColumnsService } from './columns.service.js';
import { Invitation } from './invitation.entity.js';
import { InvitationsController } from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';
import { Task } from './task.entity.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Board,
      BoardMember,
      BoardColumn,
      Task,
      Activity,
      Invitation,
    ]),
    ActivitiesModule,
    RealtimeModule,
    UsersModule,
  ],
  controllers: [
    BoardsController,
    ColumnsController,
    TasksController,
    InvitationsController,
  ],
  providers: [
    BoardsService,
    ColumnsService,
    TasksService,
    InvitationsService,
    BoardAccessGuard,
  ],
  exports: [TypeOrmModule, BoardsService, ColumnsService, BoardAccessGuard],
})
export class BoardsModule {}
