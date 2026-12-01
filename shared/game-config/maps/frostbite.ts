import { vec3 } from '../../sim/math';
import type { Destructible, ItemSpawn, MapDefinition, Station, ZipLine, Ladder } from '../../sim/world';
import type { CrateLock } from '../melee';
import type { ItemKind } from '../items';
import { ladder, mapKit, markers, spawnAt, type Range } from './kit';
import nav from './frostbite-nav.json';

/**
 * Frostbite, a snowed-in outpost, 80 x 80 m. North is -Z. Half a turn about the centre maps it onto
 * itself, so neither side of a team mode has the better ground. West is blue's end, east is red's.
 */
const { solids, props, jumpPads, lights, lamp, solid, block, container, crate, metalCrate, openContainer, slope, rail, catwalk, pad, zipPost, scenery, model } = mapKit();

const HALF = 40;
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
  scenery('hw_wall_industrial', at, 0, -40.5);
  scenery('hw_wall_industrial', at, 0, 40.5, 2);
  scenery('hw_wall_industrial', -40.5, 0, at, 1);
  scenery('hw_wall_industrial', 40.5, 0, at, 3);
}

// --- Centre: the command deck, with open ground underneath ---
const TOP = 4;
solid('deck', [-7, 7], [TOP - 0.5, TOP], [-5, 5]);
for (const x of [-6.2, 6.2]) {
  for (const z of [-4.2, 4.2]) {
    solid('pillar', [x - 0.6, x + 0.6], [0, TOP - 0.5], [z - 0.6, z + 0.6]);
    model('hw_drum', [x - 0.6, x + 0.6], [0, TOP - 0.5], [z - 0.6, z + 0.6], 0, 'blue');
  }
}
for (const [x, z, w, d] of [[-3.5, -2.5, 7, 5], [3.5, -2.5, 7, 5], [-3.5, 2.5, 7, 5], [3.5, 2.5, 7, 5]] as const) {
  model('hw_catwalk', [x - w / 2, x + w / 2], [TOP - 0.52, TOP], [z - d / 2, z + d / 2]);
}
slope('hw_ramp_metal', [-15, -7], [-3, 3], TOP, '+x');
slope('hw_ramp_metal', [7, 15], [-3, 3], TOP, '-x');
for (const z of [-4.88, 4.88]) {
  rail('x', -7, -2.5, z, TOP);
  rail('x', 2.5, 7, z, TOP);
}
for (const s of [-1, 1]) {
  rail('z', -5, -3, s * 6.88, TOP);
  rail('z', 3, 5, s * 6.88, TOP);
}

/** Everything else comes in pairs: once as written, once turned half way round. */
for (const s of [1, -1]) {
  const turned = s < 0;
  const range = (a: number, b: number): Range => (turned ? [-b, -a] : [a, b]);
  const tint = turned ? 'red' : 'blue';
  const other = turned ? 'orange' : 'teal';

  // The walls in front of each end, with the middle lane between them.
  container(s * -22, s * -9, 10, 4, 'z', tint);
  container(s * -22, s * 9, 10, 4, 'z', other);
  // Shelter at the base.
  container(s * -36.2, s * -10, 8, 3.6, 'z', tint);
  container(s * -36.2, s * 10, 8, 3.6, 'z', tint);
  block('barrier', 'hw_barrier_concrete', s * -28, 0, 1.2, 1.5, 5, 1);

  // The side lanes: a tunnel, a low roof to climb and cover.
  openContainer(0, s * -26, 12, 4.4, 'x', other);
  container(s * -14, s * -19, 9, 4.4, 'x', tint);
  openContainer(s * 15, s * -13, 8, 4.4, 'x', tint);
  container(s * 30, s * -23, 10, 4.4, 'z', other);
  container(s * -6, s * 17, 7, 4, 'x', other);

  // A walkway along the north wall and its twin along the south.
  catwalk(range(-22, -9), range(-40, -36.4), 3.6);
  slope('hw_stairs', range(-28, -22), range(-40, -36.4), 3.6, turned ? '-x' : '+x');
  rail('x', ...range(-22, -13), s * -36.52, 3.6);

  pad(0, s * -11, 17);
  block('cover', 'hw_fuel_tank', s * 24, s * -37.4, 13, 4.2, 4.8);
  block('barrier', 'hw_barrier_concrete', s * -3.2, 0, 1, 1.15, 3.6, 1, undefined, TOP);
  block('barrier', 'hw_barrier_concrete', s * 9, s * 29, 5, 1.5, 1.2);
  crate(s * -29, s * -13);
  crate(s * -8, s * -33);
  crate(s * -29, s * 33, 2.2);
  metalCrate(s * -12, s * 7.5, 2.4);

  solid('pillar', [s * -39.2 - 0.4, s * -39.2 + 0.4], [0, 11], [s * -39.2 - 0.4, s * -39.2 + 0.4]);
  scenery('hw_floodlight', s * -39.2, 0, s * -39.2, turned ? 2 : 0);
  solid('pillar', [s * 39 - 0.4, s * 39 + 0.4], [0, 11], [s * -28 - 0.4, s * -28 + 0.4]);
  scenery('hw_floodlight', s * 39, 0, s * -28, turned ? 1 : 3);

  scenery('hw_banner', s * -39.8, 0.6, s * -22, turned ? 3 : 1);
  scenery('hw_gate', s * -39.93, 0, s * 2, turned ? 3 : 1);
  for (let i = 0; i < 5; i++) {
    const at = -32 + i * 16;
    scenery('hw_wall_lamp', s * (at + 0.5), 3.2, s * -40, turned ? 2 : 0, [1, 1, 0.65]);
    scenery('hw_wall_lamp', s * -40, 3.2, s * (at - 0.5), turned ? 3 : 1, [1, 1, 0.65]);
  }
}
for (const x of [-24, 0, 24]) {
  scenery('hw_fuel_tank', x, 3.6, 41.6, 0, [0.62, 0.45, 0.45]);
  scenery('hw_fuel_tank', x, 3.6, -41.6, 0, [0.62, 0.45, 0.45]);
}
lamp(0, 2.8, 0, 26, 15, '#ffc98a');

