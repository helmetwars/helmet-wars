import { MATERIALS, type MapDefinition, type Solid, type SolidKind, type Ladder } from '@helmet-wars/shared';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { libraryMaterial } from '../core/materials';

/**
 * Visuals only. Collision always comes from the shared map data, so art can never change gameplay.
 */
/** Library materials that each placement recolours, with how bright each stays relative to the paint. */
const TINTABLE: Record<string, number> = { HW_PaintTint: 1, HW_PaintTintDark: 0.5 };

/** Collects geometry per material, then emits one mesh per material to keep draw calls low. */
class Batcher {
  private readonly parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  /** shade darkens the base of objects, a cheap stand-in for baked contact shadows. */
  constructor(private readonly shade: boolean) {}

  add(geometry: THREE.BufferGeometry, material: THREE.Material, matrix: THREE.Matrix4): void {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(copy.attributes)) if (name !== 'position' && name !== 'normal') copy.deleteAttribute(name);
    copy.applyMatrix4(matrix);
    if (this.shade) {
      const position = copy.attributes.position!;
      const colour = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        const lift = THREE.MathUtils.smoothstep(position.getY(i), 0, 1.8);
        // Slightly violet in the shade, matching the reference lighting.
        colour.set([0.8 + 0.2 * lift, 0.77 + 0.23 * lift, 0.82 + 0.18 * lift], i * 3);
      }
      copy.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    }
    let list = this.parts.get(material);
    if (!list) this.parts.set(material, (list = []));
    list.push(copy);
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [material, geometries] of this.parts) {
      const merged = mergeGeometries(geometries);
      if (!merged) throw new Error(`Could not merge geometry for ${material.name}`);
      geometries.forEach((g) => g.dispose());
      let used = material;
      if (this.shade && !(material as THREE.MeshStandardMaterial).emissiveIntensity) {
        used = material.clone();
        used.vertexColors = true;
      }
      const mesh = new THREE.Mesh(merged, used);
      mesh.castShadow = !material.transparent;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);

function boxMatrix(s: { min: THREE.Vector3Like; max: THREE.Vector3Like }): THREE.Matrix4 {
  return new THREE.Matrix4()
    .makeScale(s.max.x - s.min.x, s.max.y - s.min.y, s.max.z - s.min.z)
    .setPosition((s.min.x + s.max.x) / 2, (s.min.y + s.max.y) / 2, (s.min.z + s.max.z) / 2);
}

function wedge(s: Solid): THREE.BufferGeometry {
  const { min, max } = s;
  const { axis, dir } = s.ramp!;
  const height = (x: number, z: number) => {
    const t = axis === 'x' ? (x - min.x) / (max.x - min.x) : (z - min.z) / (max.z - min.z);
    return min.y + (max.y - min.y) * (dir === 1 ? t : 1 - t);
  };
  const geometry = new THREE.BoxGeometry(max.x - min.x, 1, max.z - min.z);
  geometry.translate((min.x + max.x) / 2, 0, (min.z + max.z) / 2);
  const position = geometry.attributes.position!;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, position.getY(i) > 0 ? height(position.getX(i), position.getZ(i)) : min.y);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const GREYBOX: Partial<Record<SolidKind, string>> = {
  ground: 'HW_Ground',
  wall: 'HW_PaintCharcoal',
  building: 'HW_PaintSteel',
  roof: 'HW_DarkMetal',
  deck: 'HW_DarkMetal',
  platform: 'HW_PaintSteel',
  ramp: 'HW_PaintSteel',
  container: 'HW_PaintOrange',
  containerPanel: 'HW_PaintOrange',
  crate: 'HW_Wood',
  barrier: 'HW_Concrete',
  barrel: 'HW_PaintTeal',
  cover: 'HW_Concrete',
  pillar: 'HW_PaintYellow',
  rail: 'HW_PaintYellow',
};


function addGreybox(batch: Batcher, s: Solid): void {
  const name = GREYBOX[s.kind];
  if (!name) return;
  const material = libraryMaterial(name);
  if (s.ramp) batch.add(wedge(s), material, new THREE.Matrix4());
  else batch.add(unitBox, material, boxMatrix(s));
}

type Model = { geometry: THREE.BufferGeometry; material: string; matrix: THREE.Matrix4 }[];

async function loadModel(loader: GLTFLoader, file: string): Promise<Model> {
  const folder = file.startsWith('hw_dune_') ? 'dunes' : 'scrapyard';
  const url = `${import.meta.env.BASE_URL}assets/maps/${folder}/${file}.glb`;
  // One retry covers a dropped request or a file caught mid-write.
  const gltf = await loader.loadAsync(url).catch(async () => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return loader.loadAsync(url);
  });
  gltf.scene.updateMatrixWorld(true);
  const model: Model = [];
  gltf.scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const name = (node.material as THREE.Material).name;
    if (!MATERIALS[name]) throw new Error(`${file}: material "${name}" is not in the shared library`);
    model.push({ geometry: node.geometry as THREE.BufferGeometry, material: name, matrix: node.matrixWorld.clone() });
  });
  return model;
}

