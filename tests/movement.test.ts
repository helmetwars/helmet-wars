import { describe, expect, it } from 'vitest';
import {
  MOVEMENT,
  SCRAPYARD,
  TICK_DT,
  boxBlocked,
  createMoveState,
  emptyInput,
  horizontalSpeed,
  stepMovement,
  tuneMovement,
  hasLineOfSight,
  vec3,
  type InputCommand,
  type MoveState,
  type Solid,
} from '../shared';

const floor: Solid = { kind: 'ground', min: vec3(-200, -1, -200), max: vec3(200, 0, 200) };

function run(s: MoveState, ticks: number, input: Partial<InputCommand>, solids: Solid[] = [floor]) {
  for (let i = 0; i < ticks; i++) stepMovement(s, { ...emptyInput(), ...input }, solids, TICK_DT);
}

function standing(solids: Solid[] = [floor]) {
  const s = createMoveState(vec3(0, 0.01, 0));
  run(s, 5, {}, solids);
  return s;
}

describe('movement', () => {
  it('accelerates to walk and sprint speed', () => {
    const s = standing();
    run(s, 60, { moveZ: 1 });
    expect(horizontalSpeed(s)).toBeCloseTo(MOVEMENT.walkSpeed, 1);
    run(s, 60, { moveZ: 1, sprint: true });
    expect(horizontalSpeed(s)).toBeCloseTo(MOVEMENT.sprintSpeed, 1);
  });

  it('does not move faster diagonally', () => {
    const s = standing();
    run(s, 60, { moveZ: 1, moveX: 1 });
    expect(horizontalSpeed(s)).toBeLessThanOrEqual(MOVEMENT.walkSpeed + 0.01);
  });

  it('jumps, double jumps once, and lands', () => {
    const s = standing();
    run(s, 1, { jump: true });
    expect(s.velocity.y).toBeGreaterThan(7);
    run(s, 20, {});
    run(s, 1, { jump: true });
    expect(s.airJumpsUsed).toBe(1);
    run(s, 20, {});
    const vy = s.velocity.y;
    run(s, 1, { jump: true });
    expect(s.velocity.y).toBeLessThan(vy);
    run(s, 180, {});
    expect(s.grounded).toBe(true);
    expect(s.position.y).toBeCloseTo(0);
    expect(s.airJumpsUsed).toBe(0);
  });

  it('slides with a boost, then slows back down', () => {
    const s = standing();
    run(s, 60, { moveZ: 1, sprint: true });
    run(s, 2, { moveZ: 1, crouch: true });
    expect(s.sliding).toBe(true);
    expect(horizontalSpeed(s)).toBeGreaterThan(12);
    run(s, 240, { crouch: true });
    expect(s.sliding).toBe(false);
    expect(s.crouched).toBe(true);
  });

  it('keeps momentum through a slide jump', () => {
    const s = standing();
    run(s, 60, { moveZ: 1, sprint: true });
    run(s, 10, { moveZ: 1, crouch: true });
    const speed = horizontalSpeed(s);
    run(s, 10, { moveZ: 1, jump: true });
    expect(horizontalSpeed(s)).toBeGreaterThanOrEqual(speed - 0.5);
  });

  it('is blocked by walls, even at high speed', () => {
    const wall: Solid = { kind: 'wall', min: vec3(-5, 0, -10.2), max: vec3(5, 5, -10) };
    const s = standing([floor, wall]);
    s.velocity.z = -200;
    run(s, 30, { moveZ: 1, sprint: true }, [floor, wall]);
    expect(s.position.z).toBeGreaterThanOrEqual(-10 + MOVEMENT.halfWidth - 1e-6);
  });

  it('cannot stand up under a low ceiling', () => {
    const ceiling: Solid = { kind: 'deck', min: vec3(-5, 1.2, -5), max: vec3(5, 2, 5) };
    const s = createMoveState(vec3(0, 0.01, 0));
    s.crouched = true;
    run(s, 10, {}, [floor, ceiling]);
    expect(s.crouched).toBe(true);
  });

  it('walks up and back down a ramp while staying grounded', () => {
    const ramp: Solid = { kind: 'ramp', min: vec3(-2, 0, -10), max: vec3(2, 3, -3), ramp: { axis: 'z', dir: -1 } };
    const top: Solid = { kind: 'deck', min: vec3(-2, 2.7, -20), max: vec3(2, 3, -10) };
    const solids = [floor, ramp, top];
    const s = standing(solids);
    run(s, 120, { moveZ: 1 }, solids);
    expect(s.position.y).toBeCloseTo(3, 1);
    let airborne = 0;
    for (let i = 0; i < 120; i++) {
      run(s, 1, { moveZ: -1 }, solids);
      if (!s.grounded) airborne++;
    }
    expect(s.position.y).toBeCloseTo(0, 1);
    expect(airborne).toBe(0);
  });
});

