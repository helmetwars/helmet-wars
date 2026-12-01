import { describe, expect, it } from 'vitest';
import {
  FREE_FOR_ALL,
  LOADOUT,
  Match,
  TICK_DT,
  WEAPONS,
  createWeaponState,
  damageFalloff,
  emptyInput,
  raycastSolid,
  stepWeapon,
  vec3,
  type InputCommand,
  type MapDefinition,
  SNIPER_ONE_SHOT,
} from '../shared';

const flatMap: MapDefinition = {
  id: 'test',
  name: 'Test',
  solids: [{ kind: 'ground', min: vec3(-100, -1, -100), max: vec3(100, 0, 100) }],
  spawns: [{ position: vec3(0, 0, 0), yaw: 0 }],
  nav: [],
  jumpPads: [],
  marks: [], stripes: [], modeSpots: { hill: [0, 0], bases: [[-5, 0], [5, 0]] },
  props: [],
  vehicles: [],
  lights: [],
  objectives: [],
  items: [],
  stations: [],
  destructibles: [],
  ziplines: [],
  ladders: [],
};

/** Two players facing each other 10 m apart, spawn protection cleared. */
function duel() {
  const match = new Match(flatMap, FREE_FOR_ALL, 7);
  const a = match.addPlayer('a', 'A');
  const b = match.addPlayer('b', 'B');
  a.move.position = vec3(0, 0, 0);
  b.move.position = vec3(0, 0, -10);
  a.protection = b.protection = 0;
  return { match, a, b };
}

const aim = (yaw: number, extra: Partial<InputCommand> = {}): InputCommand => ({
  ...emptyInput(yaw),
  pitch: -0.05,
  ads: true,
  ...extra,
});

function fight(match: Match, inputs: Record<string, InputCommand>, ticks: number) {
  const events = [];
  for (let i = 0; i < ticks; i++) events.push(...match.step(new Map(Object.entries(inputs)), TICK_DT));
  return events;
}

describe('weapons', () => {
  it('respects fire rate and magazine size, then auto reloads', () => {
    const w = createWeaponState(0);
    const cfg = WEAPONS[LOADOUT[0]!];
    let shots = 0;
    for (let i = 0; i < 60; i++) if (stepWeapon(w, { ...emptyInput(), fire: true }, TICK_DT).fired) shots++;
    expect(shots).toBe(10);
    for (let i = 0; i < 150; i++) if (stepWeapon(w, { ...emptyInput(), fire: true }, TICK_DT).fired) shots++;
    expect(shots).toBe(cfg.magazine);
    expect(w.reload).toBeGreaterThan(0);
    for (let i = 0; i < 120; i++) stepWeapon(w, emptyInput(), TICK_DT);
    expect(w.ammo[0]).toBe(cfg.magazine);
  });

  it('requires a fresh trigger pull for semi-automatics', () => {
    const w = createWeaponState(1);
    let shots = 0;
    for (let i = 0; i < 200; i++) if (stepWeapon(w, { ...emptyInput(), fire: true }, TICK_DT).fired) shots++;
    expect(shots).toBe(1);
  });

  it('cannot fire while switching', () => {
    const w = createWeaponState(0);
    expect(stepWeapon(w, { ...emptyInput(), slot: 1, fire: true }, TICK_DT).fired).toBe(false);
    expect(w.slot).toBe(1);
  });

  it('applies falloff between the configured distances', () => {
    const cfg = WEAPONS.ripper;
    expect(damageFalloff(cfg, 1)).toBe(1);
    expect(damageFalloff(cfg, 1000)).toBe(cfg.minDamage);
  });
});

describe('raycast', () => {
  it('hits the sloped face of a ramp, not its bounding box', () => {
    const ramp = { kind: 'ramp' as const, min: vec3(0, 0, -1), max: vec3(10, 5, 1), ramp: { axis: 'x' as const, dir: 1 as const } };
    const hit = raycastSolid(vec3(2, 10, 0), vec3(0, -1, 0), ramp, 100);
    expect(hit?.distance).toBeCloseTo(9);
    expect(raycastSolid(vec3(-5, 3, 0), vec3(1, 0, 0), ramp, 100)?.distance).toBeCloseTo(11);
  });
});

describe('match', () => {
  it('damages, eliminates, scores and respawns', () => {
    const { match, a, b } = duel();
    const events = fight(match, { a: aim(0, { fire: true }), b: aim(0) }, 150);
    expect(events.some((e) => e.type === 'eliminated' && e.victimId === 'b')).toBe(true);
    expect(a.kills).toBe(1);
    expect(a.streak).toBe(1);
    expect(a.health).toBe(FREE_FOR_ALL.maxHealth);
    expect(b.deaths).toBe(1);
    expect(b.alive).toBe(false);
    fight(match, {}, Math.ceil(FREE_FOR_ALL.respawnDelay / TICK_DT));
    expect(b.alive).toBe(true);
    expect(b.health).toBe(FREE_FOR_ALL.maxHealth);
  });

  it('blocks shots through walls', () => {
    const { match, b } = duel();
    flatMap.solids.push({ kind: 'wall', min: vec3(-3, 0, -5.2), max: vec3(3, 5, -5) });
    fight(match, { a: aim(0, { fire: true }) }, 60);
    flatMap.solids.pop();
    expect(b.health).toBe(FREE_FOR_ALL.maxHealth);
  });

  it('ignores damage during spawn protection', () => {
    const { match, b } = duel();
    b.protection = 10;
    fight(match, { a: aim(0, { fire: true }) }, 60);
    expect(b.health).toBe(FREE_FOR_ALL.maxHealth);
  });

  it('lets simultaneous lethal shots trade', () => {
    const { match, a, b } = duel();
    a.health = b.health = 1;
    fight(match, { a: aim(0, { fire: true }), b: aim(Math.PI, { fire: true }) }, 1);
    expect([a.alive, b.alive]).toEqual([false, false]);
    expect([a.kills, b.kills]).toEqual([1, 1]);
    expect([a.streak, b.streak]).toEqual([0, 0]);
  });

  it('does not let the dead keep shooting', () => {
    const { match, a, b } = duel();
    a.alive = false;
    a.respawnTimer = 99;
    fight(match, { a: aim(0, { fire: true }) }, 30);
    expect(b.health).toBe(FREE_FOR_ALL.maxHealth);
  });

  it('survives garbage input', () => {
    const { match, a } = duel();
    const bad = { ...emptyInput(), moveX: NaN, moveZ: 1e9, yaw: Infinity, pitch: -99, slot: 42, fire: true };
    fight(match, { a: bad }, 60);
    expect(Number.isFinite(a.move.position.x + a.move.position.y + a.move.position.z)).toBe(true);
    expect(a.weapon.slot).toBe(0);
  });

  it('ends on the score limit', () => {
    const { match, a } = duel();
    a.kills = FREE_FOR_ALL.scoreLimit;
    const events = fight(match, {}, 1);
    expect(match.ended).toBe(true);
    expect(events).toContainEqual({ type: 'ended', winnerIds: ['a'] });
  });


});

describe('sniper headshots', () => {
  it('deal more damage than any player has, so they are a one-shot kill', () => {
    expect(SNIPER_ONE_SHOT).toBeGreaterThan(125);
  });
});
