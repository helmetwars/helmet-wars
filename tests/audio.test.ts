import { describe, expect, it } from 'vitest';
import { renderFoley, type Foley } from '../client/src/game/audio/foley';
import { renderMusic, TEMPO } from '../client/src/game/audio/music';
import { renderBlast, renderReload, renderShot } from '../client/src/game/audio/synth';
import { WEAPONS, type WeaponId } from '../shared';

const RATE = 24000;
const peak = (s: Float32Array) => s.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
const energy = (s: Float32Array, from: number, to: number) => {
  let sum = 0;
  for (let i = Math.floor(from * RATE); i < to * RATE; i++) sum += s[i]! ** 2;
  return sum / ((to - from) * RATE);
};

describe('sound made in code', () => {
  it.each(Object.keys(WEAPONS) as WeaponId[])('renders a sharp, clean %s shot', (weapon) => {
    const shot = renderShot(weapon, RATE, 0);
    expect(shot.every(Number.isFinite)).toBe(true);
    expect(peak(shot)).toBeLessThanOrEqual(1);
    expect(peak(shot)).toBeGreaterThan(0.3);
    // A bang first, dying away to silence.
    expect(energy(shot, 0, 0.03)).toBeGreaterThan(energy(shot, 0.08, 0.11));
    const middle = shot.length / RATE / 2;
    expect(energy(shot, 0, 0.03)).toBeGreaterThan(energy(shot, middle, middle + 0.03) * 3);
    expect(Math.abs(shot[shot.length - 1]!)).toBeLessThan(0.01);
  });

  it('varies between takes and keeps the suppressed pistol quiet', () => {
    expect(renderShot('ripper', RATE, 0)).not.toEqual(renderShot('ripper', RATE, 1));
    expect(peak(renderShot('whisper', RATE, 0))).toBeLessThan(peak(renderShot('sidekick', RATE, 0)) / 1.5);
  });

  it('renders blasts and reloads', () => {
    for (const sample of [renderBlast(RATE, 0), renderReload(RATE, 1.8, 0)]) {
      expect(sample.every(Number.isFinite)).toBe(true);
      expect(peak(sample)).toBeGreaterThan(0.3);
      expect(peak(sample)).toBeLessThanOrEqual(1);
    }
  });

  it.each(['hit', 'kill', 'fanfare', 'hurt', 'death', 'step', 'jump', 'land', 'launch', 'swing', 'switch', 'pickup', 'click', 'dash', 'shield', 'cloak', 'shock', 'boost', 'steal', 'evolve', 'good', 'bad', 'won', 'lost'] as Foley[])('renders the %s sound', (name) => {
    const sample = renderFoley(name, RATE, 0);
    expect(sample.every(Number.isFinite)).toBe(true);
    expect(peak(sample)).toBeGreaterThan(0.2);
    expect(peak(sample)).toBeLessThanOrEqual(0.76);
    expect(Math.abs(sample[sample.length - 1]!)).toBeLessThan(0.01);
  });

  it.each(['menu', 'match'] as const)('renders a %s music loop of eight bars', (mood) => {
    const [left, right] = renderMusic(mood, RATE);
    expect(left.length).toBe(Math.round(((8 * 4 * 60) / TEMPO[mood]) * RATE));
    for (const side of [left, right]) {
      expect(side.every(Number.isFinite)).toBe(true);
      expect(peak(side)).toBeLessThanOrEqual(0.86);
      expect(peak(side)).toBeGreaterThan(0.5);
      // No jump where the loop comes round.
      expect(Math.abs(side[0]! - side[side.length - 1]!)).toBeLessThan(0.5);
    }
  });
});
