/**
 * Sends a finished bot or offline match to the leaderboard. Results come from this browser, so anyone
 * can fake them: the numbers are capped here, and online matches are the only ones the server checks.
 * The owner accepted this on 2026-11-30 (see CLAUDE.md).
 */

/** Most kills or deaths one match may add. Real matches stay far below this. */
export const MAX_PER_MATCH = 60;

export interface Submission {
  name: string;
  won: boolean;
  kills: number;
  deaths: number;
}

const SUPABASE_URL = ((import.meta.env?.VITE_SUPABASE_URL as string | undefined) ?? '').trim().replace(/\/$/, '');
const SUPABASE_KEY = ((import.meta.env?.VITE_SUPABASE_KEY as string | undefined) ?? '').trim();

const whole = (n: number) => (Number.isFinite(n) ? Math.min(MAX_PER_MATCH, Math.max(0, Math.floor(n))) : 0);

/** Trims the name, drops anything that is not a printable character, and caps every number. */
export function cleanSubmission(raw: Submission): Submission {
  const name = raw.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16) || 'Player';
  return { name, won: !!raw.won, kills: whole(raw.kills), deaths: whole(raw.deaths) };
}

/** Sends one match. Does nothing when the leaderboard is not connected. Never throws. */
export async function submitResult(raw: Submission): Promise<void> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return;
  const r = cleanSubmission(raw);
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_result`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${SUPABASE_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_name: r.name, p_won: r.won, p_kills: r.kills, p_deaths: r.deaths }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // Offline or blocked: the match still counts on this device.
  }
}
