import { describe, expect, it } from 'vitest';
import { SIDE_COLORS, SIDE_NAMES, sideColor, sideName } from '../client/src/game/core/teams';

describe('team colours and names', () => {
  it('keeps blue and red for sides 0 and 1', () => {
    expect(sideColor(0)).toBe('#35b8ff');
    expect(sideColor(1)).toBe('#ff5a3c');
    expect(sideName(0)).toBe('blue');
    expect(sideName(1)).toBe('red');
  });

  it('gives every side up to seven its own colour and name', () => {
    expect(new Set(SIDE_COLORS).size).toBe(7);
    expect(new Set(SIDE_NAMES).size).toBe(7);
    for (let side = 0; side < 7; side++) expect(sideColor(side)).toBe(SIDE_COLORS[side]);
  });

  it('falls back safely past the last side', () => {
    expect(sideColor(9)).toBe(SIDE_COLORS[0]);
    expect(sideName(9)).toBe('side 10');
  });
});
