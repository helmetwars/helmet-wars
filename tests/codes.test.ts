import { describe, expect, it } from 'vitest';
import { COSMETICS } from '../shared';
import data from '../client/src/game/core/codes.json';
import { lookup, normalise } from '../client/src/game/core/codes';

describe('redeem codes', () => {
  it('has twenty codes, ten of them real', () => {
    expect(data.codes).toHaveLength(20);
    expect(data.codes.filter((c) => 'reward' in c)).toHaveLength(10);
  });

  it('gives each real code a different mythic item that exists', () => {
    const rewards = data.codes.flatMap((c) => ('reward' in c ? [c.reward] : []));
    expect(new Set(rewards).size).toBe(rewards.length);
    for (const id of rewards) expect(COSMETICS.find((c) => c.id === id)?.rarity, id).toBe('mythic');
  });

  it('stores hashes only, never plain codes', () => {
    for (const c of data.codes) expect(c.h).toMatch(/^[0-9a-f]{64}$/);
    expect(data.admin).toMatch(/^[0-9a-f]{64}$/);
  });

  it('ignores case, dashes and spaces', () => {
    expect(normalise(' hw-ab3d 9xyz ')).toBe('HWAB3D9XYZ');
  });

  it('says nothing for a code that is not on the list', async () => {
    expect(await lookup('NOT-A-REAL-CODE-0000')).toEqual({ kind: 'none' });
  });
});
