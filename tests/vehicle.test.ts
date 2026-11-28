import { describe, expect, it } from 'vitest';
import {
  MOVEMENT,
  SCRAPYARD,
  TICK_DT,
  VEHICLES,
  boxBlocked,
  canEnter,
  createMoveState,
  emptyInput,
  exitSpot,
  stepMovement,
  stepVehicle,
  vec3,
  vehicleBlocked,
  vehicleSolids,
  type InputCommand,
  type Solid,
  type VehicleState,
} from '../shared';

const floor: Solid = { kind: 'ground', min: vec3(-200, -1, -200), max: vec3(200, 0, 200) };
const make = (): VehicleState => ({ id: 'v', kind: 'forklift', position: vec3(), yaw: 0, speed: 0 });
const drive = (v: VehicleState, ticks: number, input: Partial<InputCommand>, solids: Solid[] = [floor]) => {
  for (let i = 0; i < ticks; i++) stepVehicle(v, { ...emptyInput(), ...input }, solids, TICK_DT);
};

describe('vehicles', () => {
  it('accelerates to top speed, brakes and reverses', () => {
    const v = make();
    drive(v, 180, { moveZ: 1 });
    expect(v.speed).toBeCloseTo(VEHICLES.forklift.maxSpeed);
    expect(v.position.z).toBeLessThan(-12);
    drive(v, 60, { jump: true });
    expect(v.speed).toBe(0);
    drive(v, 60, { moveZ: -1 });
    expect(v.speed).toBeCloseTo(-VEHICLES.forklift.reverseSpeed);
  });

  it('turns right when steering right, and not while standing still', () => {
    const v = make();
    drive(v, 30, { moveX: 1 });
    expect(v.yaw).toBe(0);
    drive(v, 60, { moveZ: 1, moveX: 1 });
    expect(v.position.x).toBeGreaterThan(1);
  });

  it('never drives through a wall, even at speed', () => {
    const wall: Solid = { kind: 'wall', min: vec3(-20, 0, -31), max: vec3(20, 5, -30) };
    const v = make();
    for (let i = 0; i < 400; i++) {
      drive(v, 1, { moveZ: 1 }, [floor, wall]);
      expect(vehicleBlocked(v, [floor, wall], v.position.x, v.position.z, v.yaw)).toBe(false);
    }
    expect(v.position.z).toBeGreaterThan(-30 + VEHICLES.forklift.halfLength - 0.2);
  });

  it('lets a player in only from close by, and out onto a free spot', () => {
    const v = make();
    expect(canEnter(v, vec3(2.5, 0, 0))).toBe(true);
    expect(canEnter(v, vec3(9, 0, 0))).toBe(false);
    expect(canEnter(v, vec3(2.5, 4, 0))).toBe(false);
    const spot = exitSpot(v, [floor])!;
    expect(boxBlocked(vehicleSolids(v), spot.x, spot.y + 0.01, spot.z, MOVEMENT.halfWidth, MOVEMENT.standHeight)).toBe(false);
  });

  it('blocks people on foot', () => {
    const v = make();
    const solids = [floor, ...vehicleSolids(v)];
    const s = createMoveState(vec3(6, 0.01, 0));
    for (let i = 0; i < 120; i++) stepMovement(s, { ...emptyInput(Math.PI / 2), moveZ: 1 }, solids, TICK_DT);
    expect(s.position.x).toBeGreaterThan(VEHICLES.forklift.halfWidth);
  });

  it('has nothing drivable on the Scrapyard', () => {
    expect(SCRAPYARD.vehicles).toEqual([]);
  });
});