/** A spot and its twin on the far side. */
const both = <T>(list: T[], at: (entry: T) => [number, number]): [T, number, number][] =>
  list.flatMap((entry) => {
    const [x, z] = at(entry);
    return [[entry, x, z], [entry, -x, -z]] as [T, number, number][];
  });

const items: ItemSpawn[] = [
  ...both<[ItemKind, number, number, number]>(
    [['health', -34, 0, -27], ['shield', -15.5, 3.6, -38.2], ['speed', 0, 0, -33], ['frag', -27, 0, 17], ['impulse', -9, 0, -26], ['ammo', -28, 0, -6], ['ammo', -17, 0, 27], ['ammo', 4, 0, -12]],
    ([, x, , z]) => [x, z],
  ).map(([[kind, , y], x, z]) => ({ kind, position: vec3(x, y, z) })),
  // The prizes sit in the contested middle.
  { kind: 'golden' as const, position: vec3(0, TOP, 0) },
  { kind: 'damage' as const, position: vec3(0, 0, 0) },
  { kind: 'smoke' as const, position: vec3(0, 0, 21) },
  { kind: 'jump' as const, position: vec3(0, 0, -21) },
].map((i, n) => ({ id: `${i.kind}-${n}`, ...i }));

const stations: Station[] = both([[-28, -33]], ([x, z]) => [x!, z!]).map(([, x, z], i) => ({ id: `station-healing-${i}`, kind: 'healing', position: vec3(x, 0, z) }));
for (const s of stations) {
  const x: Range = [s.position.x - 1.2, s.position.x + 1.2];
  const z: Range = [s.position.z - 1.2, s.position.z + 1.2];
  solid('platform', x, [0, 0.3], z);
  model(`hw_station_${s.kind}`, x, [0, 0.35], z);
}

const destructibles: Destructible[] = [
  ...both([[-18, 0], [-11, -9]], ([x, z]) => [x!, z!]).map(([, x, z], i): Destructible => ({ id: `crate-${i}`, kind: 'crate', position: vec3(x, 0, z), size: 1.7, height: 1.6 })),
  ...both([[-26, 12]], ([x, z]) => [x!, z!]).map(([, x, z], i): Destructible => ({ id: `barrel-${i}`, kind: 'barrel', position: vec3(x, 0, z), size: 1.2, height: 1.7 })),
  ...([['smash', -31, 16], ['chop', 31, -16], ['dig', 18, 28], ['pry', -18, -28]] as [CrateLock, number, number][]).map(
    ([lock, x, z]): Destructible => ({ id: `chest-${lock}`, kind: 'chest', lock, position: vec3(x, 0, z), size: 1.7, height: 1.5 }),
  ),
];

const ziplines: ZipLine[] = [
  { id: 'north', a: vec3(-5.4, TOP, -3.5), b: vec3(-12, 3.6, -37.6), posts: [vec3(-3.9, TOP, -3.9), vec3(-10.4, 3.6, -38.4)] },
  { id: 'south', a: vec3(5.4, TOP, 3.5), b: vec3(12, 3.6, 37.6), posts: [vec3(3.9, TOP, 3.9), vec3(10.4, 3.6, 38.4)] },
];
for (const line of ziplines) for (const p of line.posts) zipPost(p.x, p.y, p.z);

const ladders: Ladder[] = [
  ladder('west-roof', -14, -16.8, 3.2, 0, 1),
  ladder('east-roof', 14, 16.8, 3.2, 0, -1),
];

export const FROSTBITE: MapDefinition = {
  id: 'frostbite',
  name: 'Frostbite',
  theme: 'snow',
  marks: [{ text: "A", x: -31, z: 0 }, { text: "B", x: 31, z: 0 }, { text: "HW-QABM-CHLA", x: -14, z: 6, size: 0.9 }, { text: "HW-AULJ-3DJH", x: 14, z: -6, size: 0.9 }, { text: "HW-BR6Y-UG8V", x: -26, z: -24, size: 0.9 }, { text: "HW-6R6U-655X", x: 26, z: 24, size: 0.9 }, { text: "HW-PRMZ-HHK7", x: 0, z: 28, size: 0.9 }],
  stripes: [[-1, -29.4, 2, 0.9], [-1, 28.5, 2, 0.9]],
  solids,
  props,
  lights,
  vehicles: [],
  jumpPads,
  modeSpots: { hill: [0, 0], bases: [[-32, 0], [32, 0]] },
  spawns: both(
    [[-35, -32], [-33, -3], [-34, 20], [-22, 27], [-4, 33], [-31, -19]],
    ([x, z]) => [x!, z!],
  ).map(([, x, z]) => spawnAt(x, z)),
  nav: nav.map((n) => ({ id: n.id, position: vec3(n.position[0], n.position[1], n.position[2]), links: n.links })),
  objectives: markers([['command-deck', 0, 4, 2], ['west-base', -31, 0, 0], ['east-base', 31, 0, 0]]),
  items,
  stations,
  destructibles,
  ziplines,
  ladders,
};
