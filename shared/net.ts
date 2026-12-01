import type { MapId } from './game-config/maps';
import type { DifficultyId, HealthMode, ModeId } from './game-config/match';
import type { ArenaEvent, ArenaSnapshot, NetInput } from './sim/arena';
import type { HelmetId, WeaponId } from './types';

/**
 * Messages between the game and the online server. A player only ever sends what they want to do:
 * never positions, damage, hits, rewards or ownership.
 */
export const NET = {
  /** The server's path and the port it uses on your own network. */
  path: '/ws',
  port: 8787,
  maxPlayers: 8,
  codeLength: 5,
  /** How long a dropped player's place is held. */
  holdSeconds: 25,
  /** A snapshot is sent every this many 60 Hz ticks. */
  snapshotEvery: 3,
  version: 5,
} as const;

/**
 * A friend code: given to a friend so they can add you. Same letters as room codes, so it is easy
 * to read out. It is shared only by the player's own choice; the server never lists it.
 */
export const FRIEND = { length: 6, alphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' } as const;

export const isFriendCode = (code: unknown): code is string =>
  typeof code === 'string' && code.length === FRIEND.length && [...code].every((c) => FRIEND.alphabet.includes(c));

/** A room with people in it that has space for more. */
export interface OpenRoom {
  code: string;
  people: number;
  mode: ModeId;
  map: MapId;
  /** A match is running; you join it as it stands. */
  playing: boolean;
}

export type FriendOp = 'list' | 'send' | 'accept' | 'decline' | 'remove';

/** One person in a friend list: their code, name, and the room they are in (empty if none). */
export interface FriendRow {
  code: string;
  name: string;
  room: string;
}

/** What a friend's line says about them: their name, and the room they are in (empty if none). */
export interface FriendStatus {
  name: string;
  room: string;
}

/** How a player looks and what they carry. */
export interface NetProfile {
  name: string;
  helmet: HelmetId;
  /** Cosmetic ids, for looks only. */
  skin: string;
  wrap: string;
  tool: string;
  tracer: string;
  finisher: string;
  loadout: WeaponId[];
}

export interface RoomSettings {
  mode: ModeId;
  map: MapId;
  difficulty: DifficultyId;
  /** Bots added to a free-for-all. Team modes are filled with bots up to size. */
  bots: number;
  health: HealthMode;
}

export interface RoomMember extends NetProfile {
  id: string;
  /** The side asked for; null leaves it to the game. */
  team: number | null;
}

export interface RoomInfo {
  code: string;
  hostId: string;
  settings: RoomSettings;
  members: RoomMember[];
  playing: boolean;
}

export type ClientMessage =
  /** `friend` is your own friend code, so friends can find you while you are in a room. */
  | { t: 'create'; v: number; profile: NetProfile; friend?: string }
  | { t: 'join'; v: number; code: string; profile: NetProfile; friend?: string }
  /** Asks which of these friend codes are in a room right now. Changes nothing. */
  | { t: 'who'; v: number; codes: string[] }
  /** Asks for rooms that have people in them and room to join. Changes nothing. */
  | { t: 'list'; v: number }
  /**
   * Friend requests. `me` is your own friend code and `name` your name; `code` is the other person's
   * code for send, accept, decline and remove. A friend only appears once they accept.
   */
  | { t: 'fr'; v: number; op: FriendOp; me: string; name: string; code?: string }
  | { t: 'profile'; profile: NetProfile }
  | { t: 'settings'; settings: RoomSettings }
  | { t: 'start' }
  /** In the lobby: the side you want. */
  | { t: 'team'; team: number | null }
  /** In a match: change sides. */
  | { t: 'switch' }
  /** In a match: you paused, so you are out until you come back. */
  | { t: 'forfeit' }
  | { t: 'emote'; emote: string }
  | { t: 'input'; seq: number; seen: number; input: NetInput }
  | { t: 'deploy'; loadout: WeaponId[]; helmet?: HelmetId; tool?: string }
  /** Back after a lost connection: the secret given with your place in the room. */
  | { t: 'resume'; v: number; token: string }
  | { t: 'leave' };

export type ServerMessage =
  /** `token` is yours alone: it takes your place back if the connection drops. */
  | { t: 'room'; room: RoomInfo; you: string; token?: string }
  | { t: 'error'; message: string; missing?: boolean }
  /** Only the friend codes asked about that are in a room; the others are left out. */
  | { t: 'who'; friends: Record<string, FriendStatus> }
  /** Open rooms, fullest first. Each lists its code, how many people are in it, and its mode and map. */
  | { t: 'list'; rooms: OpenRoom[] }
  /** The answer to a friend request: your lists after it, or why it failed. */
  | { t: 'fr'; ok: boolean; message?: string; incoming: FriendRow[]; outgoing: FriendRow[]; friends: FriendRow[] }
  | { t: 'start'; mode: ModeId; map: MapId; scoreLimit: number; state: ArenaSnapshot }
  | { t: 'state'; state: ArenaSnapshot; events: ArenaEvent[] };
