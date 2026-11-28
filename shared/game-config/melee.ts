import type { ToolId } from './cosmetics';
import type { ItemKind } from './items';
/**
 * The quick swing on key V. Every tool, bought or not, hits exactly the same: tools differ only
 * in looks, so nothing sold affects combat.
 */
export const MELEE = {
  damage: 35,
  /** In Tool brawl, where tools are all anyone has. */
  brawlDamage: 55,
  /** Metres from your eyes. */
  range: 2.4,
  /** How far off straight ahead still connects: the cosine of that angle. */
  cone: 0.7,
  cooldown: 0.7,
  /** The gun cannot fire for this long after a swing. */
  recover: 0.4,
} as const;

/**
 * Locked crates open to one kind of work. Every kind has a free tool for it, and every bought tool
 * is only a repaint or a shape in the same family, so paying never opens anything extra.
 */
export type CrateLock = 'pry' | 'smash' | 'chop' | 'dig';

export const LOCKS: Record<CrateLock, { name: string; tools: readonly ToolId[]; needs: string; loot: readonly [ItemKind, ItemKind]; color: string }> = {
  pry: { name: 'Supply crate', tools: ['crowbar'], needs: 'a Crowbar', loot: ['ammo', 'shield'], color: '#3d8bff' },
  smash: { name: 'Strongbox', tools: ['wrench', 'hammer', 'bat'], needs: 'a Wrench, Hammer or Bat', loot: ['armor', 'health'], color: '#ff5a3c' },
  chop: { name: 'Timber chest', tools: ['axe', 'katana'], needs: 'an Axe or Katana', loot: ['speed', 'jump'], color: '#47d16c' },
  dig: { name: 'Ore box', tools: ['pickaxe', 'shovel'], needs: 'a Pickaxe or Shovel', loot: ['damage', 'frag'], color: '#c27bff' },
};
