import { vec3 } from '../../sim/math';
import type { Ladder, MapLight, MapMarker, PropPlacement, Solid, SolidKind, SpawnPoint, JumpPad } from '../../sim/world';

/**
 * The parts maps are built from. Each helper adds collision and the matching model together.
 * Nominal model sizes below must equal the sizes authored in tools/blender/scrapyard_assets.py.
 */
export type Range = [number, number];
export type Axis = 'x' | 'z';
export type Size = [number, number, number];

const SIZE = {
  hw_container_closed: [10, 3.2, 3.6],
  hw_container_open: [10, 3.2, 3.6],
  hw_crate_wood: [2.6, 2.4, 2.6],
  hw_crate_metal: [2.6, 2.4, 2.6],
  hw_barrier_concrete: [6, 1.5, 1.2],
  hw_barrel_hazard: [1.5, 1.8, 1.5],
  hw_drum: [1.2, 1.6, 1.2],
  hw_ibc_tote: [2.2, 2.3, 2.2],
  hw_ramp_metal: [8, 4, 6],
  hw_stairs: [9, 4, 3.6],
  hw_catwalk: [8, 3.6, 3.6],
  hw_railing: [4, 1.1, 0.24],
  hw_wall_industrial: [8, 5, 1],
  hw_fuel_tank: [13, 4.2, 4.8],
  hw_floodlight: [2.8, 11, 1.2],
  hw_shelf: [4, 3, 1.4],
  hw_cone: [0.8, 1.1, 0.8],
  hw_sign_a: [3, 3, 0.1],
  hw_sign_b: [3, 3, 0.1],
  hw_helipad: [5.6, 0.1, 5.6],
  hw_wall_lamp: [1.2, 0.5, 0.5],
  hw_gate: [8, 3, 0.15],
  hw_pipe_elbow: [3, 2.4, 1],
  hw_wall_pipes: [6, 0.7, 0.35],
  hw_wall_vent: [2.2, 1.6, 0.25],
  hw_warning_sign: [1.4, 1.3, 0.1],
  hw_cable_spool: [2, 1.8, 1.6],
  hw_workbench: [3, 1.3, 1.2],
  hw_bounce_pad: [2, 0.7, 2],
  hw_zip_post: [0.7, 3.2, 0.7],
  hw_station_healing: [2.4, 0.35, 2.4],
  hw_station_ammo: [2.4, 0.35, 2.4],
  hw_station_weapon: [2.4, 0.35, 2.4],
  hw_tire_stack: [2.2, 1.35, 2.2],
  hw_pallet_stack: [2.4, 1.9, 2.4],
  hw_forklift: [4.6, 3.1, 2.4],
  hw_jump_pad: [4, 0.18, 4],
  hw_banner: [3.2, 3.7, 0.14],
  // Desert, from tools/blender/desert_assets.py.
  hw_dune_rock: [4, 3.4, 4],
  hw_dune_temple: [4, 3.4, 4],
  hw_dune_deck: [4, 1, 4],
  hw_dune_adobe: [4, 3.6, 0.6],
  hw_dune_roof: [4, 0.4, 4],
  hw_dune_stairs: [9, 4, 3.6],
  hw_dune_ramp: [8, 4, 6],
  hw_dune_rail: [4, 1.1, 0.24],
  hw_dune_post: [1.2, 3.6, 1.2],
  hw_dune_wall: [8, 5, 1],
  hw_dune_boulder: [3, 1.5, 2.4],
  hw_dune_cactus: [1.2, 2.6, 1.2],
  hw_dune_jars: [1.6, 1.4, 1.6],
  hw_dune_obelisk: [1.6, 9, 1.6],
  hw_dune_palm: [7, 9.7, 7],
  hw_dune_brazier: [1, 1.54, 1],
} satisfies Record<string, Size>;

type Model = keyof typeof SIZE;

