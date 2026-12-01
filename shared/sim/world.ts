import type { CrateLock } from '../game-config/melee';
import type { Vec3 } from '../types';
import { clamp, vec3 } from './math';

export type SolidKind =
  | 'ground'
  | 'wall'
  /** Invisible arena limit above the visible walls. */
  | 'boundary'
  | 'building'
  | 'roof'
  | 'deck'
  | 'platform'
  | 'ramp'
  | 'container'
  /** Wall or roof panel of an open, walk-through container. */
  | 'containerPanel'
  | 'crate'
  | 'barrier'
  | 'barrel'
  /** Stops movement but not shots or sight. */
  | 'rail'
  | 'cover'
  | 'pillar';

/** Launch pad: touching its top while grounded throws the player upward, and toward the direction held. */
export interface JumpPad {
  min: Vec3;
  max: Vec3;
  /** Upward launch speed, m/s. */
  lift: number;
}

/** Where to draw a model. Visual only: collision comes from `solids`. */
export interface PropPlacement {
  model: string;
  /** Centre of the model's footprint, at its base. */
  position: Vec3;
  scale: [number, number, number];
  /** Quarter turns about Y, applied before position and after scale. */
  turns: number;
  /** Replacement paint colour. */
  tint?: string;
}

export interface VehicleSpawn {
  id: string;
  kind: import('../game-config/vehicles').VehicleKind;
  position: Vec3;
  yaw: number;
}

/** A local lamp. Rendering only. */
export interface MapLight {
  position: Vec3;
  color: string;
  intensity: number;
  range: number;
}

export interface ItemSpawn {
  id: string;
  kind: import('../game-config/items').ItemKind;
  position: Vec3;
}

export interface Station {
  id: string;
  kind: import('../game-config/items').StationKind;
  position: Vec3;
}

/** A breakable crate or explosive barrel. Square footprint, `position` at its base. */
export interface Destructible {
  id: string;
  kind: 'crate' | 'barrel' | 'chest';
  /** For a chest: the kind of tool that opens it. */
  lock?: CrateLock;
  position: Vec3;
  size: number;
  height: number;
}

/** Ride between two standing spots. */
export interface ZipLine {
  id: string;
  a: Vec3;
  b: Vec3;
  /** Bases of the two posts holding the cable. Rendering only. */
  posts: [Vec3, Vec3];
}

export interface MapMarker {
  id: string;
  position: Vec3;
}

/**
 * Collision primitive: an axis-aligned box, optionally with a sloped top.
 * A ramp rises from min.y to max.y along `axis` toward `dir`.
 */
export interface Solid {
  min: Vec3;
  max: Vec3;
  kind: SolidKind;
  ramp?: { axis: 'x' | 'z'; dir: 1 | -1 };
}

export interface NavNode {
  id: string;
  position: Vec3;
  links: string[];
}

export interface SpawnPoint {
  position: Vec3;
  yaw: number;
}

/** A climbable ladder flat against a wall. */
export interface Ladder {
  id: string;
  /** Foot of the ladder, on the face of the wall. */
  position: Vec3;
  /** Height of the surface you climb onto. */
  top: number;
  /** Which way the wall faces: the side you climb on. */
  facing: { x: number; z: number };
}

export interface MapDefinition {
  id: string;
  name: string;
  /** How it is dressed: bare concrete, or under snow. Looks only. */
  theme?: 'yard' | 'snow' | 'desert';
  /** Large letters painted on the ground and marked on the map. */
  marks: { text: string; x: number; z: number; /** Letter height in metres; default 3.4. */ size?: number }[];
  /** Painted hazard strips on the ground: x, z, width and depth. */
  stripes: [number, number, number, number][];
  solids: Solid[];
  spawns: SpawnPoint[];
  /** Walkable points bots travel between. */
  nav: NavNode[];
  /** Rough spots (x, z) for the hill and the two bases; the nearest open ground is used. */
  modeSpots: { hill: [number, number]; bases: [[number, number], [number, number]] };
  jumpPads: JumpPad[];
  props: PropPlacement[];
  vehicles: VehicleSpawn[];
  lights: MapLight[];
  /** Reserved for objective modes. */
  objectives: MapMarker[];
  items: ItemSpawn[];
  stations: Station[];
  destructibles: Destructible[];
  ziplines: ZipLine[];
  ladders: Ladder[];
}

