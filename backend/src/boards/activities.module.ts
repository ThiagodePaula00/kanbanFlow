import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { ActivitiesService } from './activities.service.js';
import { Activity } from './activity.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Activity]), RealtimeModule],
  providers: [ActivitiesService],
  exports: [ActivitiesService],
})
export class ActivitiesModule {}
