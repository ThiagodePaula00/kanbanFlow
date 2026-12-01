import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
  private server: Server | null = null;

  attach(server: Server) {
    this.server = server;
  }

  /** Sends an event to every socket in the board room. */
  emit(boardId: string, event: string, payload: unknown) {
    this.server?.to(`board:${boardId}`).emit(event, payload);
  }

  /** Sends an event to every socket signed in as that user. */
  notifyUser(userId: string, event: string, payload: unknown) {
    this.server?.to(`user:${userId}`).emit(event, payload);
  }
}
