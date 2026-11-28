import { COSMETICS, type ItemType } from '../game-config/cosmetics';
import type { HelmetId } from '../types';

/** Cosmetic ids a player wears, so others can see them. Looks only. */
export interface Look {
  skin: string;
  wrap: string;
  tool: string;
  tracer: string;
  finisher: string;
}

export const NO_LOOK: Look = { skin: '', wrap: '', tool: '', tracer: '', finisher: '' };

/** A bot's outfit: often something from the shop, sometimes plain. */
export function botLook(helmet: HelmetId, rng: () => number): Look {
  const pick = (type: ItemType, chance: number) => {
    const choices = COSMETICS.filter((c) => c.type === type && (type !== 'skin' || c.helmet === helmet));
    return rng() < chance && choices.length ? choices[Math.floor(rng() * choices.length)]!.id : '';
  };
  return { skin: pick('skin', 0.6), wrap: pick('wrap', 0.5), tool: pick('tool', 0.85), tracer: pick('tracer', 0.7), finisher: pick('finisher', 0.6) };
}
