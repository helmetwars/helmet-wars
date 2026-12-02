import type { ProjectileKind } from '../types';
import type { GrenadeConfig } from './grenades';

/**
 * RPG shots. They fly in the air and go off on impact (a wall, the ground, or a person) or split.
 * Placeholder numbers, for the owner to tune: the rocket is the big one, the cluster splits into bomblets.
 * Placeholder models: they reuse grenade models until the RPG models exist.
 */
export interface ProjectileConfig extends GrenadeConfig {
  /** Metres per second at launch. */
  speed: number;
  /** Gravity on the shot, m/s². Zero means it flies straight. */
  gravity: number;
  /** Goes off when it touches a wall, the ground or a person, not only on its fuse. */
  impact: boolean;
  /** When it goes off, it splits into this many bomblets instead of exploding. Zero means it explodes. */
  split: number;
  /** Speed given to each bomblet on a split. */
  splitSpeed: number;
}

export const PROJECTILES: Record<ProjectileKind, ProjectileConfig> = {
  rocket: {
    name: 'Rocket', note: 'Explodes on impact. Splash damage.', model: 'hw_grenade_frag', color: '#ffb02e',
    fuse: 6, radius: 8, damage: 70, push: 10, smoke: 0, blind: 0,
    speed: 42, gravity: 0, impact: true, split: 0, splitSpeed: 0,
  },
  cluster: {
    name: 'Cluster', note: 'Splits in the air into bomblets.', model: 'hw_grenade_smoke', color: '#9be564',
    fuse: 0.9, radius: 0, damage: 0, push: 0, smoke: 0, blind: 0,
    speed: 34, gravity: 6, impact: true, split: 6, splitSpeed: 9,
  },
  bomblet: {
    name: 'Bomblet', note: 'Small blast from a cluster.', model: 'hw_grenade_frag', color: '#c8ff7a',
    fuse: 3, radius: 2.4, damage: 40, push: 3, smoke: 0, blind: 0,
    speed: 0, gravity: 22, impact: true, split: 0, splitSpeed: 0,
  },
};
