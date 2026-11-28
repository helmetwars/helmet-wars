import library from './materials.json';

/** Shared material library. Blender (tools/blender) and Three.js both read materials.json. */
export interface MaterialDefinition {
  family: string;
  color: string;
  roughness: number;
  metalness: number;
  opacity?: number;
  /** Emissive intensity; the base colour is also the emitted colour. */
  emissive?: number;
}

export const PALETTE = library.palette;
export const MATERIALS: Record<string, MaterialDefinition> = library.materials;
export const CONTAINER_TINTS: readonly string[] = library.containerTints;
