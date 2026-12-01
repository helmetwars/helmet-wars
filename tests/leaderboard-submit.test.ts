import { describe, expect, it } from 'vitest';
import { MAX_PER_MATCH, MAX_SECONDS, cleanSubmission } from '../client/src/game/core/leaderboardRules';

describe('leaderboard submissions from this browser', () => {
  it('caps kills and deaths for one match', () => {
    const r = cleanSubmission({ name: 'Ann', won: true, kills: 9999, deaths: 9999, seconds: 0 });
    expect(r.kills).toBe(MAX_PER_MATCH);
    expect(r.deaths).toBe(MAX_PER_MATCH);
  });

  it('turns negative, fractional and missing numbers into whole, non-negative ones', () => {
    const r = cleanSubmission({ name: 'Ann', won: false, kills: -4, deaths: 2.9, seconds: 0 });
    expect(r.kills).toBe(0);
    expect(r.deaths).toBe(2);
    expect(cleanSubmission({ name: 'Ann', won: false, kills: NaN, deaths: Infinity, seconds: 0 }).kills).toBe(0);
  });

  it('keeps a short printable name and drops markup and control characters', () => {
    expect(cleanSubmission({ name: '  <b>Ruben</b>\n  ', won: false, kills: 0, deaths: 0, seconds: 0 }).name).toBe('bRuben/b');
    expect(cleanSubmission({ name: 'A very long name indeed', won: false, kills: 0, deaths: 0, seconds: 0 }).name.length).toBe(16);
    expect(cleanSubmission({ name: '   ', won: false, kills: 0, deaths: 0, seconds: 0 }).name).toBe('Player');
  });

  it('keeps minutes played whole, non-negative and capped to one match', () => {
    expect(cleanSubmission({ name: 'Ann', won: true, kills: 1, deaths: 1, seconds: 301.7 }).seconds).toBe(301);
    expect(cleanSubmission({ name: 'Ann', won: true, kills: 1, deaths: 1, seconds: -5 }).seconds).toBe(0);
    expect(cleanSubmission({ name: 'Ann', won: true, kills: 1, deaths: 1, seconds: 999999 }).seconds).toBe(MAX_SECONDS);
  });
});
