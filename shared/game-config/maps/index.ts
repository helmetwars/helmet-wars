import type { MapDefinition } from '../../sim/world';
import type { ItemKind } from '../items';
import { DUNES } from './dunes';
import { FROSTBITE } from './frostbite';
import { RIDGELINE } from './ridgeline';
import { SCRAPYARD } from './scrapyard';

/**
 * What lies about on a map. Only ammo, at the owner's request (2026-11-28): no health, boosts,
 * Overlord pickup, grenades or healing station. The map files still place the others, so adding a
 * kind here brings it back.
 */
export const PICKUPS: readonly ItemKind[] = ['ammo'];

/** A map as it is played: with only the allowed pickups, and no healing stations. */
function released(map: MapDefinition): MapDefinition {
  const stations = map.stations.filter((s) => s.kind === 'ammo');
  // A removed station takes its low step and its model with it.
  const gone = map.stations.filter((s) => !stations.includes(s));
  const on = (x: number, z: number) => gone.some((s) => Math.abs(s.position.x - x) < 0.1 && Math.abs(s.position.z - z) < 0.1);
  return {
    ...map,
    items: map.items.filter((i) => PICKUPS.includes(i.kind)),
    stations,
    solids: map.solids.filter((s) => !(s.kind === 'platform' && on((s.min.x + s.max.x) / 2, (s.min.z + s.max.z) / 2))),
    props: map.props.filter((p) => !(p.model.startsWith('hw_station_') && on(p.position.x, p.position.z))),
  };
}

/** Every map that can be played. */
export const MAPS = { scrapyard: released(SCRAPYARD), dunes: released(DUNES), frostbite: released(FROSTBITE), ridgeline: released(RIDGELINE) } satisfies Record<string, MapDefinition>;
export type MapId = keyof typeof MAPS;
/**
 * The maps players can choose. Frostbite is built and tested but switched off at the owner's
 * request (2026-11-28): add 'frostbite' here to release it.
 */
export const MAP_IDS: MapId[] = ['scrapyard', 'dunes', 'ridgeline'];
export const isMapId = (value: unknown): value is MapId => MAP_IDS.includes(value as MapId);
