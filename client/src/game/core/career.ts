/** One player's totals on the leaderboard, as the page reads them. */
export interface Career {
  name: string;
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  /** Seconds played in all their matches. */
  seconds: number;
}

/** The numbers a career panel shows, worked out from the totals. Divisions never fail. */
export function careerOf(c: Career) {
  const minutes = c.seconds / 60;
  return {
    winRate: c.matches ? Math.round((c.wins / c.matches) * 100) : 0,
    ratio: c.deaths ? c.kills / c.deaths : c.kills,
    minutes,
    minutesPerMatch: c.matches ? minutes / c.matches : 0,
    killsPerMinute: minutes ? c.kills / minutes : 0,
  };
}
