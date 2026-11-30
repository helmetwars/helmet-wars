import { FRIEND, isFriendCode } from '@helmet-wars/shared';

/** A friend you added by their code. The name is the last one they played under. */
export interface Friend {
  code: string;
  name: string;
}

/** Friends kept in one browser: enough for a party, not a contact list. */
export const MAX_FRIENDS = 8;

const ME = 'helmet-wars.friend-code';
const LIST = 'helmet-wars.friends';

/** Your friend code: made once and kept in this browser. Friends type it to add you. */
let made = '';
export function myFriendCode(): string {
  if (made) return made;
  try {
    const saved = localStorage.getItem(ME);
    if (isFriendCode(saved)) return (made = saved);
  } catch {
    // Storage is blocked: the code lasts for this visit only.
  }
  // Random bytes above the last even multiple of the alphabet size are skipped, so every letter is equally likely.
  const size = FRIEND.alphabet.length;
  const limit = 256 - (256 % size);
  const picked: string[] = [];
  const byte = new Uint8Array(1);
  while (picked.length < FRIEND.length) {
    crypto.getRandomValues(byte);
    if (byte[0]! < limit) picked.push(FRIEND.alphabet[byte[0]! % size]!);
  }
  made = picked.join('');
  try {
    localStorage.setItem(ME, made);
  } catch {
    // Not saved; see above.
  }
  return made;
}

export function loadFriends(): Friend[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(LIST) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((f): f is Friend => !!f && typeof f === 'object' && isFriendCode((f as Friend).code) && typeof (f as Friend).name === 'string')
      .slice(0, MAX_FRIENDS);
  } catch {
    return [];
  }
}

export function saveFriends(friends: Friend[]): void {
  try {
    localStorage.setItem(LIST, JSON.stringify(friends.slice(0, MAX_FRIENDS)));
  } catch {
    // Storage is blocked: the list lasts for this visit only.
  }
}

/** Adds a friend by code. Returns what went wrong, or '' when it worked. */
export function addFriend(friends: Friend[], code: string): { friends: Friend[]; error: string } {
  const typed = code.trim().toUpperCase();
  if (!isFriendCode(typed)) return { friends, error: `A friend code is ${FRIEND.length} letters or numbers.` };
  if (typed === myFriendCode()) return { friends, error: 'That is your own code.' };
  if (friends.some((f) => f.code === typed)) return { friends, error: 'You already have that friend.' };
  if (friends.length >= MAX_FRIENDS) return { friends, error: `You can have up to ${MAX_FRIENDS} friends.` };
  const next = [...friends, { code: typed, name: typed }];
  saveFriends(next);
  return { friends: next, error: '' };
}

export function removeFriend(friends: Friend[], code: string): Friend[] {
  const next = friends.filter((f) => f.code !== code);
  saveFriends(next);
  return next;
}