function place(batch: Batcher, model: Model, transform: THREE.Matrix4, tint?: string): void {
  for (const piece of model) {
    const shade = TINTABLE[piece.material];
    const paint = tint && shade ? `#${new THREE.Color(tint).multiplyScalar(shade).getHexString()}` : undefined;
    const material = libraryMaterial(piece.material, paint);
    batch.add(piece.geometry, material, transform.clone().multiply(piece.matrix));
  }
}

export interface SceneArt {
  art: THREE.Group;
  greybox: THREE.Group;
  /** Models that failed to load; if any, the game shows the greybox instead. */
  missing: string[];
}

/** One model as its own object, for things that move. */
export async function loadProp(name: string): Promise<THREE.Group> {
  const batch = new Batcher(false);
  place(batch, await loadModel(new GLTFLoader(), name), new THREE.Matrix4());
  return batch.build();
}

/** Two square rails and their rungs, standing a little out from the wall, with hand holds above the top. */
function addLadder(batch: Batcher, ladder: Ladder): void {
  const { position: p, top, facing } = ladder;
  const across = { x: facing.z, z: -facing.x };
  const paint = libraryMaterial('HW_PaintYellow');
  const dark = libraryMaterial('HW_DarkMetal');
  const piece = (side: number, out: number, y: number, wide: number, tall: number, deep: number, material: THREE.Material) => {
    const x = p.x + across.x * side + facing.x * out;
    const z = p.z + across.z * side + facing.z * out;
    // Sizes are given across the ladder, then out from the wall.
    const size = new THREE.Vector3(facing.x ? deep : wide, tall, facing.x ? wide : deep);
    batch.add(unitBox, material, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), size));
  };
  const height = top - p.y;
  for (const side of [-0.42, 0.42]) {
    piece(side, 0.16, p.y + (height + 0.9) / 2, 0.1, height + 0.9, 0.1, paint);
    // Brackets back to the wall.
    for (let y = 0.5; y < height; y += 1.6) piece(side, 0.08, p.y + y, 0.08, 0.08, 0.16, dark);
  }
  for (let y = 0.35; y <= height; y += 0.38) piece(0, 0.16, p.y + y, 0.84, 0.07, 0.07, dark);
}

/** A layer of snow on everything flat enough to hold it. Looks only. */
function addSnowCaps(batch: Batcher, map: MapDefinition): void {
  const snow = libraryMaterial('HW_PaintOffWhite', '#e6eefa');
  for (const s of map.solids) {
    if (!['container', 'containerPanel', 'crate', 'barrier', 'cover', 'wall'].includes(s.kind) || s.ramp) continue;
    // Only the highest surface: nothing resting on top of this one.
    const covered = map.solids.some((o) => o !== s && Math.abs(o.min.y - s.max.y) < 0.05 && o.min.x < s.max.x && o.max.x > s.min.x && o.min.z < s.max.z && o.max.z > s.min.z);
    if (covered || (s.kind === 'containerPanel' && s.max.y - s.min.y > 0.5)) continue;
    batch.add(unitBox, snow, boxMatrix({
      min: { x: s.min.x - 0.04, y: s.max.y - 0.02, z: s.min.z - 0.04 },
      max: { x: s.max.x + 0.04, y: s.max.y + 0.09, z: s.max.z + 0.04 },
    }));
  }
}

export async function buildScrapyardScene(map: MapDefinition): Promise<SceneArt> {
  const loader = new GLTFLoader();
  const models = new Map<string, Model>();
  const missing: string[] = [];
  await Promise.all(
    [...new Set(map.props.map((p) => p.model))].map(async (name) => {
      try {
        models.set(name, await loadModel(loader, name));
      } catch (error) {
        console.warn(`Could not load ${name}:`, error);
        missing.push(name);
      }
    }),
  );

  const grey = new Batcher(false);
  for (const s of map.solids) addGreybox(grey, s);
  for (const p of map.jumpPads) grey.add(unitBox, libraryMaterial('HW_EnergyCyan'), boxMatrix(p));

  const art = new Batcher(true);
  const up = new THREE.Vector3(0, 1, 0);
  for (const prop of map.props) {
    const model = models.get(prop.model);
    if (!model) continue;
    const transform = new THREE.Matrix4().compose(
      new THREE.Vector3().copy(prop.position),
      new THREE.Quaternion().setFromAxisAngle(up, (prop.turns * Math.PI) / 2),
      new THREE.Vector3(...prop.scale),
    );
    place(art, model, transform, prop.tint);
  }

  if (map.theme === 'snow') addSnowCaps(art, map);

  for (const ladder of map.ladders) {
    addLadder(art, ladder);
    addLadder(grey, ladder);
  }

  return { art: art.build(), greybox: grey.build(), missing };
}
