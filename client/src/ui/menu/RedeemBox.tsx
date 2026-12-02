import { cosmetic } from '@helmet-wars/shared';
import { useState } from 'react';
import { grantItem } from '../../game/core/progress';
import { lookup, markRedeemed, redeemed, setAdmin } from '../../game/core/codes';

/** Type a redeem code to unlock a rare item. Codes work once per browser. */
export function RedeemBox({ refresh }: { refresh(): void }) {
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<'good' | 'bad'>('bad');

  const redeem = async () => {
    const outcome = await lookup(typed);
    setTyped('');
    if (outcome.kind === 'reward') {
      if (redeemed().includes(outcome.reward)) return say('You already used this code.', 'bad');
      grantItem(outcome.reward);
      markRedeemed(outcome.reward);
      refresh();
      return say(`Congrats! You got: ${cosmetic(outcome.reward)?.name ?? outcome.reward}`, 'good');
    }
    if (outcome.kind === 'joke') return say(outcome.text, 'bad');
    if (outcome.kind === 'admin') {
      // The admin code works here too: it turns on admin for this browser.
      setAdmin(true);
      refresh();
      return say('Congrats! Admin is on. Reopen this page to see the admin tools.', 'good');
    }
    if (outcome.kind === 'decoy') return say('haha got fooled', 'bad');
    say('That code does not exist.', 'bad');
  };

  const say = (text: string, which: 'good' | 'bad') => {
    setTone(which);
    setMessage(text);
  };

  return (
    <form
      className="redeem"
      onSubmit={(e) => {
        e.preventDefault();
        if (typed.trim()) void redeem();
      }}
    >
      <span className="display">Redeem code</span>
      <input className="display" value={typed} placeholder="HW-XXXX-XXXX" aria-label="Redeem code" onChange={(e) => setTyped(e.target.value)} />
      <button className="display" disabled={!typed.trim()}>
        Redeem
      </button>
      {message && (
        <p className={tone === 'good' ? 'status good' : 'status bad'} role="status">
          {message}
        </p>
      )}
    </form>
  );
}
