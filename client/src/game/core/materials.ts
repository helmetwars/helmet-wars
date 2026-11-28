import { MATERIALS } from '@helmet-wars/shared';
import * as THREE from 'three';

const cache = new Map<string, THREE.MeshStandardMaterial>();

/**
 * Returns the one shared Three.js instance of a library material.
 * `tint` recolours it (used for container colour variations) and is cached per colour.
 */
export function libraryMaterial(name: string, tint?: string): THREE.MeshStandardMaterial {
  const key = tint ? `${name}:${tint}` : name;
  let material = cache.get(key);
  if (!material) {
    const def = MATERIALS[name];
    if (!def) throw new Error(`Unknown library material "${name}"`);
    const color = tint ?? def.color;
    material = new THREE.MeshStandardMaterial({
      name: key,
      color,
      roughness: def.roughness,
      metalness: def.metalness * 0.75,
      envMapIntensity: def.family === 'glass' || def.family === 'visor' ? 1.6 : 1,
      transparent: def.opacity !== undefined,
      opacity: def.opacity ?? 1,
      emissive: def.emissive ? color : '#000000',
      emissiveIntensity: def.emissive ?? 0,
    });
    cache.set(key, material);
  }
  return material;
}
