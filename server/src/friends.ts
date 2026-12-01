import { isFriendCode, type ClientMessage, type FriendOp, type FriendRow, type FriendStatus, type ServerMessage } from '@helmet-wars/shared';
import { env } from 'node:process';

/** Most friends one person may have, and most requests waiting for one person. */
export const MAX_FRIENDS = 50;

/** Where friend requests and friendships are kept between visits. */
export interface FriendStore {
  remember(code: string, name: string): Promise<void>;
  names(codes: string[]): Promise<Map<string, string>>;
  /** Codes that have asked `code` to be friends. */
  asksOf(code: string): Promise<string[]>;
  /** Codes that `code` has asked. */
  askedBy(code: string): Promise<string[]>;
  ask(from: string, to: string): Promise<void>;
  /** Removes a request from `from` to `to`; true if there was one. */
  take(from: string, to: string): Promise<boolean>;
  friendsOf(code: string): Promise<string[]>;
  befriend(a: string, b: string): Promise<void>;
  unfriend(a: string, b: string): Promise<void>;
}

/** The friend rules. The store and the room presence are passed in, so the rules can be tested alone. */
export class FriendBook {
  constructor(
    private readonly store: FriendStore | null,
    private readonly presence: (codes: string[]) => Record<string, FriendStatus>,
  ) {}

  async handle(message: Extract<ClientMessage, { t: 'fr' }>): Promise<ServerMessage> {
    const me = message.me;
    const name = clean(message.name);
    if (!this.store) return reply(false, 'Friends are not available on this server yet.', [], [], []);
    if (!isFriendCode(me)) return reply(false, 'That is not a valid friend code.', [], [], []);
    try {
      await this.store.remember(me, name);
      const op: FriendOp = message.op;
      if (op === 'list') return await this.view(me, true);
      const other = message.code;
      if (!isFriendCode(other)) return await this.view(me, false, 'That is not a valid friend code.');
      if (op === 'send') return await this.send(me, other);
      if (op === 'accept') return await this.accept(me, other);
      if (op === 'decline') {
        await this.store.take(other, me);
        return await this.view(me, true);
      }
      await this.store.unfriend(me, other);
      return await this.view(me, true);
    } catch (error) {
      console.warn('Friend request failed:', String(error));
      // Always answer: a failed lookup must not leave the player waiting.
      return reply(false, 'Friends could not be updated. Try again.', [], [], []);
    }
  }

  private async send(me: string, other: string): Promise<ServerMessage> {
    const store = this.store!;
    if (other === me) return await this.view(me, false, 'That is your own code.');
    const friends = await store.friendsOf(me);
    if (friends.includes(other)) return await this.view(me, true, 'You are already friends.');
    if (friends.length >= MAX_FRIENDS) return await this.view(me, false, 'Your friend list is full.');
    // They asked you first: the request is a yes.
    if ((await store.askedBy(other)).includes(me)) return await this.accept(me, other);
    if ((await store.askedBy(me)).includes(other)) return await this.view(me, true, 'Request already sent.');
    await store.ask(me, other);
    return await this.view(me, true, 'Request sent. They will see it when they open Friends.');
  }

  private async accept(me: string, other: string): Promise<ServerMessage> {
    const store = this.store!;
    if ((await store.friendsOf(me)).length >= MAX_FRIENDS) return await this.view(me, false, 'Your friend list is full.');
    if (!(await store.take(other, me))) return await this.view(me, false, 'No request from that code.');
    await store.befriend(me, other);
    return await this.view(me, true, 'You are now friends.');
  }

  /** Your three lists, with names and whether each friend is in a room. */
  private async view(me: string, ok: boolean, message?: string): Promise<ServerMessage> {
    const store = this.store;
    if (!store) return reply(false, message ?? 'Friends are not available on this server yet.', [], [], []);
    const [incomingCodes, outgoingCodes, friendCodes] = await Promise.all([store.asksOf(me), store.askedBy(me), store.friendsOf(me)]);
    const names = await store.names([...incomingCodes, ...outgoingCodes, ...friendCodes]);
    const here = friendCodes.length ? this.presence(friendCodes) : {};
    const row = (code: string, room = ''): FriendRow => ({ code, name: names.get(code) ?? code, room });
    return reply(
      ok,
      message,
      incomingCodes.map((c) => row(c)),
      outgoingCodes.map((c) => row(c)),
      friendCodes.map((c) => row(c, here[c]?.room ?? '')),
    );
  }
}

function reply(ok: boolean, message: string | undefined, incoming: FriendRow[], outgoing: FriendRow[], friends: FriendRow[]): ServerMessage {
  return { t: 'fr', ok, message, incoming, outgoing, friends };
}

/** Names are trimmed, stripped of markup and control characters, and cut to 16 letters. */
export function clean(name: string): string {
  return (typeof name === 'string' ? name : '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16) || 'Player';
}

/** The friends kept in Supabase, written with the server's secret key. */
export function supabaseStore(): FriendStore | null {
  const base = env.SUPABASE_URL?.replace(/\/$/, '') ?? '';
  const key = env.SUPABASE_SECRET_KEY ?? '';
  if (!base || !key) return null;
  const headers = { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' };
  const call = async (path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<unknown[]> => {
    const response = await fetch(`${base}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: init.prefer ? { ...headers, prefer: init.prefer } : headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    return text ? (JSON.parse(text) as unknown[]) : [];
  };
  const list = (codes: string[]) => `in.(${codes.join(',')})`;
  return {
    async remember(code, name) {
      await call('players?on_conflict=code', { method: 'POST', body: { code, name }, prefer: 'resolution=merge-duplicates' });
    },
    async names(codes) {
      const found = new Map<string, string>();
      if (!codes.length) return found;
      for (const row of (await call(`players?select=code,name&code=${list(codes)}`)) as { code: string; name: string }[]) found.set(row.code, row.name);
      return found;
    },
    async asksOf(code) {
      return ((await call(`friend_requests?select=from_code&to_code=eq.${code}`)) as { from_code: string }[]).map((r) => r.from_code);
    },
    async askedBy(code) {
      return ((await call(`friend_requests?select=to_code&from_code=eq.${code}`)) as { to_code: string }[]).map((r) => r.to_code);
    },
    async ask(from, to) {
      await call('friend_requests?on_conflict=from_code,to_code', { method: 'POST', body: { from_code: from, to_code: to }, prefer: 'resolution=merge-duplicates' });
    },
    async take(from, to) {
      const gone = await call(`friend_requests?from_code=eq.${from}&to_code=eq.${to}`, { method: 'DELETE', prefer: 'return=representation' });
      return gone.length > 0;
    },
    async friendsOf(code) {
      return ((await call(`friend_links?select=b&a=eq.${code}`)) as { b: string }[]).map((r) => r.b);
    },
    async befriend(a, b) {
      await call('friend_links?on_conflict=a,b', {
        method: 'POST',
        body: [{ a, b }, { a: b, b: a }],
        prefer: 'resolution=merge-duplicates',
      });
    },
    async unfriend(a, b) {
      await call(`friend_links?a=eq.${a}&b=eq.${b}`, { method: 'DELETE' });
      await call(`friend_links?a=eq.${b}&b=eq.${a}`, { method: 'DELETE' });
    },
  };
}
