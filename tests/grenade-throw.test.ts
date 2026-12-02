import { describe, expect, it } from 'vitest';
import { SCRAPYARD, TICK_DT, createPracticeState, stepGrenades, stepPractice, throwGrenade, vec3, type Blast } from '../shared';

describe('grenades in practice', () => {
  it('a pickup arms Q, and a thrown grenade goes off on the map', () => {
    const s = createPracticeState(SCRAPYARD);
    const frag = s.pickups.find((p) => p.kind === 'frag')!;
    stepPractice(SCRAPYARD, s, frag.position, TICK_DT);
    expect([s.carriedKind, s.carried]).toEqual(['frag', 3]);

    const eye = vec3(frag.position.x, frag.position.y + 1.6, frag.position.z);
    throwGrenade(s, s.carriedKind, 'you', eye, vec3(1, 0, 0));
    expect(s.grenades).toHaveLength(1);

    const blasts: Blast[] = [];
    for (let i = 0; i < 60 * 10 && s.grenades.length > 0; i++) blasts.push(...stepGrenades(s, SCRAPYARD.solids, TICK_DT));
    expect(blasts).toHaveLength(1);
    expect(blasts[0]!.owner).toBe('you');
  });
});
