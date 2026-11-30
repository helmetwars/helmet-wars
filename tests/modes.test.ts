import { describe, expect, it } from 'vitest';
import {
  Arena,
  BOT_BATTLE,
  DIFFICULTIES,
  MODES,
  Match,
  OBJECTIVES,
  SCRAPYARD,
  Skirmish,
  TICK_DT,
  WEAPONS,
  YOU,
  createPracticeState,
  magazineOf,
  stepWeapon,
  emptyInput,
  vec3,
  type ModeId,
} from '../shared';

/** A match with people the test moves itself. */
function setup(mode: ModeId, teams: (number | null)[]) {
  const match = new Match(SCRAPYARD, { ...BOT_BATTLE, rules: MODES[mode].rules, scoreLimit: MODES[mode].scoreLimit }, 4);
  const players = teams.map((team, i) => {
    const p = match.addPlayer(`p${i}`, `p${i}`, { external: true, team, helmet: i === 0 ? 'striker' : 'volt' });
    p.protection = 0;
    return p;
  });
  const put = (i: number, at: { x: number; y: number; z: number }) => (players[i]!.move.position = { x: at.x, y: at.y, z: at.z });
  const run = (seconds: number) => {
    const events = [];
    for (let i = 0; i < Math.ceil(seconds / TICK_DT); i++) events.push(...match.step(new Map(), TICK_DT));
    return events;
  };
  return { match, players, put, run };
}
const AWAY = vec3(30, 0, 30);

describe('helmet stealing', () => {
  const fallen = () => {
    const game = setup('ffa', [null, null]);
    const [a, b] = game.players as [ReturnType<typeof setup>['players'][0], ReturnType<typeof setup>['players'][0]];
    game.put(0, AWAY);
    game.put(1, vec3(0, 0, 24));
    game.match.damage(a.id, b.id, 9999);
    return { ...game, a, b };
  };

  it('leaves the helmet where its wearer fell, and gives it to whoever walks over it', () => {
    const { match, a, put, run } = fallen();
    expect(match.drops).toHaveLength(1);
    put(0, match.drops[0]!.position);
    const events = run(0.1);
    expect(events.some((e) => e.type === 'steal' && e.playerId === a.id)).toBe(true);
    expect(a.helmet).toBe('volt');
    expect(a.home).toBe('striker');
    expect(match.drops).toHaveLength(0);
  });

  it('gives your own helmet back when you next fall, and clears old ones away', () => {
    const { match, a, b, put, run } = fallen();
    put(0, match.drops[0]!.position);
    run(0.1);
    a.protection = 0;
    match.damage(null, a.id, 9999);
    match.deploy(a.id);
    expect(a.helmet).toBe('striker');
    put(0, AWAY);
    run(OBJECTIVES.stealSeconds + 1);
    expect(match.drops).toHaveLength(0);
    expect(b.alive).toBe(false);
  });
});

describe('weapon evolution', () => {
  it('grows the magazine after two and four eliminations in one life, and starts over after falling', () => {
    const { match, players } = setup('ffa', [null, null, null]);
    const [a, b, c] = players as [(typeof players)[0], (typeof players)[0], (typeof players)[0]];
    const normal = WEAPONS.ripper.magazine;
    for (let i = 0; i < 4; i++) {
      const victim = i % 2 ? c : b;
      match.deploy(victim.id);
      victim.protection = 0;
      match.damage(a.id, victim.id, 9999);
      expect(a.weapon.tier).toBe([0, 1, 1, 2][i]);
    }
    expect(magazineOf(a.weapon)).toBe(Math.round(normal * 1.5));
    expect(a.weapon.ammo[0]).toBe(magazineOf(a.weapon));
    a.weapon.ammo[0] = 0;
    for (let i = 0; i < 200; i++) stepWeapon(a.weapon, emptyInput(), TICK_DT);
    expect(a.weapon.ammo[0]).toBe(magazineOf(a.weapon));
    a.protection = 0;
    match.damage(null, a.id, 9999);
    match.deploy(a.id);
    expect(a.weapon.tier).toBe(0);
  });
});

