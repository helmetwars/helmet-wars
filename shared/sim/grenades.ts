import { GRENADES, GRENADE_RULES as R } from '../game-config/grenades';
import type { GrenadeKind, Vec3 } from '../types';
import { clamp, distance, vec3 } from './math';
import { boxBlocked, hasLineOfSight, type Solid } from './world';

export interface Grenade {
  id: number;
  kind: GrenadeKind;
  owner: string;
  position: Vec3;
  velocity: Vec3;
  fuse: number;
}

export interface Smoke {
  position: Vec3;
  radius: number;
  left: number;
}

export interface Blast {
  kind: GrenadeKind;
  owner: string;
  position: Vec3;
}

/** Grenades in the air and the smoke they leave. */
export interface GrenadeField {
  grenades: Grenade[];
  smokes: Smoke[];
  thrown: number;
}

const launch = (field: GrenadeField, kind: GrenadeKind, owner: string, position: Vec3, velocity: Vec3): Grenade => {
  const grenade = { id: ++field.thrown, kind, owner, position, velocity, fuse: GRENADES[kind].fuse };
  field.grenades.push(grenade);
  return grenade;
};

/** Throws along `dir` (unit length) from the eyes. */
export function throwGrenade(field: GrenadeField, kind: GrenadeKind, owner: string, eye: Vec3, dir: Vec3): Grenade {
  return launch(field, kind, owner, { ...eye }, vec3(dir.x * R.speed, dir.y * R.speed + R.lift, dir.z * R.speed));
}

/** Lobs so as to come down near `target`. Used by bots. */
export function lobGrenade(field: GrenadeField, kind: GrenadeKind, owner: string, eye: Vec3, target: Vec3): Grenade {
  const t = clamp(Math.hypot(target.x - eye.x, target.z - eye.z) / 16, 0.6, 1.4);
  const velocity = vec3((target.x - eye.x) / t, (target.y - eye.y + 0.5 * R.gravity * t * t) / t, (target.z - eye.z) / t);
  return launch(field, kind, owner, { ...eye }, velocity);
}

/** Flies, bounces and times every grenade; returns those that went off this tick. */
export function stepGrenades(field: GrenadeField, solids: Solid[], dt: number): Blast[] {
  const blasts: Blast[] = [];
  for (const smoke of field.smokes) smoke.left -= dt;
  field.smokes = field.smokes.filter((s) => s.left > 0);
  const half = R.halfSize;
  for (const g of field.grenades) {
    g.velocity.y -= R.gravity * dt;
    const steps = Math.max(1, Math.ceil((Math.max(Math.abs(g.velocity.x), Math.abs(g.velocity.y), Math.abs(g.velocity.z)) * dt) / half));
    for (let i = 0; i < steps; i++) {
      for (const axis of ['x', 'y', 'z'] as const) {
        const next = { ...g.position, [axis]: g.position[axis] + (g.velocity[axis] * dt) / steps };
        if (!boxBlocked(solids, next.x, next.y - half, next.z, half, half * 2)) {
          g.position[axis] = next[axis];
          continue;
        }
        // Bounce, and lose some speed along the ground too.
        g.velocity[axis] *= -R.bounce;
        if (axis === 'y') {
          g.velocity.x *= 0.8;
          g.velocity.z *= 0.8;
        }
      }
    }
    g.fuse -= dt;
    if (g.fuse > 0) continue;
    blasts.push({ kind: g.kind, owner: g.owner, position: { ...g.position } });
    const { smoke, radius } = GRENADES[g.kind];
    if (smoke > 0) field.smokes.push({ position: { ...g.position }, radius, left: smoke });
  }
  field.grenades = field.grenades.filter((g) => g.fuse > 0);
  return blasts;
}

/** What a blast does to a player standing with feet at `feet`: damage and a shove, if in sight. */
export function blastEffect(solids: Solid[], blast: Blast, feet: Vec3): { damage: number; push: Vec3 | null; blind: number } {
  const config = GRENADES[blast.kind];
  const centre = vec3(blast.position.x, blast.position.y + 0.3, blast.position.z);
  const chest = vec3(feet.x, feet.y + 0.8, feet.z);
  const d = distance(centre, chest);
  const strength = clamp(1 - d / config.radius, 0, 1);
  if (strength <= 0 || !hasLineOfSight(solids, centre, chest)) return { damage: 0, push: null, blind: 0 };
  const blind = config.blind * strength;
  if (config.push <= 0) return { damage: config.damage * strength, push: null, blind };
  const speed = config.push * (0.45 + 0.55 * strength);
  const away = d > 0.01 ? vec3((chest.x - centre.x) / d, (chest.y - centre.y) / d, (chest.z - centre.z) / d) : vec3(0, 1, 0);
  return { damage: config.damage * strength, push: vec3(away.x * speed, Math.max(away.y, 0.5) * speed, away.z * speed), blind };
}


/** True if a smoke cloud lies between two points. */
export function smokeBlocks(smokes: readonly Smoke[], a: Vec3, b: Vec3): boolean {
  return smokes.some((s) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const length = dx * dx + dy * dy + dz * dz || 1;
    const t = clamp(((s.position.x - a.x) * dx + (s.position.y + 1 - a.y) * dy + (s.position.z - a.z) * dz) / length, 0, 1);
    return Math.hypot(a.x + dx * t - s.position.x, a.y + dy * t - s.position.y - 1, a.z + dz * t - s.position.z) < s.radius;
  });
}
