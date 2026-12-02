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
import { ACCESS_TOKEN_COOKIE, readCookie } from '../auth/auth.cookies.js';
import { BoardMember } from '../boards/board-member.entity.js';
import { allowCorsOrigin } from '../common/cors.js';
import { initialsOf } from '../common/mappers.js';
import { RealtimeService } from './realtime.service.js';

type JwtPayload = {
  sub: string;
  email: string;
  name: string;
  typ?: string;
};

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
  /** boardId -> userId -> socket ids, so a user stays online across tabs. */
  private readonly sockets = new Map<
    string,
    Map<string, Set<string>>
  >();
  /** socketId -> boards the socket joined, used to clean up on disconnect. */
  private readonly subscriptions = new Map<string, Set<string>>();
  /** `<socketId>:<bucket>` -> event window, so a socket cannot flood us. */
  private readonly limits = new Map<
    string,
    { count: number; resetAt: number }
  >();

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
      // Refresh tokens must never open a socket.
      if (payload.typ !== 'access') {
        client.disconnect(true);
        return;
      }
      client.data.user = {
        userId: payload.sub,
        name: payload.name,
        email: payload.email,
        initials: initialsOf(payload.name),
      };
      // Personal room for notifications that are not scoped to a board yet,
      // such as board invitations.
      await client.join(`user:${payload.sub}`);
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
    // Each join costs a membership query; cap the rate per socket.
    if (!this.allow(client.id, 'join', 10, 10_000)) return;

    const allowed = await this.members.count({
      where: { boardId, userId: user.userId },
    });
    if (!allowed) {
      client.emit('board:error', { message: 'You do not have access' });
      return;
    }

    await client.join(this.room(boardId));
    const isNewUser = this.track(boardId, user, client.id);

    client.emit('presence:sync', this.participants(boardId));
    if (isNewUser) {
      client.to(this.room(boardId)).emit('presence:join', user);
    }
  }

  @SubscribeMessage('board:leave')
  async leave(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: string | { boardId?: string },
  ) {
    const boardId = this.boardIdOf(body);
    const user = client.data.user;
    if (!boardId || !user) return;

    await client.leave(this.room(boardId));
    const left = this.untrack(boardId, user.userId, client.id);
    this.unsubscribe(client.id, boardId);

    // Only announce a departure when the user's last socket left the board.
    if (left) {
      client
        .to(this.room(boardId))
        .emit('presence:leave', { userId: user.userId });
    }
  }

  @SubscribeMessage('presence:cursor')
  cursor(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { boardId?: string; x?: number; y?: number },
  ) {
    const boardId = body?.boardId;
    const user = client.data.user;
    if (!boardId || !user) return;

    // Only sockets that actually joined this board (after membership was
    // validated in board:join) may broadcast cursors. This prevents a client
    // from spoofing a boardId and leaking presence to rooms it never entered.
    if (!this.subscriptions.get(client.id)?.has(boardId)) return;
    // Cursors are high-frequency by nature; drop the excess instead of
    // broadcasting an unbounded stream to the whole room.
    if (!this.allow(client.id, 'cursor', 30, 1000)) return;

    client.to(this.room(boardId)).emit('presence:cursor', {
      ...user,
      x: Number.isFinite(body?.x) ? Number(body.x) : 0,
      y: Number.isFinite(body?.y) ? Number(body.y) : 0,
    });
  }

  handleDisconnect(client: AuthedSocket) {
    const userId = client.data.user?.userId;
    const boards = this.subscriptions.get(client.id);
    this.releaseLimits(client.id);

    if (boards) {
      for (const boardId of boards) {
        if (this.untrack(boardId, userId, client.id)) {
          this.server?.to(this.room(boardId)).emit('presence:leave', { userId });
        }
      }
      this.subscriptions.delete(client.id);
    }

    this.logger.debug(`socket ${client.id} disconnected`);
  }

  /**
   * Fixed-window limiter per socket and bucket. Returns false once the socket
   * exceeds `limit` events in `windowMs`, which keeps a single client from
   * flooding the gateway (and the database) with work.
   */
  private allow(
    socketId: string,
    bucket: string,
    limit: number,
    windowMs: number,
  ) {
    const key = `${socketId}:${bucket}`;
    const now = Date.now();
    const entry = this.limits.get(key);

    if (!entry || entry.resetAt <= now) {
      this.limits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (entry.count >= limit) return false;
    entry.count += 1;
    return true;
  }

  private releaseLimits(socketId: string) {
    for (const key of this.limits.keys()) {
      if (key.startsWith(`${socketId}:`)) this.limits.delete(key);
    }
  }

  /**
   * The browser sends the httpOnly session cookie with the handshake because
   * the client connects with `withCredentials`. The auth payload and bearer
   * header remain for non-browser clients.
   */
  private readToken(client: Socket) {
    const cookie = readCookie(
      client.handshake.headers.cookie,
      ACCESS_TOKEN_COOKIE,
    );
    const auth = client.handshake.auth as { token?: string } | undefined;
    const header = client.handshake.headers.authorization;
    const bearer = typeof header === 'string' && header.startsWith('Bearer ')
      ? header.slice(7).trim()
      : undefined;
    return cookie || auth?.token || bearer || null;
  }

  private boardIdOf(body: string | { boardId?: string }) {
    return typeof body === 'string' ? body : (body?.boardId ?? null);
  }

  private room(boardId: string) {
    return `board:${boardId}`;
  }

  /** Returns true when this is the user's first socket on the board. */
  private track(boardId: string, user: PresenceUser, socketId: string) {
    const room = this.presence.get(boardId) ?? new Map<string, PresenceUser>();
    const isNewUser = !room.has(user.userId);
    room.set(user.userId, user);
    this.presence.set(boardId, room);

    const sockets =
      this.sockets.get(boardId) ?? new Map<string, Set<string>>();
    const entries = sockets.get(user.userId) ?? new Set<string>();
    entries.add(socketId);
    sockets.set(user.userId, entries);
    this.sockets.set(boardId, sockets);

    const subscribed = this.subscriptions.get(socketId) ?? new Set<string>();
    subscribed.add(boardId);
    this.subscriptions.set(socketId, subscribed);

    return isNewUser;
  }

  /** Returns true when the user's last socket left the board. */
  private untrack(boardId: string, userId: string | undefined, socketId: string) {
    if (!userId) return false;

    const sockets = this.sockets.get(boardId);
    const entries = sockets?.get(userId);
    if (entries) {
      entries.delete(socketId);
      if (entries.size) return false;
      sockets?.delete(userId);
      if (!sockets?.size) this.sockets.delete(boardId);
    }

    const room = this.presence.get(boardId);
    if (!room?.delete(userId)) return false;
    if (!room.size) this.presence.delete(boardId);
    return true;
  }

  private unsubscribe(socketId: string, boardId: string) {
    const boards = this.subscriptions.get(socketId);
    if (!boards) return;
    boards.delete(boardId);
    if (!boards.size) this.subscriptions.delete(socketId);
  }

  private participants(boardId: string) {
    return [...(this.presence.get(boardId)?.values() ?? [])];
  }
}
