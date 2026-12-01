/**
 * Redeem codes and the admin code. Only hashes are stored in the game, so the codes are not written out
 * in the source. Anyone can still try codes, so the codes are for fun and a few rare items, not for
 * anything that touches online play. Real codes unlock one cosmetic each, once per browser.
 */
import data from './codes.json';

export type Outcome =
  | { kind: 'reward'; reward: string }
  | { kind: 'joke'; text: string }
  | { kind: 'admin' }
  /** The decoy admin code: looks right, does nothing. */
  | { kind: 'decoy' }
  | { kind: 'none' };

/** Upper case letters and digits only, so dashes, spaces and case do not matter. */
export const normalise = (text: string): string => text.toUpperCase().replace(/[^A-Z0-9]/g, '');

export async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalise(text)));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** What a typed code does. */
export async function lookup(typed: string): Promise<Outcome> {
  const key = await sha256(typed);
  if (key === data.admin) return { kind: 'admin' };
  if (key === data.decoy) return { kind: 'decoy' };
  const hit = data.codes.find((c) => c.h === key);
  if (!hit) return { kind: 'none' };
  if ('reward' in hit && hit.reward) return { kind: 'reward', reward: hit.reward };
  return { kind: 'joke', text: 'joke' in hit && hit.joke ? hit.joke : 'haha u got scammed boy' };
}

const REDEEMED = 'helmet-wars.redeemed';
const ADMIN = 'helmet-wars.admin';

/** The codes this browser has already used. */
export function redeemed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(REDEEMED) ?? '[]') as string[];
  } catch {
    return [];
  }
}

export function markRedeemed(reward: string): void {
  try {
    localStorage.setItem(REDEEMED, JSON.stringify([...new Set([...redeemed(), reward])]));
  } catch {
    // Not saved: the code could be used again on this visit only.
  }
}

/** Admin is switched on for this browser by the admin code. It only changes things on this device. */
export const isAdmin = (): boolean => {
  try {
    return localStorage.getItem(ADMIN) === '1';
  } catch {
    return false;
  }
};

const GOD = 'helmet-wars.god';

/** God mode: offline bot matches only. The server decides online matches, so it cannot be used there. */
export const godMode = (): boolean => {
  try {
    return localStorage.getItem(GOD) === '1';
  } catch {
    return false;
  }
};

export function setGodMode(on: boolean): void {
  try {
    if (on) localStorage.setItem(GOD, '1');
    else localStorage.removeItem(GOD);
  } catch {
    // Not saved: god mode lasts for this visit.
  }
}

export function setAdmin(on: boolean): void {
  try {
    if (on) localStorage.setItem(ADMIN, '1');
    else localStorage.removeItem(ADMIN);
  } catch {
    // Not saved: admin lasts for this visit.
  }
}
