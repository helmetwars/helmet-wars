import { ACTIVITY_PAY, MAPS, MODES } from '@helmet-wars/shared';
import type { MatchResult } from '../game/core/Game';
import { Coin, Icon } from './icons';
import { Picture } from './menu/common';

export function Results({ result, again, leave }: { result: MatchResult; again(): void; leave(): void }) {
  const pay = (key: 'coins' | 'xp') =>
    result.kills * ACTIVITY_PAY.eliminations[key] + ACTIVITY_PAY.matches[key] + (result.won ? ACTIVITY_PAY.wins[key] : 0);
  return (
    <div className="results">
      <h2 className={result.won ? 'display win' : 'display'}>{result.winner}</h2>
      <p className="display">{MODES[result.mode].name} · {MAPS[result.map].name}</p>
      <ol>
        {result.scores.map((s) => (
          <li key={s.name} className={s.you ? 'you' : ''}>
            <Picture look={{ helmet: s.helmet }} />
            <b className="display">{s.name}</b>
            <span>{s.kills} {s.kills === 1 ? 'elimination' : 'eliminations'}</span>
            <span>{s.deaths} {s.deaths === 1 ? 'death' : 'deaths'}</span>
            <span className="damage">{Math.round(s.dealt)} dealt · {Math.round(s.taken)} taken</span>
          </li>
        ))}
      </ol>
      <p className="earned">
        <Coin /> +{pay('coins')} <Icon name="star" /> +{pay('xp')} XP
        <span>Accuracy {result.shots ? Math.round((result.hits / result.shots) * 100) : 0}%</span>
        <span>Damage {Math.round(result.dealt)} dealt · {Math.round(result.taken)} taken</span>
      </p>
      <div>
        <button className="primary display" onClick={again}>
          <Icon name="play" /> Play again
        </button>
        <button className="secondary display" onClick={leave}>
          Home
        </button>
      </div>
    </div>
  );
}
