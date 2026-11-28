import { COSMETICS, owns, type Cheats } from '@helmet-wars/shared';
import { useState } from 'react';
import type { AdminAction } from '../../game/core/Game';
import { adminAddMoney, adminClaimPass, adminResetDaily, adminResetProgress, adminSetLevel, adminUnlockAll, levelOf } from '../../game/core/progress';
import { Panel, Title, type MenuProps } from './common';

const SWITCHES: [keyof Cheats, string, string][] = [
  ['god', 'God mode', 'You take no damage'],
  ['ammo', 'Endless ammo', 'Never reload'],
  ['oneHit', 'One-hit eliminations', 'Anything you hit drops'],
  ['freeze', 'Freeze bots', 'They stand still and hold fire'],
  ['speed', 'Super speed', 'Run much faster'],
  ['jump', 'Super jump', 'Jump much higher'],
  ['grenades', 'Endless grenades', 'Q as often as you like'],
  ['ability', 'No ability cooldown', 'X is always ready'],
];

const ACTIONS: [AdminAction, string][] = [
  ['wipe', 'Eliminate all bots'], ['heal', 'Full health and shield'], ['overlord', 'Become Overlord'],
  ['frag', 'Give frags'], ['impulse', 'Give impulse'], ['smoke', 'Give smoke'],
];

type Settings = Pick<MenuProps, 'settings' | 'change'>;

/** The in-match switches, and in a match the instant actions. Shared with the pause menu. */
export function CheatPanel({ settings, change, act }: Settings & { act?(action: AdminAction): string }) {
  const [said, setSaid] = useState('');
  const { cheats } = settings;
  const on = Object.values(cheats).filter(Boolean).length;
  return (
    <Panel icon="bolt" title="Match cheats" className="admin-cheats" action={<em>{on} on</em>}>
      {SWITCHES.map(([key, label, note]) => (
        <label key={key} className="toggle">
          <span>
            {label}
            <small>{note}</small>
          </span>
          <input type="checkbox" role="switch" checked={cheats[key]} onChange={(e) => change({ cheats: { ...cheats, [key]: e.target.checked } })} />
        </label>
      ))}
      {act && (
        <div className="admin-buttons">
          {ACTIONS.map(([id, label]) => (
            <button key={id} className="flat" onClick={() => setSaid(act(id))}>
              {label}
            </button>
          ))}
        </div>
      )}
      <p className="note" role="status">
        {said || 'Matches against bots and practice only. Online matches ignore these.'}
      </p>
    </Panel>
  );
}

export function AdminPage({ settings, change, profile, refresh, open }: MenuProps) {
  const [said, setSaid] = useState('');
  const [level, setLevel] = useState(String(levelOf(profile).level));
  const [wiping, setWiping] = useState(false);
  const sold = COSMETICS.filter((c) => owns(profile.wallet, c.id)).length;
  const done = (message: string) => {
    refresh();
    setSaid(message);
  };
  return (
    <>
      <Title name="Admin" note="Your controls. Saved in this browser." />
      <div className="admin-grid">
        <Panel icon="lock" title="Account">
          <p className="admin-facts">
            Level <b>{levelOf(profile).level}</b> · {profile.wallet.coins.toLocaleString('en')} coins · {profile.wallet.gems.toLocaleString('en')} gems · {sold} of {COSMETICS.length} items
          </p>
          <div className="admin-buttons">
            <button
              className="primary display"
              onClick={() => {
                adminUnlockAll();
                done('Everything is unlocked.');
              }}
            >
              Unlock everything
            </button>
            {([[10000, 0, '+10,000 coins'], [0, 1000, '+1,000 gems'], [999999, 999999, 'Max money'], [-1e9, -1e9, 'Empty wallet']] as const).map(([coins, gems, label]) => (
              <button
                key={label}
                className="flat"
                onClick={() => {
                  adminAddMoney(coins, gems);
                  done(`${label} done.`);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <form
            className="redeem"
            onSubmit={(e) => {
              e.preventDefault();
              const next = levelOf(adminSetLevel(Number(level) || 1)).level;
              setLevel(String(next));
              done(`You are level ${next}.`);
            }}
          >
            <input type="number" min={1} max={100} value={level} aria-label="Level" onChange={(e) => setLevel(e.target.value)} />
            <button className="flat">Set level</button>
          </form>
          <div className="admin-buttons">
            <button
              className="flat"
              onClick={() => {
                adminClaimPass();
                done('Claimed every pass reward you have reached.');
              }}
            >
              Claim all pass rewards
            </button>
            <button
              className="flat"
              onClick={() => {
                adminResetDaily();
                done('Daily quests and gift are ready again.');
              }}
            >
              Reset daily rewards
            </button>
            <button
              className="flat danger"
              onClick={() => {
                if (!wiping) return setWiping(true);
                adminResetProgress();
                setWiping(false);
                change({ helmet: 'striker', skins: {}, wrap: '', weaponSkins: {}, emote: 'emote:nod', tool: 'tool:wrench', tracer: 'tracer:default', finisher: 'finisher:default' });
                done('Progress erased.');
              }}
            >
              {wiping ? 'Click again to erase everything' : 'Reset all progress'}
            </button>
          </div>
          <p className="note" role="status">
            {said}
          </p>
        </Panel>
        <CheatPanel settings={settings} change={change} />
        <Panel icon="gamepad" title="Admin">
          <button className="flat" onClick={() => open('play')}>
            Go play with these cheats
          </button>
          <button className="flat" onClick={() => change({ cheats: Object.fromEntries(SWITCHES.map(([k]) => [k, false])) as unknown as Cheats })}>
            Turn all cheats off
          </button>
          <button
            className="flat"
            onClick={() => {
              change({ admin: false });
              open('home');
            }}
          >
            Lock admin (code needed again)
          </button>
        </Panel>
      </div>
    </>
  );
}
