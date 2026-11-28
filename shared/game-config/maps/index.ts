import type { MapDefinition } from '../../sim/world';
import { DUNES } from './dunes';
import { FROSTBITE } from './frostbite';
import { SCRAPYARD } from './scrapyard';

/** Every map that can be played. */
export const MAPS = { scrapyard: SCRAPYARD, dunes: DUNES, frostbite: FROSTBITE } satisfies Record<string, MapDefinition>;
export type MapId = keyof typeof MAPS;
/**
 * The maps players can choose. Frostbite is built and tested but switched off at the owner's
 * request (2026-11-28): add 'frostbite' here to release it.
 */
export const MAP_IDS: MapId[] = ['scrapyard', 'dunes'];
export const isMapId = (value: unknown): value is MapId => MAP_IDS.includes(value as MapId);
