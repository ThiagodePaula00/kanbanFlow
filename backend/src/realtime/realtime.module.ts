import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BoardMember } from '../boards/board-member.entity.js';
import { BoardGateway } from './board.gateway.js';
import { RealtimeService } from './realtime.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([BoardMember])],
  providers: [BoardGateway, RealtimeService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
