import type { Kill } from '../game/core/Game';
import { Icon } from './icons';

const MULTI = ['', '', 'Double kill!', 'Triple kill!', 'Quad kill!'];
const STREAKS: Record<number, string> = { 3: 'On a roll!', 5: 'Unstoppable!', 8: 'Legendary!' };

/** The moment you eliminate someone. */
export function KillBanner({ kill }: { kill: Kill }) {
  const cheer = (kill.multi > 1 ? (MULTI[kill.multi] ?? 'Rampage!') : '') || STREAKS[kill.streak] || '';
  return (
    <div className="kill-banner" role="status">
      {cheer && <strong className="display">{cheer}</strong>}
      <p className="display">
        <Icon name="skull" /> Eliminated <b>{kill.name}</b>
      </p>
      <small>
        {kill.weapon} · health restored{kill.streak > 1 ? ` · streak ${kill.streak}` : ''}
      </small>
    </div>
  );
}