describe('King of the Hill', () => {
  it('scores only for someone alone in the circle, and ends at the limit', () => {
    const { match, players, put, run } = setup('hill', [null, null]);
    const hill = match.objective.hill!.position;
    put(0, hill);
    put(1, hill);
    run(2);
    expect(players[0]!.points).toBe(0);
    put(1, AWAY);
    run(3);
    expect(players[0]!.points).toBeCloseTo(3, 0);
    run(MODES.hill.scoreLimit);
    expect(match.ended).toBe(true);
    expect(match.standings().length).toBe(2);
  });
});

describe('Capture the Helmet', () => {
  it('scores for carrying their helmet home while yours is there', () => {
    const { match, put, run } = setup('capture', [0, 1]);
    const [blue, red] = match.objective.flags!;
    put(1, AWAY);
    put(0, red!.position);
    run(0.1);
    expect(red!.carrier).toBe('p0');
    put(0, blue!.home);
    run(0.1);
    expect(match.teamScores).toEqual([1, 0]);
    expect(red!.carrier).toBeNull();
    expect(red!.position).toEqual(red!.home);
  });

  it('drops with the carrier and can be returned', () => {
    const { match, put, run } = setup('capture', [0, 1]);
    const red = match.objective.flags![1]!;
    put(1, AWAY);
    put(0, red.position);
    run(0.1);
    put(0, vec3(0, 0, 24));
    run(0.1);
    match.damage(null, 'p0', 9999);
    run(0.1);
    expect(red.carrier).toBeNull();
    expect(red.away).toBeGreaterThan(0);
    put(1, red.position);
    run(0.1);
    expect(red.position).toEqual(red.home);
    expect(match.teamScores).toEqual([0, 0]);
  });
});

describe('Boss battle', () => {
  const start = () => new Skirmish(SCRAPYARD, createPracticeState(SCRAPYARD), { mode: 'boss', difficulty: 'normal', helmet: 'striker', bots: 4, seed: 6 });

  it('sets one tough Overlord against everyone else', () => {
    const { match, you } = start();
    const boss = match.players.get(match.objective.boss!)!;
    expect(you.team).toBe(0);
    expect(boss.team).toBe(1);
    expect(boss.health).toBeGreaterThan(match.config.maxHealth * 4);
    expect([...match.players.values()].filter((p) => p.team === 1)).toEqual([boss]);
  });

  it('is won by bringing the boss down', () => {
    const game = start();
    const boss = game.match.players.get(game.match.objective.boss!)!;
    boss.protection = 0;
    game.match.damage(YOU, boss.id, 99999);
    game.step(game.you.move, 0, TICK_DT);
    expect(game.match.ended).toBe(true);
    expect(game.match.score(game.you)).toBe(1);
  });

  it('is won by the boss if it survives', () => {
    const game = start();
    game.match.timeLeft = TICK_DT / 2;
    game.step(game.you.move, 0, TICK_DT);
    expect(game.match.ended).toBe(true);
    expect(game.match.score(game.you)).toBe(0);
  });
});

describe('bots in the new modes', () => {
  it.each(['hill', 'capture', 'boss'] as const)('plays a whole %s match online without breaking', (mode) => {
    const game = new Arena(SCRAPYARD, [{ id: 'a', name: 'a', helmet: 'striker', loadout: ['ripper', 'sidekick'] }], { mode, difficulty: 'hard', bots: 7, health: 'kills', seed: 11 });
    let ticks = 0;
    for (; ticks < 100 * 60 && !game.match.ended; ticks++) game.step();
    const { match } = game;
    // Something happened that the mode is about.
    // Only that someone scored: the exact amount moves with every change to how bots fight.
    if (mode === 'hill') expect(Math.max(...[...match.players.values()].map((p) => p.points))).toBeGreaterThan(0);
    if (mode === 'boss') expect(match.players.get(match.objective.boss!)!.health).toBeLessThan(match.healthOf(match.players.get(match.objective.boss!)!));
    expect(() => JSON.stringify(game.snapshot('a'))).not.toThrow();
    expect(DIFFICULTIES.hard).toBeDefined();
  });
});
