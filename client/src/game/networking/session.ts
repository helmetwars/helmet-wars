import { NET, type ClientMessage, type FriendOp, type FriendStatus, type NetProfile, type OpenRoom, type RoomInfo, type RoomSettings, type ServerMessage } from '@helmet-wars/shared';
import { myFriendCode } from './friends';
import { TRANSPORTS, type Link, type Transport } from './transport';

type Message<T extends ServerMessage['t']> = Extract<ServerMessage, { t: T }>;

/**
 * Where to look for rooms, best first. A public server (set VITE_ONLINE_SERVER when building) is
 * reachable from any Wi-Fi, so it comes first. Then the machine that served this page, which
 * covers friends on the same network.
 */
export function serverAddresses(): string[] {
  const { protocol, host } = window.location;
  // The page comes from the game server (or the development server), which runs the rooms itself.
  const here = `${protocol === 'https:' ? 'wss' : 'ws'}://${host}${NET.path}`;
  return [...new Set([publicServer(), here].filter((a) => !!a))];
}

/** The public game server this page was built for, if any. */
export const publicServer = () => (import.meta.env?.VITE_ONLINE_SERVER as string | undefined)?.trim() || '';

/** The longest a sleeping server is given to start up. */
const WAKE_MS = 75_000;

/**
 * A public server on a free plan goes to sleep when nobody plays, and takes up to a minute to
 * start again. Asking its health page wakes it, before any room is asked for.
 */
async function wake(address: string): Promise<void> {
  if (address !== publicServer()) return;
  const health = new URL(address.replace(/^ws/, 'http'));
  health.pathname = '/health';
  await fetch(health, { cache: 'no-store', signal: AbortSignal.timeout(WAKE_MS) }).then((r) => r.body?.cancel(), () => {});
}

export interface SessionState {
  status: 'idle' | 'connecting' | 'lobby' | 'playing';
  room: RoomInfo | null;
  you: string;
  error: string;
  /** The line dropped and your place is being taken back. */
  reconnecting: boolean;
}

const IDLE: SessionState = { status: 'idle', room: null, you: '', error: '', reconnecting: false };
const REPLY_MS = 6000;
/** A running match sends constantly; this much quiet means the line is dead. */
const QUIET_MS = 6000;

/** Your connection to an online room. */
export class Session {
  state: SessionState = IDLE;
  onChange: (state: SessionState) => void = () => {};
  onStart: (start: Message<'start'>) => void = () => {};
  /** Set by the running match. */
  onState: (update: Message<'state'>) => void = () => {};
  /** The connection was lost while in a room, and could not be taken back. */
  onLost: () => void = () => {};
  /** The match finished while you were disconnected: you are back in the room. */
  onReturn: () => void = () => {};
  private link: Link | null = null;
  private attempt = 0;
  private token = '';
  private watch: ReturnType<typeof setInterval> | undefined;
  private heard = 0;

  constructor(
    private readonly addresses: () => string[] = serverAddresses,
    private readonly transports: readonly Transport[] = TRANSPORTS,
  ) {}

  create(profile: NetProfile): void {
    void this.enter({ t: 'create', v: NET.version, profile, friend: myFriendCode() });
  }

  join(code: string, profile: NetProfile): void {
    void this.enter({ t: 'join', v: NET.version, code: code.trim().toUpperCase(), profile, friend: myFriendCode() });
  }

  /**
   * One friend request: a list, or a send, accept, decline or remove. The answer holds your three lists
   * after it. Null when no server answered, or the game is out of date.
   */
  async friendRequest(op: FriendOp, me: string, name: string, code?: string): Promise<Extract<ServerMessage, { t: 'fr' }> | null> {
    for (const address of this.addresses()) {
      const reply = await this.ask(address, { t: 'fr', v: NET.version, op, me, name, code });
      if (!reply) continue;
      reply.link.close();
      if (reply.first.t === 'fr') return reply.first;
    }
    return null;
  }

  /** Rooms with people in them that you can join, fullest first. Null when no server answered. */
  async openRooms(): Promise<OpenRoom[] | null> {
    for (const address of this.addresses()) {
      const reply = await this.ask(address, { t: 'list', v: NET.version });
      if (!reply) continue;
      reply.link.close();
      if (reply.first.t === 'list') return reply.first.rooms;
    }
    return null;
  }

