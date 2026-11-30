import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { BoardMember } from '../boards/board-member.entity.js';
import { allowCorsOrigin } from '../common/cors.js';
import { initialsOf } from '../common/mappers.js';
import { RealtimeService } from './realtime.service.js';

type JwtPayload = { sub: string; email: string; name: string };

type PresenceUser = {
  userId: string;
  name: string;
  initials: string;
  email: string;
};

type AuthedSocket = Socket & { data: { user?: PresenceUser } };

@WebSocketGateway({
  cors: { origin: allowCorsOrigin, credentials: true },
})
export class BoardGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(BoardGateway.name);

  /** boardId -> userId -> presence entry, deduplicated across tabs. */
  private readonly presence = new Map<string, Map<string, PresenceUser>>();

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly realtime: RealtimeService,
    @InjectRepository(BoardMember)
    private readonly members: Repository<BoardMember>,
  ) {}

  afterInit(server: Server) {
    this.realtime.attach(server);
  }

  async handleConnection(client: AuthedSocket) {
    const token = this.readToken(client);
    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      client.data.user = {
        userId: payload.sub,
        name: payload.name,
        email: payload.email,
        initials: initialsOf(payload.name),
      };
    } catch {
      client.disconnect(true);
    }
  }

  @SubscribeMessage('board:join')
  async join(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: string | { boardId?: string },
  ) {
    const boardId = this.boardIdOf(body);
    const user = client.data.user;
    if (!boardId || !user) return;

    const allowed = await this.members.count({
      where: { boardId, userId: user.userId },
    });
    if (!allowed) {
      client.emit('board:error', { message: 'You do not have access' });
      return;
    }

    await client.join(this.room(boardId));
    this.track(boardId, user);

    client.emit('presence:sync', this.participants(boardId));
    client.to(this.room(boardId)).emit('presence:join', user);
  }

  @SubscribeMessage('board:leave')
  async leave(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: string | { boardId?: string },
  ) {
    const boardId = this.boardIdOf(body);
    if (!boardId) return;
    await client.leave(this.room(boardId));
    this.untrack(boardId, client.data.user?.userId);
  }

  @SubscribeMessage('presence:cursor')
  cursor(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { boardId?: string; x?: number; y?: number },
  ) {
    const boardId = body?.boardId;
    if (!boardId || !client.data.user) return;
    client.to(this.room(boardId)).emit('presence:cursor', {
      ...client.data.user,
      x: Number(body.x ?? 0),
      y: Number(body.y ?? 0),
    });
  }

  handleDisconnect(client: AuthedSocket) {
    const userId = client.data.user?.userId;
    for (const room of client.rooms) {
      if (!room.startsWith('board:')) continue;
      const boardId = room.slice('board:'.length);
      this.untrack(boardId, userId);
    }
    this.logger.debug(`socket ${client.id} disconnected`);
  }

  private readToken(client: Socket) {
    const auth = client.handshake.auth as { token?: string } | undefined;
    const header = client.handshake.headers.authorization;
    const bearer = typeof header === 'string' && header.startsWith('Bearer ')
      ? header.slice(7).trim()
      : undefined;
    return auth?.token || bearer || null;
  }

  private boardIdOf(body: string | { boardId?: string }) {
    return typeof body === 'string' ? body : (body?.boardId ?? null);
  }

  private room(boardId: string) {
    return `board:${boardId}`;
  }

  private track(boardId: string, user: PresenceUser) {
    const room = this.presence.get(boardId) ?? new Map<string, PresenceUser>();
    room.set(user.userId, user);
    this.presence.set(boardId, room);
  }

  private untrack(boardId: string, userId?: string) {
    if (!userId) return;
    const room = this.presence.get(boardId);
    if (!room) return;
    room.delete(userId);
    if (room.size) return;
    this.presence.delete(boardId);
  }

  private participants(boardId: string) {
    return [...(this.presence.get(boardId)?.values() ?? [])];
  }
}
