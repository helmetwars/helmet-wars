import { MOVEMENT as M, type MovementTuning } from '../game-config/movement';
import type { InputCommand, Vec3 } from '../types';
import { clamp, vec3 } from './math';
import { boxBlocked, overlapsXZ, topUnder, type JumpPad, type Ladder, type Solid } from './world';

export interface MoveState {
  position: Vec3;
  velocity: Vec3;
  grounded: boolean;
  crouched: boolean;
  sliding: boolean;
  airJumpsUsed: number;
  coyote: number;
  jumpBuffer: number;
  slideCooldown: number;
  prevJump: boolean;
  /** Seconds until a ladder can be held again. */
  ladderWait: number;
}

export interface MoveEvents {
  jumped: boolean;
  doubleJumped: boolean;
  slideStarted: boolean;
  /** Downward speed on touchdown, 0 if not landing this tick. */
  landed: number;
  /** A jump pad launched the player this tick. */
  launched: boolean;
}

export interface MoveModifiers {
  /** Multiplies target ground speed (ADS now; helmet abilities later). */
  speedMultiplier: number;
  canSprint: boolean;
}

export function createMoveState(position: Vec3): MoveState {
  return {
    position: { ...position },
    velocity: vec3(),
    grounded: false,
    crouched: false,
    sliding: false,
    airJumpsUsed: 0,
    coyote: 0,
    jumpBuffer: 0,
    slideCooldown: 0,
    prevJump: false,
    ladderWait: 0,
  };
}

export const playerHeight = (s: { crouched: boolean }) => (s.crouched ? M.crouchHeight : M.standHeight);
export const eyeHeight = (s: { crouched: boolean }) => (s.crouched ? M.crouchEye : M.standEye);
export const horizontalSpeed = (s: MoveState) => Math.hypot(s.velocity.x, s.velocity.z);

const MAX_SUBSTEP = 0.2;

/**
 * Advances one player by one tick. Pure with respect to everything except `s`,
 * so the server can run it authoritatively and the client can replay it for prediction.
 */
