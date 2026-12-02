import { describe, expect, it } from 'vitest';
import { Arena, SCRAPYARD, MAPS } from '../shared';
import { cleanSettings } from '../server/src/rooms';

const base = { mode: 'teams', difficulty: 'normal', health: 'recover', map: 'scrapyard', bots: 0 } as const;

describe('room team count', () => {
  it('keeps the team count between two and seven, and defaults to two', () => {
    expect(cleanSettings({ ...base, teams: 3 }).teams).toBe(3);
    expect(cleanSettings({ ...base, teams: 99 }).teams).toBe(7);
    expect(cleanSettings({ ...base, teams: 1 }).teams).toBe(2);
    expect(cleanSettings({ ...base, teams: 'three' }).teams).toBe(2);
    expect(cleanSettings({ ...base }).teams).toBe(2);
  });

  it('seats people and bots across three sides, each side within one of the others', () => {
    const people = [{ id: 'a', name: 'A', helmet: 'striker' as const, loadout: [] as never[] }];
    const arena = new Arena(SCRAPYARD, people, { mode: 'teams', difficulty: 'normal', bots: 5, health: 'recover', teams: 3, seed: 4 });
    const sides = [...arena.match.players.values()].map((p) => p.team);
    const count = (side: number) => sides.filter((t) => t === side).length;
    expect(arena.match.teamScores).toHaveLength(3);
    expect(Math.max(count(0), count(1), count(2)) - Math.min(count(0), count(1), count(2))).toBeLessThanOrEqual(1);
    expect(sides.every((t) => t === 0 || t === 1 || t === 2)).toBe(true);
  });

  it('gives a person the side they asked for while it has room', () => {
    const people = [{ id: 'a', name: 'A', helmet: 'striker' as const, loadout: [] as never[], team: 2 }];
    const arena = new Arena(SCRAPYARD, people, { mode: 'teams', difficulty: 'normal', bots: 3, health: 'recover', teams: 3, seed: 5 });
    expect(arena.match.players.get('a')!.team).toBe(2);
  });

  it('keeps two-sided games as they were', () => {
    const people = [{ id: 'a', name: 'A', helmet: 'striker' as const, loadout: [] as never[] }];
    const arena = new Arena(MAPS.scrapyard, people, { mode: 'teams', difficulty: 'normal', bots: 3, health: 'recover', seed: 6 });
    expect(arena.match.teamScores).toHaveLength(2);
  });
});
