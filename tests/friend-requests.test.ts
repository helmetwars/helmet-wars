import { describe, expect, it } from 'vitest';
import { FriendBook, MAX_FRIENDS, clean, type FriendStore } from '../server/src/friends';
import type { ClientMessage, FriendOp, ServerMessage } from '../shared';

/** Friends kept in memory, so the rules can be tested without Supabase. */
function memory(): FriendStore {
  const names = new Map<string, string>();
  const asks = new Set<string>(); // "from>to"
  const links = new Set<string>(); // "a>b", both ways
  const key = (a: string, b: string) => `${a}>${b}`;
  return {
    async remember(code, name) {
      names.set(code, name);
    },
    async names(codes) {
      return new Map(codes.filter((c) => names.has(c)).map((c) => [c, names.get(c)!]));
    },
    async asksOf(code) {
      return [...asks].filter((k) => k.endsWith(`>${code}`)).map((k) => k.split('>')[0]!);
    },
    async askedBy(code) {
      return [...asks].filter((k) => k.startsWith(`${code}>`)).map((k) => k.split('>')[1]!);
    },
    async ask(from, to) {
      asks.add(key(from, to));
    },
    async take(from, to) {
      return asks.delete(key(from, to));
    },
    async friendsOf(code) {
      return [...links].filter((k) => k.startsWith(`${code}>`)).map((k) => k.split('>')[1]!);
    },
    async befriend(a, b) {
      links.add(key(a, b));
      links.add(key(b, a));
    },
    async unfriend(a, b) {
      links.delete(key(a, b));
      links.delete(key(b, a));
    },
  };
}

const ME = 'ABCDEF';
const OTHER = 'QQQQQQ';
const msg = (op: FriendOp, me: string, code?: string): Extract<ClientMessage, { t: 'fr' }> => ({ t: 'fr', v: 5, op, me, name: 'Ann', code });

const book = (store = memory()) => new FriendBook(store, () => ({}));
const friends = (r: ServerMessage) => (r as Extract<ServerMessage, { t: 'fr' }>).friends.map((f) => f.code);
const incoming = (r: ServerMessage) => (r as Extract<ServerMessage, { t: 'fr' }>).incoming.map((f) => f.code);
const outgoing = (r: ServerMessage) => (r as Extract<ServerMessage, { t: 'fr' }>).outgoing.map((f) => f.code);

describe('friend requests', () => {
  it('does not make a friend until the other person accepts', async () => {
    const store = memory();
    const b = book(store);
    const sent = await b.handle(msg('send', ME, OTHER));
    expect(outgoing(sent)).toEqual([OTHER]);
    expect(friends(sent)).toEqual([]);
    // The other person sees the request, and is not yet a friend.
    const theirs = await b.handle(msg('list', OTHER));
    expect(incoming(theirs)).toEqual([ME]);
    expect(friends(theirs)).toEqual([]);
  });

  it('makes both people friends once the request is accepted', async () => {
    const b = book();
    await b.handle(msg('send', ME, OTHER));
    const accepted = await b.handle(msg('accept', OTHER, ME));
    expect(friends(accepted)).toEqual([ME]);
    expect(friends(await b.handle(msg('list', ME)))).toEqual([OTHER]);
    expect(incoming(await b.handle(msg('list', OTHER)))).toEqual([]);
  });

  it('forgets a request that was declined', async () => {
    const b = book();
    await b.handle(msg('send', ME, OTHER));
    await b.handle(msg('decline', OTHER, ME));
    expect(incoming(await b.handle(msg('list', OTHER)))).toEqual([]);
    expect(friends(await b.handle(msg('list', ME)))).toEqual([]);
  });

  it('treats a request in return as an accept', async () => {
    const b = book();
    await b.handle(msg('send', OTHER, ME));
    const r = await b.handle(msg('send', ME, OTHER));
    expect(friends(r)).toEqual([OTHER]);
  });

  it('refuses your own code and codes that are not friend codes', async () => {
    const b = book();
    expect(((await b.handle(msg('send', ME, ME))) as Extract<ServerMessage, { t: 'fr' }>).ok).toBe(false);
    expect(((await b.handle(msg('send', ME, 'bad'))) as Extract<ServerMessage, { t: 'fr' }>).ok).toBe(false);
  });

  it('removes a friend from both lists', async () => {
    const b = book();
    await b.handle(msg('send', ME, OTHER));
    await b.handle(msg('accept', OTHER, ME));
    await b.handle(msg('remove', ME, OTHER));
    expect(friends(await b.handle(msg('list', ME)))).toEqual([]);
    expect(friends(await b.handle(msg('list', OTHER)))).toEqual([]);
  });

  it('will not accept a request that was never sent', async () => {
    const b = book();
    const r = (await b.handle(msg('accept', ME, OTHER))) as Extract<ServerMessage, { t: 'fr' }>;
    expect(r.ok).toBe(false);
    expect(friends(r)).toEqual([]);
  });

  it('caps the friend list', async () => {
    const store = memory();
    for (let i = 0; i < MAX_FRIENDS; i++) await store.befriend(ME, `X${String(i).padStart(5, '0')}`);
    const r = (await book(store).handle(msg('send', ME, OTHER))) as Extract<ServerMessage, { t: 'fr' }>;
    expect(r.ok).toBe(false);
  });

  it('cleans names', () => {
    expect(clean(' <b>Ann</b> ')).toBe('bAnn/b');
    expect(clean('')).toBe('Player');
    expect(clean('x'.repeat(40)).length).toBe(16);
  });
});
