import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { toActivityView } from '../common/mappers.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { Activity } from './activity.entity.js';

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectRepository(Activity)
    private readonly activities: Repository<Activity>,
    private readonly realtime: RealtimeService,
  ) {}

  async log(data: {
    boardId: string;
    userId: string | null;
    action: string;
    message: string;
    metadata?: Record<string, unknown>;
  }) {
    const saved = await this.activities.save(
      this.activities.create({
        boardId: data.boardId,
        userId: data.userId,
        action: data.action,
        message: data.message,
        metadata: data.metadata ?? null,
      }),
    );

    const view = toActivityView(saved);
    this.realtime.emit(data.boardId, 'activity:created', view);
    return view;
  }

  async list(boardId: string, limit = 50) {
    const rows = await this.activities.find({
      where: { boardId },
      relations: { user: true },
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return rows.map(toActivityView);
  }
}
