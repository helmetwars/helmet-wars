import { vec3 } from '../../sim/math';
import type { Destructible, ItemSpawn, Ladder, MapDefinition, Station, ZipLine } from '../../sim/world';
import type { ItemKind } from '../items';
import type { CrateLock } from '../melee';
import { ladder, mapKit, markers, spawnAt, type Range, type Size } from './kit';
import nav from './dunes-nav.json';

/**
 * Sunscorch, a ruined desert town, 80 x 80 m. North is -Z. Half a turn about the centre maps it
 * onto itself, so neither side of a team mode has the better ground. West is blue's end.
 *
 * Three levels: sand and tunnels (0), roofs and mesa tops (3.6 and 4.4) and the watchtowers (6.4).
 */
const { solids, props, jumpPads, lights, lamp, solid, model, tiled, crate, slope, rail, pad, zipPost, scenery } = mapKit();

const HALF = 40;
/** Tunnels are this high inside, and the walkable stone above them tops out at `TOP`. */
const HIGH = 3.4;
const TOP = 4.4;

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

// --- The temple: two tunnels cross under it, with a shaft open to the sky where they meet ---
for (const x of [[-9, -2.2], [2.2, 9]] as Range[]) {
  for (const z of [[-9, -2.2], [2.2, 9]] as Range[]) tiled('building', 'hw_dune_temple', x, [0, HIGH], z);
}
tiled('roof', 'hw_dune_deck', [-9, 9], [HIGH, TOP], [-9, -2.2]);
tiled('roof', 'hw_dune_deck', [-9, 9], [HIGH, TOP], [2.2, 9]);
tiled('roof', 'hw_dune_deck', [-9, -2.2], [HIGH, TOP], [-2.2, 2.2]);
tiled('roof', 'hw_dune_deck', [2.2, 9], [HIGH, TOP], [-2.2, 2.2]);
// Real lights are costly, so only the deepest tunnels get them. Fires are drawn light pools.
lamp(0, 2.9, 0, 34, 17);