  /**
   * Which of these friend codes are in a room right now, and where. A quick question that does not
   * join anything. Null when no server answered (it may be asleep).
   */
  async friendsOnline(codes: string[]): Promise<Record<string, FriendStatus> | null> {
    for (const address of this.addresses()) {
      const reply = await this.ask(address, { t: 'who', v: NET.version, codes });
      if (!reply) continue;
      reply.link.close();
      if (reply.first.t === 'who') return reply.first.friends;
    }
    return null;
  }

  settings(settings: RoomSettings): void {
    this.send({ t: 'settings', settings });
  }

  profile(profile: NetProfile): void {
    this.send({ t: 'profile', profile });
  }

  team(team: number | null): void {
    this.send({ t: 'team', team });
  }

  start(): void {
    this.send({ t: 'start' });
  }

  leave(): void {
    this.attempt++;
    this.send({ t: 'leave' });
    this.drop();
    this.set(IDLE);
  }

  send(message: ClientMessage): void {
    this.link?.send(message);
  }

  private set(patch: Partial<SessionState>): void {
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
  }

  private drop(): void {
    clearInterval(this.watch);
    this.link?.close();
    this.link = null;
  }

  /** Tries each server in turn until one lets you in. */
  private async enter(request: ClientMessage): Promise<void> {
    const attempt = ++this.attempt;
    this.drop();
    this.set({ ...IDLE, status: 'connecting' });
    let reason = 'Could not reach a game server. Check your connection and try again.';
    for (const address of this.addresses()) {
      await wake(address);
      if (attempt !== this.attempt) return;
      const reply = await this.ask(address, request);
      if (attempt !== this.attempt) return reply?.link.close();
      if (!reply) continue;
      const { link, first } = reply;
      if (first.t === 'room') return this.settle(link, first);
      link.close();
      if (first.t === 'error') {
        reason = first.message;
        // Another server may have the room; any other refusal is final.
        if (!first.missing) break;
      }
    }
    this.set({ ...IDLE, error: reason });
  }

  /** Settles onto a line that has let you into a room. */
  private settle(link: Link, first: ServerMessage): void {
    this.link = link;
    link.onmessage = (message) => this.receive(message);
    link.onclose = () => void this.recover();
    this.heard = Date.now();
    clearInterval(this.watch);
    this.watch = setInterval(() => {
      if (this.state.status === 'playing' && !this.state.reconnecting && Date.now() - this.heard > QUIET_MS) void this.recover();
    }, 1000);
    this.receive(first);
  }

  /** The line dropped: get back to your place before the server gives it away. */
  private async recover(): Promise<void> {
    const attempt = ++this.attempt;
    const was = this.state.status;
    const token = this.token;
    this.drop();
    this.set({ reconnecting: true, error: 'Reconnecting…' });
    const until = Date.now() + (NET.holdSeconds - 2) * 1000;
    while (token && Date.now() < until) {
      for (const address of this.addresses()) {
        const reply = await this.ask(address, { t: 'resume', v: NET.version, token });
        if (attempt !== this.attempt) return reply?.link.close();
        if (!reply) continue;
        if (reply.first.t === 'room') {
          const playing = reply.first.room.playing;
          this.set({ reconnecting: false });
          this.settle(reply.link, reply.first);
          if (was === 'playing' && !playing) this.onReturn();
          return;
        }
        reply.link.close();
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (attempt !== this.attempt) return;
    }
    this.set({ ...IDLE, error: 'The connection to the room was lost.' });
    this.onLost();
  }

  /** Says one thing to a server, by whichever means gets an answer. */
  private async ask(address: string, request: ClientMessage): Promise<{ link: Link; first: ServerMessage } | null> {
    for (const transport of this.transports) {
      const link = await transport(address);
      if (!link) continue;
      const first = await new Promise<ServerMessage | null>((resolve) => {
        const timer = setTimeout(() => resolve(null), REPLY_MS);
        const done = (message: ServerMessage | null) => {
          clearTimeout(timer);
          resolve(message);
        };
        link.onmessage = done;
        link.onclose = () => done(null);
        link.send(request);
      });
      if (first) return { link, first };
      link.close();
    }
    return null;
  }

  private receive(message: ServerMessage): void {
    this.heard = Date.now();
    if (message.t === 'room') {
      if (message.token) this.token = message.token;
      this.set({ room: message.room, you: message.you, status: message.room.playing ? 'playing' : 'lobby', error: '' });
    } else if (message.t === 'error') this.set({ error: message.message });
    else if (message.t === 'start') this.onStart(message);
    else if (message.t === 'state') this.onState(message);
  }
}
