import { TUNABLE_MOVEMENT, tuneMovement } from '@helmet-wars/shared';
import { useState } from 'react';
import { DEFAULT_SETTINGS, type Quality, type Settings } from '../../game/core/settings';
import { VIEWS, VIEW_IDS } from '../../game/player/views';
import { Icon, type IconName } from '../icons';
import { Panel, Rail, Soon, Title, type MenuProps } from './common';
import { AdminPanel } from './AdminPanel';
import { RedeemBox } from './RedeemBox';

type Section = 'general' | 'controls' | 'audio' | 'graphics' | 'access' | 'account' | 'codes';

export const CONTROLS: [string, string][] = [
  ['Move (runs forward)', 'W A S D'], ['Aim (hold)', 'Shift / right click'], ['Jump', 'Space'], ['Slide / hold breath', 'C / Ctrl'], ['Shoot', 'Left click / F'],
  ['Scope zoom', 'Wheel'], ['Weapons', '1 · 2 · wheel'], ['Tool swing', 'V'], ['Helmet ability', 'X'], ['Emote', 'B'], ['Reload', 'R'],
  ['Zipline', 'E'], ['Large map', 'M'], ['Change camera view', 'T'], ['Day / evening', 'L'], ['Pause', 'Esc'],
];

const QUALITY: Record<Quality, Partial<Settings>> = {
  low: { quality: 'low', shadows: false, glow: false, extraShading: false },
  medium: { quality: 'medium', shadows: true, glow: false, extraShading: false },
  high: { quality: 'high', shadows: true, glow: true },
};

type Props = Pick<MenuProps, 'settings' | 'change'>;

/** Redeem codes and the admin code, in one place: a code is typed here, not only in the shop. */
function Codes({ refresh }: { refresh(): void }) {
  return (
    <Panel icon="sparkle" title="Codes">
      <p className="status">Type a redeem code to unlock an item. Each code works once per browser.</p>
      <RedeemBox refresh={refresh} />
      <AdminPanel refresh={refresh} />
    </Panel>
  );
}

function Slider({ label, value, shown, min, max, step, set }: { label: string; value: number; shown: string; min: number; max: number; step: number; set(v: number): void }) {
  return (
    <label className="slide">
      {label}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
      <output>{shown}</output>
    </label>
  );
}

function Toggle({ label, on, set }: { label: string; on: boolean; set(v: boolean): void }) {
  return (
    <label className="toggle">
      {label}
      <input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} />
    </label>
  );
}

export function Controls() {
  return (
    <Panel icon="gamepad" title="Controls" className="controls">
      <dl>
        {CONTROLS.map(([action, key]) => (
          <div key={action}>
            <dt>{action}</dt>
            <dd>{key}</dd>
          </div>
        ))}
      </dl>
      <p className="note">Changing keys is not available yet.</p>
    </Panel>
  );
}

export function Mouse({ settings, change }: Props) {
  return (
    <Panel icon="mouse" title="Mouse">
      <Slider label="Sensitivity" value={settings.sensitivity} shown={settings.sensitivity.toFixed(1)} min={0.4} max={6} step={0.1} set={(sensitivity) => change({ sensitivity })} />
      <Slider label="Aim sensitivity" value={settings.adsSensitivity} shown={settings.adsSensitivity.toFixed(2)} min={0.3} max={2} step={0.05} set={(adsSensitivity) => change({ adsSensitivity })} />
      <Slider label="Field of view" value={settings.fov} shown={`${settings.fov}°`} min={70} max={110} step={1} set={(fov) => change({ fov })} />
    </Panel>
  );
}

export function Audio({ settings, change }: Props) {
  const rows = [['master', 'Master volume'], ['music', 'Music'], ['effects', 'Effects']] as const;
  return (
    <Panel icon="speaker" title="Audio">
      {rows.map(([key, label]) => (
        <Slider
          key={key}
          label={label}
          value={settings.volume[key]}
          shown={`${Math.round(settings.volume[key] * 100)}%`}
          min={0}
          max={1}
          step={0.05}
          set={(value) => change({ volume: { ...settings.volume, [key]: value } })}
        />
      ))}
    </Panel>
  );
}

/** Which camera you play from; T cycles through them in a match. */
export function ViewChoice({ settings, change }: Props) {
  return (
    <div className="segment views">
      <span>Camera view (T)</span>
      {VIEW_IDS.map((id) => (
        <button key={id} aria-pressed={settings.view === id} onClick={() => change({ view: id })}>
          {VIEWS[id].name}
        </button>
      ))}
    </div>
  );
}

