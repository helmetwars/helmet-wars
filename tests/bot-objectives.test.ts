import { describe, expect, it } from 'vitest';
import { BOT_BATTLE, BotController, DIFFICULTIES, MODES, Match, SCRAPYARD, TICK_DT, distance } from '../shared';

/** Six bots (split in two sides when the mode has them) play one mode for a while. */
function play(mode: 'hill' | 'capture', seconds: number) {
  const cfg = MODES[mode];
  const match = new Match(SCRAPYARD, { ...BOT_BATTLE, rules: cfg.rules, teams: cfg.teams, durationSeconds: seconds, scoreLimit: 999 } as never, 7);
  const bots: BotController[] = [];
  for (let i = 0; i < 6; i++) {
    match.addPlayer(`b${i}`, `b${i}`, { isBot: true, team: cfg.teams ? i % 2 : null });
    bots.push(new BotController(`b${i}`, 100 + i, DIFFICULTIES.normal.bot));
  }
  let onSpot = 0;
  let samples = 0;
  let taken = 0;
  while (!match.ended) {
    const inputs = new Map(bots.map((b) => [b.playerId, b.update(match, TICK_DT)]));
    for (const e of match.step(inputs, TICK_DT)) if (e.type === 'objective' && e.action === 'taken') taken++;
    for (const b of bots) {
      const p = match.players.get(b.playerId)!;
      if (!p.alive) continue;
      samples++;
      const hill = match.objective.hill;
      if (hill && distance(p.move.position, hill.position) < 6) onSpot++;
      if (match.objective.flags) {
        const enemy = match.objective.flags.find((f) => f.team !== p.team)!;
        if (distance(p.move.position, enemy.position) < 6) onSpot++;
      }
    }
  }
  return { share: onSpot / Math.max(1, samples), taken };
}

describe('bots in objective modes', () => {
  it('King of the Hill: bots go to the circle and fight from it, not only roam the yard', () => {
    expect(play('hill', 90).share).toBeGreaterThan(0.15);
  }, 120000);

  it('Capture the Helmet: bots go for the other side\'s helmet and take it', () => {
    expect(play('capture', 90).taken).toBeGreaterThan(0);
  }, 120000);
});