describe('scrapyard map', () => {
  it('has unobstructed spawns standing on something', () => {
    for (const { position: p } of SCRAPYARD.spawns) {
      expect(boxBlocked(SCRAPYARD.solids, p.x, p.y, p.z, MOVEMENT.halfWidth, MOVEMENT.standHeight), JSON.stringify(p)).toBe(false);
    }
  });

  const walk = (from: [number, number, number], yaw: number, ticks: number, extra: Partial<InputCommand> = {}) => {
    const s = createMoveState(vec3(from[0], from[1] + 0.01, from[2]));
    run(s, 5, {}, SCRAPYARD.solids);
    run(s, ticks, { moveZ: 1, yaw, ...extra }, SCRAPYARD.solids);
    return s.position;
  };
  const NORTH = 0;
  const SOUTH = Math.PI;
  const EAST = -Math.PI / 2;
  const WEST = Math.PI / 2;

  it('is 80 x 80 m and keeps players inside even from the highest perch', () => {
    const s = createMoveState(vec3(-30.2, 6.41, 6.5));
    run(s, 5, {}, SCRAPYARD.solids);
    expect(s.position.y).toBeCloseTo(6.4, 1);
    for (let i = 0; i < 600; i++) run(s, 1, { moveZ: 1, sprint: true, jump: i % 25 < 2, yaw: WEST }, SCRAPYARD.solids);
    expect(s.position.x).toBeGreaterThan(-40);
    expect(s.position.x).toBeLessThan(-39);
  });

  it('has a passage under the crane deck', () => {
    expect(walk([0, 0, 10.8], NORTH, 200).z).toBeLessThan(-11);
  });

  it.each([
    ['south-west stair', [-7, 0, 20], NORTH, 4],
    ['south-east stair', [7, 0, 20], NORTH, 4],
    ['north-west stair', [-7, 0, -22], SOUTH, 4],
    ['north-east stair', [7, 0, -22], SOUTH, 4],
    ['west ramp', [-20, 0, -1], EAST, 4],
    ['north walkway', [-6.5, 0, -38.2], EAST, 3.6],
    ['south walkway', [-10.4, 0, 38.2], EAST, 3.6],
    ['east walkway', [28.8, 0, -1.7], EAST, 3.4],
    ['container top', [-18, 0, 12.6], WEST, 3.2],
  ] as const)('climbs the %s', (_name, from, yaw, height) => {
    expect(walk([...from], yaw, 105).y).toBeCloseTo(height, 1);
  });

  it('lets players into both warehouses through both doors', () => {
    expect(walk([-18.7, 0, -25.5], NORTH, 90).z).toBeLessThan(-31);
    expect(walk([-6, 0, -33.5], WEST, 90).x).toBeLessThan(-12);
    expect(walk([22, 0, 15], EAST, 90).x).toBeGreaterThan(29);
    expect(walk([31, 0, 0.5], SOUTH, 80).z).toBeGreaterThan(7);
  });

  it('stops walkers at deck railings but lets shots through', () => {
    const p = walk([0, 4, 5], SOUTH, 90);
    expect(p.y).toBeCloseTo(4, 1);
    expect(p.z).toBeLessThan(8.5);
    expect(hasLineOfSight(SCRAPYARD.solids, vec3(0, 4.5, 5), vec3(0, 4.5, 12))).toBe(true);
  });

  it.each(SCRAPYARD.jumpPads.filter((p) => p.lift >= 15).map((p, i) => [i, p] as const))('jump pad %i can carry a player onto the crane deck', (_i, pad) => {
    const x = (pad.min.x + pad.max.x) / 2;
    const z = (pad.min.z + pad.max.z) / 2;
    const s = createMoveState(vec3(x, 0.01, z));
    // Aim for the nearest deck corner area, double jumping near the top of the arc.
    const target = { x: Math.sign(x) * 7, z: z < 0 ? -7 : 5 };
    let launched = false;
    for (let i = 0; i < 200; i++) {
      const dx = target.x - s.position.x;
      const dz = target.z - s.position.z;
      const steer = launched && Math.hypot(dx, dz) > 0.6 ? 1 : 0;
      const events = stepMovement(
        s,
        { ...emptyInput(Math.atan2(-dx, -dz)), moveZ: steer, sprint: true, jump: launched && s.velocity.y < 1 && s.velocity.y > 0 },
        SCRAPYARD.solids,
        TICK_DT,
        undefined,
        SCRAPYARD.jumpPads,
      );
      launched ||= events.launched;
    }
    expect(launched).toBe(true);
    expect(s.position.y).toBeCloseTo(4, 1);
  });

  it('places every model on a known footprint', () => {
    expect(SCRAPYARD.props.length).toBeGreaterThan(80);
    for (const prop of SCRAPYARD.props) {
      expect(prop.scale.every((v) => v > 0.2 && v < 3), `${prop.model} ${prop.scale}`).toBe(true);
    }
  });
});

