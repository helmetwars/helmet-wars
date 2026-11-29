import { describe, expect, it } from 'vitest';
import { stickValue } from '../client/src/game/core/stick';

describe('the on-screen stick', () => {
  it('ignores a resting thumb', () => {
    expect(stickValue(4, -5, 60)).toEqual({ x: 0, z: 0 });
  });

  it('walks forward when pushed up and reaches full speed before the edge', () => {
    expect(stickValue(0, -20, 60).z).toBeGreaterThan(0);
    expect(stickValue(0, -20, 60).z).toBeLessThan(0.8);
    expect(stickValue(0, -45, 60)).toEqual({ x: 0, z: 1 });
    expect(stickValue(500, 0, 60).x).toBe(1);
    expect(stickValue(0, 60, 60).z).toBe(-1);
  });

  it('never goes faster diagonally than straight', () => {
    const { x, z } = stickValue(80, -80, 60);
    expect(Math.hypot(x, z)).toBeCloseTo(1);
  });
});