export function Graphics({ settings, change }: Props) {
  return (
    <Panel icon="monitor" title="Graphics">
      <ViewChoice settings={settings} change={change} />
      <div className="segment">
        <span>Quality</span>
        {(['low', 'medium', 'high'] as const).map((q) => (
          <button key={q} aria-pressed={settings.quality === q} onClick={() => change(QUALITY[q])}>
            {q}
          </button>
        ))}
      </div>
      <Slider label="Brightness" value={settings.brightness} shown={`${Math.round(settings.brightness * 100)}%`} min={0.6} max={1.3} step={0.05} set={(brightness) => change({ brightness })} />
      <Toggle label="Fullscreen" on={!!document.fullscreenElement} set={(on) => void (on ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {})} />
      <Toggle label="Shadows" on={settings.shadows} set={(shadows) => change({ shadows })} />
      <Toggle label="Lamp glow" on={settings.glow} set={(glow) => change({ glow })} />
      <Toggle label="Soft shading (slower)" on={settings.extraShading} set={(extraShading) => change({ extraShading })} />
      <Toggle label="Evening lighting" on={settings.dusk} set={(dusk) => change({ dusk })} />
    </Panel>
  );
}

/** How long an offline match runs. */
function MatchLength({ settings, change }: Props) {
  return (
    <Panel icon="clock" title="Match length">
      <div className="segment">
        {[1, 3, 5, 10, 15].map((minutes) => (
          <button key={minutes} className={settings.matchMinutes === minutes ? 'on' : ''} onClick={() => change({ matchMinutes: minutes })}>
            {minutes} min
          </button>
        ))}
      </div>
    </Panel>
  );
}

function Accessibility({ settings, change }: Props) {
  return (
    <Panel icon="person" title="Accessibility">
      <Toggle label="Weapon sway while moving" on={settings.cameraShake} set={(cameraShake) => change({ cameraShake })} />
      <Toggle label="Reduce menu motion" on={settings.reduceMotion} set={(reduceMotion) => change({ reduceMotion })} />
      <Toggle label="Show replays after an elimination" on={settings.replays} set={(replays) => change({ replays })} />
      <Toggle label="Show the emote button in matches" on={settings.emoteButton} set={(emoteButton) => change({ emoteButton })} />
      <div className="segment">
        <span>Colorblind mode</span>
        <Soon />
      </div>
    </Panel>
  );
}

function Account({ settings, change }: Props) {
  return (
    <Panel icon="person" title="Account">
      <label className="name">
        Display name
        <input maxLength={32} defaultValue={settings.name} key={settings.name} onBlur={(e) => change({ name: e.target.value.trim() || 'Player' })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      <button className="flat" disabled>
        <Icon name="lock" /> Sign in <Soon />
      </button>
      <p className="note">There are no accounts yet. Everything is saved in this browser.</p>
    </Panel>
  );
}

function Practice({ settings, change }: Props) {
  return (
    <Panel icon="target" title="Practice movement">
      {TUNABLE_MOVEMENT.map(({ key, label, min, max, step }) => {
        const value = tuneMovement(settings.movement)[key];
        return (
          <Slider
            key={key}
            label={label}
            value={value}
            shown={Number.isInteger(step) ? String(value) : value.toFixed(1)}
            min={min}
            max={max}
            step={step}
            set={(v) => change({ movement: { ...settings.movement, [key]: v } })}
          />
        );
      })}
      <button className="flat" onClick={() => change({ movement: {} })}>
        Standard movement
      </button>
      <p className="note">Used only in practice. Matches use standard movement.</p>
    </Panel>
  );
}

export function SettingsPage({ settings, change, refresh }: MenuProps) {
  const [section, setSection] = useState<Section>('general');
  const props = { settings, change };
  const options: [Section, string, IconName][] = [
    ['general', 'General', 'settings'], ['controls', 'Controls', 'gamepad'], ['audio', 'Audio', 'speaker'],
    ['graphics', 'Graphics', 'monitor'], ['access', 'Accessibility', 'person'], ['account', 'Account', 'person'], ['codes', 'Codes', 'sparkle'],
  ];
  return (
    <>
      <Title name="Settings" />
      <Rail<Section> value={section} pick={setSection} options={options} />
      <button className="reset display" onClick={() => change({ ...DEFAULT_SETTINGS, name: settings.name, helmet: settings.helmet, skins: settings.skins, wrap: settings.wrap, weaponSkins: settings.weaponSkins, emote: settings.emote, tool: settings.tool, tracer: settings.tracer, finisher: settings.finisher, loadout: settings.loadout })}>
        <Icon name="reset" /> Reset to default
      </button>
      <div className={section === 'general' ? 'prefs all' : 'prefs'}>
        {(section === 'general' || section === 'controls') && <Controls />}
        {(section === 'general' || section === 'controls') && <Mouse {...props} />}
        {(section === 'general' || section === 'audio') && <Audio {...props} />}
        {section === 'general' && <MatchLength {...props} />}
        {(section === 'general' || section === 'graphics') && <Graphics {...props} />}
        {(section === 'general' || section === 'access') && <Accessibility {...props} />}
        {(section === 'general' || section === 'account') && <Account {...props} />}
        {section === 'codes' && <Codes refresh={refresh} />}
        {section === 'controls' && <Practice {...props} />}
      </div>
    </>
  );
}
