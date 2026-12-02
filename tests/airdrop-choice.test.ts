import { describe, expect, it } from 'vitest';
import { SCRAPYARD, Skirmish, TICK_DT, createPracticeState, vec3, type Vec3 } from '../shared';

/** An offline match with the box put on a spot the test chooses. Standing is set by the test, through step(). */
function match(box: Vec3) {
  const practice = createPracticeState(SCRAPYARD);
  const game = new Skirmish(SCRAPYARD, practice, { difficulty: 'normal', helmet: 'striker', bots: 0, seed: 4 } as never);
  game.airdrop = { position: { ...box }, wait: 0 };
  return game;
}
/** One tick with the player standing at `at`, pressing interact or not. */
const tick = (game: Skirmish, at: Vec3, interact: boolean) => {
  game.pickupAirdrop = interact;
  game.step({ position: { ...at }, crouched: false, grounded: true } as never, 0, TICK_DT);
};

const HERE = vec3(0, 0, 0);
const FAR = vec3(20, 0, 0);

describe('airdrop choice', () => {
  it('opens the choice at the box on interact, without giving a gun yet', () => {
    const game = match(HERE);
    tick(game, HERE, true);
    expect(game.airdropPicking).toBe(true);
    expect(game.airdropGun).toBeNull();
    expect(game.airdrop).not.toBeNull();
  });

  it('gives exactly the gun you pick, and only from the three on offer', () => {
    const game = match(HERE);
    tick(game, HERE, true);
    expect(game.takeAirdrop('sidekick' as never)).toBe(false);
    expect(game.airdrop).not.toBeNull();
    expect(game.takeAirdrop('thumper')).toBe(true);
    expect(game.airdropGun).toBe('thumper');
    expect(game.airdrop).toBeNull();
    expect(game.airdropPicking).toBe(false);
  });

  it('does nothing when you are not at the box', () => {
    const game = match(HERE);
    tick(game, FAR, true);
    expect(game.airdropPicking).toBe(false);
    expect(game.takeAirdrop('eagle')).toBe(false);
    expect(game.airdropGun).toBeNull();
  });

  it('closes the choice when you walk away', () => {
    const game = match(HERE);
    tick(game, HERE, true);
    expect(game.airdropPicking).toBe(true);
    tick(game, FAR, false);
    expect(game.airdropPicking).toBe(false);
  });
});
