import { MAPS, MAP_IDS, type MapId } from '@helmet-wars/shared';
import { useEffect } from 'react';
import { Icon } from '../icons';
import { MAP_NOTES } from './choices';

/** Quick play asks one thing: where? Picking a map starts the match at once. */
export function QuickMaps({ last, pick, close }: { /** The map played last, highlighted. */ last: MapId; pick(map: MapId): void; close(): void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.code === 'Escape' && close();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [close]);
  return (
    <div className="closer quick-maps" onClick={close}>
      <div className="panel" role="dialog" aria-label="Choose a map" onClick={(e) => e.stopPropagation()}>
        <button className="shut" aria-label="Close" onClick={close}>
          ✕
        </button>
        <h2 className="display">Choose a map</h2>
        <div className="places">
          {MAP_IDS.map((id) => (
            <button key={id} autoFocus={id === last} className={id === last ? 'last' : ''} onClick={() => pick(id)}>
              <img src={`${import.meta.env.BASE_URL}ui/${id}.jpg`} alt="" />
              <b className="display">{MAPS[id].name}</b>
              <small>{MAP_NOTES[id]}</small>
            </button>
          ))}
        </div>
        <button className="secondary display surprise" onClick={() => pick(MAP_IDS[Math.floor(Math.random() * MAP_IDS.length)]!)}>
          <Icon name="sparkle" /> Surprise me
        </button>
      </div>
    </div>
  );
}
