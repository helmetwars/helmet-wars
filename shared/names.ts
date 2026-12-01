/**
 * Player names. A name is refused when, after tidying tricks are undone (numbers and symbols for letters,
 * repeated letters, sounds spelled differently), it still contains a rude word.
 */

/** Rude words, written in their plain form. Checked after the tricks below are undone. */
const BLOCKED = ['fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'rape', 'nazi', 'hitler', 'porn', 'dick', 'pussy', 'whore', 'slut', 'bastard', 'kike'];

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

/** The name as it will be kept: trimmed, cut to 16 letters, with markup removed. Falls back to 'Player'. */
export function cleanName(name: string): string {
  const kept = (typeof name === 'string' ? name : '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16);
  return kept && isNameAllowed(kept) ? kept : 'Player';
}
