import { createServer, type Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { NET, TICK_DT, type ServerMessage } from '../shared';
import { Session } from '../client/src/game/networking/session';
import { requestTransport, socketTransport, type Transport } from '../client/src/game/networking/transport';
import { attachRooms } from '../server/src/attach';
import { Rooms, type Connection } from '../server/src/rooms';

const profile = { name: 'Ann', helmet: 'volt' as const, skin: '', wrap: '', tool: '', tracer: '', finisher: '', loadout: ['zipper' as const, 'sidekick' as const] };

const until = async (ok: () => boolean, ms = 8000) => {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error('Timed out');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe('holding a place', () => {
  const client = () => {
    const inbox: ServerMessage[] = [];
    const connection: Connection = { send: (m) => inbox.push(m), congested: () => false };
    const room = () => inbox.filter((m): m is Extract<ServerMessage, { t: 'room' }> => m.t === 'room').at(-1);
    return { connection, inbox, room };
  };
  const pair = () => {
    let n = 0;
    const rooms = new Rooms((max) => n++ % max);
    const a = client();
    const b = client();
    rooms.receive(a.connection, { t: 'create', v: NET.version, profile });
    rooms.receive(b.connection, { t: 'join', v: NET.version, code: a.room()!.room.code, profile });
    return { rooms, a, b };
  };
  const wait = (rooms: Rooms, seconds: number) => {
    for (let i = 0; i < Math.ceil(seconds / TICK_DT) + 1; i++) rooms.step();
  };

  it('lets a dropped player back into the same place', () => {
    const { rooms, a, b } = pair();
    const { token, you } = b.room()!;
    expect(token).not.toBe(a.room()!.token);
    rooms.drop(b.connection);
    wait(rooms, NET.holdSeconds / 2);
    const again = client();
    rooms.receive(again.connection, { t: 'resume', v: NET.version, token: token! });
    expect(again.room()!.you).toBe(you);
    expect(again.room()!.room.members).toHaveLength(2);
  });

  it('gives the place up after a while, and refuses a wrong secret', () => {
    const { rooms, a, b } = pair();
    const { token } = b.room()!;
    const stranger = client();
    rooms.receive(stranger.connection, { t: 'resume', v: NET.version, token: 'nonsense' });
    expect(stranger.inbox.at(-1)).toMatchObject({ t: 'error', missing: true });
    rooms.drop(b.connection);
    wait(rooms, NET.holdSeconds);
    expect(a.room()!.room.members).toHaveLength(1);
    rooms.receive(stranger.connection, { t: 'resume', v: NET.version, token: token! });
    expect(stranger.inbox.at(-1)).toMatchObject({ t: 'error' });
  });

  it('closes a room everyone has dropped from', () => {
    const { rooms, a, b } = pair();
    rooms.drop(a.connection);
    rooms.drop(b.connection);
    wait(rooms, NET.holdSeconds);
    expect(rooms.count).toBe(0);
  });
});

describe('over a real server', () => {
  let stop: (() => void) | undefined;
  afterEach(() => stop?.());

  /** A game server; with `sockets` off it refuses every WebSocket, as some networks do. */
  const serve = async (sockets: boolean) => {
    const web: Server = createServer((request, response) => {
      if (!online.handle(request as never, response as never)) response.writeHead(404).end();
    });
    const online = attachRooms(web as never);
    if (!sockets) {
      web.removeAllListeners('upgrade');
      web.on('upgrade', (_request, socket) => socket.destroy());
    }
    await new Promise<void>((resolve) => web.listen(0, '127.0.0.1', resolve));
    const address = `ws://127.0.0.1:${(web.address() as { port: number }).port}${NET.path}`;
    const sessions: Session[] = [];
    stop = () => {
      for (const s of sessions) s.leave();
      online.stop();
      web.closeAllConnections();
      web.close();
    };
    const player = (transports?: Transport[]) => {
      const s = new Session(() => [address], transports);
      sessions.push(s);
      return s;
    };
    return { player };
  };

  it.each([
    ['WebSockets', true, [socketTransport]],
    ['ordinary web requests alone', true, [requestTransport]],
    ['a network that blocks WebSockets', false, [socketTransport, requestTransport]],
  ])('creates, joins and plays a match using %s', async (_name, sockets, transports) => {
    const { player } = await serve(sockets);
    const host = player(transports);
    const friend = player(transports);
    let started = 0;
    let states = 0;
    friend.onStart = () => started++;
    friend.onState = () => states++;
    host.create(profile);
    await until(() => !!host.state.room);
    friend.join(host.state.room!.code, { ...profile, name: 'Ben' });
    await until(() => host.state.room!.members.length === 2);
    host.start();
    await until(() => started === 1 && states > 20);
    friend.leave();
    await until(() => host.state.room!.members.length === 1);
  }, 20_000);

  it('mixes the two kinds in one room, and takes a place back after a dropped line', async () => {
    const { player } = await serve(true);
    const lines: { close(): void; onclose(): void }[] = [];
    const watched: Transport = async (address) => {
      const link = await socketTransport(address);
      if (link) lines.push(link);
      return link;
    };
    const host = player([requestTransport]);
    const friend = player([watched]);
    let states = 0;
    friend.onState = () => states++;
    host.create(profile);
    await until(() => !!host.state.room);
    friend.join(host.state.room!.code, { ...profile, name: 'Ben' });
    await until(() => host.state.room!.members.length === 2);
    const you = friend.state.you;
    host.start();
    await until(() => states > 5);
    // The line is cut without a goodbye.
    const cut = lines.at(-1)!;
    const lost = cut.onclose;
    cut.close();
    lost();
    await until(() => !friend.state.reconnecting && lines.length === 2);
    const before = states;
    await until(() => states > before + 10);
    expect(friend.state.you).toBe(you);
    expect(host.state.room!.members).toHaveLength(2);
  }, 20_000);
});