export function stepMovement(
  s: MoveState,
  input: InputCommand,
  solids: Solid[],
  dt: number,
  mods: MoveModifiers = { speedMultiplier: 1, canSprint: true },
  jumpPads: readonly JumpPad[] = [],
  tuning: MovementTuning = M,
  ladders: readonly Ladder[] = [],
): MoveEvents {
  const events: MoveEvents = { jumped: false, doubleJumped: false, slideStarted: false, landed: 0, launched: false };
  const v = s.velocity;

  // Wish direction in world space.
  let mx = clamp(input.moveX, -1, 1);
  let mz = clamp(input.moveZ, -1, 1);
  const inputLen = Math.hypot(mx, mz);
  if (inputLen > 1) {
    mx /= inputLen;
    mz /= inputLen;
  }
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  let wx = mx * cos - mz * sin;
  let wz = -mx * sin - mz * cos;
  let wishLen = Math.hypot(wx, wz);
  // What you asked for, before any ladder help: a climb is judged by this, not by the walk along the wall.
  const asked = { x: wx, z: wz };
  // Walking at a ladder from the side would run into the wall: walk along the wall to its front instead.
  const along = wishLen > 0 ? ladderAlong(ladders, s, wx / wishLen, wz / wishLen, tuning, solids) : null;
  if (along) {
    wx = along.x;
    wz = along.z;
    wishLen = 1;
  }
  if (wishLen > 0) {
    wx /= wishLen;
    wz /= wishLen;
  }

  const jumpPressed = input.jump && !s.prevJump;
  s.prevJump = input.jump;

  s.jumpBuffer = jumpPressed ? M.jumpBuffer : Math.max(0, s.jumpBuffer - dt);
  s.coyote = s.grounded ? M.coyoteTime : Math.max(0, s.coyote - dt);
  s.slideCooldown = Math.max(0, s.slideCooldown - dt);

  // --- Slide / crouch state ---
  const speed = horizontalSpeed(s);
  // Crouch speed is far below the entry speed, so only carried momentum can start a slide.
  if (!s.sliding && s.grounded && input.crouch && speed >= M.slideEntrySpeed) {
    s.sliding = true;
    s.crouched = true;
    events.slideStarted = true;
    if (s.slideCooldown <= 0) {
      const boosted = Math.max(speed, Math.min(speed + tuning.slideBoost, M.slideMaxBoostedSpeed));
      v.x *= boosted / speed;
      v.z *= boosted / speed;
      s.slideCooldown = M.slideBoostCooldown;
    }
  }
  if (s.sliding && (!input.crouch || (s.grounded && horizontalSpeed(s) < M.slideExitSpeed))) s.sliding = false;
  if (input.crouch || s.sliding) {
    s.crouched = true;
  } else if (s.crouched) {
    const p = s.position;
    if (!boxBlocked(solids, p.x, p.y, p.z, M.halfWidth, M.standHeight)) s.crouched = false;
  }

  // --- Jumping ---
  let jumpedNow = false;
  if (s.jumpBuffer > 0 && (s.grounded || s.coyote > 0)) {
    v.y = tuning.jumpVelocity;
    s.jumpBuffer = 0;
    s.coyote = 0;
    s.grounded = false;
    s.sliding = false;
    jumpedNow = true;
    events.jumped = true;
  } else if (jumpPressed && !s.grounded && s.airJumpsUsed < tuning.maxAirJumps) {
    v.y = tuning.doubleJumpVelocity;
    s.airJumpsUsed++;
    s.jumpBuffer = 0;
    jumpedNow = true;
    events.doubleJumped = true;
    // Redirect momentum toward the held direction without adding speed.
    if (wishLen > 0) {
      const keep = Math.max(horizontalSpeed(s), tuning.walkSpeed * 0.8);
      v.x = wx * keep;
      v.z = wz * keep;
    }
  }

  // --- Horizontal velocity ---
  const sprinting = input.sprint && mods.canSprint && mz > 0 && !s.crouched;
  const wishSpeed =
    (s.crouched ? M.crouchSpeed : sprinting ? tuning.sprintSpeed : tuning.walkSpeed) * mods.speedMultiplier * Math.min(1, inputLen);

  if (s.grounded) {
    const current = horizontalSpeed(s);
    if (current > 0) {
      const friction = s.sliding ? M.slideFriction : M.friction;
      const control = s.sliding ? current : Math.max(current, M.stopSpeed);
      const next = Math.max(0, current - control * friction * dt) / current;
      v.x *= next;
      v.z *= next;
    }
    if (s.sliding) {
      // Steer without adding speed; ramps accelerate downhill.
      if (wishLen > 0) {
        const before = horizontalSpeed(s);
        v.x += wx * M.slideSteer * dt;
        v.z += wz * M.slideSteer * dt;
        const after = horizontalSpeed(s);
        if (after > before && after > 0) {
          v.x *= before / after;
          v.z *= before / after;
        }
      }
      applySlope(s, solids, tuning.gravity, dt);
    } else if (wishLen > 0) {
      accelerate(v, wx, wz, wishSpeed, M.groundAccel * wishSpeed * dt);
    }
  } else if (wishLen > 0) {
    accelerate(v, wx, wz, M.airStrafeCap, M.airStrafeAccel * dt);
    const airTarget = tuning.walkSpeed * mods.speedMultiplier;
    const before = horizontalSpeed(s);
    v.x += wx * tuning.airControlAccel * dt;
    v.z += wz * tuning.airControlAccel * dt;
    const after = horizontalSpeed(s);
    const limit = Math.max(before, airTarget);
    if (after > limit) {
      v.x *= limit / after;
      v.z *= limit / after;
    }
  }

  const capped = horizontalSpeed(s);
  if (capped > M.maxHorizontalSpeed) {
    v.x *= M.maxHorizontalSpeed / capped;
    v.z *= M.maxHorizontalSpeed / capped;
  }

  v.y = Math.max(v.y - tuning.gravity * dt, -M.maxFallSpeed);
  s.ladderWait = Math.max(0, s.ladderWait - dt);
  const ladder = s.ladderWait > 0 ? undefined : ladderAt(ladders, s.position);
  if (ladder) climb(s, ladder, along?.entry ? 1 : wishLen > 0 || along ? -(asked.x * ladder.facing.x + asked.z * ladder.facing.z) : 0, jumpPressed);

  // --- Collision ---
  const wasGrounded = s.grounded;
  const fallSpeed = -v.y;
  const travel = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) * dt;
  const steps = Math.max(1, Math.ceil(travel / MAX_SUBSTEP));
  const h = dt / steps;
  s.grounded = false;
  for (let i = 0; i < steps; i++) {
    moveHorizontal(s, solids, 'x', v.x * h, wasGrounded && !jumpedNow);
    moveHorizontal(s, solids, 'z', v.z * h, wasGrounded && !jumpedNow);
    moveVertical(s, solids, v.y * h);
  }

  // Stick to ramps and small steps when walking downhill.
  if (!s.grounded && wasGrounded && !jumpedNow && v.y <= 0) snapToGround(s, solids);

  if (s.grounded) {
    s.airJumpsUsed = 0;
    if (!wasGrounded && fallSpeed > 3) events.landed = fallSpeed;
    const pad = jumpPads.find((candidate) => onPad(s.position, candidate));
    if (pad) {
      v.y = pad.lift;
      // Hold a direction to be flung that way, whichever it is; hold nothing to go straight up.
      if (wishLen > 0) {
        const carry = Math.max(horizontalSpeed(s), M.padCarry * mods.speedMultiplier);
        v.x = wx * carry;
        v.z = wz * carry;
      }
      s.grounded = false;
      s.sliding = false;
      s.coyote = 0;
      events.launched = true;
    }
  }
  return events;
}

