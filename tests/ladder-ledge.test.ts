import { describe, expect, it } from 'vitest';
import { ladderAlong, type MoveState } from '../shared/sim/movement';
import type { Ladder, Solid } from '../shared/sim/world';
import { vec3 } from '../shared/sim/math';

// A ladder on a wall whose face points toward +z, at the origin.
const ladder: Ladder = { id: 'l', position: vec3(0, 0, 0), top: 4, facing: { x: 0, z: 1 } };
// The player stands 2 m to the side of the ladder, wanting to walk toward it along -x.
const stand = (): MoveState => ({ position: vec3(2, 0, 1), velocity: vec3(0, 0, 0), grounded: true } as unknown as MoveState);
const roof = (fromX: number): Solid => ({ min: vec3(fromX, -1, -2), max: vec3(6, 0, 4), kind: 'roof' });

describe('ladder side walk stops at a ledge', () => {
  it('walks along the wall while there is floor to walk on', () => {
    const along = ladderAlong([ladder], stand(), -1, 0, undefined, [roof(0)]);
    expect(along).not.toBeNull();
    expect(along!.x).toBeLessThan(0);
  });

  it('does not walk off the end of the roof', () => {
    // The roof stops at x = 2, right where the player stands: the next step would fall off.
    expect(ladderAlong([ladder], stand(), -1, 0, undefined, [roof(2)])).toBeNull();
  });

  it('keeps the old behaviour when no map is given', () => {
    expect(ladderAlong([ladder], stand(), -1, 0)).not.toBeNull();
  });
});
