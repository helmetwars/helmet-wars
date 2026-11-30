import { useState } from 'react';

/** The first thing a new player sees in this browser: a name, saved on this device. */
export function NameFirst({ save }: { save(name: string): void }) {
  const [typed, setTyped] = useState('');
  const name = typed.replace(/[<>]/g, '').trim().slice(0, 16);
  return (
    <div className="name-first" role="dialog" aria-modal="true" aria-labelledby="name-first-title">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name) save(name);
        }}
      >
        <h2 id="name-first-title" className="display">
          Choose your name
        </h2>
        <p>Other players see this name in matches. It is saved on this device.</p>
        <input className="display" autoFocus value={typed} maxLength={16} placeholder="Your name" aria-label="Your name" onChange={(e) => setTyped(e.target.value)} />
        <button className="primary display" disabled={!name}>
          Start playing
        </button>
      </form>
    </div>
  );
}