/** Everything else comes in pairs: once as written, once turned half way round. */
for (const s of [1, -1]) {
  const turned = s < 0;
  const flip = turned ? 2 : 0;
  const range = (a: number, b: number): Range => (turned ? [-b, -a] : [a, b]);
  /** A slope or stair rising toward `rise`, turned with the rest. */
  const way = (rise: '+x' | '-x' | '+z' | '-z') =>
    turned ? (({ '+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z' }) as const)[rise] : rise;
  const stone = (name: 'hw_dune_boulder' | 'hw_dune_jars' | 'hw_dune_cactus', x: number, z: number, [w, h, d]: Size, y = 0) => {
    solid('cover', [s * x - w / 2, s * x + w / 2], [y, y + h], [s * z - d / 2, s * z + d / 2]);
    model(name, [s * x - w / 2, s * x + w / 2], [y, y + h], [s * z - d / 2, s * z + d / 2], flip);
  };
  const pillar = (x: number, z: number, top: number) => {
    solid('pillar', [s * x - 0.5, s * x + 0.5], [0, top], [s * z - 0.5, s * z + 0.5]);
    model('hw_dune_post', [s * x - 0.5, s * x + 0.5], [0, top], [s * z - 0.5, s * z + 0.5]);
  };

  // Ways up the temple: a stair on one face and a long ramp on the next.
  slope('hw_dune_stairs', range(-8.2, -4.6), range(-18, -9), TOP, way('+z'));
  slope('hw_dune_ramp', range(9, 18), range(2.4, 8.4), TOP, way('-x'));
  stone('hw_dune_boulder', 3.4, -5.4, [2.2, 1.2, 1.6], TOP);
  rail('x', ...range(-2.2, 2.2), s * -2.32, TOP, 'hw_dune_rail');

  // A mesa bored through by two tunnels (north-east, and its twin south-west).
  tiled('building', 'hw_dune_rock', range(15, 21), [0, HIGH], range(-33, -17));
  tiled('building', 'hw_dune_rock', range(25.4, 33), [0, HIGH], range(-33, -27.2));
  tiled('building', 'hw_dune_rock', range(25.4, 33), [0, HIGH], range(-22.8, -17));
  tiled('roof', 'hw_dune_deck', range(15, 33), [HIGH, TOP], range(-33, -17));
  slope('hw_dune_ramp', range(6, 15), range(-30, -24.4), TOP, way('+x'));
  stone('hw_dune_boulder', 29, -21.6, [2.8, 1.3, 2], TOP);
  stone('hw_dune_boulder', 19, -30.4, [2.4, 1.1, 1.8], TOP);
  lamp(s * 23.2, 2.9, s * -25, 24, 14);
  pad(s * 29, s * -12.5, 17);

  // A rope bridge from the mesa to the temple roof.
  tiled('deck', 'hw_dune_roof', range(5, 8), [TOP - 0.4, TOP], range(-20, -9));
  tiled('deck', 'hw_dune_roof', range(8, 15), [TOP - 0.4, TOP], range(-20, -17));
  rail('z', ...range(-17, -9), s * 7.88, TOP, 'hw_dune_rail');
  rail('z', ...range(-20, -9), s * 5.12, TOP, 'hw_dune_rail');
  rail('x', ...range(5, 15), s * -19.88, TOP, 'hw_dune_rail');
  rail('x', ...range(8, 15), s * -17.12, TOP, 'hw_dune_rail');
  pillar(5.6, -19.4, TOP - 0.4);
  pillar(5.6, -12.6, TOP - 0.4);

  // The gatehouse: a rock arch you can walk through or climb onto.
  tiled('building', 'hw_dune_rock', range(-10, -6), [0, HIGH], range(-33, -26));
  tiled('building', 'hw_dune_rock', range(-1, 3), [0, HIGH], range(-33, -26));
  tiled('roof', 'hw_dune_deck', range(-10, 3), [HIGH, TOP], range(-33, -26));

  // The village (north-west and south-east): two houses with flat roofs and a plank between them.
  const house = (x: Range, z: Range, doors: Partial<Record<'north' | 'south' | 'west' | 'east', number>>) => {
    const T = 0.6;
    for (const side of ['north', 'south', 'west', 'east'] as const) {
      const alongX = side === 'north' || side === 'south';
      const [lo, hi]: Range = alongX ? x : [z[0] + T, z[1] - T];
      const across: Range =
        side === 'north' ? [z[0], z[0] + T] : side === 'south' ? [z[1] - T, z[1]] : side === 'west' ? [x[0], x[0] + T] : [x[1] - T, x[1]];
      const wall = (a: number, b: number, y0: number, y1: number) => {
        if (b - a < 0.05) return;
        const [px, pz] = alongX ? [range(a, b), range(...across)] : [range(...across), range(a, b)];
        solid('building', px, [y0, y1], pz);
        const count = Math.max(1, Math.round((b - a) / 4));
        for (let i = 0; i < count; i++) {
          const part: Range = [a + ((b - a) * i) / count, a + ((b - a) * (i + 1)) / count];
          const [mx, mz] = alongX ? [range(...part), range(...across)] : [range(...across), range(...part)];
          model('hw_dune_adobe', mx, [y0, y1], mz, alongX ? flip : 1);
        }
      };
      const door = doors[side];
      if (door === undefined) wall(lo, hi, 0, 3.2);
      else {
        wall(lo, door - 1.6, 0, 3.2);
        wall(door + 1.6, hi, 0, 3.2);
        wall(door - 1.6, door + 1.6, 2.9, 3.2);
      }
    }
    tiled('roof', 'hw_dune_roof', range(...x), [3.2, 3.6], range(...z));
  };
  house([-31, -21], [-31, -23], { south: -26, east: -25.4 });
  house([-33, -25], [-17, -9], { north: -29, east: -13 });
  slope('hw_dune_stairs', range(-21, -12), range(-31, -28), 3.6, way('-x'));
  tiled('deck', 'hw_dune_roof', range(-30.2, -27.4), [3.2, 3.6], range(-23, -17));

  // Watchtowers at each end, climbed by ladder (west, and its twin east).
  tiled('building', 'hw_dune_temple', range(-37, -32), [0, 3.2], range(3, 8));
  tiled('building', 'hw_dune_temple', range(-37, -32), [3.2, 6.4], range(3, 8));
  rail('z', ...range(3, 8), s * -36.88, 6.4, 'hw_dune_rail');
  rail('x', ...range(-37, -32), s * 3.12, 6.4, 'hw_dune_rail');

  // Cover in the open.
  stone('hw_dune_boulder', -18, 6, [3, 1.5, 2.4]);
  stone('hw_dune_boulder', -24, 0, [3.4, 1.8, 2.8]);
  stone('hw_dune_boulder', 29, 3, [3, 1.5, 2.4]);
  stone('hw_dune_boulder', 9, -36, [3, 1.5, 2.4]);
  stone('hw_dune_jars', -14, -15, [1.7, 1.5, 1.7]);
  stone('hw_dune_jars', -23, 12.5, [1.7, 1.5, 1.7]);
  stone('hw_dune_jars', 1.5, -21, [1.7, 1.5, 1.7]);
  stone('hw_dune_cactus', -30, -37, [1.1, 2.6, 1.1]);
  stone('hw_dune_cactus', 36, -14, [1.1, 2.6, 1.1]);
  stone('hw_dune_cactus', -14, 31, [1.1, 2.6, 1.1]);
  // Fallen walls.
  tiled('barrier', 'hw_dune_boulder', range(-34.5, -33.5), [0, 1.4], range(-12, -7));
  tiled('barrier', 'hw_dune_boulder', range(7, 11), [0, 1.4], range(-13, -11.8));
  crate(s * -16.5, s * -22, 2.4);
  crate(s * 35.5, s * 1.5, 2.4);
  crate(s * -6.5, s * 22, 2.2);

  // Obelisks, palms and fires.
  solid('pillar', [s * -13 - 0.7, s * -13 + 0.7], [0, 9], [s * 13 - 0.7, s * 13 + 0.7]);
  scenery('hw_dune_obelisk', s * -13, 0, s * 13);
  for (const [x, z] of [[-37, -20], [-35, 20], [11, 36], [-20, 37]] as const) {
    solid('pillar', [s * x - 0.4, s * x + 0.4], [0, 9.4], [s * z - 0.4, s * z + 0.4]);
    scenery('hw_dune_palm', s * x, 0, s * z, flip + (Math.abs(x) % 2));
  }
  for (const [x, z] of [[-38.4, -38.4], [38.4, -38.4], [-11.5, -9.5], [-4, -37.5]] as const) {
    solid('cover', [s * x - 0.5, s * x + 0.5], [0, 1.5], [s * z - 0.5, s * z + 0.5]);
    scenery('hw_dune_brazier', s * x, 0, s * z);
  }
  // Palms and ruins beyond the walls.
  for (const x of [-30, -8, 17, 33]) scenery('hw_dune_palm', s * x, 0, s * -45, flip, [1.2, 1.3, 1.2]);
  scenery('hw_banner', s * -39.8, 0.6, s * -8, turned ? 3 : 1);
}

