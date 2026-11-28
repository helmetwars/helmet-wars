import { describe, expect, it } from 'vitest';
import {
  BOT_BATTLE, DIFFICULTIES, BotController, Match, MAPS, SCRAPYARD, TICK_DT, WEAPONS, collectItems, createPracticeState, createWeaponState, emptyInput,
  evolve, magazineOf, outOfAmmo, stepWeapon, type WeaponState,
} from '../shared';

/** Holds the trigger, pulling it again each time, for this long. Returns the shots fired. */
function shoot(w: WeaponState, seconds: number): number {
  let shots = 0;
  for (let i = 0; i < seconds / TICK_DT; i++) shots += stepWeapon(w, { ...emptyInput(), fire: i % 2 === 0 }, TICK_DT).fired ? 1 : 0;
  return shots;
}

describe('shotguns', () => {
  it.each(['boomstick', 'thumper'] as const)('%s holds two shells, then reloads, however evolved', (gun) => {
    const w = createWeaponState(0, [gun]);
    expect(magazineOf(w)).toBe(2);
    expect(shoot(w, 1)).toBe(2);
    expect(w.reload).toBeGreaterThan(0);
    evolve(w, 2);
    expect(magazineOf(w)).toBe(2);
  });
});

describe('limited ammo', () => {
  it('runs out: the magazine and the spares, and no more', () => {
    const w = createWeaponState(0, ['ripper']);
    const all = WEAPONS.ripper.magazine + WEAPONS.ripper.reserve;
    expect(shoot(w, 60)).toBe(all);
    expect(outOfAmmo(w)).toBe(true);
    expect(w.reload).toBe(0);
    expect(stepWeapon(w, { ...emptyInput(), reload: true }, TICK_DT).reloadStarted).toBe(false);
  });

  it('reloads only what was used, and only what is spare', () => {
    const w = createWeaponState(0, ['ripper']);
    w.ammo[0] = 20;
    w.reserve[0] = 4;
    stepWeapon(w, { ...emptyInput(), reload: true }, TICK_DT);
    stepWeapon(w, emptyInput(), 10);
    expect([w.ammo[0], w.reserve[0]]).toEqual([24, 0]);
  });

  it('is found again in an ammo pack', () => {
    const practice = createPracticeState(SCRAPYARD);
    practice.weapon.ammo = [0, 0];
    practice.weapon.reserve = [0, 0];
    const pack = practice.pickups.find((p) => p.kind === 'ammo')!;
    expect(collectItems(SCRAPYARD, practice, pack.position, TICK_DT)).toContainEqual({ type: 'pickup', kind: 'ammo', position: pack.position });
    expect(practice.weapon.reserve).toEqual(practice.weapon.loadout.map((id) => WEAPONS[id].reserve));
    expect(outOfAmmo(practice.weapon)).toBe(false);
  });

  it('has packs spread over every map', () => {
    for (const map of Object.values(MAPS)) expect(map.items.filter((i) => i.kind === 'ammo').length, map.name).toBeGreaterThanOrEqual(4);
  });

  it('sends an empty bot to find a pack', () => {
    const match = new Match(SCRAPYARD, BOT_BATTLE, 3);
    const me = match.addPlayer('bot', 'bot', { isBot: true });
    me.weapon.ammo = [0, 0];
    me.weapon.reserve = [0, 0];
    const bot = new BotController('bot', 5, DIFFICULTIES.normal.bot);
    const packs = SCRAPYARD.items.filter((i) => i.kind === 'ammo');
    match.goals = packs.map((p) => ({ kind: 'ammo' as const, position: p.position }));
    let reached = false;
    for (let i = 0; i < 40 / TICK_DT && !reached; i++) {
      match.step(new Map([['bot', bot.update(match, TICK_DT)]]), TICK_DT);
      reached = packs.some((p) => Math.hypot(p.position.x - me.move.position.x, p.position.z - me.move.position.z) < 1.5);
    }
    expect(reached).toBe(true);
  });
});
