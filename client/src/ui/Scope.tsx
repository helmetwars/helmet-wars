import type { ScopeState } from '../game/core/Game';

/** The view through a scope. Drawn on a 100 x 100 field centred on the screen. */
export function Scope({ scope }: { scope: ScopeState }) {
  const sniper = scope.kind === 'sniper';
  const marks = [4, 8, 12, 16, 20];
  return (
    <div className={`scope ${scope.kind}`}>
      <svg viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid meet">
        {sniper ? (
          <>
            {/* Everything outside the lens is blacked out; the wide path covers any screen shape. */}
            <path className="mask" fillRule="evenodd" d="M-400 -400H400V400H-400Z M0 -47a47 47 0 1 0 .01 0Z" />
            <circle className="rim" r="47" />
            <circle className="inner" r="45.6" />
            <path className="thick" d="M-47 0H-24 M24 0H47 M0 24V47" />
            <path className="thin" d="M-24 0H-1.6 M1.6 0H24 M0 1.6V24 M0 -47V-1.6" />
            {marks.map((m) => (
              <g key={m} className="thin">
                <path d={`M${m} -.9V.9 M${-m} -.9V.9`} />
                {/* Range marks below the centre. */}
                <path d={`M${-1.6 + m * 0.03} ${m}H${1.6 - m * 0.03}`} />
              </g>
            ))}
          </>
        ) : (
          <>
            <circle className="rim" r="24" />
            <circle className="ring" r="7" />
            <path className="thick" d="M-24 0H-14 M14 0H24 M0 14V24" />
            <path className="thin" d="M-14 0H-7 M7 0H14 M0 7V14" />
          </>
        )}
        <circle className="dot" r={sniper ? 0.42 : 0.55} />
        {scope.chambering > 0 && <circle className="cycle" r="3" pathLength="1" strokeDasharray={`${scope.chambering} 1`} />}
      </svg>
      <div className="readout left">
        <strong>{scope.zoom}×</strong>
        {scope.zooms > 1 && <small>Wheel to zoom</small>}
      </div>
      <div className="readout right">
        <strong>{scope.range === null ? '— m' : `${scope.range} m`}</strong>
        <small>{scope.chambering > 0 ? 'Chambering' : 'Ready'}</small>
      </div>
      <div className={scope.steadying ? 'breath held' : 'breath'}>
        <span>
          <i style={{ width: `${scope.breath * 100}%` }} />
        </span>
        <small>{scope.steadying ? 'Holding breath' : 'Hold C to steady'}</small>
      </div>
    </div>
  );
}