/**
 * Walking along a wall toward a ladder's front, when you are beside it and the wish points at it. The
 * unit direction along the wall, or null when no ladder is close enough to help.
 */
export function ladderAlong(ladders: readonly Ladder[], s: MoveState, wx: number, wz: number, tuning: MovementTuning = M, solids: readonly Solid[] = []): { x: number; z: number; entry: boolean } | null {
  for (const l of ladders) {
    if (s.position.y < l.position.y - 0.2 || s.position.y > l.top + 0.35) continue;
    const dx = s.position.x - l.position.x;
    const dz = s.position.z - l.position.z;
    const out = dx * l.facing.x + dz * l.facing.z;
    const side = dx * l.facing.z - dz * l.facing.x;
    // In front of the wall only: on the roof, walking away from the wall would otherwise count as walking at it.
    if (out < -0.1 || out > tuning.ladderReach + 0.6) continue;
    if (Math.abs(side) > tuning.ladderAssistSide) continue;
    // Only when the wish points toward the ladder, so walking away is never taken over.
    const toward = -(dx * wx + dz * wz) / Math.hypot(dx, dz);
    if (!(toward > 0.2)) continue;
    // Close enough to the middle: straight into the wall, so the climb takes hold.
    if (Math.abs(side) <= tuning.ladderSide) return { x: -l.facing.x, z: -l.facing.z, entry: true };
    // Otherwise along the wall, toward the middle of the ladder. Only on the ground: in the air you are already on it.
    if (!s.grounded) continue;
    const sign = side > 0 ? -1 : 1;
    const ux = l.facing.z * sign;
    const uz = -l.facing.x * sign;
    // Never walk off the end of the wall: only when there is floor where the next step lands.
    if (solids.length && !hasFloorNear(solids, s.position.x + ux * 0.8, s.position.z + uz * 0.8, s.position.y)) continue;
    return { x: ux, z: uz, entry: false };
  }
  return null;
}

/** True if some floor lies under (x, z) at about the height `y`, so a step there does not fall off an edge. */
function hasFloorNear(solids: readonly Solid[], x: number, z: number, y: number): boolean {
  return solids.some((s) => overlapsXZ(s, x, z, 0.3) && Math.abs(topUnder(s, x, z, 0.3) - y) <= 0.7);
}

/** The ladder within reach of these feet. */
export function ladderAt(ladders: readonly Ladder[], p: Vec3): Ladder | undefined {
  return ladders.find((l) => {
    const dx = p.x - l.position.x;
    const dz = p.z - l.position.z;
    const out = dx * l.facing.x + dz * l.facing.z;
    const side = Math.abs(dx * l.facing.z - dz * l.facing.x);
    return side <= M.ladderSide && out >= -0.1 && out <= M.ladderReach && p.y >= l.position.y - 0.2 && p.y <= l.top + 0.35;
  });
}

/**
 * Holding a ladder: pushing into the wall climbs, pulling away goes down, and doing nothing hangs.
 * `toward` is how much the wished direction points into the wall, -1 to 1.
 */
