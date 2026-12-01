import { vec3 } from '../../sim/math';
import type { ItemKind, StationKind } from '../items';
import type { Destructible, ItemSpawn, Station, ZipLine, Ladder, MapDefinition } from '../../sim/world';
import nav from './scrapyard-nav.json';
import structures from './scrapyard-structures.json';
import { ladder, mapKit, markers, spawnAt, type Range, type Size } from './kit';

/**
 * Scrapyard, 80 x 80 m. North is -Z. The layout follows the top-down view in
 * references/maps/scrapyard-views-and-props.webp, so it is intentionally not mirrored.
 */
const { solids, props, jumpPads, lights, lamp, solid, model, block, container, crate, metalCrate, openContainer, slope, rail, catwalk, pad, zipPost, scenery } = mapKit();

// --- Ground and perimeter ---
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
// Pipe runs and tanks along the top of the walls, as in the references.
for (const z of [-24, -8, 8, 24]) {
  scenery('hw_fuel_tank', -41.6, 3.6, z, 1, [0.62, 0.45, 0.45]);
  scenery('hw_fuel_tank', 41.6, 3.6, z, 1, [0.62, 0.45, 0.45]);
}
for (const x of [-28, 0, 28]) scenery('hw_fuel_tank', x, 3.6, 41.6, 0, [0.62, 0.45, 0.45]);

// --- Centre: crane platform with a passage underneath ---
const P = structures.cranePlatform;
const [pcx, pcz] = P.centre as [number, number];
const deckX: Range = [pcx - P.size[0]! / 2, pcx + P.size[0]! / 2];
const deckZ: Range = [pcz - P.size[1]! / 2, pcz + P.size[1]! / 2];
solid('deck', deckX, [P.deckTop - P.deckThickness, P.deckTop], deckZ);
for (const [dx, dz] of P.pillars as [number, number][]) {
  const half = P.pillarSize / 2;
  solid('pillar', [pcx + dx - half, pcx + dx + half], [0, P.deckTop - P.deckThickness], [pcz + dz - half, pcz + dz + half]);
}
props.push({ model: 'hw_crane_platform', position: vec3(pcx, 0, pcz), scale: [1, 1, 1], turns: 0 });
solid('pillar', [pcx - 2, pcx + 2], [P.deckTop, P.deckTop + 1.4], [pcz - 2, pcz + 2]);
solid('pillar', [pcx - 1.2, pcx + 1.2], [P.deckTop + 1.4, 22], [pcz - 1.2, pcz + 1.2]);
props.push({ model: 'hw_crane', position: vec3(pcx, P.deckTop, pcz), scale: [1, 1, 1], turns: 0 });

// Two stairs each to the north and south, flanking the passage, and a broad ramp to the west.
for (const x of [[-8.8, -5.2], [5.2, 8.8]] as Range[]) {
  slope('hw_stairs', x, [deckZ[1], deckZ[1] + 9], P.deckTop, '-z');
  slope('hw_stairs', x, [deckZ[0] - 9, deckZ[0]], P.deckTop, '+z');
}
slope('hw_ramp_metal', [deckX[0] - 8, deckX[0]], [-4, 2], P.deckTop, '+x');
for (const z of deckZ) {
  const at = z + (z < pcz ? 0.12 : -0.12);
  rail('x', deckX[0], -8.8, at, P.deckTop);
  rail('x', -5.2, 5.2, at, P.deckTop);
  rail('x', 8.8, deckX[1], at, P.deckTop);
}
rail('z', deckZ[0], -4, deckX[0] + 0.12, P.deckTop);
rail('z', 2, deckZ[1], deckX[0] + 0.12, P.deckTop);
rail('z', deckZ[0], -4, deckX[1] - 0.12, P.deckTop);
rail('z', 2, deckZ[1], deckX[1] - 0.12, P.deckTop);
crate(0, 14, 2.2);