const EPS = 1e-4;

export function overlapsXZ(s: Solid, x: number, z: number, half: number): boolean {
  return x + half > s.min.x + EPS && x - half < s.max.x - EPS && z + half > s.min.z + EPS && z - half < s.max.z - EPS;
}

/** Height of the solid's top surface under a square footprint (its highest touched point). */
export function topUnder(s: Solid, x: number, z: number, half: number): number {
  if (!s.ramp) return s.max.y;
  const { axis, dir } = s.ramp;
  const centre = axis === 'x' ? x : z;
  const lo = s.min[axis];
  const hi = s.max[axis];
  const lead = clamp(centre + half * dir, lo, hi);
  const t = dir === 1 ? (lead - lo) / (hi - lo) : (hi - lead) / (hi - lo);
  return s.min.y + (s.max.y - s.min.y) * t;
}

/** True if a box with its feet at (x, y, z) intersects any solid. */
export function boxBlocked(solids: Solid[], x: number, y: number, z: number, half: number, height: number): boolean {
  for (const s of solids) {
    if (!overlapsXZ(s, x, z, half)) continue;
    if (y < topUnder(s, x, z, half) - EPS && y + height > s.min.y + EPS) return true;
  }
  return false;
}

export interface RayHit {
  distance: number;
  normal: Vec3;
}

/** Ray vs solid (slab test, plus a clipping plane for ramps). `dir` must be unit length. */
export function raycastSolid(origin: Vec3, dir: Vec3, s: Solid, maxDistance: number): RayHit | null {
  let enter = 0;
  let exit = maxDistance;
  let normal = vec3();
  for (const axis of ['x', 'y', 'z'] as const) {
    const o = origin[axis];
    const d = dir[axis];
    if (Math.abs(d) < 1e-9) {
      if (o < s.min[axis] || o > s.max[axis]) return null;
      continue;
    }
    let t0 = (s.min[axis] - o) / d;
    let t1 = (s.max[axis] - o) / d;
    if (t0 > t1) [t0, t1] = [t1, t0];
    if (t0 > enter) {
      enter = t0;
      normal = vec3();
      normal[axis] = d > 0 ? -1 : 1;
    }
    if (t1 < exit) exit = t1;
    if (enter > exit) return null;
  }
  if (s.ramp) {
    const { axis, dir: rise } = s.ramp;
    const k = (s.max.y - s.min.y) / (s.max[axis] - s.min[axis]);
    const base = rise === 1 ? s.min[axis] : s.max[axis];
    // Inside the wedge where: y - rise*k*coord <= min.y - rise*k*base
    const slope = -rise * k;
    const value = origin.y + slope * origin[axis] - (s.min.y + slope * base);
    const rate = dir.y + slope * dir[axis];
    if (Math.abs(rate) < 1e-9) {
      if (value > 0) return null;
    } else {
      const t = -value / rate;
      if (rate < 0) {
        if (t > enter) {
          enter = t;
          const len = Math.hypot(1, slope);
          normal = vec3(0, 1 / len, 0);
          normal[axis] = slope / len;
        }
      } else if (t < exit) exit = t;
      if (enter > exit) return null;
    }
  }
  return { distance: enter, normal };
}

export function raycastWorld(solids: Solid[], origin: Vec3, dir: Vec3, maxDistance: number): RayHit | null {
  let best: RayHit | null = null;
  for (const s of solids) {
    if (s.kind === 'rail') continue;
    const hit = raycastSolid(origin, dir, s, best ? best.distance : maxDistance);
    if (hit) best = hit;
  }
  return best;
}

export function hasLineOfSight(solids: Solid[], a: Vec3, b: Vec3): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < EPS) return true;
  return raycastWorld(solids, a, vec3(dx / len, dy / len, dz / len), len) === null;
}