describe('movement settings', () => {
  const peak = (overrides: Parameters<typeof tuneMovement>[0]) => {
    const s = standing();
    let top = 0;
    for (let i = 0; i < 240; i++) {
      stepMovement(s, { ...emptyInput(), jump: i === 0 }, [floor], TICK_DT, undefined, [], tuneMovement(overrides));
      top = Math.max(top, s.position.y);
    }
    return top;
  };

  it('jumps higher in lower gravity and lower in higher gravity', () => {
    expect(peak({ gravity: 10 })).toBeGreaterThan(peak({}) * 2);
    expect(peak({ gravity: 48 })).toBeLessThan(peak({}) * 0.6);
  });

  it('changes walk speed and clamps out-of-range or invalid values', () => {
    const s = standing();
    for (let i = 0; i < 90; i++) {
      stepMovement(s, { ...emptyInput(), moveZ: 1 }, [floor], TICK_DT, undefined, [], tuneMovement({ walkSpeed: 11 }));
    }
    expect(horizontalSpeed(s)).toBeCloseTo(11, 1);
    expect(tuneMovement({ gravity: -50 }).gravity).toBe(6);
    expect(tuneMovement({ walkSpeed: Number.NaN }).walkSpeed).toBe(MOVEMENT.walkSpeed);
    expect(tuneMovement({}).gravity).toBe(MOVEMENT.gravity);
  });

  it('keeps players inside the arena even at the most extreme settings', () => {
    const extreme = tuneMovement({ gravity: 6, jumpVelocity: 16, doubleJumpVelocity: 16, maxAirJumps: 4, sprintSpeed: 18, airControlAccel: 40 });
    const s = createMoveState(vec3(-34, 0.01, -1));
    for (let i = 0; i < 1500; i++) {
      const input = { ...emptyInput(Math.PI / 2), moveZ: 1, sprint: true, jump: i % 40 < 2 };
      stepMovement(s, input, SCRAPYARD.solids, TICK_DT, undefined, SCRAPYARD.jumpPads, extreme);
      expect(s.position.x).toBeGreaterThan(-40);
    }
  });
});
