import { describe, expect, it } from 'vitest';
import { careerOf } from '../client/src/game/core/career';

describe('career panel figures', () => {
  it('works out win rate, kills per death and minutes from the totals', () => {
    const c = careerOf({ name: 'Ann', matches: 4, wins: 1, kills: 30, deaths: 15, seconds: 1200 });
    expect(c.winRate).toBe(25);
    expect(c.ratio).toBe(2);
    expect(c.minutes).toBe(20);
    expect(c.minutesPerMatch).toBe(5);
    expect(c.killsPerMinute).toBe(1.5);
  });

  it('never divides by zero for a new player', () => {
    const c = careerOf({ name: 'New', matches: 0, wins: 0, kills: 0, deaths: 0, seconds: 0 });
    expect([c.winRate, c.ratio, c.minutesPerMatch, c.killsPerMinute]).toEqual([0, 0, 0, 0]);
    expect(careerOf({ name: 'Ann', matches: 2, wins: 0, kills: 5, deaths: 0, seconds: 0 }).ratio).toBe(5);
  });
});