// --- Warehouses (indoor routes) ---
for (const w of structures.warehouses) {
  const [cx, cz] = w.centre as [number, number];
  const [width, height, depth] = w.size as Size;
  const x: Range = [cx - width / 2, cx + width / 2];
  const z: Range = [cz - depth / 2, cz + depth / 2];
  const T = 0.6;
  for (const side of ['north', 'south', 'west', 'east'] as const) {
    const alongX = side === 'north' || side === 'south';
    const [lo, hi]: Range = alongX ? x : [z[0] + T, z[1] - T];
    const across: Range =
      side === 'north' ? [z[0], z[0] + T] : side === 'south' ? [z[1] - T, z[1]] : side === 'west' ? [x[0], x[0] + T] : [x[1] - T, x[1]];
    const piece = (a: number, b: number, y0: number, y1: number) => {
      if (b - a < 0.05) return;
      if (alongX) solid('building', [a, b], [y0, y1], across);
      else solid('building', across, [y0, y1], [a, b]);
    };
    const door = w.doors.find((d) => d.side === side);
    if (!door) piece(lo, hi, 0, height - 0.5);
    else {
      const mid = (alongX ? cx : cz) + door.offset;
      piece(lo, mid - door.width / 2, 0, height - 0.5);
      piece(mid + door.width / 2, hi, 0, height - 0.5);
      piece(mid - door.width / 2, mid + door.width / 2, door.height, height - 0.5);
    }
  }
  const roofY: Range = [height - 0.5, height];
  props.push({ model: w.model, position: vec3(cx, 0, cz), scale: [1, 1, 1], turns: 0 });
  if (!('roofAccess' in w) || !w.roofAccess) {
    solid('roof', x, roofY, z);
    continue;
  }
  const offset = (centre: number, range: number[]): Range => [centre + range[0]!, centre + range[1]!];
  const { stair, hatch } = w.roofAccess;
  const [hx, hz] = [offset(cx, hatch.x), offset(cz, hatch.z)];
  // The roof, in pieces around the hatch.
  solid('roof', [x[0], hx[0]], roofY, z);
  solid('roof', [hx[1], x[1]], roofY, z);
  solid('roof', hx, roofY, [z[0], hz[0]]);
  solid('roof', hx, roofY, [hz[1], z[1]]);
  slope('hw_stairs', offset(cx, stair.x), offset(cz, stair.z), height, '-z');
  // Guard rails on the open sides of the hatch.
  rail('z', hz[0], hz[1], hx[0] - 0.12, height);
  rail('x', hx[0], hx[1], hz[1] + 0.12, height);
  // A low lip around the roof edge: step over it to drop off.
  const lip: Range = [height, height + 0.44];
  solid('roof', x, lip, [z[0], z[0] + 0.45]);
  solid('roof', x, lip, [z[1] - 0.45, z[1]]);
  solid('roof', [x[0], x[0] + 0.45], lip, z);
  solid('roof', [x[1] - 0.45, x[1]], lip, z);
  // Rooftop machinery is real cover.
  const plant = (at: number[], halfX: number, halfZ: number, tall: number) =>
    solid('cover', [cx + at[0]! - halfX, cx + at[0]! + halfX], [height, height + tall], [cz + at[1]! - halfZ, cz + at[1]! + halfZ]);
  for (const at of w.roofPlant.units) plant(at, 1.35, 1, 1.1);
  for (const at of w.roofPlant.vents) plant(at, 0.46, 0.46, 0.95);
  plant(w.roofPlant.mast, 0.15, 0.15, 1.6);
}
// --- Containers ---
container(-36.5, -12, 12.5, 4.4, 'z', 'orange');
container(-30.4, -12.8, 11, 4.2, 'z', 'blue');
openContainer(2.5, -26, 10, 4.4, 'x', 'red');
container(22.5, -30, 9.5, 4.4, 'x', 'teal');
container(36.8, -14, 13.5, 4.4, 'z', 'red');
container(36.8, -17, 7.5, 4.4, 'z', 'blue', 1);
openContainer(31, -13, 10, 4.2, 'z', 'blue');
container(-36.3, 14, 12.6, 4.4, 'z', 'red');
container(-30.2, 9, 12, 4.6, 'z', 'teal');
container(-30.2, 6.5, 7, 4.6, 'z', 'blue', 1);
openContainer(-14, 25.5, 12, 4.6, 'z', 'orange');
container(4, 24.5, 9, 4, 'x', 'blue');
container(-23.5, 32, 10.5, 4.4, 'x', 'teal');
container(25.5, 35.2, 9.5, 4.4, 'x', 'red');

// Stairs onto the lower south-west container, and its railed top.
slope('hw_stairs', [-27.9, -19.9], [11, 14.2], 3.2, '-x');
rail('x', -32.5, -27.9, 14.88, 3.2);
rail('z', 10, 15, -32.38, 3.2);

// --- Wall walkways ---
catwalk([1, 14], [-40, -36.4], 3.6);
slope('hw_stairs', [-5, 1], [-40, -36.4], 3.6, '+x');
rail('x', 1, 10, -36.52, 3.6);
catwalk([-3, 13], [36.4, 40], 3.6);
slope('hw_stairs', [-9, -3], [36.4, 40], 3.6, '+x');
rail('x', -3, 7.5, 36.52, 3.6);
catwalk([36.4, 40], [-6, 3], 3.4);
slope('hw_stairs', [30.4, 36.4], [-3.4, 0], 3.4, '+x');
rail('z', -6, -3.4, 36.52, 3.4);
rail('z', 0, 3, 36.52, 3.4);

