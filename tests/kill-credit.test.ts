import { describe, expect, it } from 'vitest';
import { FREE_FOR_ALL, Match, vec3, type MapDefinition, type MatchEvent } from '../shared';

/** An empty field: nothing stands in the way of anyone. */
const flat: MapDefinition = {
  id: 'test',
  name: 'Test',
  solids: [{ kind: 'ground', min: vec3(-100, -1, -100), max: vec3(100, 0, 100) }],
  spawns: [{ position: vec3(0, 0, 0), yaw: 0 }],
  nav: [],
  jumpPads: [],
  marks: [],
  stripes: [],
  modeSpots: { hill: [0, 0], bases: [[-5, 0], [5, 0]] },
  props: [],
  vehicles: [],
  lights: [],
  objectives: [],
  items: [],
  stations: [],
  destructibles: [],
  ziplines: [],
  ladders: [],
};

const eliminatedBy = (events: MatchEvent[]) => events.find((e) => e.type === 'eliminated');

describe('who gets the kill', () => {
  it('goes to the player who dealt the most damage, not the one who landed the last blow', () => {
    const match = new Match(flat, FREE_FOR_ALL, 3);
    match.addPlayer('a', 'A');
    match.addPlayer('b', 'B');
    match.addPlayer('v', 'V');
    for (const id of ['a', 'b', 'v']) match.players.get(id)!.protection = 0;

    // A hits for most of the damage, then B lands the final blow.
    match.damage('a', 'v', 70);
    match.damage('b', 'v', 20);
    const events = match.damage('b', 'v', 40);
    const kill = eliminatedBy(events);

    expect(kill).toBeDefined();
    expect(kill).toMatchObject({ attackerId: 'a', victimId: 'v' });
    expect(match.players.get('a')!.kills).toBe(1);
    expect(match.players.get('b')!.kills).toBe(0);
  });

  it('goes to the last blow when the damage is level', () => {
    const match = new Match(flat, FREE_FOR_ALL, 3);
    match.addPlayer('a', 'A');
    match.addPlayer('b', 'B');
    match.addPlayer('v', 'V');
    for (const id of ['a', 'b', 'v']) match.players.get(id)!.protection = 0;

    match.damage('a', 'v', 50);
    const events = match.damage('b', 'v', 150);
    expect(eliminatedBy(events)).toMatchObject({ attackerId: 'b' });
  });

  it('is not a kill when nobody else hurt the victim', () => {
    const match = new Match(flat, FREE_FOR_ALL, 3);
    match.addPlayer('v', 'V');
    match.players.get('v')!.protection = 0;
    const events = match.damage(null, 'v', 500);
    expect(eliminatedBy(events)).toMatchObject({ attackerId: null });
    expect(vec3(0, 0, 0)).toBeDefined();
  });
});
