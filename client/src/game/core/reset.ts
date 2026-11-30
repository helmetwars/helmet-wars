/**
 * Everything the game saves in a browser starts with this prefix: settings, progress, friends.
 * Bump `RESET_ID` to clear them all the next time anyone opens the game (a fresh start for everyone).
 */
const PREFIX = 'helmet-wars.';
const RESET_KEY = 'helmet-wars.reset';
const NAMED_KEY = 'helmet-wars.named';
export const RESET_ID = '2026-11-30';

/** Clears saved data once for each new RESET_ID, so every player starts again with a name prompt. */
export function applyReset(): void {
  try {
    if (localStorage.getItem(RESET_KEY) === RESET_ID) return;
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
    localStorage.setItem(RESET_KEY, RESET_ID);
  } catch {
    // Storage is blocked: nothing is saved, so there is nothing to reset.
  }
}

/** Whether this browser has been given a player name yet. */
export function hasName(): boolean {
  try {
    return localStorage.getItem(NAMED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markNamed(): void {
  try {
    localStorage.setItem(NAMED_KEY, '1');
  } catch {
    // Not saved: the prompt will ask again next visit.
  }
}
