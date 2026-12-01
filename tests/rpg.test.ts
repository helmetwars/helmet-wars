import { describe, expect, it } from 'vitest';
import { TICK_DT, WEAPONS, blastEffect, fireProjectile, stepGrenades, vec3, type Blast, type GrenadeField, type Solid } from '../shared';

const floor: Solid = { kind: 'ground', min: vec3(-100, -1, -100), max: vec3(100, 0, 100) };
const wall: Solid = { kind: 'wall', min: vec3(10, 0, -20), max: vec3(11, 6, 20) };
const field = (): GrenadeField => ({ grenades: [], smokes: [], thrown: 0 });

/** Steps for `seconds`, returning every blast in the order it went off. */
function fly(f: GrenadeField, solids: Solid[], seconds: number, targets = [] as Parameters<typeof stepGrenades>[3]) {
  const blasts: Blast[] = [];
  for (let i = 0; i < seconds * 60; i++) blasts.push(...stepGrenades(f, solids, TICK_DT, targets));
  return blasts;
}

describe('RPG weapons', () => {
  it('are launchers in their own category and never hitscan', () => {
    for (const id of ['rocket', 'cluster'] as const) {
      expect(WEAPONS[id].category).toBe('rpg');
      expect(WEAPONS[id].pellets).toBe(0);
    }
  });

  it('a rocket flies straight and goes off on a wall it hits', () => {
    const f = field();
    fireProjectile(f, 'rocket', 'a', vec3(0, 1.5, 0), vec3(1, 0, 0));
    const blasts = fly(f, [floor, wall], 1);
    expect(blasts).toHaveLength(1);
    expect(blasts[0]!.kind).toBe('rocket');
    // It went off at the wall, not on its 6 s fuse.
    expect(blasts[0]!.position.x).toBeGreaterThan(9);
    expect(blasts[0]!.position.x).toBeLessThan(11.2);
    expect(f.grenades).toHaveLength(0);
  });

  it('a rocket goes off on a person it touches, but never on its owner', () => {
    const f = field();
    fireProjectile(f, 'rocket', 'a', vec3(0, 1.5, 0), vec3(0, 0, -1));
    // Its own owner standing in the way does not stop it.
    const own = fly(f, [floor], 0.05, [{ id: 'a', position: vec3(0, 1.5, -1) }]);
    expect(own).toHaveLength(0);
    const blasts = fly(f, [floor], 1, [{ id: 'b', position: vec3(0, 1.5, -8) }]);
    expect(blasts).toHaveLength(1);
    expect(blasts[0]!.position.z).toBeLessThan(-7);
    expect(blasts[0]!.position.z).toBeGreaterThan(-9);
  });

  it('a cluster splits into bomblets in the air and does not explode itself', () => {
    const f = field();
    fireProjectile(f, 'cluster', 'a', vec3(0, 3, 0), vec3(0, 0, -1));
    const blasts = fly(f, [floor], 0.95);
    expect(blasts).toHaveLength(0);
    const bomblets = f.grenades.filter((g) => g.kind === 'bomblet');
    expect(bomblets).toHaveLength(6);
    expect(f.grenades.some((g) => g.kind === 'cluster')).toBe(false);
    // Bomblets go off when they land (or on their fuse), and each is a small blast.
    const later = fly(f, [floor], 4);
    expect(later.filter((b) => b.kind === 'bomblet')).toHaveLength(6);
  });

  it('a rocket blast hurts people close to it and less further away', () => {
    const blast: Blast = { kind: 'rocket', owner: 'a', position: vec3(0, 0, 0) };
    const near = blastEffect([], blast, vec3(0, 0, 0.5)).damage;
    const far = blastEffect([], blast, vec3(0, 0, 3)).damage;
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
    expect(blastEffect([], blast, vec3(0, 0, 9)).damage).toBe(0);
  });
});
