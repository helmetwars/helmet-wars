import type { WeaponId } from '@helmet-wars/shared';
import * as THREE from 'three';

/**
 * Guns are baked as one model, but every piece in them is still a separate island of triangles.
 * The islands inside a part's box (Blender coordinates: x right, -y toward the muzzle, z up) are
 * lifted out so that part can move on its own.
 */
export interface PartSpec {
  kind: 'magazine' | 'pump' | 'bolt' | 'slide' | 'cylinder' | 'barrels';
  /** The middle of an island must be inside these ranges. */
  x?: [number, number];
  y: [number, number];
  z: [number, number];
  /** Longer islands belong to the body. */
  length?: number;
}

const magazine = (from: number, to: number, below: number): PartSpec => ({ kind: 'magazine', y: [from, to], z: [-0.5, below] });

export const PARTS: Record<WeaponId, PartSpec[]> = {
  ripper: [magazine(-0.3, -0.04, -0.09)],
  zipper: [magazine(-0.32, -0.04, -0.09)],
  boomstick: [{ kind: 'pump', y: [-0.52, -0.27], z: [-0.26, 0], length: 0.36 }],
  longshot: [magazine(-0.22, 0, -0.075), { kind: 'bolt', x: [0.07, 0.16], y: [-0.19, -0.05], z: [-0.01, 0.08] }],
  sidekick: [
    { kind: 'magazine', x: [-0.02, 0.02], y: [0.1, 0.23], z: [-0.35, -0.255] },
    { kind: 'slide', x: [-0.04, 0.04], y: [-0.32, 0.21], z: [0.025, 0.14] },
  ],
  tagger: [magazine(0.17, 0.37, -0.075)],
  stinger: [magazine(-0.3, -0.04, -0.09)],
  hauler: [magazine(-0.2, -0.02, -0.1)],
  eagle: [magazine(-0.22, -0.03, -0.08)],
  whisper: [magazine(-0.2, -0.05, -0.09)],
  thumper: [magazine(-0.22, -0.04, -0.1)],
  buzzsaw: [
    { kind: 'barrels', x: [-0.1, 0.1], y: [-0.9, -0.3], z: [-0.1, 0.1], length: 0.6 },
    { kind: 'magazine', x: [-0.25, -0.06], y: [-0.18, 0.08], z: [-0.25, -0.02] },
  ],
  // Placeholder RPG parts: none, until the RPG models exist.
  rocket: [],
  cluster: [],
  deadeye: [{ kind: 'cylinder', x: [-0.07, 0.07], y: [-0.08, 0.04], z: [-0.025, 0.115], length: 0.2 }],
  vanguard: [{ kind: 'magazine', x: [-0.02, 0.02], y: [0.1, 0.23], z: [-0.35, -0.255] }],
  cannon: [{ kind: 'cylinder', x: [-0.07, 0.07], y: [-0.08, 0.04], z: [-0.025, 0.115], length: 0.2 }],
};

export interface GunParts {
  model: THREE.Group;
  parts: { kind: PartSpec['kind']; group: THREE.Group }[];
}

/** Which island each triangle belongs to, joining triangles that share a corner. */
function islands(geometry: THREE.BufferGeometry, index: ArrayLike<number>): number[][] {
  const position = geometry.getAttribute('position');
  const parent: number[] = [];
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  const corners = new Map<string, number>();
  const corner = (vertex: number) => {
    const key = `${position.getX(vertex).toFixed(4)},${position.getY(vertex).toFixed(4)},${position.getZ(vertex).toFixed(4)}`;
    let id = corners.get(key);
    if (id === undefined) corners.set(key, (id = parent.push(parent.length) - 1));
    return id;
  };
  const first: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [corner(index[t]!), corner(index[t + 1]!), corner(index[t + 2]!)];
    parent[find(b)] = find(a);
    parent[find(c)] = find(a);
    first.push(a);
  }
  const grouped = new Map<number, number[]>();
  first.forEach((a, t) => {
    const root = find(a);
    let list = grouped.get(root);
    if (!list) grouped.set(root, (list = []));
    list.push(index[t * 3]!, index[t * 3 + 1]!, index[t * 3 + 2]!);
  });
  return [...grouped.values()];
}

const cache = new WeakMap<THREE.Object3D, GunParts>();

/** A copy of the gun with its moving parts in groups of their own. */
export function splitGun(gun: THREE.Object3D, weapon: WeaponId): GunParts {
  let made = cache.get(gun);
  if (!made) cache.set(gun, (made = build(gun, PARTS[weapon])));
  const model = made.model.clone();
  return { model, parts: made.parts.map(({ kind }, i) => ({ kind, group: model.children[i + 1] as THREE.Group })) };
}

