/** Most kills or deaths one match may add. Real matches stay far below this. */
export const MAX_PER_MATCH = 60;

/** Most seconds one match may add: longer than any mode runs. */
export const MAX_SECONDS = 3600;

export interface Submission {
  name: string;
  won: boolean;
  kills: number;
  deaths: number;
  /** Seconds in the match. */
  seconds: number;
}

const whole = (n: number) => (Number.isFinite(n) ? Math.min(MAX_PER_MATCH, Math.max(0, Math.floor(n))) : 0);

/** Trims the name, drops anything that is not a printable character, and caps every number. */
export function cleanSubmission(raw: Submission): Submission {
  const name = raw.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 32) || 'Player';
  const seconds = Number.isFinite(raw.seconds) ? Math.min(MAX_SECONDS, Math.max(0, Math.floor(raw.seconds))) : 0;
  return { name, won: !!raw.won, kills: whole(raw.kills), deaths: whole(raw.deaths), seconds };
}
