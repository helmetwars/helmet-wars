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
  version: 4,
} as const;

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
  | { t: 'create'; v: number; profile: NetProfile }
  | { t: 'join'; v: number; code: string; profile: NetProfile }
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
  | { t: 'start'; mode: ModeId; map: MapId; scoreLimit: number; state: ArenaSnapshot }
  | { t: 'state'; state: ArenaSnapshot; events: ArenaEvent[] };
