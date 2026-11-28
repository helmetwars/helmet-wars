import type { Vec3 } from '../types';

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });
export const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** Yaw 0 looks down -Z; positive pitch looks up. Matches a Three.js camera with YXZ order. */
export function lookDirection(yaw: number, pitch: number): Vec3 {
  const cp = Math.cos(pitch);
  return vec3(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
}

export function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Small seeded PRNG (mulberry32) so simulation randomness is reproducible in tests. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random direction inside a cone of half-angle `spread` around `dir` (unit vector). */
export function spreadDirection(dir: Vec3, spread: number, rng: () => number): Vec3 {
  if (spread <= 0) return dir;
  const up = Math.abs(dir.y) < 0.99 ? vec3(0, 1, 0) : vec3(1, 0, 0);
  const rx = dir.y * up.z - dir.z * up.y;
  const ry = dir.z * up.x - dir.x * up.z;
  const rz = dir.x * up.y - dir.y * up.x;
  const rl = Math.hypot(rx, ry, rz);
  const r = vec3(rx / rl, ry / rl, rz / rl);
  const u = vec3(r.y * dir.z - r.z * dir.y, r.z * dir.x - r.x * dir.z, r.x * dir.y - r.y * dir.x);
  const radius = Math.tan(spread) * Math.sqrt(rng());
  const angle = rng() * Math.PI * 2;
  const a = Math.cos(angle) * radius;
  const b = Math.sin(angle) * radius;
  const x = dir.x + r.x * a + u.x * b;
  const y = dir.y + r.y * a + u.y * b;
  const z = dir.z + r.z * a + u.z * b;
  const l = Math.hypot(x, y, z);
  return vec3(x / l, y / l, z / l);
}