// --- Cover and props ---
pad(-15.2, -15.6, 17);
pad(14, 14.8, 17);
pad(15.5, -12.5, 17);
pad(-13, 14.5, 17);
block('cover', 'hw_fuel_tank', 22.5, -37.4, 13, 4.2, 4.8);

// A few crates and barriers to take cover behind (cut back at the owner's request, 2026-11-28).
crate(-24.8, -21);
crate(24.4, -18);
crate(-37, 3);
crate(22.6, 12.5);
crate(-33, 33.5, 2.2);
crate(33, -33);
metalCrate(-20.6, 9.6, 2.4);
metalCrate(21.4, -3.6, 2.4);
block('barrier', 'hw_barrier_concrete', -1, -20.4, 5, 1.5, 1.2);
block('barrier', 'hw_barrier_concrete', 10.5, 20.6, 4.4, 1.5, 1.2);
block('barrier', 'hw_barrier_concrete', -19.5, 17.8, 6, 1.5, 1.2);
// On the crane deck.
block('barrier', 'hw_barrier_concrete', -5, -1.4, 1, 1.15, 3.6, 1, undefined, P.deckTop);

// Helmet marks on a few containers, and banners on the outer wall.
props.push(
  { model: 'hw_emblem', position: vec3(-27.86, 0.7, 7.5), scale: [1.2, 1.2, 1], turns: 1 },
  { model: 'hw_emblem', position: vec3(4, 0.7, 26.54), scale: [1.2, 1.2, 1], turns: 0 },
);
scenery('hw_banner', 26, 0.6, 39.8, 2);
scenery('hw_banner', -39.8, 0.6, -20, 1);

// Floodlight masts.
for (const [x, z, turns] of [[-39.2, -39.2, 0], [38.8, -27, 3], [-39.2, 38.8, 0], [38.8, 38.8 - 6, 3]] as const) {
  solid('pillar', [x - 0.4, x + 0.4], [0, 11], [z - 0.4, z + 0.4]);
  scenery('hw_floodlight', x, 0, z, turns);
}

// --- Dressing: signs, wall lamps, gates, pipes and the roof helipad. None can be reached. ---
scenery('hw_sign_a', -25.2, 2.8, -28.72, 0);
scenery('hw_sign_b', 25.72, 2.8, 7.4, 3);
scenery('hw_helipad', 33, 7.62, 15);
for (let i = 0; i < 5; i++) {
  const at = -32 + i * 16;
  scenery('hw_wall_lamp', at + 0.5, 3.2, -40, 0, [1, 1, 0.65]);
  scenery('hw_wall_lamp', at - 0.5, 3.2, 40, 2, [1, 1, 0.65]);
  scenery('hw_wall_lamp', -40, 3.2, at - 0.5, 1, [1, 1, 0.65]);
  scenery('hw_wall_lamp', 40, 3.2, at + 0.5, 3, [1, 1, 0.65]);
}
for (const x of [-20, 20]) scenery('hw_gate', x, 0, 39.93, 2);
scenery('hw_gate', -39.93, 0, 2, 1);
// Real lights are costly, so only enclosed spaces get them. Outdoor lamps use drawn light pools.
lamp(0, 3, 2, 18, 15);
lamp(-18.7, 5.4, -33, 34, 19);
lamp(32.5, 5.4, 15, 40, 21);

// --- Items, from the owner's items sheet. Strongest ones sit in the contested centre. ---
const items: ItemSpawn[] = (
  [
    ['health', -18.7, 0, -32.5], ['health', 32, 0, 15],
    ['shield', 7, 3.6, -38.2],
    ['speed', -22, 0, -6],
    ['jump', 0, 0, -1],
    ['damage', 0, 4, 5],
    ['golden', 0, 4, -7.5],
    ['frag', -12, 0, 3], ['impulse', -3, 0, -24], ['smoke', 26, 0, 0],
    // Ammo has to be found: packs round the yard and one in the middle.
    ['ammo', -27, 0, -18], ['ammo', 25, 0, -21], ['ammo', -25, 0, 27], ['ammo', 24, 0, 27], ['ammo', 0, 0, 7], ['ammo', 2, 0, -36],
  ] as [ItemKind, number, number, number][]
).map(([kind, x, y, z], i) => ({ id: `${kind}-${i}`, kind, position: vec3(x, y, z) }));