function build(gun: THREE.Object3D, specs: PartSpec[]): GunParts {
  const model = new THREE.Group();
  const groups = [new THREE.Group(), ...specs.map(() => new THREE.Group())];
  model.add(...groups);
  gun.updateMatrixWorld(true);
  const toGun = gun.matrixWorld.clone().invert();
  const point = new THREE.Vector3();
  gun.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const geometry = node.geometry as THREE.BufferGeometry;
    const matrix = toGun.clone().multiply(node.matrixWorld);
    const position = geometry.getAttribute('position');
    const index = geometry.index?.array ?? [...Array(position.count).keys()];
    const sorted: number[][] = groups.map(() => []);
    for (const island of islands(geometry, index)) {
      const box = new THREE.Box3();
      for (const vertex of island) box.expandByPoint(point.fromBufferAttribute(position, vertex).applyMatrix4(matrix));
      const centre = box.getCenter(new THREE.Vector3());
      // glTF has y up and the muzzle toward +z.
      const at = { x: centre.x, y: -centre.z, z: centre.y };
      const inside = (range: [number, number] | undefined, value: number) => !range || (value >= range[0] && value <= range[1]);
      const found = specs.findIndex((s) => inside(s.x, at.x) && inside(s.y, at.y) && inside(s.z, at.z) && box.max.z - box.min.z <= (s.length ?? 0.34));
      for (const vertex of island) sorted[found + 1]!.push(vertex);
    }
    sorted.forEach((triangles, i) => {
      if (!triangles.length) return;
      const piece = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(geometry.attributes)) piece.setAttribute(name, attribute);
      piece.setIndex(triangles);
      const mesh = new THREE.Mesh(piece, node.material);
      matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
      groups[i]!.add(mesh);
    });
  });
  return { model, parts: specs.map(({ kind }, i) => ({ kind, group: groups[i + 1]! })) };
}

const step = (from: number, to: number, value: number) => THREE.MathUtils.smoothstep(value, from, to);
/** Rises from 0 to 1 and back again. */
const pulse = (from: number, to: number, value: number) => (value <= from || value >= to ? 0 : Math.sin(((value - from) / (to - from)) * Math.PI));

/**
 * Poses the moving parts. `reload` runs from 0 to 1 (0 when not reloading), `shot` is seconds since
 * the last shot and `spin` the angle of anything that rotates.
 */
export function poseParts({ parts }: GunParts, reload: number, shot: number, spin: number): void {
  for (const { kind, group } of parts) {
    group.position.set(0, 0, 0);
    group.rotation.set(0, 0, 0);
    group.visible = true;
    if (kind === 'magazine') {
      // The empty one drops out, a fresh one comes up and is slapped home.
      const away = step(0.12, 0.34, reload) * (1 - step(0.52, 0.76, reload));
      group.position.set(-away * 0.1, -away * 0.42 + pulse(0.76, 0.86, reload) * 0.03, 0);
      group.rotation.z = -away * 0.5;
      group.visible = reload < 0.36 || reload > 0.5;
    } else if (kind === 'pump') {
      // Racked after every shot, and twice to finish a reload.
      const back = pulse(0.18, 0.55, shot) + pulse(0.56, 0.74, reload) + pulse(0.76, 0.94, reload) + 0.35 * (pulse(0.12, 0.26, reload) + pulse(0.28, 0.42, reload) + pulse(0.42, 0.54, reload));
      group.position.z = -back * 0.16;
    } else if (kind === 'bolt') {
      const open = pulse(0.25, 0.85, shot) + pulse(0.72, 0.98, reload);
      group.position.set(open * 0.03, open * 0.05, -open * 0.13);
    } else if (kind === 'slide') {
      // Kicks back on each shot, and stays back until the new magazine is in.
      const back = Math.max(pulse(0, 0.14, shot), step(0.04, 0.12, reload) * (1 - step(0.8, 0.86, reload)));
      group.position.z = -back * 0.1;
    } else if (kind === 'cylinder') {
      // Swings out to the left and spins while it is loaded. It turns about its own axis, 0.045 up.
      const out = step(0.1, 0.25, reload) * (1 - step(0.76, 0.88, reload));
      const angle = spin + reload * Math.PI * 8;
      group.rotation.z = angle;
      group.position.set(Math.sin(angle) * 0.045 - out * 0.15, 0.045 - Math.cos(angle) * 0.045 - out * 0.03, 0);
    } else {
      group.rotation.z = spin;
    }
  }
}
