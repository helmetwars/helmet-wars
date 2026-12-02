import { useEffect, useState } from 'react';
import { Icon } from '../icons';
import { careerOf, type Career } from '../../game/core/career';
import { Panel, type MenuProps } from './common';

/** Where the leaderboard table lives. Both are public by design; the row-level security allows reading only. */
const SUPABASE_URL = ((import.meta.env?.VITE_SUPABASE_URL as string | undefined) ?? '').trim().replace(/\/$/, '');
const SUPABASE_KEY = ((import.meta.env?.VITE_SUPABASE_KEY as string | undefined) ?? '').trim();

type Row = Career;

type State = { status: 'off' } | { status: 'loading' } | { status: 'error' } | { status: 'ready'; rows: Row[] };

/** The best players from online matches, with every name that has played one. */
export function LeaderboardPage({ profile }: MenuProps) {
  // This device's own matches, bot and online alike.
  const history = profile.history;
  const yours = {
    matches: history.length,
    wins: history.filter((m) => m.won).length,
    kills: history.reduce((sum, m) => sum + m.kills, 0),
    deaths: history.reduce((sum, m) => sum + m.deaths, 0),
  };
  const [state, setState] = useState<State>(SUPABASE_URL && SUPABASE_KEY ? { status: 'loading' } : { status: 'off' });
  const [reload, setReload] = useState(0);
  /** The player whose career is open below the table. */
  const [picked, setPicked] = useState<Row | null>(null);

  useEffect(() => {
    if (!SUPABASE_URL || !SUPABASE_KEY) return;
    let live = true;
    setState({ status: 'loading' });
    // Most kills first, from bot and online matches alike.
    const query = 'select=name,matches,wins,kills,deaths,seconds&order=kills.desc,deaths.asc&limit=100';
    fetch(`${SUPABASE_URL}/rest/v1/leaderboard?${query}`, {
      headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${SUPABASE_KEY}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })
      .then((r) => (r.ok ? (r.json() as Promise<Row[]>) : Promise.reject(new Error(String(r.status)))))
      .then((rows) => live && setState({ status: 'ready', rows }))
      .catch(() => live && setState({ status: 'error' }));
    return () => {
      live = false;
    };
  }, [reload]);

  return (
    <div className="room-page leaderboard">
      <header>
        <h1 className="display">Leaderboard</h1>
      </header>
      <p className="board-note">Bot, offline and online matches all count. Online results are checked by the server; the rest are reported by each browser.</p>
      <Panel icon="person" title="Your record on this device">
        <p className="status">
          {yours.matches} matches · {yours.wins} wins · {yours.kills} kills · {yours.deaths} deaths
        </p>
      </Panel>
      <Panel icon="people" title="Best players" action={<button className="view display" onClick={() => setReload((n) => n + 1)}>Refresh</button>}>
        {state.status === 'off' && <p className="status">The leaderboard is not connected yet.</p>}
        {state.status === 'loading' && <p className="status">Loading…</p>}
        {state.status === 'error' && <p className="status bad">Could not load the leaderboard. Try Refresh.</p>}
        {state.status === 'ready' && !state.rows.length && <p className="status">No online matches recorded yet.</p>}
        {state.status === 'ready' && state.rows.length > 0 && (
          <table className="board">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Kills</th>
                <th>Deaths</th>
                <th>Wins</th>
                <th>Matches</th>
              </tr>
            </thead>
            <tbody>
              {state.rows.map((row, i) => (
                <tr key={row.name}>
                  <td>{i + 1}</td>
                  <td>
                    <button className="link-button" onClick={() => setPicked(row)}>
                      {i === 0 && <Icon name="crown" />} {row.name}
                    </button>
                  </td>
                  <td>{row.kills}</td>
                  <td>{row.deaths}</td>
                  <td>{row.wins}</td>
                  <td>{row.matches}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      {picked && (
        <Panel icon="person" title={`Career: ${picked.name}`} action={<button className="view display" onClick={() => setPicked(null)}>Close</button>}>
          <CareerTable row={picked} />
        </Panel>
      )}
    </div>
  );
}

/** Everything in one player's career: totals and the figures worked out from them. */
function CareerTable({ row }: { row: Row }) {
  const c = careerOf(row);
  return (
    <table className="board career">
      <tbody>
        <tr><th>Matches</th><td>{row.matches}</td></tr>
        <tr><th>Wins</th><td>{row.wins} ({c.winRate}%)</td></tr>
        <tr><th>Kills</th><td>{row.kills}</td></tr>
        <tr><th>Deaths</th><td>{row.deaths}</td></tr>
        <tr><th>Kills per death</th><td>{c.ratio.toFixed(2)}</td></tr>
        <tr><th>Hours played</th><td>{(c.minutes / 60).toFixed(1)}</td></tr>
        <tr><th>Minutes played</th><td>{c.minutes.toFixed(1)}</td></tr>
        <tr><th>Minutes per match</th><td>{c.minutesPerMatch.toFixed(1)}</td></tr>
        <tr><th>Kills per minute</th><td>{c.killsPerMinute.toFixed(2)}</td></tr>
      </tbody>
    </table>
  );
}