/** A spot and its twin on the far side. */
const both = <T>(list: T[], at: (entry: T) => [number, number]): [T, number, number][] =>
  list.flatMap((entry) => {
    const [x, z] = at(entry);
    return [[entry, x, z], [entry, -x, -z]] as [T, number, number][];
  });

const items: ItemSpawn[] = [
  ...both<[ItemKind, number, number, number]>(
    [
      ['health', -26, 0, -27], ['shield', 6.5, TOP, -15], ['speed', -3.5, 0, -29.5], ['frag', 23.2, 0, -25],
      ['impulse', -25.5, 0, 7], ['smoke', -11, 0, 15], ['jump', -34.5, 6.4, 5.5], ['damage', 0, TOP, -6],
      ['ammo', -29, 0, -13], ['ammo', 23, TOP, -24], ['ammo', -13, 0, -22],
    ],
    ([, x, , z]) => [x, z],
  ).map(([[kind, , y], x, z]) => ({ kind, position: vec3(x, y, z) })),
  // The great prize sits where the tunnels cross.
  { kind: 'golden' as const, position: vec3(0, 0, 0) },
].map((i, n) => ({ id: `${i.kind}-${n}`, ...i }));

const stations: Station[] = both([[-37, -13]], ([x, z]) => [x!, z!]).map(([, x, z], i) => ({ id: `station-healing-${i}`, kind: 'healing', position: vec3(x, 0, z) }));
for (const s of stations) {
  const x: Range = [s.position.x - 1.2, s.position.x + 1.2];
  const z: Range = [s.position.z - 1.2, s.position.z + 1.2];
  solid('platform', x, [0, 0.3], z);
  model(`hw_station_${s.kind}`, x, [0, 0.35], z);
}

