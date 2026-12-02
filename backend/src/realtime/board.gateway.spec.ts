import { BoardGateway } from './board.gateway.js';

const presenceUser = {
  userId: 'user-1',
  name: 'Alex Morgan',
  email: 'alex@example.com',
  initials: 'AM',
};

const buildGateway = () => {
  const jwt = { verifyAsync: vi.fn() };
  const realtime = { attach: vi.fn(), emit: vi.fn() };
  const members = { count: vi.fn(async () => 1) };
  const gateway = new BoardGateway(
    jwt as never,
    realtime as never,
    members as never,
  );

  const broadcast = vi.fn();
  const server = { to: vi.fn(() => ({ emit: broadcast })) };
  gateway.server = server as never;

  const makeClient = (id: string, user = presenceUser) => {
    const clientBroadcast = vi.fn();
    const client = {
      id,
      data: { user },
      join: vi.fn(async () => undefined),
      leave: vi.fn(async () => undefined),
      emit: vi.fn(),
      to: vi.fn(() => ({ emit: clientBroadcast })),
      broadcast: clientBroadcast,
    };
    return client;
  };

  return { gateway, server, broadcast, makeClient, jwt };
};

describe('BoardGateway presence', () => {
  it('emits presence:leave when a user leaves a board', async () => {
    const { gateway, makeClient } = buildGateway();
    const client = makeClient('socket-1');

    await gateway.join(client as never, 'board-1');
    await gateway.leave(client as never, 'board-1');

    expect(client.to).toHaveBeenCalledWith('board:board-1');
    expect(client.broadcast).toHaveBeenCalledWith('presence:leave', {
      userId: 'user-1',
    });
  });

  it('treats repeated leaves as idempotent', async () => {
    const { gateway, makeClient } = buildGateway();
    const client = makeClient('socket-1');

    await gateway.join(client as never, 'board-1');
    client.broadcast.mockClear();
    await gateway.leave(client as never, 'board-1');
    await gateway.leave(client as never, 'board-1');

    expect(client.broadcast).toHaveBeenCalledTimes(1);
  });

  it('keeps the user present until their last tab leaves', async () => {
    const { gateway, makeClient } = buildGateway();
    const first = makeClient('socket-1');
    const second = makeClient('socket-2');

    await gateway.join(first as never, 'board-1');
    await gateway.join(second as never, 'board-1');

    // The second tab does not announce a duplicate join.
    expect(second.broadcast).not.toHaveBeenCalledWith(
      'presence:join',
      presenceUser,
    );

    first.broadcast.mockClear();
    second.broadcast.mockClear();

    await gateway.leave(first as never, 'board-1');
    expect(first.broadcast).not.toHaveBeenCalled();

    await gateway.leave(second as never, 'board-1');
    expect(second.broadcast).toHaveBeenCalledWith('presence:leave', {
      userId: 'user-1',
    });
  });

  it('emits presence:leave when a socket disconnects', async () => {
    const { gateway, broadcast, makeClient } = buildGateway();
    const client = makeClient('socket-1');

    await gateway.join(client as never, 'board-1');
    gateway.handleDisconnect(client as never);

    expect(broadcast).toHaveBeenCalledWith('presence:leave', {
      userId: 'user-1',
    });
  });

  it('does not emit twice when disconnect follows a leave', async () => {
    const { gateway, broadcast, makeClient } = buildGateway();
    const client = makeClient('socket-1');

    await gateway.join(client as never, 'board-1');
    await gateway.leave(client as never, 'board-1');
    gateway.handleDisconnect(client as never);

    expect(broadcast).toHaveBeenCalledTimes(0);
  });
});

describe('BoardGateway authentication', () => {
  const buildHandshake = () => ({
    id: 'socket-1',
    data: {} as { user?: unknown },
    handshake: {
      headers: { cookie: 'theme=dark; kf_access=cookie-token' },
      auth: {},
    },
    join: vi.fn(async () => undefined),
    disconnect: vi.fn(),
  });

  it('authenticates a socket from the httpOnly session cookie', async () => {
    const { gateway, jwt } = buildGateway();
    const client = buildHandshake();
    jwt.verifyAsync.mockResolvedValueOnce({
      sub: 'user-1',
      name: 'Alex Morgan',
      email: 'alex@example.com',
      typ: 'access',
    });

    await gateway.handleConnection(client as never);

    expect(jwt.verifyAsync).toHaveBeenCalledWith('cookie-token');
    expect(client.data.user).toMatchObject({ userId: 'user-1' });
    expect(client.join).toHaveBeenCalledWith('user:user-1');
  });

  it('drops a socket that presents a refresh token', async () => {
    const { gateway, jwt } = buildGateway();
    const client = buildHandshake();
    jwt.verifyAsync.mockResolvedValueOnce({ sub: 'user-1', typ: 'refresh' });

    await gateway.handleConnection(client as never);

    expect(client.disconnect).toHaveBeenCalledWith(true);
    expect(client.data.user).toBeUndefined();
    expect(client.join).not.toHaveBeenCalled();
  });

  it('drops a socket without any credentials', async () => {
    const { gateway, jwt } = buildGateway();
    const client = buildHandshake();
    client.handshake.headers = {} as never;

    await gateway.handleConnection(client as never);

    expect(jwt.verifyAsync).not.toHaveBeenCalled();
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });
});

describe('BoardGateway limits', () => {
  it('ignores cursors from sockets that never joined the board', () => {
    const { gateway, makeClient } = buildGateway();
    const client = makeClient('socket-1');

    gateway.cursor(client as never, { boardId: 'board-1', x: 1, y: 2 });

    expect(client.broadcast).not.toHaveBeenCalled();
  });

  it('caps cursor broadcasts so a socket cannot flood the room', async () => {
    const { gateway, makeClient } = buildGateway();
    const client = makeClient('socket-1');

    await gateway.join(client as never, 'board-1');
    client.broadcast.mockClear();
    for (let index = 0; index < 100; index += 1) {
      gateway.cursor(client as never, { boardId: 'board-1', x: index, y: index });
    }

    expect(client.broadcast).toHaveBeenCalledTimes(30);
  });

  it('caps board joins per socket', async () => {
    const { gateway, makeClient } = buildGateway();
    const client = makeClient('socket-1');

    for (let index = 0; index < 20; index += 1) {
      await gateway.join(client as never, `board-${index}`);
    }

    // The first ten joins are accepted, the rest are dropped before any query.
    expect(client.join).toHaveBeenCalledTimes(10);
  });
});
