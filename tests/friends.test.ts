import { describe, expect, it } from 'vitest';
import { FRIEND, NET, isFriendCode, type ServerMessage } from '../shared';
import { Rooms, type Connection } from '../server/src/rooms';

/** A line that remembers what the server sent it. */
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

describe('friend codes', () => {
  it('accepts only codes made from the friend alphabet, of the right length', () => {
    expect(isFriendCode('ABCDEF')).toBe(true);
    expect(isFriendCode('ABCDE')).toBe(false);
    expect(isFriendCode('ABCDEFG')).toBe(false);
    expect(isFriendCode('ABCDE0')).toBe(false); // 0 is left out on purpose
    expect(isFriendCode('abcdef')).toBe(false);
    expect(isFriendCode(123456)).toBe(false);
    expect(FRIEND.alphabet).not.toMatch(/[01IOLl]/); // easy to mistake for other characters
  });
});

describe('who is in a room', () => {
  it('reports a friend who is in a room, with their name and room code', () => {
    const server = rooms();
    const ann = line();
    server.receive(ann.connection, { t: 'create', v: NET.version, profile: profile('Ann'), friend: 'ABCDEF' });
    const code = ann.got.find((m) => m.t === 'room') as Extract<ServerMessage, { t: 'room' }>;
    const roomCode = code.room.code;

    const asker = line();
    server.receive(asker.connection, { t: 'who', v: NET.version, codes: ['ABCDEF', 'QQQQQQ'] });
    const reply = asker.got[0] as Extract<ServerMessage, { t: 'who' }>;
    expect(reply.t).toBe('who');
    expect(reply.friends).toEqual({ ABCDEF: { name: 'Ann', room: roomCode } });
  });

  it('does not reveal the friend code to the room', () => {
    const server = rooms();
    const ann = line();
    server.receive(ann.connection, { t: 'create', v: NET.version, profile: profile('Ann'), friend: 'ABCDEF' });
    const room = ann.got.filter((m) => m.t === 'room').pop() as Extract<ServerMessage, { t: 'room' }>;
    expect(JSON.stringify(room)).not.toContain('ABCDEF');
  });

  it('ignores codes that are not friend codes', () => {
    const server = rooms();
    const ann = line();
    server.receive(ann.connection, { t: 'create', v: NET.version, profile: profile('Ann'), friend: 'not valid' });
    const asker = line();
    server.receive(asker.connection, { t: 'who', v: NET.version, codes: ['not valid', 42 as unknown as string] });
    expect((asker.got[0] as Extract<ServerMessage, { t: 'who' }>).friends).toEqual({});
  });

  it('leaves out a friend whose line has dropped', () => {
    const server = rooms();
    const ann = line();
    server.receive(ann.connection, { t: 'create', v: NET.version, profile: profile('Ann'), friend: 'ABCDEF' });
    server.drop(ann.connection);
    const asker = line();
    server.receive(asker.connection, { t: 'who', v: NET.version, codes: ['ABCDEF'] });
    expect((asker.got[0] as Extract<ServerMessage, { t: 'who' }>).friends).toEqual({});
  });

  it('refuses an out-of-date game', () => {
    const server = rooms();
    const asker = line();
    server.receive(asker.connection, { t: 'who', v: NET.version - 1, codes: ['ABCDEF'] });
    expect(asker.got[0]).toEqual({ t: 'error', message: 'Your game is out of date. Reload the page.' });
  });

  it('answers without joining a room', () => {
    const server = rooms();
    const asker = line();
    server.receive(asker.connection, { t: 'who', v: NET.version, codes: ['ABCDEF'] });
    expect(asker.got.some((m) => m.t === 'room')).toBe(false);
    expect(server.count).toBe(0);
  });
});
