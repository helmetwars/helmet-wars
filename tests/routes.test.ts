import { describe, expect, it } from 'vitest';
import {
  MOVEMENT as M,
  SCRAPYARD,
  TICK_DT,
  boxBlocked,
  createMoveState,
  emptyInput,
  findZipRide,
  stepMovement,
  stepZip,
  vec3,
  zipPosition,
  type MoveState,
  type Vec3,
  type ZipRide,
} from '../shared';

/** Every route the map promises, walked with the real movement simulation. */
const { solids, jumpPads } = SCRAPYARD;

function standAt(p: Vec3): MoveState {
  const s = createMoveState(vec3(p.x, p.y + 0.01, p.z));
  for (let i = 0; i < 5; i++) stepMovement(s, emptyInput(), solids, TICK_DT);
  return s;
}

/** Walks toward each point in turn; true if every one is reached at its height. */
function walk(from: Vec3, ...path: Vec3[]): boolean {
  const s = standAt(from);
  return path.every((to) => {
    for (let i = 0; i < 600; i++) {
      const dx = to.x - s.position.x;
      const dz = to.z - s.position.z;
      if (Math.hypot(dx, dz) < 0.6 && Math.abs(to.y - s.position.y) < 0.6) return true;
      stepMovement(s, { ...emptyInput(Math.atan2(-dx, -dz)), moveZ: 1 }, solids, TICK_DT);
    }
    return false;
  });
}

