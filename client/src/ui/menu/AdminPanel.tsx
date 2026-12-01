import { useState } from 'react';
import { unlockAll } from '../../game/core/progress';
import { godMode, isAdmin, lookup, setAdmin, setGodMode } from '../../game/core/codes';

/**
 * A tiny panel on the home screen. The admin code turns admin on for this browser; admin can then turn
 * on god mode (offline matches only) and unlock every cosmetic here. Nothing here reaches the server.
 */
export function AdminPanel({ refresh }: { refresh(): void }) {
  const [admin, setOn] = useState(isAdmin);
  const [god, setGod] = useState(godMode);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');

  if (!admin) {
    return (
      <form
        className="admin-tiny"
        onSubmit={async (e) => {
          e.preventDefault();
          const outcome = await lookup(typed);
          setTyped('');
          if (outcome.kind === 'admin') {
            setAdmin(true);
            setOn(true);
          } else if (outcome.kind === 'decoy') {
            setNote('haha got fooled');
          }
        }}
      >
        <input className="admin-code" type="password" value={typed} placeholder="·" aria-label="Admin" onChange={(e) => setTyped(e.target.value)} />
      </form>
    );
  }

  return (
    <div className="admin-tiny on">
      <label>
        <input
          type="checkbox"
          checked={god}
          onChange={(e) => {
            setGodMode(e.target.checked);
            setGod(e.target.checked);
          }}
        />
        God mode
      </label>
      <button
        onClick={() => {
          unlockAll();
          refresh();
          setNote('All unlocked');
        }}
      >
        Unlock all
      </button>
      <button
        onClick={() => {
          setAdmin(false);
          setGodMode(false);
          setOn(false);
          setGod(false);
        }}
      >
        Off
      </button>
      {note && <small>{note}</small>}
    </div>
  );
}
