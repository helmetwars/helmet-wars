import { describe, expect, it } from 'vitest';
import { BOT_BATTLE, MAX_TEAMS, MODES, Match, SCRAPYARD, TICK_DT } from '../shared';

/** A team match with `teams` sides: one human on side 0 and `bots` bots spread over the sides. */
function teamMatch(teams: number, bots: number) {
  const match = new Match(SCRAPYARD, { ...BOT_BATTLE, rules: MODES.teams.rules, scoreLimit: 30, teams }, 3);
  match.addPlayer('you', 'You', { external: true, team: 0, helmet: 'striker' });
  for (let i = 0; i < bots; i++) match.addPlayer(`b${i}`, `Bot ${i}`, { isBot: true, team: i % teams, helmet: 'volt' });
  return match;
}

describe('multi-team matches', () => {
  it('has one score per side, up to seven', () => {
    expect(teamMatch(3, 0).teamScores).toEqual([0, 0, 0]);
    expect(teamMatch(7, 0).teamScores).toHaveLength(7);
    expect(new Match(SCRAPYARD, { ...BOT_BATTLE, teams: 40 }, 1).teamScores).toHaveLength(MAX_TEAMS);
    expect(new Match(SCRAPYARD, BOT_BATTLE, 1).teamScores).toEqual([0, 0]);
  });

  it('switches to the next side by default, wrapping round the last one', () => {
    const match = teamMatch(3, 2);
    expect(match.sideAfter(0)).toBe(1);
    expect(match.sideAfter(2)).toBe(0);
  });

  it('lets you move to any side, but only to one that exists', () => {
    const match = teamMatch(4, 4);
    expect(match.canSwitch('you', 3)).toBe(true);
    expect(match.canSwitch('you', 4)).toBe(false);
    expect(match.canSwitch('you', 0)).toBe(false);
  });

  it('keeps the sides even: a bot trades places when the move would leave a side short', () => {
    // Three sides with one person each: you on 0, a bot on 1, a bot on 2. Moving you to 1 would leave
    // side 0 empty and side 1 with two, so the bot on 1 goes to side 0.
    const match = new Match(SCRAPYARD, { ...BOT_BATTLE, rules: MODES.teams.rules, scoreLimit: 30, teams: 3 }, 3);
    match.addPlayer('you', 'You', { external: true, team: 0, helmet: 'striker' });
    match.addPlayer('b1', 'Bot 1', { isBot: true, team: 1, helmet: 'volt' });
    match.addPlayer('b2', 'Bot 2', { isBot: true, team: 2, helmet: 'volt' });
    expect(match.switchTeam('you', 1)).toBe(true);
    expect(match.players.get('you')!.team).toBe(1);
    expect(match.players.get('b1')!.team).toBe(0);
    expect(match.players.get('b2')!.team).toBe(2);
  });

  it('moves freely when the sides stay within one of each other', () => {
    // Three players on three sides: moving you from 0 to 1 leaves sides 0, 1, 2 at 0, 2, 1 — within one, so no bot needs to trade.
    const match = teamMatch(3, 3);
    expect(match.switchTeam('you', 1)).toBe(true);
  });

  it('still works with the original two sides', () => {
    const match = teamMatch(2, 3);
    expect(match.sideAfter(0)).toBe(1);
    expect(match.switchTeam('you')).toBe(true);
    match.step(new Map(), TICK_DT);
    expect(match.teamScores).toHaveLength(2);
  });
});
