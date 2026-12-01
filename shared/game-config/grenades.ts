import type { GrenadeKind } from '../types';

export interface GrenadeConfig {
  name: string;
  note: string;
  model: string;
  color: string;
  /** Seconds from the throw until it goes off. */
  fuse: number;
  radius: number;
  /** Damage at the centre, falling to nothing at the radius. */
  damage: number;
  /** Speed given to anyone at the centre, m/s. */
  push: number;
  /** Seconds a smoke cloud lasts. */
  smoke: number;
  /** Seconds a flash blinds someone who can see it. */
  blind: number;
}

/** From the owner's items sheet. Found on the map; none is sold. */
export const GRENADES: Record<GrenadeKind, GrenadeConfig> = {
  frag: { name: 'Frag', note: 'Explodes. Up to 80 damage, including to you.', model: 'hw_grenade_frag', color: '#ff5a2e', fuse: 1.8, radius: 6.5, damage: 80, push: 6, smoke: 0, blind: 0 },
  flash: { name: 'Flash', note: "Blinds anyone who sees it. No damage.", model: "hw_grenade_impulse", color: "#35d2ff", fuse: 1.1, radius: 6, damage: 0, push: 0, smoke: 0, blind: 4 },
  smoke: { name: 'Smoke', note: 'A cloud for 8 s that blocks the view.', model: 'hw_grenade_smoke', color: '#c9d2e0', fuse: 1.2, radius: 4.5, damage: 0, push: 0, smoke: 8, blind: 0 },
};

export const GRENADE_RULES = {
  perLife: 2,
  cooldown: 0.8,
  speed: 19,
  /** Extra upward speed, so a level throw still arcs. */
  lift: 4,
  gravity: 22,
  /** Share of speed kept after bouncing. */
  bounce: 0.42,
  halfSize: 0.16,
} as const;
