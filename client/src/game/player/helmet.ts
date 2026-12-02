import { buildLauncher } from '../weapons/launcher';
import { HELMETS, MATERIALS, cosmetic, type HelmetId, type WeaponId } from '@helmet-wars/shared';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { libraryMaterial } from '../core/materials';

/** Brightness of each tintable material relative to the chosen paint. */
const TINTABLE: Record<string, number> = { HW_PaintTint: 1, HW_PaintTintDark: 0.5 };

/** Preview or equipped repaint: library material name to colour. */
export type Paint = Record<string, string>;

const lacquered = new Map<THREE.MeshStandardMaterial, THREE.MeshPhysicalMaterial>();

/** A clear coat over the paint, for highlights that show how round a shape is. */
function lacquer(base: THREE.MeshStandardMaterial): THREE.MeshPhysicalMaterial {
  let coat = lacquered.get(base);
  if (!coat) {
    coat = new THREE.MeshPhysicalMaterial({
      name: base.name, color: base.color, emissive: base.emissive, emissiveIntensity: base.emissiveIntensity,
      roughness: 0.34, metalness: base.metalness * 0.6, clearcoat: 0.8, clearcoatRoughness: 0.18,
    });
    lacquered.set(base, coat);
  }
  return coat;
}

const shadedCopies = new Map<THREE.Material, THREE.Material>();

/** The same material, multiplied by the soft shading baked into a model's vertices. */
function withShading<T extends THREE.MeshStandardMaterial>(base: T): T {
  let copy = shadedCopies.get(base) as T | undefined;
  if (!copy) {
    copy = base.clone() as T;
    copy.name = base.name;
    copy.vertexColors = true;
    shadedCopies.set(base, copy);
  }
  return copy;
}

/** Repainting an eye also repaints the deeper halo around it. */
function matched(paint: Paint): Paint {
  const out = { ...paint };
  for (const eye of ['HW_EyeAmber', 'HW_EyeCyan', 'HW_EyePurple']) {
    const colour = paint[eye];
    if (colour) out[`${eye}Deep`] ??= `#${new THREE.Color(colour).multiplyScalar(0.45).getHexString()}`;
  }
  return out;
}

export async function loadModel(name: string, tint?: string, paint?: Paint): Promise<THREE.Group> {
  const glossy = !name.startsWith('hw_grenade_');
  const coat = paint && matched(paint);
  const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/helmets/${name}.glb`);
  gltf.scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const material = (node.material as THREE.Material).name;
    if (!MATERIALS[material]) return;
    const shade = TINTABLE[material];
    const repaint = coat?.[material] ?? (shade && coat?.HW_PaintTint);
    const wanted = repaint || (shade ? tint : undefined);
    const colour = wanted && shade ? `#${new THREE.Color(wanted).multiplyScalar(shade).getHexString()}` : wanted;
    const base = libraryMaterial(material, colour);
    // Helmets and weapons are lacquered, unlike the weathered yard.
    const finish = glossy && MATERIALS[material]!.family === 'painted-metal' ? lacquer(base) : base;
    node.material = node.geometry.getAttribute('color') ? withShading(finish) : finish;
  });
  return gltf.scene;
}

/** A helmet character, origin at its middle and face toward +Z. Cosmetic only. */
export const loadHelmet = (id: HelmetId, paint?: Paint) => loadModel(`hw_char_${id}`, undefined, paint);

export const WEAPON_MODELS: Record<WeaponId, string> = {
  ripper: 'hw_blaster', zipper: 'hw_zipper', boomstick: 'hw_boomstick', sidekick: 'hw_sidekick', deadeye: 'hw_cannon', vanguard: 'hw_sidekick', longshot: 'hw_longshot', tagger: 'hw_tagger', stinger: 'hw_stinger', hauler: 'hw_hauler', eagle: 'hw_eagle', whisper: 'hw_whisper', thumper: 'hw_thumper', buzzsaw: 'hw_buzzsaw', cannon: 'hw_cannon',
  // Placeholder RPG models: reuse the Longshot and Thumper until the RPG models exist.
  rocket: 'hw_longshot', cluster: 'hw_thumper',
};

export interface Kit {
  helmet: THREE.Group;
  /** Each weapon with its gloved hands, muzzle toward +Z, painted for the helmet or wrap. */
  guns: Record<WeaponId, THREE.Group>;
  /** The melee tool in its glove, held upright. */
  tool: THREE.Group;
}

const kits = new Map<string, Promise<Kit>>();

/** Where each RPG's muzzle sits in the viewmodel (matches SHAPES in viewmodel.ts). */
const LAUNCHER_MUZZLE: Record<'rocket' | 'cluster', number> = { rocket: 1.1, cluster: 0.65 };

/** Helmet and weapons with the equipped paint, loaded once each. Clone before adding to a scene. */
export function loadKit(id: HelmetId, skin = '', wrap = '', weaponSkins: Partial<Record<WeaponId, string>> = {}, tool = ''): Promise<Kit> {
  const key = `${id}|${skin}|${wrap}|${JSON.stringify(weaponSkins)}|${tool}`;
  let kit = kits.get(key);
  if (!kit) {
    const worn = cosmetic(skin);
    const weapons = Object.keys(WEAPON_MODELS) as WeaponId[];
    const melee = cosmetic(tool) ?? cosmetic('tool:wrench')!;
    kit = Promise.all([
      loadHelmet(id, worn?.helmet === id ? worn.paint : undefined),
      loadModel(`hw_tool_${melee.tool ?? 'wrench'}`, HELMETS[id].color, melee.paint),
      // A gun's own skin wins over the wrap.
      ...weapons.map((weapon) => (weapon === 'rocket' || weapon === 'cluster' ? Promise.resolve(buildLauncher(weapon, LAUNCHER_MUZZLE[weapon])) : loadModel(WEAPON_MODELS[weapon], HELMETS[id].color, cosmetic(weaponSkins[weapon] ?? '')?.paint ?? cosmetic(wrap)?.paint))),
    ]).then(([helmet, held, ...guns]) => ({
      helmet: helmet!,
      tool: held!,
      guns: Object.fromEntries(weapons.map((weapon, i) => [weapon, guns[i]!])) as Record<WeaponId, THREE.Group>,
    }));
    // A failed load may be tried again.
    kit.catch(() => kits.delete(key));
    kits.set(key, kit);
  }
  return kit;
}
