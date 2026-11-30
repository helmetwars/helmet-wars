import { describe, expect, it } from 'vitest';
import { QUESTS, createWallet } from '../shared';
import { recommend, type Standing } from '../client/src/game/core/recommend';

const match = (kills: number, deaths: number) => ({ kills, deaths });

/** A player as the tips see them: nothing done yet unless a test says so. */
function player(patch: Partial<Standing> = {}): Standing {
  return {
    history: [],
    combat: { shots: 0, bestAccuracy: 0 },
    daily: {},
    wallet: createWallet(),
    day: '2026-11-30',
    ...patch,
  };
}

describe('recommendations', () => {
  it('starts a new player on Quick play', () => {
    expect(recommend(player(), 1)).toEqual([{ text: expect.stringContaining('Quick play'), target: 'play' }]);
  });

  it('points at the Armory when the player is eliminated more than they eliminate', () => {
    const tips = recommend(player({ history: [match(1, 4), match(2, 3), match(0, 2)] }), 1);
    expect(tips.some((t) => t.target === 'armory' && t.text.includes('eliminated 9 times'))).toBe(true);
  });

  it('does not judge a player on fewer than three matches', () => {
    const tips = recommend(player({ history: [match(0, 5)] }), 1);
    expect(tips.some((t) => t.target === 'armory')).toBe(false);
  });

  it('suggests aim help when shots keep missing', () => {
    const tips = recommend(player({ history: [match(3, 3)], combat: { shots: 80, bestAccuracy: 0.1 } }), 1);
    expect(tips.some((t) => t.text.includes('Most of your shots miss'))).toBe(true);
  });

  it('reminds the player about a finished daily quest they have not claimed', () => {
    const quest = QUESTS[0]!;
    const tips = recommend(player({ history: [match(2, 2)], daily: { [quest.id]: quest.goal } }), 1);
    expect(tips.some((t) => t.text.includes('daily reward'))).toBe(true);
  });

  it('asks a player with no friends to add one', () => {
    const tips = recommend(player({ history: [match(2, 2)] }), 0);
    expect(tips.some((t) => t.text.includes('friend'))).toBe(true);
  });

  it('never shows more than three tips', () => {
    const quest = QUESTS[0]!;
    const tips = recommend(
      player({
        history: [match(0, 5), match(0, 5), match(0, 5)],
        combat: { shots: 200, bestAccuracy: 0.05 },
        daily: { [quest.id]: quest.goal },
      }),
      0,
    );
    expect(tips.length).toBe(3);
  });
});
