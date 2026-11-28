import { describe, expect, it } from 'vitest';
import { swingPose } from '../client/src/game/weapons/swingPose';

describe('the tool swing', () => {
  it('moves smoothly, with no jumps', () => {
    let last = swingPose(0);
    for (let i = 1; i <= 200; i++) {
      const now = swingPose(i / 200);
      now.forEach((v, n) => {
        expect(Number.isFinite(v)).toBe(true);
        expect(Math.abs(v - last[n]!)).toBeLessThan(0.12);
      });
      last = now;
    }
  });

  it('winds up one way and strikes the other', () => {
    expect(swingPose(0.25)[3]).toBeGreaterThan(0.4);
    expect(swingPose(0.65)[3]).toBeLessThan(-1.2);
  });

  it('starts and ends where a held tool rests', () => {
    const rest = [0.36, -0.34, -0.78, -0.15, 0.35, -0.2] as const;
    for (const t of [0, 1]) swingPose(t, rest).forEach((v, n) => expect(v).toBeCloseTo(rest[n]!));
  });
});
