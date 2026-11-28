import { useState } from 'react';
import { redeemCode } from '../game/core/progress';
import { Icon } from './icons';

/**
 * The admin code box at the bottom of the screen. Folded away until pressed; once admin is open it
 * becomes the way back to the controls.
 */
export function AdminCode({ admin, unlocked, controls }: { admin: boolean; unlocked(): void; controls?(): void }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  if (admin) {
    return controls ? (
      <div className="admin-code">
        <button type="button" onClick={controls}>
          <Icon name="wrench" /> Admin controls
        </button>
      </div>
    ) : null;
  }
  if (!open) {
    return (
      <div className="admin-code">
        <button type="button" onClick={() => setOpen(true)}>
          <Icon name="lock" /> Admin code
        </button>
      </div>
    );
  }
  return (
    <form
      className="admin-code"
      onSubmit={(e) => {
        e.preventDefault();
        if (!redeemCode(code)) return setWrong(true);
        setCode('');
        setOpen(false);
        unlocked();
      }}
      // Typing here must not steer the game or close the pause menu.
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <input
        autoFocus
        type="password"
        inputMode="numeric"
        value={code}
        maxLength={24}
        placeholder="Enter code"
        aria-label="Admin code"
        onChange={(e) => {
          setCode(e.target.value);
          setWrong(false);
        }}
      />
      <button disabled={!code.trim()}>Unlock</button>
      <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
        ✕
      </button>
      {wrong && <em role="status">That code does not work.</em>}
    </form>
  );
}
