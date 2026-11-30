import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivitiesModule } from '../boards/activities.module.js';
import { Board } from '../boards/board.entity.js';
import { BoardsModule } from '../boards/boards.module.js';
import { BoardColumn } from '../boards/column.entity.js';
import { Task } from '../boards/task.entity.js';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Board, BoardColumn, Task]),
    BoardsModule,
    ActivitiesModule,
    RealtimeModule,
  ],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