/** Paint colours used for containers and drums (see references). */
const PAINT = { orange: '#FF8A1E', yellow: '#FFB61C', red: '#E23B30', blue: '#1F66C9', teal: '#17A098' } as const;
type Paint = keyof typeof PAINT;


export const spawnAt = (x: number, z: number): SpawnPoint => ({ position: vec3(x, 0, z), yaw: Math.atan2(x, z) });
export const markers = (list: [string, number, number, number][]): MapMarker[] => list.map(([id, x, y, z]) => ({ id, position: vec3(x, y, z) }));
/** Ladders sit flat on a wall; each is climbed from the side it faces. */
export const ladder = (id: string, x: number, z: number, top: number, fx: number, fz: number): Ladder => ({ id, position: vec3(x, 0, z), top, facing: { x: fx, z: fz } });

/** A fresh, empty set of parts for one map. */
export function mapKit() {
  const solids: Solid[] = [];
  const props: PropPlacement[] = [];
  const jumpPads: JumpPad[] = [];

  function solid(kind: SolidKind, x: Range, y: Range, z: Range): Solid {
    const s: Solid = { kind, min: vec3(x[0], y[0], z[0]), max: vec3(x[1], y[1], z[1]) };
    solids.push(s);
    return s;
  }

  /** Quarter turns that point a model's +X axis along a world direction. */
  const TURNS = { '+x': 0, '-z': 1, '-x': 2, '+z': 3 } as const;

  /** Places a model scaled to fill a box. turns rotate it about Y. */
  function model(name: Model, x: Range, y: Range, z: Range, turns = 0, tint?: Paint): void {
    const [w, h, d] = SIZE[name];
    const alongX = x[1] - x[0];
    const alongZ = z[1] - z[0];
    const swapped = turns % 2 !== 0;
    props.push({
      model: name,
      position: vec3((x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2),
      scale: [(swapped ? alongZ : alongX) / w, (y[1] - y[0]) / h, (swapped ? alongX : alongZ) / d],
      turns,
      tint: tint && PAINT[tint],
    });
  }

  /** A solid object that fills its collision box. */
  function block(kind: SolidKind, name: Model, cx: number, cz: number, w: number, h: number, d: number, turns = 0, tint?: Paint, y = 0): void {
    const x: Range = [cx - w / 2, cx + w / 2];
    const z: Range = [cz - d / 2, cz + d / 2];
    solid(kind, x, [y, y + h], z);
    model(name, x, [y, y + h], z, turns, tint);
  }

  const CONTAINER_HEIGHT = 3.2;
  function container(cx: number, cz: number, length: number, width: number, axis: Axis, tint: Paint, level = 0): void {
    const [w, d] = axis === 'x' ? [length, width] : [width, length];
    block('container', 'hw_container_closed', cx, cz, w, CONTAINER_HEIGHT, d, axis === 'x' ? 0 : 1, tint, level * CONTAINER_HEIGHT);
  }

  const crate = (cx: number, cz: number, size = 2.6, y = 0) => block('crate', 'hw_crate_wood', cx, cz, size, size * 0.92, size, 0, undefined, y);
  const metalCrate = (cx: number, cz: number, size = 2.6) => block('crate', 'hw_crate_metal', cx, cz, size, size * 0.92, size);

  /** A walk-through container: two side walls and a roof, open at both ends. */
  function openContainer(cx: number, cz: number, length: number, width: number, axis: Axis, tint: Paint): void {
    const [w, d] = axis === 'x' ? [length, width] : [width, length];
    const x: Range = [cx - w / 2, cx + w / 2];
    const z: Range = [cz - d / 2, cz + d / 2];
    // Wall thickness as authored in Blender: 0.3 of the 3.6 m nominal width.
    const wall = (0.3 * width) / 3.6;
    if (axis === 'x') {
      solid('containerPanel', x, [0, CONTAINER_HEIGHT], [z[0], z[0] + wall]);
      solid('containerPanel', x, [0, CONTAINER_HEIGHT], [z[1] - wall, z[1]]);
    } else {
      solid('containerPanel', [x[0], x[0] + wall], [0, CONTAINER_HEIGHT], z);
      solid('containerPanel', [x[1] - wall, x[1]], [0, CONTAINER_HEIGHT], z);
    }
    solid('containerPanel', x, [CONTAINER_HEIGHT - 0.3, CONTAINER_HEIGHT], z);
    model('hw_container_open', x, [0, CONTAINER_HEIGHT], z, axis === 'x' ? 0 : 1, tint);
  }

  /** A walkable slope from the ground to `height`, rising toward `rise`. */
  function slope(name: 'hw_stairs' | 'hw_ramp_metal' | 'hw_dune_stairs' | 'hw_dune_ramp', x: Range, z: Range, height: number, rise: keyof typeof TURNS): void {
    const s = solid('ramp', x, [0, height], z);
    s.ramp = { axis: rise[1] as Axis, dir: rise[0] === '+' ? 1 : -1 };
    model(name, x, [0, height], z, TURNS[rise]);
    if (name === 'hw_stairs' || name === 'hw_dune_stairs') handrails(x, z, height, rise);
  }

  /** Collision for the two sloping handrails of a staircase, in short stepped pieces. */
  function handrails(x: Range, z: Range, height: number, rise: keyof typeof TURNS): void {
    const along = rise[1] as Axis;
    const [lo, hi] = along === 'x' ? x : z;
    const [left, right] = along === 'x' ? z : x;
    const pieces = 8;
    for (let i = 0; i < pieces; i++) {
      const run: Range = [lo + ((hi - lo) * i) / pieces, lo + ((hi - lo) * (i + 1)) / pieces];
      // Distance up the slope of the lower and higher end of this piece.
      const t = rise[0] === '+' ? [i, i + 1] : [pieces - i - 1, pieces - i];
      const y: Range = [(height * t[0]!) / pieces, (height * t[1]!) / pieces + 1.05];
      for (const edge of [[left, left + 0.22], [right - 0.22, right]] as Range[]) {
        const [rx, rz] = along === 'x' ? [run, edge] : [edge, run];
        solid('rail', rx, y, rz);
      }
    }
  }

  /** Railing: stops players but not shots. Runs along `axis` from a to b at the fixed other coordinate. */
  function rail(axis: Axis, a: number, b: number, at: number, y: number, name: 'hw_railing' | 'hw_dune_rail' = 'hw_railing'): void {
    const along: Range = [a, b];
    const across: Range = [at - 0.12, at + 0.12];
    const [x, z] = axis === 'x' ? [along, across] : [across, along];
    solid('rail', x, [y, y + 1.1], z);
    const count = Math.max(1, Math.round((b - a) / 4));
    const step = (b - a) / count;
    for (let i = 0; i < count; i++) {
      const part: Range = [a + i * step, a + (i + 1) * step];
      const [px, pz] = axis === 'x' ? [part, across] : [across, part];
      model(name, px, [y, y + 1.1], pz, axis === 'x' ? 0 : 1);
    }
  }

  /** A raised walkway against a wall: solid deck on legs. */
  function catwalk(x: Range, z: Range, top: number): void {
    solid('deck', x, [top - 0.4, top], z);
    const alongX = x[1] - x[0] >= z[1] - z[0];
    const [lo, hi] = alongX ? x : z;
    const count = Math.max(1, Math.round((hi - lo) / 8));
    const step = (hi - lo) / count;
    for (let i = 0; i < count; i++) {
      const part: Range = [lo + i * step, lo + (i + 1) * step];
      model('hw_catwalk', alongX ? part : x, [0, top], alongX ? z : part, alongX ? 0 : 1);
    }
    // Collision for every leg the models draw: two pairs per section.
    const inset = (step / 8) * 0.3;
    // Two sections that meet place legs that overlap. Those legs are joined into one block, so every
    // leg still stops a player and the result does not depend on which section comes first.
    type Leg = { x: Range; z: Range };
    const legs: Leg[] = [];
    for (let i = 0; i < count; i++) {
      for (const end of [lo + i * step + inset, lo + (i + 1) * step - inset]) {
        for (const side of alongX ? z : x) {
          const inner = side === (alongX ? z[0] : x[0]) ? side + 0.3 : side - 0.3;
          const [px, pz] = alongX ? [end, inner] : [inner, end];
          legs.push({ x: [px - 0.3, px + 0.3], z: [pz - 0.3, pz + 0.3] });
        }
      }
    }
    const touching = (a: Leg, b: Leg) => a.x[0] < b.x[1] && b.x[0] < a.x[1] && a.z[0] < b.z[1] && b.z[0] < a.z[1];
    for (let merged = true; merged; ) {
      merged = false;
      outer: for (let a = 0; a < legs.length; a++) {
        for (let b = a + 1; b < legs.length; b++) {
          if (!touching(legs[a]!, legs[b]!)) continue;
          const [p, q] = [legs[a]!, legs[b]!];
          legs[a] = { x: [Math.min(p.x[0], q.x[0]), Math.max(p.x[1], q.x[1])], z: [Math.min(p.z[0], q.z[0]), Math.max(p.z[1], q.z[1])] };
          legs.splice(b, 1);
          merged = true;
          break outer;
        }
      }
    }
    for (const leg of legs) solid('pillar', leg.x, [0, top - 0.4], leg.z);
  }

  function pad(cx: number, cz: number, lift: number): void {
    jumpPads.push({ min: vec3(cx - 2, 0, cz - 2), max: vec3(cx + 2, 0.18, cz + 2), lift });
    model('hw_jump_pad', [cx - 2, cx + 2], [0, 0.18], [cz - 2, cz + 2]);
  }


  /** A zipline post beside a landing spot: stops players, not shots. */
  function zipPost(x: number, y: number, z: number): void {
    solid('rail', [x - 0.25, x + 0.25], [y, y + 3.2], [z - 0.25, z + 0.25]);
    scenery('hw_zip_post', x, y, z);
  }

  /** Scenery outside the playable area or out of reach: no collision. */
  function scenery(name: Model, x: number, y: number, z: number, turns = 0, scale: Size = [1, 1, 1]): void {
    props.push({ model: name, position: vec3(x, y, z), scale, turns });
  }

  const lights: MapLight[] = [];
  const lamp = (x: number, y: number, z: number, intensity: number, range: number, color = '#ffbe6a') =>
    lights.push({ position: vec3(x, y, z), color, intensity, range });

  /**
   * One solid box dressed with as many copies of a model as it takes to keep their proportions:
   * long rock faces and roofs stay detailed instead of being stretched.
   */
  function tiled(kind: SolidKind, name: Model, x: Range, y: Range, z: Range): void {
    solid(kind, x, y, z);
    const [w, , d] = SIZE[name];
    const across = Math.max(1, Math.round((x[1] - x[0]) / w));
    const deep = Math.max(1, Math.round((z[1] - z[0]) / d));
    const stepX = (x[1] - x[0]) / across;
    const stepZ = (z[1] - z[0]) / deep;
    for (let i = 0; i < across; i++) {
      for (let k = 0; k < deep; k++) {
        const px: Range = [x[0] + i * stepX, x[0] + (i + 1) * stepX];
        const pz: Range = [z[0] + k * stepZ, z[0] + (k + 1) * stepZ];
        // Turned in a pattern, so the repeats are not obvious. Only whole squares can turn freely.
        const square = Math.abs(stepX - stepZ) < 0.5;
        model(name, px, y, pz, square ? (i + k * 3) % 4 : ((i + k) % 2) * 2);
      }
    }
  }

  return { tiled, solids, props, jumpPads, lights, lamp, solid, model, block, container, crate, metalCrate, openContainer, slope, rail, catwalk, pad, zipPost, scenery };
}