const stations: Station[] = (
  [['healing', -29, -3]] as [StationKind, number, number][]
).map(([kind, x, z]) => ({ id: `station-${kind}`, kind, position: vec3(x, 0, z) }));
for (const s of stations) {
  const x: Range = [s.position.x - 1.2, s.position.x + 1.2];
  const z: Range = [s.position.z - 1.2, s.position.z + 1.2];
  // A low step players walk up onto.
  solid('platform', x, [0, 0.3], z);
  model(`hw_station_${s.kind}`, x, [0, 0.35], z);
}

const destructibles: Destructible[] = [
  ...([[-13.5, -7.5], [11, -17], [20, 20]] as const).map(
    ([x, z], i): Destructible => ({ id: `crate-${i}`, kind: 'crate', position: vec3(x, 0, z), size: 1.7, height: 1.6 }),
  ),
  ...([[-29, -27], [12.5, 28]] as const).map(
    ([x, z], i): Destructible => ({ id: `barrel-${i}`, kind: 'barrel', position: vec3(x, 0, z), size: 1.2, height: 1.7 }),
  ),
  // Locked crates, one for each family of tools.
  ...([['smash', -18, -19], ['chop', 19, -18], ['dig', -25, 9], ['pry', 16, 22]] as const).map(
    ([lock, x, z]): Destructible => ({ id: `chest-${lock}`, kind: 'chest', lock, position: vec3(x, 0, z), size: 1.7, height: 1.5 }),
  ),
];

const ziplines: ZipLine[] = [
  { id: 'south', a: vec3(7, 4, 5.5), b: vec3(10.5, 3.6, 38), posts: [vec3(8.7, 4, 5.5), vec3(12.3, 3.6, 38.6)] },
  { id: 'west', a: vec3(-7, 4, -8), b: vec3(-30.2, 6.4, 6.5), posts: [vec3(-5.6, 4, -9.2), vec3(-31.8, 6.4, 5.4)] },
  { id: 'roof', a: vec3(6.6, 4, 2.2), b: vec3(29, 7.6, 7.4), posts: [vec3(5.2, 4, 1.9), vec3(30.4, 7.6, 7.7)] },
];
for (const line of ziplines) for (const p of line.posts) zipPost(p.x, p.y, p.z);

const ladders: Ladder[] = [
  ladder('north-roof', -9.5, -37, 7.6, 1, 0),
  ladder('east-roof', 37, 26, 8.04, 0, 1),
  ladder('south-container', 6, 22.5, 3.2, 0, -1),
  ladder('north-container', 22.5, -27.8, 3.2, 0, 1),
  ladder('west-container', -23.5, 29.8, 3.2, 0, -1),
];

export const SCRAPYARD: MapDefinition = {
  id: 'scrapyard',
  name: 'Scrapyard',
  marks: [{ text: "A", x: -18.7, z: -19.5 }, { text: "B", x: 19, z: 15 }, { text: "HW-WS3R-D7GQ", x: -14, z: -10, size: 0.9 }, { text: "HW-348K-PZVY", x: 10, z: 8, size: 0.9 }, { text: "HW-6WB5-Y97B", x: -30, z: 16, size: 0.9 }, { text: "HW-5LTA-7Q9Y", x: 22, z: -30, size: 0.9 }, { text: "HW-RF5Y-L7ZX", x: 6, z: 34, size: 0.9 }],
  stripes: [[-22.2, -28.9, 7, 0.9], [25, 11.5, 0.9, 7]],
  solids,
  props,
  lights,
  // Nothing drivable: the forklift is parked scenery.
  vehicles: [],
  jumpPads,
  modeSpots: { hill: [0, 24], bases: [[-32, 4], [32, -4]] },
  spawns: (
    [
      [-35, -34], [-34.5, 0], [-33.5, 27], [-16, 36], [3, 31], [19, 31],
      [34.5, 36.5], [34, -24], [33, -37], [8.5, -23], [-23, -27], [-18.7, -35],
    ] as [number, number][]
  ).map(([x, z]) => spawnAt(x, z)),
  nav: nav.map((n) => ({ id: n.id, position: vec3(n.position[0], n.position[1], n.position[2]), links: n.links })),
  objectives: markers([['crane-deck', 4, 4, -1], ['north-warehouse', -18.7, 0, -33], ['east-warehouse', 32, 0, 15]]),
  items,
  stations,
  destructibles,
  ziplines,
  ladders,
};
