import { describe, expect, it } from 'vitest';
import { DUNES, FROSTBITE, SCRAPYARD, TICK_DT, createMoveState, emptyInput, stepMovement, vec3, type MapDefinition } from '../shared';

function standAt(map: MapDefinition, p: { x: number; y: number; z: number }) {
  const s = createMoveState(vec3(p.x, p.y + 0.01, p.z));
  for (let i = 0; i < 5; i++) stepMovement(s, emptyInput(), map.solids, TICK_DT);
  return s;
}

/** Walks at a ladder from `dist` metres out, at `angle` round from its front, holding forward. */
function climbsFrom(map: MapDefinition, ladder: MapDefinition['ladders'][number], dist: number, angle: number): boolean {
  const { facing, position, top } = ladder;
  const s = standAt(map, { x: position.x + Math.sin(angle) * dist, y: 0, z: position.z + Math.cos(angle) * dist });
  const inside = () => (s.position.x - position.x) * facing.x + (s.position.z - position.z) * facing.z < -0.6;
  for (let i = 0; i < 600; i++) {
    stepMovement(s, { ...emptyInput(angle), moveZ: 1 }, map.solids, TICK_DT, undefined, map.jumpPads, undefined, map.ladders);
    if (s.grounded && inside() && s.position.y > top - 0.7) return true;
  }
  return false;
}

describe.each([SCRAPYARD, DUNES, FROSTBITE] as MapDefinition[])('$name ladders from the side', (map) => {
  it.each(map.ladders.map((l) => [l.id, l] as const))('%s climbs from anywhere in front of it, including from the side', (_id, ladder) => {
    const front = Math.atan2(ladder.facing.x, ladder.facing.z);
    const failed: number[] = [];
    // Every 15 degrees within 60 degrees of the front, from 1.8 metres out.
    for (let deg = -60; deg <= 60; deg += 15) {
      if (!climbsFrom(map, ladder, 1.8, front + (deg * Math.PI) / 180)) failed.push(deg);
    }
    expect(failed).toEqual([]);
  });
});
