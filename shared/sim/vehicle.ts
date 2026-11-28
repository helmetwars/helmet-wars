import { MOVEMENT as M } from '../game-config/movement';
import { VEHICLES, VEHICLE_REACH, type VehicleKind } from '../game-config/vehicles';
import type { InputCommand, Vec3 } from '../types';
import { clamp, vec3 } from './math';
import { boxBlocked, type Solid } from './world';

export interface VehicleState {
  id: string;
  kind: VehicleKind;
  position: Vec3;
  /** Same convention as players: 0 faces -Z. */
  yaw: number;
  /** Signed ground speed; negative is reversing. */
  speed: number;
}

/** Vehicles stay on flat ground; anything above this height under the body blocks them. */
const CLEARANCE = 0.3;
const MAX_SUBSTEP = 0.15;

/** Centres of the overlapping squares that approximate the rotated footprint. */
function footprint(kind: VehicleKind, x: number, z: number, yaw: number): { x: number; z: number; half: number }[] {
  const { halfLength, halfWidth } = VEHICLES[kind];
  // Slightly narrower than the body, so driving does not snag on every edge.
  const half = halfWidth * 0.9;
  const span = halfLength - halfWidth;
  return [-span, -span / 2, 0, span / 2, span].map((at) => ({ x: x - Math.sin(yaw) * at, z: z - Math.cos(yaw) * at, half }));
}

/** Collision boxes of a vehicle, so players and other vehicles cannot pass through it. */
export function vehicleSolids(v: VehicleState): Solid[] {
  const { height, halfWidth } = VEHICLES[v.kind];
  // Full width and height for people, so no part of the body can be walked into.
  return footprint(v.kind, v.position.x, v.position.z, v.yaw).map((p) => ({
    kind: 'cover',
    min: vec3(p.x - halfWidth, v.position.y, p.z - halfWidth),
    max: vec3(p.x + halfWidth, v.position.y + height, p.z + halfWidth),
  }));
}

export function vehicleBlocked(v: VehicleState, solids: Solid[], x: number, z: number, yaw: number): boolean {
  const { height } = VEHICLES[v.kind];
  return footprint(v.kind, x, z, yaw).some((p) => boxBlocked(solids, p.x, v.position.y + CLEARANCE, p.z, p.half, height - CLEARANCE));
}

/** Drives one tick. `solids` must not contain this vehicle's own boxes. Pass null input when parked. */
export function stepVehicle(v: VehicleState, input: InputCommand | null, solids: Solid[], dt: number): { crashed: number } {
  const cfg = VEHICLES[v.kind];
  const throttle = input ? clamp(input.moveZ, -1, 1) : 0;
  const steer = input ? clamp(input.moveX, -1, 1) : 0;
  const toward = (target: number, rate: number) => {
    v.speed += clamp(target - v.speed, -rate * dt, rate * dt);
  };

  if (!input || input.jump) toward(0, cfg.braking);
  else if (throttle === 0) toward(0, cfg.drag);
  else {
    const target = throttle > 0 ? cfg.maxSpeed * throttle : cfg.reverseSpeed * throttle;
    // Pushing against the direction of travel brakes first.
    toward(target, v.speed * throttle < 0 ? cfg.braking : cfg.acceleration);
  }

  if (steer !== 0 && Math.abs(v.speed) > 0.05) {
    // Steering needs motion, and reverses with it. Right is a negative yaw change.
    const yaw = v.yaw - steer * cfg.turnRate * clamp(v.speed / 4, -1, 1) * dt;
    if (!vehicleBlocked(v, solids, v.position.x, v.position.z, yaw)) v.yaw = yaw;
  }

  const travel = v.speed * dt;
  const steps = Math.max(1, Math.ceil(Math.abs(travel) / MAX_SUBSTEP));
  for (let i = 0; i < steps; i++) {
    const x = v.position.x - (Math.sin(v.yaw) * travel) / steps;
    const z = v.position.z - (Math.cos(v.yaw) * travel) / steps;
    if (vehicleBlocked(v, solids, x, z, v.yaw)) {
      const crashed = Math.abs(v.speed);
      v.speed *= -0.2;
      return { crashed };
    }
    v.position.x = x;
    v.position.z = z;
  }
  return { crashed: 0 };
}

/** True if a player at `p` is close enough to get in. */
export function canEnter(v: VehicleState, p: Vec3): boolean {
  if (Math.abs(p.y - v.position.y) > 1) return false;
  return footprint(v.kind, v.position.x, v.position.z, v.yaw).some(
    (c) => Math.hypot(p.x - c.x, p.z - c.z) < c.half + M.halfWidth + VEHICLE_REACH,
  );
}

/** A free spot to step out to: left, right, behind, then in front. Null if boxed in. */
export function exitSpot(v: VehicleState, solids: Solid[]): Vec3 | null {
  const { halfLength, halfWidth } = VEHICLES[v.kind];
  const forward = { x: -Math.sin(v.yaw), z: -Math.cos(v.yaw) };
  const right = { x: -forward.z, z: forward.x };
  const own = [...solids, ...vehicleSolids(v)];
  const side = halfWidth + 0.8;
  const end = halfLength + 0.8;
  for (const [dir, distance] of [[right, -side], [right, side], [forward, -end], [forward, end]] as const) {
    const x = v.position.x + dir.x * distance;
    const z = v.position.z + dir.z * distance;
    if (!boxBlocked(own, x, v.position.y + 0.01, z, M.halfWidth, M.standHeight)) return vec3(x, v.position.y, z);
  }
  return null;
}