function climb(s: MoveState, ladder: Ladder, toward: number, jump: boolean): void {
  const v = s.velocity;
  // On the ground you can walk past or away as usual.
  if (s.grounded && toward <= 0.3) return;
  if (jump && !s.grounded) {
    v.x = ladder.facing.x * M.ladderLeap;
    v.z = ladder.facing.z * M.ladderLeap;
    v.y = M.jumpVelocity * 0.75;
    s.ladderWait = M.ladderWait;
    return;
  }
  const up = toward > 0.3;
  const down = toward < -0.3;
  v.y = up ? M.climbSpeed : down ? -M.climbSpeed : 0;
  s.airJumpsUsed = 0;
  s.sliding = false;
  s.coyote = 0;
  if (up && s.position.y >= ladder.top - 0.05) {
    // Over the edge and onto the top.
    v.x = -ladder.facing.x * 4;
    v.z = -ladder.facing.z * 4;
    v.y = 3;
  } else if (!s.grounded) {
    // Stay on the ladder, drawn gently toward its middle.
    const across = (s.position.x - ladder.position.x) * ladder.facing.z - (s.position.z - ladder.position.z) * ladder.facing.x;
    v.x = -ladder.facing.x * (up ? 1 : 0) - ladder.facing.z * across * 3;
    v.z = -ladder.facing.z * (up ? 1 : 0) + ladder.facing.x * across * 3;
  }
}

/** The player's centre must be over the pad, with feet at its surface. */
function onPad(p: Vec3, pad: JumpPad): boolean {
  return p.x > pad.min.x && p.x < pad.max.x && p.z > pad.min.z && p.z < pad.max.z && Math.abs(p.y - pad.min.y) < 0.25;
}

function accelerate(v: Vec3, wx: number, wz: number, wishSpeed: number, maxDelta: number): void {
  const along = v.x * wx + v.z * wz;
  const add = Math.min(maxDelta, wishSpeed - along);
  if (add <= 0) return;
  v.x += wx * add;
  v.z += wz * add;
}

function applySlope(s: MoveState, solids: Solid[], gravity: number, dt: number): void {
  const p = s.position;
  for (const solid of solids) {
    if (!solid.ramp || !overlapsXZ(solid, p.x, p.z, M.halfWidth)) continue;
    if (Math.abs(topUnder(solid, p.x, p.z, M.halfWidth) - p.y) > 0.1) continue;
    const { axis, dir } = solid.ramp;
    const angle = Math.atan((solid.max.y - solid.min.y) / (solid.max[axis] - solid.min[axis]));
    s.velocity[axis] -= dir * gravity * Math.sin(angle) * dt;
    return;
  }
}

function moveHorizontal(s: MoveState, solids: Solid[], axis: 'x' | 'z', delta: number, canStep: boolean): void {
  if (delta === 0) return;
  const p = s.position;
  p[axis] += delta;
  const height = playerHeight(s);
  for (const solid of solids) {
    if (!overlapsXZ(solid, p.x, p.z, M.halfWidth)) continue;
    const top = topUnder(solid, p.x, p.z, M.halfWidth);
    if (p.y >= top - 1e-4 || p.y + height <= solid.min.y + 1e-4) continue;
    const rise = top - p.y;
    // Ramps are walkable while airborne too, as long as the overlap is shallow.
    const mayStep = canStep || s.velocity.y <= 0 || solid.ramp !== undefined;
    if (mayStep && rise <= M.stepHeight && !boxBlocked(solids, p.x, top, p.z, M.halfWidth, height)) {
      p.y = top;
      continue;
    }
    p[axis] = delta > 0 ? solid.min[axis] - M.halfWidth : solid.max[axis] + M.halfWidth;
    s.velocity[axis] = 0;
  }
}

function moveVertical(s: MoveState, solids: Solid[], delta: number): void {
  if (delta === 0) return;
  const p = s.position;
  const previousY = p.y;
  p.y += delta;
  const height = playerHeight(s);
  for (const solid of solids) {
    if (!overlapsXZ(solid, p.x, p.z, M.halfWidth)) continue;
    const top = topUnder(solid, p.x, p.z, M.halfWidth);
    if (p.y >= top - 1e-4 || p.y + height <= solid.min.y + 1e-4) continue;
    if (delta < 0 && previousY >= top - M.stepHeight) {
      p.y = top;
      s.velocity.y = 0;
      s.grounded = true;
    } else if (delta > 0) {
      p.y = solid.min.y - height;
      s.velocity.y = 0;
    }
  }
}

function snapToGround(s: MoveState, solids: Solid[]): void {
  const p = s.position;
  let best = -Infinity;
  for (const solid of solids) {
    if (!overlapsXZ(solid, p.x, p.z, M.halfWidth)) continue;
    const top = topUnder(solid, p.x, p.z, M.halfWidth);
    if (top <= p.y + 1e-4 && top >= p.y - M.groundSnap && top > best) best = top;
  }
  if (best > -Infinity) {
    p.y = best;
    s.velocity.y = 0;
    s.grounded = true;
  }
}
