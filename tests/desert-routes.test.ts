import { describe, expect, it } from 'vitest';
import {
  MAPS, MOVEMENT as M, TICK_DT, boxBlocked, createMoveState, emptyInput, stepMovement, stepZip, vec3, zipPosition,
  type MapDefinition, type MoveState, type Vec3, type ZipRide,
} from '../shared';

/** Standing still at a point, settled onto whatever is under it. */
function standAt(map: MapDefinition, p: Vec3): MoveState {
  const s = createMoveState(vec3(p.x, p.y + 0.01, p.z));
  for (let i = 0; i < 5; i++) stepMovement(s, emptyInput(), map.solids, TICK_DT);
  return s;
}

/** Walks toward each point in turn; "ok", or where it got stuck. */
function walk(map: MapDefinition, from: Vec3, ...path: Vec3[]): string {
  const s = standAt(map, from);
  for (const to of path) {
    let there = false;
    for (let i = 0; i < 600 && !there; i++) {
      const dx = to.x - s.position.x;
      const dz = to.z - s.position.z;
      there = Math.hypot(dx, dz) < 0.6 && Math.abs(to.y - s.position.y) < 0.6;
      if (!there) stepMovement(s, { ...emptyInput(Math.atan2(-dx, -dz)), moveZ: 1 }, map.solids, TICK_DT);
    }
    if (!there) return `stuck on the way to ${to.x},${to.y},${to.z} at ${s.position.x.toFixed(1)},${s.position.y.toFixed(1)},${s.position.z.toFixed(1)}`;
  }
  return 'ok';
}

describe('Sunscorch frame rate', () => {
  it('uses few real lights, which are what slow a map down', () => {
    expect(MAPS.dunes.lights.length).toBeLessThanOrEqual(4);
  });
});

describe('Sunscorch routes', () => {
  const map = MAPS.dunes;
  const v = vec3;
  /** Each route as written; its twin on the far side is the same turned half way round. */
  const routes: [string, Vec3[]][] = [
    ['temple stair', [v(-6.4, 0, -19.5), v(-6.4, 4.4, -7.5), v(0, 4.4, -6)]],
    ['temple ramp', [v(19.4, 0, 5.4), v(7.6, 4.4, 5.4)]],
    ['north-south tunnel', [v(0, 0, -12), v(0, 0, 0), v(0, 0, 12)]],
    ['east-west tunnel', [v(-12, 0, 0), v(0, 0, 0), v(12, 0, 0)]],
    ['rope bridge', [v(6.4, 4.4, -7.5), v(6.4, 4.4, -18.5), v(11, 4.4, -18.5), v(17.5, 4.4, -18.5), v(23, 4.4, -25)]],
    ['rope bridge back', [v(17.5, 4.4, -18.5), v(6.4, 4.4, -18.5), v(6.4, 4.4, -7.5)]],
    ['mesa ramp', [v(4, 0, -27.2), v(17, 4.4, -27.2)]],
    ['mesa tunnel', [v(23.2, 0, -14), v(23.2, 0, -25), v(23.2, 0, -36)]],
    ['mesa side tunnel', [v(23.2, 0, -25), v(36, 0, -25)]],
    ['gatehouse', [v(-3.5, 0, -23), v(-3.5, 0, -36)]],
    ['house doors', [v(-26, 0, -20), v(-26, 0, -27), v(-22, 0, -25.4), v(-18, 0, -25.4)]],
    ['roof stair and plank', [v(-11, 0, -29.5), v(-22.5, 3.6, -29.5), v(-28.8, 3.6, -26), v(-28.8, 3.6, -13)]],
  ];

  it.each(routes)('walks the %s on both sides', (_name, path) => {
    for (const side of [1, -1]) {
      const [from, ...rest] = path.map((p) => v(p.x * side, p.y, p.z * side)) as [Vec3, ...Vec3[]];
      expect(walk(map, from, ...rest)).toBe('ok');
    }
  });

  it('flings you from each jump pad up onto a mesa', () => {
    for (const pad of map.jumpPads) {
      const x = (pad.min.x + pad.max.x) / 2;
      const z = (pad.min.z + pad.max.z) / 2;
      const s = createMoveState(v(x, 0.2, z));
      // Heading for the mesa behind the pad.
      const yaw = z < 0 ? 0 : Math.PI;
      for (let i = 0; i < 180; i++) stepMovement(s, { ...emptyInput(yaw), moveZ: s.position.y > 1 ? 1 : 0 }, map.solids, TICK_DT, undefined, map.jumpPads);
      expect(s.position.y).toBeCloseTo(4.4, 0);
    }
  });
});

describe.each([MAPS.dunes, MAPS.frostbite] as MapDefinition[])('$name ladders and ziplines', (map) => {
  it.each(map.ladders.map((l) => [l.id, l] as const))('climbs ladder %s up and down', (_id, ladder) => {
    const { facing, position, top } = ladder;
    const into = Math.atan2(facing.x, facing.z);
    const s = standAt(map, vec3(position.x + facing.x * 1.4, 0, position.z + facing.z * 1.4));
    const go = (yaw: number, ticks: number, done: () => boolean) => {
      for (let i = 0; i < ticks && !done(); i++) stepMovement(s, { ...emptyInput(yaw), moveZ: 1 }, map.solids, TICK_DT, undefined, map.jumpPads, undefined, map.ladders);
    };
    const inside = () => (s.position.x - position.x) * facing.x + (s.position.z - position.z) * facing.z < -0.6;
    go(into, 400, () => s.grounded && inside() && s.position.y > top - 0.7);
    expect([inside(), s.grounded, s.position.y > top - 0.7], `up to ${JSON.stringify(s.position)}`).toEqual([true, true, true]);
    go(into + Math.PI, 600, () => s.grounded && s.position.y < 0.2);
    expect(s.position.y, 'down').toBeLessThan(0.2);
  });

  it.each(map.ziplines.flatMap((line) => [[`${line.id} down`, line, line.a, line.b], [`${line.id} back`, line, line.b, line.a]] as const))(
    'rides zipline %s without hitting anything',
    (_name, line, from, to) => {
      const walls = map.solids.filter((s) => s.kind !== 'rail');
      const ride: ZipRide = { line, from, to, progress: 0 };
      let arrived = false;
      for (let i = 0; i < 600 && !arrived; i++, arrived = stepZip(ride, TICK_DT)) {
        const p = zipPosition(ride);
        expect(boxBlocked(walls, p.x, p.y + 0.05, p.z, M.halfWidth, M.standHeight), `${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`).toBe(false);
      }
      expect(arrived).toBe(true);
      expect(Math.abs(standAt(map, to).position.y - to.y)).toBeLessThan(0.1);
    },
  );
});
