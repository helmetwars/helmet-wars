import type { Settings } from '../game/core/settings';
import { Invite } from './Invite';
import { Audio, Controls, Graphics, Mouse } from './menu/SettingsPage';
import type { MenuProps } from './menu/common';

export function Pause({ settings, change, resume, leave, online, code, switchTeam }: { settings: Settings; change: MenuProps['change']; resume(): void; leave(): void; online: boolean; /** The room's code, online. */ code?: string; switchTeam?: () => void }) {
  return (
    <div className="pause">
      <section>
        <h2 className="display">{online ? 'Menu' : 'Paused'}</h2>
        {online && <p className="note">This is an online match: it carries on while this is open.</p>}
        {online && code && <Invite code={code} />}
        <button className="primary display" onClick={resume}>
          Resume
        </button>
        {switchTeam && (
          <button className="secondary display" onClick={switchTeam}>
            Switch team
          </button>
        )}
        <button className="secondary display" onClick={leave}>
          Leave to home
        </button>
        <Mouse settings={settings} change={change} />
        <Audio settings={settings} change={change} />
        <Graphics settings={settings} change={change} />
        <Controls />
      </section>
    </div>
  );
}
