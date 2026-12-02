/**
 * Player names. A name is refused when, after tidying tricks are undone (numbers and symbols for letters,
 * repeated letters, sounds spelled differently), it still contains a rude word.
 */

/** Rude words, written in their plain form. Checked after the tricks below are undone. */
const BLOCKED = ['nigg', 'assblaster', 'fuck', 'fck', 'shit', 'bitch', 'btch', 'cunt', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'rape', 'rapist', 'nazi', 'hitler', 'porn', 'dick', 'cock', 'pussy', 'whore', 'slut', 'bastard', 'kike', 'spic', 'chink', 'gook', 'wetback', 'tranny', 'dyke', 'twat', 'wank', 'prick', 'jizz', 'anus', 'boob', 'tits', 'penis', 'vagina', 'nude', 'nsfw', 'hentai', 'molest', 'pedo', 'pedophile', 'incest', 'terrorist', 'jihad', 'kys', 'stfu', 'gtfo', 'dumbass', 'asshole', 'arsehole', 'motherfucker', 'bullshit', 'cocksucker', 'dildo', 'dipshit', 'shitface'];

/** Digits and symbols that stand in for letters. */
const LOOKALIKES: [RegExp, string][] = [
  [/[@4]/g, "a"],
  [/3/g, "e"],
  [/[1!|]/g, "i"],
  [/0/g, "o"],
  [/[5$]/g, "s"],
  [/7/g, "t"],
];

/** Sounds spelled another way, checked after the letters are tidied. */
const SOUNDS: [RegExp, string][] = [
  [/ph/g, "f"],
  [/ck/g, "k"],
];

/** Lower case; look-alike symbols as letters; only letters kept; repeats collapsed; sounds folded. */
export function plain(name: string): string {
  let text = name.toLowerCase();
  for (const [from, to] of LOOKALIKES) text = text.replace(from, to);
  text = text.replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
  for (const [from, to] of SOUNDS) text = text.replace(from, to);
  return text;
}

/** True when the name is fine to use. */
export function isNameAllowed(name: string): boolean {
  const text = plain(name);
  // A word also counts when its letters are separated (f.u.c.k) or padded with other letters.
  return !BLOCKED.some((word) => text.includes(plain(word)));
}

/** The name as it will be kept: trimmed, cut to 32 letters, with markup removed. Falls back to 'Player'. */
export function cleanName(name: string): string {
  const kept = (typeof name === 'string' ? name : '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 32);
  return kept && isNameAllowed(kept) ? kept : 'Player';
}

/** A name as it is shown on the leaderboard: a flagged name keeps its first half and the rest becomes *, so it stays readable. */
export function censored(name: string): string {
  if (isNameAllowed(name)) return name;
  const keep = Math.ceil(name.length / 2);
  return name
    .split('')
    .map((ch, i) => (i < keep || ch === ' ' ? ch : '*'))
    .join('');
}
