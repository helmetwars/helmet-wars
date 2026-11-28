import { describe, expect, it } from 'vitest';
import {
  COSMETICS, ITEM_RULES, LOCKS, MELEE, SCRAPYARD, createPracticeState, destructibleSolids, fireShot, stepItemWorld, swingMelee, vec3,
  type CrateLock, type ToolId,
} from '../shared';

const locks = Object.keys(LOCKS) as CrateLock[];

/** Standing just south of a chest, looking at it. */
function facing(lock: CrateLock) {
  const state = createPracticeState(SCRAPYARD);
  const chest = state.destructibles.find((d) => d.spec.lock === lock)!;
  const { x, z } = chest.spec.position;
  const feet = vec3(x, 0, z + 2);
  const eye = vec3(x, 1.2, z + 2);
  const dir = vec3(0, -0.2, -0.98);
  // Nothing else in the way.
  const solids: typeof SCRAPYARD.solids = [];
  const swing = (tool: ToolId) => {
    state.meleeCooldown = 0;
    return swingMelee(state, solids, eye, dir, feet, () => 0, [], tool)!;
  };
  return { state, chest, swing, shoot: () => fireShot(state, solids, eye, dir, feet, () => 0.5) };
}

describe('locked crates', () => {
  it('puts one of each on the map', () => {
    expect(SCRAPYARD.destructibles.filter((d) => d.kind === 'chest').map((d) => d.lock).sort()).toEqual([...locks].sort());
  });

  it('gives every lock a free tool, and every tool exactly one lock', () => {
    for (const lock of locks) expect(COSMETICS.some((c) => c.type === 'tool' && c.free && LOCKS[lock].tools.includes(c.tool!))).toBe(true);
    for (const item of COSMETICS) if (item.type === 'tool') expect(locks.filter((l) => LOCKS[l].tools.includes(item.tool!))).toHaveLength(1);
  });

  it.each(locks)('opens the %s crate only with its tool, and drops its loot', (lock) => {
    const { state, chest, swing } = facing(lock);
    const wrong = LOCKS[locks.find((l) => l !== lock)!].tools[0]!;
    expect(swing(wrong).events).toEqual([{ type: 'locked', id: chest.spec.id, lock }]);
    expect(chest.health).toBe(ITEM_RULES.chestHealth);
    const before = state.pickups.length;
    const swings = Math.ceil(ITEM_RULES.chestHealth / MELEE.damage);
    const events = Array.from({ length: swings }, () => swing(LOCKS[lock].tools[0]!).events).flat();
    expect(events).toContainEqual({ type: 'broken', id: chest.spec.id, position: chest.spec.position });
    expect(state.pickups.slice(before).map((p) => p.kind)).toEqual([...LOCKS[lock].loot]);
    expect(destructibleSolids(state).length).toBe(SCRAPYARD.destructibles.length - 1);
    // It comes back later.
    stepItemWorld(state, [], ITEM_RULES.chestRespawn + 0.1);
    expect(chest.cooldown).toBeLessThanOrEqual(0);
    expect(chest.health).toBe(ITEM_RULES.chestHealth);
  });

  it('cannot be shot open', () => {
    const { chest, shoot } = facing('pry');
    for (let i = 0; i < 20; i++) expect(shoot().targetDamage).toBe(0);
    expect(chest.health).toBe(ITEM_RULES.chestHealth);
  });
});
