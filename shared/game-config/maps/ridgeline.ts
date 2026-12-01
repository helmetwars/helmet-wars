import { vec3 } from '../../sim/math';
import type { Destructible, ItemSpawn, MapDefinition } from '../../sim/world';
import type { CrateLock } from '../melee';
import { mapKit, markers, spawnAt, type Range } from './kit';
import nav from './ridgeline-nav.json';

/**
 * Ridgeline, a dry valley for long shots, 80 x 80 m. North is -Z. Two rock ridges stand six metres up
 * along the north and south edges, each reached by a ramp at one end; a three-metre knoll sits in the
 * middle. The valley floor between them is open, so the long lanes run from ridge to ridge. Half a
 * turn about the centre maps the map onto itself, so neither team has the better ground.
 */
const { solids, props, jumpPads, lights, lamp, solid, block, slope, scenery, crate } = mapKit();

const HALF = 40;
const RIDGE = 6;
const KNOLL = 3;

solid('ground', [-HALF - 1, HALF + 1], [-1, 0], [-HALF - 1, HALF + 1]);
for (const [x, z] of [
  [[-HALF - 1, HALF + 1], [-HALF - 1, -HALF]],
  [[-HALF - 1, HALF + 1], [HALF, HALF + 1]],
  [[-HALF - 1, -HALF], [-HALF, HALF]],
  [[HALF, HALF + 1], [-HALF, HALF]],
] as [Range, Range][]) {
  solid('wall', x, [0, 5], z);
  // Tall enough that even the lowest gravity setting cannot clear it.
  solid('boundary', x, [5, 400], z);
}
for (let i = 0; i < 10; i++) {
  const at = -36 + i * 8;
  scenery('hw_dune_wall', at, 0, -40.5);
  scenery('hw_dune_wall', at, 0, 40.5, 2);
  scenery('hw_dune_wall', -40.5, 0, at, 1);
  scenery('hw_dune_wall', 40.5, 0, at, 3);
}

/** Everything is written once for the north and turned half way round for the south. */
for (const s of [1, -1]) {
  const turned = s < 0;
  const range = (a: number, b: number): Range => (turned ? [-b, -a] : [a, b]);

  // The north ridge: rock blocks tiled into one flat top, six metres up, from x -18 to 30.
  for (let x = -18; x < 30; x += 4) {
    for (let z = -35; z < -27; z += 4) {
      const [rx, rz] = [range(x, x + 4), range(z, z + 4)] as const;
      const cx = (rx[0] + rx[1]) / 2;
      const cz = (rz[0] + rz[1]) / 2;
      block('deck', 'hw_dune_rock', cx, cz, 4, RIDGE, 4);
    }
  }
  // Its ramp, rising from the valley floor at the west end of the ridge.
  slope('hw_dune_ramp', range(-30, -18), range(-35, -27), RIDGE, turned ? '-x' : '+x');
  // A low wall along the edge of the ridge, so nobody walks off it by accident.
  solid('rail', range(-18, 30), [RIDGE, RIDGE + 1.1], range(-27.4, -26.8));
  scenery('hw_dune_post', s * 22, RIDGE, s * -27, 0);

  // Cover on the valley floor: two boulders that half hide a runner, not a shooter.
  block('cover', 'hw_dune_boulder', s * -14, s * 9, 3, 1.5, 2.4, turned ? 1 : 0);
  block('cover', 'hw_dune_boulder', s * 15, s * 13, 3, 1.5, 2.4, turned ? 0 : 1);
  crate(s * -26, s * -6, 2.2);
}

// The knoll in the middle: a three-metre mesa with a ramp on each side.
for (let x = -4; x < 4; x += 4) {
  for (let z = -4; z < 4; z += 4) block('deck', 'hw_dune_rock', x + 2, z + 2, 4, KNOLL, 4);
}
slope('hw_dune_ramp', [-10, -4], [-2, 2], KNOLL, '+x');
slope('hw_dune_ramp', [4, 10], [-2, 2], KNOLL, '-x');
lamp(0, 9, 0, 34, 14, '#ffd9a0');

/** Ammo, spread along the valley and the ridge tops. */
const items: ItemSpawn[] = [
  { id: 'ammo-0', kind: 'ammo', position: vec3(-30, 0, 0) },
  { id: 'ammo-1', kind: 'ammo', position: vec3(30, 0, 0) },
  { id: 'ammo-2', kind: 'ammo', position: vec3(-12, 0, -18) },
  { id: 'ammo-3', kind: 'ammo', position: vec3(12, 0, 18) },
  { id: 'ammo-4', kind: 'ammo', position: vec3(12, RIDGE, -31) },
  { id: 'ammo-5', kind: 'ammo', position: vec3(-12, RIDGE, 31) },
];

const destructibles: Destructible[] = [
  { id: 'barrel-0', kind: 'barrel', position: vec3(-20, 0, 12), size: 1.2, height: 1.7 },
  { id: 'barrel-1', kind: 'barrel', position: vec3(20, 0, -12), size: 1.2, height: 1.7 },
  ...([['smash', -34, 26], ['chop', 34, -26], ['dig', 6, -22], ['pry', -6, 22]] as [CrateLock, number, number][]).map(
    ([lock, x, z]): Destructible => ({ id: `chest-${lock}`, kind: 'chest', lock, position: vec3(x, 0, z), size: 1.7, height: 1.5 }),
  ),
];

export const RIDGELINE: MapDefinition = {
  id: 'ridgeline',
  name: 'Ridgeline',
  theme: 'desert',
  marks: [{ text: "A", x: -31, z: 0 }, { text: "B", x: 31, z: 0 }, { text: "HW-3YFZ-PGE3", x: -20, z: -16, size: 0.9 }, { text: "HW-5E76-DM4W", x: 20, z: 16, size: 0.9 }, { text: "HW-NPK2-7PXC", x: 0, z: -18, size: 0.9 }, { text: "HW-QHQG-DA9N", x: -6, z: 12, size: 0.9 }, { text: "HW-QCA8-ZYS8", x: 30, z: -10, size: 0.9 }],
  stripes: [[-1, -29.4, 2, 0.9], [-1, 28.5, 2, 0.9]],
  solids,
  props,
  lights,
  vehicles: [],
  jumpPads,
  modeSpots: { hill: [0, 0], bases: [[-32, 0], [32, 0]] },
  // Ground spawns at the two valley ends, clear of the ridge ramps.
  spawns: [
    [-36, -30], [-36, -12], [-36, 6], [-36, 22],
    [36, -22], [36, -6], [36, 12], [36, 28],
  ].map(([x, z]) => spawnAt(x!, z!)),
  nav: nav.map((n) => ({ id: n.id, position: vec3(n.position[0], n.position[1], n.position[2]), links: n.links })),
  objectives: markers([['knoll', 0, KNOLL, 0], ['west-base', -31, 0, 0], ['east-base', 31, 0, 0]]),
  items,
  stations: [],
  destructibles,
  ziplines: [],
  ladders: [],
};
