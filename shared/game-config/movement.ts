/** All movement tuning. Units: metres, seconds. */
export const MOVEMENT = {
  walkSpeed: 7,
  sprintSpeed: 10,
  crouchSpeed: 4,
  groundAccel: 12,
  friction: 8,
  /** Below this speed friction acts as if moving this fast, so stops are crisp. */
  stopSpeed: 3,

  /** Classic strafe-air-control: high accel, but only up to a small speed along the wish direction. */
  airStrafeAccel: 40,
  airStrafeCap: 1.2,
  /** Gentle steering that can never push you past walk speed. Lets standing jumps drift. */
  airControlAccel: 18,

  gravity: 24,
  jumpVelocity: 8.4,
  doubleJumpVelocity: 7.8,
  maxAirJumps: 1,
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  maxFallSpeed: 40,

  slideEntrySpeed: 8,
  slideBoost: 3.5,
  slideMaxBoostedSpeed: 15,
  slideFriction: 1.1,
  slideExitSpeed: 5,
  slideSteer: 2.5,
  slideBoostCooldown: 0.9,

  maxHorizontalSpeed: 20,

  /** A jump pad throws you at least this fast in whichever direction you are holding. */
  padCarry: 11,

  climbSpeed: 5,
  /** How far to each side, and out from the wall, a ladder can be held. */
  ladderSide: 0.75,
  /** Walking toward a ladder from this far along the wall, it walks you round to the front. */
  ladderAssistSide: 2.5,
  ladderReach: 0.85,
  /** Jumping off pushes you away this fast, and you cannot grab again for this long. */
  ladderLeap: 6,
  ladderWait: 0.35,

  halfWidth: 0.4,
  standHeight: 1.6,
  crouchHeight: 1.0,
  standEye: 1.35,
  crouchEye: 0.8,
  stepHeight: 0.45,
  groundSnap: 0.35,
} as const;

export type MovementTuning = { -readonly [K in keyof typeof MOVEMENT]: number };

export interface TunableSetting {
  key: 'gravity' | 'jumpVelocity' | 'doubleJumpVelocity' | 'maxAirJumps' | 'walkSpeed' | 'sprintSpeed' | 'slideBoost' | 'airControlAccel';
  label: string;
  min: number;
  max: number;
  step: number;
}

/**
 * Values a player may change in the offline test mode and, later, private matches.
 * Public matches must always run the defaults, enforced by the server.
 */
export const TUNABLE_MOVEMENT: readonly TunableSetting[] = [
  { key: 'gravity', label: 'Gravity', min: 6, max: 48, step: 1 },
  { key: 'jumpVelocity', label: 'Jump strength', min: 4, max: 16, step: 0.2 },
  { key: 'doubleJumpVelocity', label: 'Double jump strength', min: 4, max: 16, step: 0.2 },
  { key: 'maxAirJumps', label: 'Extra jumps in the air', min: 0, max: 4, step: 1 },
  { key: 'walkSpeed', label: 'Walk speed', min: 3, max: 12, step: 0.5 },
  { key: 'sprintSpeed', label: 'Sprint speed', min: 4, max: 18, step: 0.5 },
  { key: 'slideBoost', label: 'Slide boost', min: 0, max: 8, step: 0.5 },
  { key: 'airControlAccel', label: 'Air control', min: 0, max: 40, step: 1 },
];

export type MovementOverrides = Partial<Record<TunableSetting['key'], number>>;

/** Defaults with the overrides applied. Unknown or invalid values are ignored and the rest clamped. */
export function tuneMovement(overrides: MovementOverrides = {}): MovementTuning {
  const tuning: MovementTuning = { ...MOVEMENT };
  for (const { key, min, max } of TUNABLE_MOVEMENT) {
    const value = overrides[key];
    if (typeof value === 'number' && Number.isFinite(value)) tuning[key] = Math.min(max, Math.max(min, value));
  }
  return tuning;
}

