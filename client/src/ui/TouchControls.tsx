import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { HudState } from '../game/core/Game';
import type { Action, PlayerInput } from '../game/movement/input';
import { stickValue } from '../game/core/stick';
import { Icon, type IconName } from './icons';

const RADIUS = 62;

/** A key press by another name, for the few things the screens listen for themselves. */
const key = (code: string) => window.dispatchEvent(new KeyboardEvent('keydown', { code }));

/** Follows one finger from the moment it lands until it lifts, wherever it goes. */
function finger(on: { down?(e: ReactPointerEvent): void; move?(dx: number, dy: number, e: ReactPointerEvent): void; up?(): void }) {
  const last = { id: -1, x: 0, y: 0 };
  const end = (e: ReactPointerEvent) => {
    if (e.pointerId !== last.id) return;
    last.id = -1;
    on.up?.();
  };
  return {
    onPointerDown: (e: ReactPointerEvent) => {
      if (last.id !== -1) return;
      e.preventDefault();
      // Capture can be refused for pointers made by scripts; the buttons still work without it.
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      Object.assign(last, { id: e.pointerId, x: e.clientX, y: e.clientY });
      on.down?.(e);
    },
    onPointerMove: (e: ReactPointerEvent) => {
      if (e.pointerId !== last.id) return;
      on.move?.(e.clientX - last.x, e.clientY - last.y, e);
      Object.assign(last, { x: e.clientX, y: e.clientY });
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
}

function Button({ input, action, className, label, icon, children, off, drag }: { input: PlayerInput; action: Action; className: string; label: string; icon?: IconName; children?: ReactNode; off?: boolean; /** Sliding the finger also turns you. */ drag?: boolean }) {
  const [down, setDown] = useState(false);
  const handlers = useRef<ReturnType<typeof finger>>(null);
  handlers.current ??= finger({
    down: () => {
      input.hold(action, true);
      setDown(true);
    },
    move: (dx, dy) => drag && input.look(dx, dy),
    up: () => {
      input.hold(action, false);
      setDown(false);
    },
  });
  return (
    <button type="button" className={`t-button ${className}${down ? ' down' : ''}${off ? ' off' : ''}`} aria-label={label} {...handlers.current}>
      {icon && <Icon name={icon} />}
      {children ?? <span>{label}</span>}
    </button>
  );
}

/** The stick appears under your left thumb, wherever you put it down. */
function Stick({ input }: { input: PlayerInput }) {
  const [at, setAt] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const handlers = useRef<ReturnType<typeof finger>>(null);
  handlers.current ??= finger({
    down: (e) => {
      origin.current = { x: e.clientX, y: e.clientY };
      setAt({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
    },
    move: (_x, _y, e) => {
      const dx = e.clientX - origin.current.x;
      const dy = e.clientY - origin.current.y;
      const value = stickValue(dx, dy, RADIUS);
      input.stick(value.x, value.z);
      const reach = Math.min(1, RADIUS / (Math.hypot(dx, dy) || 1));
      setAt({ ...origin.current, dx: dx * reach, dy: dy * reach });
    },
    up: () => {
      input.stick(0, 0);
      setAt(null);
    },
  });
  return (
    <div className="t-stick-area" {...handlers.current}>
      <div className={at ? 't-stick live' : 't-stick'} style={at ? { left: at.x, top: at.y } : undefined}>
        <i style={at ? { translate: `${at.dx}px ${at.dy}px` } : undefined} />
      </div>
    </div>
  );
}

/** Everything a keyboard and mouse do, under two thumbs. */
export function TouchControls({ input, hud, pause }: { input: PlayerInput; hud: HudState; pause(): void }) {
  const look = useRef<ReturnType<typeof finger>>(null);
  look.current ??= finger({ move: (dx, dy) => input.look(dx, dy) });
  const [aiming, setAiming] = useState(false);
  const [crouching, setCrouching] = useState(false);
  const other: Action = hud.weapons[0]?.active ? 'weapon2' : 'weapon1';
  return (
    <div className="touch-controls">
      {/* The right side turns you; the left side walks. Buttons sit on top of both. */}
      <div className="t-look" {...look.current} />
      <Stick input={input} />

      <Button input={input} action="fire" className="fire" label={hud.toolsOnly ? 'Swing' : 'Fire'} icon={hud.toolsOnly ? 'pickaxe' : 'target'} drag />
      <Button input={input} action="fire" className="fire left" label="Fire" icon="target" />
      <Button input={input} action="jump" className="jump" label="Jump" />
      <button
        type="button"
        className={aiming ? 't-button aim down' : 't-button aim'}
        aria-pressed={aiming}
        onPointerDown={(e) => {
          e.preventDefault();
          input.hold('aim', !aiming);
          setAiming(!aiming);
        }}
      >
        <span>Aim</span>
      </button>
      <button
        type="button"
        className={crouching ? 't-button crouch down' : 't-button crouch'}
        aria-pressed={crouching}
        onPointerDown={(e) => {
          e.preventDefault();
          input.hold('slide', !crouching);
          setCrouching(!crouching);
        }}
      >
        <span>Slide</span>
      </button>
      <Button input={input} action="reload" className="reload" label="Reload" />
      <Button input={input} action={other} className="swap" label="Swap gun" icon="gun" off={hud.weapons.length < 2} />
      <Button input={input} action="melee" className="melee" label="Tool" icon="wrench" />
      {hud.grenade.count > 0 && (
        <Button input={input} action="grenade" className="grenade" label="Grenade">
          <span>Nade {hud.grenade.count}</span>
        </Button>
      )}
      <Button input={input} action="ability" className={hud.ability.wait > 0 ? 'ability-button waiting' : 'ability-button'} label={hud.ability.name} icon="bolt">
        <span>{hud.ability.wait > 0 ? hud.ability.wait : hud.ability.name}</span>
      </Button>
      {hud.prompt.includes('zipline') && <Button input={input} action="interact" className="use" label="Zipline" />}
      {hud.stance === 'Zipline' && <Button input={input} action="jump" className="use" label="Let go" />}
      {hud.scope && hud.scope.zooms > 1 && (
        <button type="button" className="t-button zoom" onPointerDown={() => input.wheel(1)}>
          <span>Zoom</span>
        </button>
      )}

      <div className="t-top">
        <Button input={input} action="emote" className="small" label="Emote" />
        <button type="button" className="t-button small" onClick={() => key('KeyT')}>
          <span>View</span>
        </button>
        <button type="button" className="t-button small" onClick={() => key('KeyM')}>
          <span>Map</span>
        </button>
        {hud.lesson && (
          <button type="button" className="t-button small" onClick={() => key('KeyN')}>
            <span>Skip step</span>
          </button>
        )}
        <button type="button" className="t-button small pause-button" onClick={pause}>
          <span>Pause</span>
        </button>
      </div>
      <p className="t-rotate">Turn your phone sideways to play</p>
    </div>
  );
}
