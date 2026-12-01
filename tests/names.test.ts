import { describe, expect, it } from 'vitest';
import { cleanName, isNameAllowed } from '../shared';

describe('player names', () => {
  it('allows ordinary names', () => {
    expect(isNameAllowed('Ruben')).toBe(true);
    expect(isNameAllowed('Sprocket')).toBe(true);
  });

  it('refuses rude words, including tricked spellings', () => {
    expect(isNameAllowed('f u c k')).toBe(false);
    expect(isNameAllowed('Sh1t')).toBe(false);
    expect(isNameAllowed('biiitch')).toBe(false);
    expect(isNameAllowed('xX_FuCk_Xx')).toBe(false);
  });

  it('falls back to Player for a refused or empty name', () => {
    expect(cleanName('  ')).toBe('Player');
    expect(cleanName('fuck')).toBe('Player');
    expect(cleanName(' <b>Ann</b> ')).toBe('bAnn/b');
  });
});
