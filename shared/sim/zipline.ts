import { ITEM_RULES as R } from '../game-config/items';
import type { Vec3 } from '../types';
import { clamp, distance, lerp, vec3 } from './math';
import { hasLineOfSight, type Solid, type ZipLine } from './world';

export interface ZipRide {
  line: ZipLine;
  from: Vec3;
  to: Vec3;
  /** 0 at the start, 1 at the end. */
  progress: number;
  /** Where the rider was relative to the line when grabbing on part-way, eased out as the ride starts. */
  grab?: { offset: Vec3; left: number };
}

/**
 * The ride the player could start now: from an end they are standing near, or else from any point
 * of a cable they can reach, including by jumping. Part-way, you travel the way you are facing.
 */
export function findZipRide(lines: ZipLine[], feet: Vec3, yaw = 0, solids: Solid[] = []): ZipRide | null {
  for (const line of lines) {
    for (const [from, to] of [[line.a, line.b], [line.b, line.a]] as const) {
      if (Math.hypot(feet.x - from.x, feet.z - from.z) < R.ziplineReach && Math.abs(feet.y - from.y) < 1) {
        return { line, from, to, progress: 0 };
      }
    }
  }
  let best: ZipRide | null = null;
  let closest: number = R.zipGrabSide;
  for (const line of lines) {
    const forward = -Math.sin(yaw) * (line.b.x - line.a.x) - Math.cos(yaw) * (line.b.z - line.a.z) >= 0;
    const [from, to] = forward ? [line.a, line.b] : [line.b, line.a];
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    // The nearest point of the cable, seen from above.
    const progress = clamp(((feet.x - from.x) * dx + (feet.z - from.z) * dz) / (dx * dx + dz * dz), 0, 1);
    const side = Math.hypot(feet.x - lerp(from.x, to.x, progress), feet.z - lerp(from.z, to.z, progress));
    if (side >= closest || progress >= 0.98) continue;
    const below = lerp(from.y, to.y, progress) + R.zipCableHeight - feet.y;
    if (below > R.zipGrabBelow || below < -R.zipGrabAbove) continue;
    const ride: ZipRide = { line, from, to, progress };
    const onLine = zipPosition(ride);
    // No grabbing through a floor or wall.
    const chest = (p: Vec3) => vec3(p.x, p.y + 1, p.z);
    if (!hasLineOfSight(solids, chest(feet), chest(onLine))) continue;
    ride.grab = { offset: vec3(feet.x - onLine.x, feet.y - onLine.y, feet.z - onLine.z), left: R.zipGrabTime };
    best = ride;
    closest = side;
  }
  return best;
}

/** Where the rider's feet are: a straight run, lifted clear of railings except right at the ends. */
export function zipPosition(ride: ZipRide): Vec3 {
  const t = ride.progress;
  // Launch: a short rise as you leave the start, then the ride down the cable.
  const launch = t < 0.2 ? 0.9 * Math.sin((Math.PI * t) / 0.2) : 0;
  const lift = 1.5 * clamp(Math.min(t, 1 - t) * 14, 0, 1) + launch;
  const swing = ride.grab ? ride.grab.left / R.zipGrabTime : 0;
  const off = ride.grab?.offset ?? vec3();
  return vec3(
    lerp(ride.from.x, ride.to.x, t) + off.x * swing,
    lerp(ride.from.y, ride.to.y, t) + lift + off.y * swing,
    lerp(ride.from.z, ride.to.z, t) + off.z * swing,
  );
}

/** Moves along the line. Returns true on arrival. */
export function stepZip(ride: ZipRide, dt: number): boolean {
  ride.progress = Math.min(1, ride.progress + (R.ziplineSpeed * dt) / distance(ride.from, ride.to));
  if (ride.grab) ride.grab.left = Math.max(0, ride.grab.left - dt);
  return ride.progress >= 1;
}
