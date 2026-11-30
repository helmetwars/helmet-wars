import { describe, expect, it } from 'vitest';
import { LOW_PRESET, isLowEnd } from '../client/src/game/core/perf';

const desktop = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)';
const chromebook = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)';

describe('low-end devices', () => {
  it('treats a Chromebook as low-end whatever its hardware reports', () => {
    expect(isLowEnd({ cores: 8, memory: 8, agent: chromebook })).toBe(true);
  });

  it('treats a machine with four or fewer cores as low-end', () => {
    expect(isLowEnd({ cores: 4, memory: 16, agent: desktop })).toBe(true);
    expect(isLowEnd({ cores: 8, memory: 16, agent: desktop })).toBe(false);
  });

  it('treats a machine with four gigabytes or less of memory as low-end', () => {
    expect(isLowEnd({ cores: 8, memory: 4, agent: desktop })).toBe(true);
    expect(isLowEnd({ cores: 8, memory: 8, agent: desktop })).toBe(false);
  });

  it('assumes a capable machine when the browser does not say', () => {
    expect(isLowEnd({ agent: desktop })).toBe(false);
  });

  it('turns off the graphics that cost the most', () => {
    expect(LOW_PRESET).toEqual({ quality: 'low', shadows: false, glow: false, extraShading: false, dusk: false });
  });
});
