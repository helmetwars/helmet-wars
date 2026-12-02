import { describe, expect, it } from 'vitest';
import { isNameAllowed } from '../shared';

describe('name checker', () => {
  it('catches scrambles and near misses of blocked words', () => {
    expect(isNameAllowed('ngiagaaaaa')).toBe(false);
    expect(isNameAllowed('niggr')).toBe(false);
    expect(isNameAllowed('N1gg4')).toBe(false);
    expect(isNameAllowed('Assblaster9000')).toBe(false);
  });
  it('lets ordinary names through', () => {
    for (const name of ['Diego', 'Essex', 'Ruben', 'Christina', 'Sheridan', 'Taze', 'hereisaname', 'Pizza', 'GOOGLE']) {
      expect(isNameAllowed(name)).toBe(true);
    }
  });
});