const destructibles: Destructible[] = [
  ...both([[-11, 5.5], [-19, -18]], ([x, z]) => [x!, z!]).map(([, x, z], i): Destructible => ({ id: `crate-${i}`, kind: 'crate', position: vec3(x, 0, z), size: 1.7, height: 1.6 })),
  ...both([[-19, 11]], ([x, z]) => [x!, z!]).map(([, x, z], i): Destructible => ({ id: `barrel-${i}`, kind: 'barrel', position: vec3(x, 0, z), size: 1.2, height: 1.7 })),
  ...([['smash', -19, 1], ['chop', 19, -1], ['dig', 6, 24], ['pry', -6, -24]] as [CrateLock, number, number][]).map(
    ([lock, x, z]): Destructible => ({ id: `chest-${lock}`, kind: 'chest', lock, position: vec3(x, 0, z), size: 1.7, height: 1.5 }),
  ),
];

// From each watchtower down onto the temple roof.
const ziplines: ZipLine[] = [
  { id: 'west', a: vec3(-33, 6.4, 4.4), b: vec3(-7.6, TOP, 0.6), posts: [vec3(-33.8, 6.4, 5.8), vec3(-7.4, TOP, -0.9)] },
  { id: 'east', a: vec3(33, 6.4, -4.4), b: vec3(7.6, TOP, -0.6), posts: [vec3(33.8, 6.4, -5.8), vec3(7.4, TOP, 0.9)] },
];
for (const line of ziplines) for (const p of line.posts) zipPost(p.x, p.y, p.z);

const ladders: Ladder[] = [
  ladder('west-roof', -34.5, 8, 6.4, 0, 1),
  ladder('east-roof', 34.5, -8, 6.4, 0, -1),
  ladder('north-gate', -8, -26, TOP, 0, 1),
  ladder('south-gate', 8, 26, TOP, 0, -1),
  ladder('north-mesa', 29, -17, TOP, 0, 1),
  ladder('south-mesa', -29, 17, TOP, 0, -1),
];

export const DUNES: MapDefinition = {
  id: 'dunes',
  name: 'Sunscorch',
  theme: 'desert',
  marks: [{ text: "A", x: -27, z: 5 }, { text: "B", x: 27, z: -5 }, { text: "HW-BMVG-FXX6", x: -10, z: -6, size: 0.9 }, { text: "HW-ALEJ-8RFF", x: 14, z: 10, size: 0.9 }, { text: "HW-Y6C5-LMW2", x: -28, z: -30, size: 0.9 }, { text: "HW-ZGBS-KG3M", x: 26, z: 30, size: 0.9 }, { text: "HW-9SEP-YTFE", x: 0, z: -30, size: 0.9 }],
  stripes: [],
  solids,
  props,
  lights,
  vehicles: [],
  jumpPads,
  modeSpots: { hill: [0, 0], bases: [[-27, 5], [27, -5]] },
  spawns: both(
    [[-36, -37], [-17, -36], [-37, -4], [-24, 22], [-34, 34], [-12.5, 36]],
    ([x, z]) => [x!, z!],
  ).map(([, x, z]) => spawnAt(x, z)),
  nav: nav.map((n) => ({ id: n.id, position: vec3(n.position[0], n.position[1], n.position[2]), links: n.links })),
  objectives: markers([['temple-roof', 0, TOP, 6], ['west-tower', -34.5, 0, 12], ['east-tower', 34.5, 0, -12]]),
  items,
  stations,
  destructibles,
  ziplines,
  ladders,
};
