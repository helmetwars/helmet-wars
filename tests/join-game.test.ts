import { describe, expect, it } from 'vitest';
import { NET, type OpenRoom, type ServerMessage } from '../shared';
import { Rooms, type Connection } from '../server/src/rooms';

function line() {
  const got: ServerMessage[] = [];
  const connection: Connection = { send: (m) => got.push(m), congested: () => false };
  return { connection, got };
}

const profile = (name: string) => ({ name, helmet: 'striker' as const, skin: '', wrap: '', tool: '', tracer: '', finisher: '', loadout: [] });

function rooms() {
  let n = 0;
  return new Rooms((max) => (n++ * 7) % max);
}

function list(server: Rooms): OpenRoom[] {
  const asker = line();
  server.receive(asker.connection, { t: 'list', v: NET.version });
  const reply = asker.got[0] as Extract<ServerMessage, { t: 'list' }>;
  expect(reply.t).toBe('list');
  return reply.rooms;
}

describe('open rooms', () => {
  it('lists rooms that have people in them, with their code and count', () => {
    const server = rooms();
    const ann = line();
    server.receive(ann.connection, { t: 'create', v: NET.version, profile: profile('Ann') });
    const code = (ann.got.filter((m) => m.t === 'room').pop() as Extract<ServerMessage, { t: 'room' }>).room.code;
    const bob = line();
    server.receive(bob.connection, { t: 'join', v: NET.version, code, profile: profile('Bob') });

    expect(list(server)).toEqual([{ code, people: 2, mode: 'ffa', map: 'scrapyard', playing: false }]);
  });

  it('leaves out empty rooms', () => {
    const server = rooms();
    const ann = line();
    server.receive(ann.connection, { t: 'create', v: NET.version, profile: profile('Ann') });
    server.drop(ann.connection);
    server.leave(ann.connection);
    expect(list(server)).toEqual([]);
  });

  it('refuses an out-of-date game', () => {
    const server = rooms();
    const asker = line();
    server.receive(asker.connection, { t: 'list', v: NET.version - 1 });
    expect(asker.got[0]).toEqual({ t: 'error', message: 'Your game is out of date. Reload the page.' });
  });
});