describe('routes', () => {
  const ramps = solids.filter((s) => s.ramp);

  it.each(ramps.map((r, i) => [i, r] as const))('ramp %i can be climbed and descended', (_i, ramp) => {
    const { axis, dir } = ramp.ramp!;
    const mid = { x: (ramp.min.x + ramp.max.x) / 2, z: (ramp.min.z + ramp.max.z) / 2 };
    const point = (along: number, y: number) => vec3(axis === 'x' ? along : mid.x, y, axis === 'z' ? along : mid.z);
    const low = dir === 1 ? ramp.min[axis] : ramp.max[axis];
    const high = dir === 1 ? ramp.max[axis] : ramp.min[axis];
    // Just before the foot, and just past the top edge.
    const foot = point(low - dir * 0.6, ramp.min.y);
    const top = point(high + dir * 0.7, ramp.max.y);
    expect(walk(foot, top), 'up').toBe(true);
    expect(walk(top, foot), 'down').toBe(true);
  });

  it.each(jumpPads.map((p, i) => [i, p] as const))('jump pad %i launches a standing player', (_i, pad) => {
    const s = createMoveState(vec3((pad.min.x + pad.max.x) / 2, 0.01, (pad.min.z + pad.max.z) / 2));
    let peak = 0;
    for (let i = 0; i < 90; i++) {
      stepMovement(s, emptyInput(), solids, TICK_DT, undefined, jumpPads);
      peak = Math.max(peak, s.position.y);
    }
    expect(peak).toBeGreaterThan((pad.lift * pad.lift) / (2 * M.gravity) - 0.5);
  });

  const headings = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  const flights = jumpPads.flatMap((pad, i) => headings.map((yaw) => [i, Math.round((yaw * 180) / Math.PI), pad, yaw] as const));

  it.each(flights)('jump pad %i flings a player heading %i degrees that way, and stays inside the yard', (_i, _degrees, pad, yaw) => {
    const s = createMoveState(vec3((pad.min.x + pad.max.x) / 2, 0.01, (pad.min.z + pad.max.z) / 2));
    // A tick or two to touch down, then the pad fires.
    for (let i = 0; i < 5 && !stepMovement(s, { ...emptyInput(yaw), moveZ: 1 }, solids, TICK_DT, undefined, jumpPads).launched; i++);
    expect(s.velocity.y).toBe(pad.lift);
    expect(-Math.sin(yaw) * s.velocity.x - Math.cos(yaw) * s.velocity.z).toBeCloseTo(M.padCarry, 5);
    // Keep pushing the same way and double jump at the top: the furthest anyone can get.
    for (let i = 0; i < 240; i++) {
      stepMovement(s, { ...emptyInput(yaw), moveZ: 1, jump: s.velocity.y < 1 && s.velocity.y > 0 }, solids, TICK_DT, undefined, jumpPads);
    }
    expect(Math.max(Math.abs(s.position.x), Math.abs(s.position.z))).toBeLessThan(40);
    expect(s.position.y).toBeGreaterThan(-0.1);
  });

  const rides = SCRAPYARD.ziplines.flatMap((line) => [
    [`${line.id} forward`, line.a, line.b],
    [`${line.id} back`, line.b, line.a],
  ] as const);

  it.each(rides)('zipline %s has a clear path and a safe landing', (_name, from, to) => {
    expect(walkable(from) && walkable(to)).toBe(true);
    const line = SCRAPYARD.ziplines.find((z) => z.a === from || z.b === from)!;
    const ride: ZipRide = { line, from, to, progress: 0 };
    let arrived = false;
    for (let i = 0; i < 600 && !arrived; i++, arrived = stepZip(ride, TICK_DT)) {
      const p = zipPosition(ride);
      const walls = solids.filter((s) => s.kind !== 'rail');
      expect(boxBlocked(walls, p.x, p.y + 0.05, p.z, M.halfWidth, M.standHeight), `${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`).toBe(false);
    }
    expect(arrived).toBe(true);
    expect(Math.abs(standAt(to).position.y - to.y)).toBeLessThan(0.1);
  });

  const walkable = (p: Vec3) => !boxBlocked(solids, p.x, p.y + 0.01, p.z, M.halfWidth, M.standHeight);

  it('lets a player hop onto a cable part-way, going the way they face', () => {
    const line = SCRAPYARD.ziplines.find((z) => z.id === 'south')!;
    const mid = vec3((line.a.x + line.b.x) / 2, 0, (line.a.z + line.b.z) / 2);
    // Too far below when standing on the ground; in reach from a jump.
    expect(findZipRide(SCRAPYARD.ziplines, mid, 0, solids)).toBeNull();
    const jumping = vec3(mid.x, 2, mid.z);
    // Facing south (+Z) heads for end b, facing north for end a.
    for (const [yaw, end] of [[Math.PI, line.b], [0, line.a]] as const) {
      const ride = findZipRide(SCRAPYARD.ziplines, jumping, yaw, solids)!;
      expect(ride.to).toBe(end);
      expect(ride.progress).toBeGreaterThan(0.3);
      // No jump in position at the moment of grabbing.
      const start = zipPosition(ride);
      expect(Math.hypot(start.x - jumping.x, start.y - jumping.y, start.z - jumping.z)).toBeLessThan(0.01);
      let arrived = false;
      for (let i = 0; i < 600 && !arrived; i++) arrived = stepZip(ride, TICK_DT);
      expect(arrived).toBe(true);
    }
    expect(findZipRide(SCRAPYARD.ziplines, vec3(mid.x + 6, 2, mid.z), 0, solids)).toBeNull();
  });

  it('cannot grab a cable through a floor', () => {
    const roof = { id: 'low', a: vec3(-4, 4, 0), b: vec3(4, 4, 0), posts: [vec3(), vec3()] as [Vec3, Vec3] };
    const floor = { kind: 'deck' as const, min: vec3(-6, 3.4, -3), max: vec3(6, 4, 3) };
    expect(findZipRide([roof], vec3(0, 2, 0), 0, [])).not.toBeNull();
    expect(findZipRide([roof], vec3(0, 2, 0), 0, [floor])).toBeNull();
  });

  it('both warehouses can be entered through every door', () => {
    const doors: [Vec3, Vec3][] = [
      // North warehouse: south, east, west.
      [vec3(-18.7, 0, -26.5), vec3(-18.7, 0, -31.5)],
      [vec3(-7.5, 0, -33.5), vec3(-11.5, 0, -33.5)],
      [vec3(-30, 0, -34.5), vec3(-25.5, 0, -34.5)],
      // East warehouse: west, north, south.
      [vec3(23.5, 0, 15), vec3(29, 0, 15)],
      [vec3(31, 0, 1.8), vec3(31, 0, 7)],
      [vec3(31, 0, 28.4), vec3(31, 0, 23)],
    ];
    for (const [outside, inside] of doors) {
      expect(walk(outside, inside), `in at ${outside.x} ${outside.z}`).toBe(true);
      expect(walk(inside, outside), `out at ${outside.x} ${outside.z}`).toBe(true);
    }
  });

  it('the open containers can be walked straight through', () => {
    for (const [a, b] of [
      [vec3(-4.2, 0, -26), vec3(9, 0, -26)],
      [vec3(31, 0, -19.5), vec3(31, 0, -6.4)],
      [vec3(-14, 0, 33), vec3(-14, 0, 18)],
    ] as const) {
      expect(walk(a, b), `from ${a.x} ${a.z}`).toBe(true);
      expect(walk(b, a), `from ${b.x} ${b.z}`).toBe(true);
    }
  });

  it('the helipad can be reached up the indoor stair, and left by dropping off the roof', () => {
    expect(walk(vec3(37.7, 0, 24.7), vec3(37.7, 7.6, 8.6), vec3(33, 7.6, 11), vec3(33, 7.6, 15))).toBe(true);
    expect(walk(vec3(28, 7.6, 15), vec3(23, 0, 15))).toBe(true);
  });

  it.each(SCRAPYARD.ladders.map((l) => [l.id, l] as const))('ladder %s can be climbed to the top and descended', (_id, ladder) => {
    const { facing, position, top } = ladder;
    const into = Math.atan2(facing.x, facing.z);
    const s = standAt(vec3(position.x + facing.x * 1.6, 0, position.z + facing.z * 1.6));
    const go = (yaw: number, moveZ: number, ticks: number, done: () => boolean) => {
      for (let i = 0; i < ticks && !done(); i++) stepMovement(s, { ...emptyInput(yaw), moveZ }, solids, TICK_DT, undefined, jumpPads, undefined, SCRAPYARD.ladders);
    };
    // Past the edge and standing on whatever is up there.
    const inside = () => (s.position.x - position.x) * facing.x + (s.position.z - position.z) * facing.z < -0.6;
    go(into, 1, 400, () => s.grounded && inside() && s.position.y > top - 0.7);
    expect([inside(), s.grounded, s.position.y > top - 0.7], `up to ${JSON.stringify(s.position)}`).toEqual([true, true, true]);
    // Turn round, walk off the edge and climb down.
    go(into + Math.PI, 1, 600, () => s.grounded && s.position.y < 0.2);
    expect(s.position.y, 'down').toBeLessThan(0.2);
  });
});
