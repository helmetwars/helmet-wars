import { describe, expect, it } from 'vitest';
import {
  GRENADES,
  TICK_DT,
  blastEffect,
  stepGrenades,
  throwGrenade,
  vec3,
  type GrenadeField,
  type GrenadeKind,
  type Solid,
} from '../shared';

const floor: Solid = { kind: 'ground', min: vec3(-100, -1, -100), max: vec3(100, 0, 100) };
const field = (): GrenadeField => ({ grenades: [], smokes: [], thrown: 0 });
function fly(f: GrenadeField, solids: Solid[], seconds = 3) {
  const blasts = [];
  for (let i = 0; i < seconds * 60; i++) blasts.push(...stepGrenades(f, solids, TICK_DT));
  return blasts;
}

describe('grenades', () => {
  it('arcs, bounces on the ground and goes off on its fuse', () => {
    const f = field();
    const g = throwGrenade(f, 'frag', 'a', vec3(0, 1.35, 0), vec3(0, 0, -1));
    for (let i = 0; i < 90; i++) {
      stepGrenades(f, [floor], TICK_DT);
      expect(g.position.y).toBeGreaterThan(0);
    }
    const [blast] = fly(f, [floor]);
    expect(blast!.position.z).toBeLessThan(-10);
    expect(f.grenades).toHaveLength(0);
  });

  it('does not pass through a wall', () => {
    const wall: Solid = { kind: 'wall', min: vec3(-10, 0, -6), max: vec3(10, 12, -5) };
    const f = field();
    throwGrenade(f, 'frag', 'a', vec3(0, 1.35, 0), vec3(0, 0, -1));
    expect(fly(f, [floor, wall])[0]!.position.z).toBeGreaterThan(-5);
  });

  it('damages by closeness, shoves with flash, and is stopped by cover', () => {
    const at = (kind: GrenadeKind) => ({ kind, owner: 'a', position: vec3() });
    const near = blastEffect([floor], at('frag'), vec3(1, 0, 0)).damage;
    expect(near).toBeGreaterThan(blastEffect([floor], at('frag'), vec3(5, 0, 0)).damage);
    expect(blastEffect([floor], at('frag'), vec3(GRENADES.frag.radius + 1, 0, 0)).damage).toBe(0);
    const blinded = blastEffect([floor], at('flash'), vec3(2, 0, 0));
    expect(blinded.damage).toBe(0);
    expect(blinded.push).toBeNull();
    expect(blinded.blind).toBeGreaterThan(0);
    expect(blastEffect([floor], at('flash'), vec3(GRENADES.flash.radius + 1, 0, 0)).blind).toBe(0);
    const wall: Solid = { kind: 'wall', min: vec3(-10, 0, -6), max: vec3(10, 12, -5) };
    const f = field();
    throwGrenade(f, 'frag', 'a', vec3(0, 1.35, 0), vec3(0, 0, -1));
    expect(fly(f, [floor, wall])[0]!.position.z).toBeGreaterThan(-5);
  });

  it('damages by closeness, shoves with flash, and is stopped by cover', () => {
    const at = (kind: GrenadeKind) => ({ kind, owner: 'a', position: vec3() });
    const near = blastEffect([floor], at('frag'), vec3(1, 0, 0)).damage;
    expect(near).toBeGreaterThan(blastEffect([floor], at('frag'), vec3(5, 0, 0)).damage);
    expect(blastEffect([floor], at('frag'), vec3(GRENADES.frag.radius + 1, 0, 0)).damage).toBe(0);
    const wall: Solid = { kind: 'wall', min: vec3(1, 0, -3), max: vec3(1.5, 4, 3) };
    expect(blastEffect([floor, wall], at('frag'), vec3(3, 0, 0)).damage).toBe(0);
  });

  it('leaves smoke for a while', () => {
    const f = field();
    throwGrenade(f, 'smoke', 'a', vec3(0, 1.35, 0), vec3(0, -1, 0));
    fly(f, [floor], 2);
    expect(f.smokes).toHaveLength(1);
    fly(f, [floor], 9);
    expect(f.smokes).toHaveLength(0);
  });
});

