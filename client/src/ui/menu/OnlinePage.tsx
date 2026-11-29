import { DIFFICULTIES, HEALTH_MODES, MAPS, MAP_IDS, MODES, NET, type DifficultyId, type HealthMode, type HelmetId, type RoomSettings } from '@helmet-wars/shared';
import { useState } from 'react';
import { Icon } from '../icons';
import { inviteLink } from '../Invite';
import { publicServer } from '../../game/networking/session';
import { BotChoice, Dropdown, MAP_NOTES } from './choices';
import { Picture, type MenuProps } from './common';

/** Play with friends: make or join a room, then the host starts the match. */
export function OnlinePage({ online, open, loading }: MenuProps) {
  const { state, session, code, setCode } = online;
  const [copied, setCopied] = useState('');
  const { room } = state;

  const header = (title: string, extra?: React.ReactNode) => (
    <header>
      <button className="back" aria-label="Back to Play" onClick={() => open('play')}>
        <Icon name="back" />
      </button>
      <h1 className="display">{title}</h1>
      {extra}
    </header>
  );

  if (!room) {
    const busy = state.status === 'connecting' || loading;
    return (
      <div className="room-page online-page">
        {header('Play with friends')}
        <div className="doors">
          <section className="panel">
            <Icon name="plus" />
            <h2 className="display">Create a room</h2>
            <p>You get a code to send to your friends. You choose the mode and start the match.</p>
            <button className="primary display" disabled={busy} onClick={() => session.create(online.you())}>
              Create room
            </button>
          </section>
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              session.join(code, online.you());
            }}
          >
            <Icon name="link" />
            <h2 className="display">Join a room</h2>
            <p>Type the code a friend sent you.</p>
            <input className="display" value={code} maxLength={NET.codeLength} placeholder="CODE" aria-label="Room code" autoCapitalize="characters" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
            <button className="primary display" disabled={busy || code.length !== NET.codeLength}>
              Join room
            </button>
          </form>
        </div>
        <p className={state.error ? 'status bad' : 'status'} role="status">
          {state.status === 'connecting' ? (publicServer() ? 'Connecting… a sleeping server can take a minute to wake.' : 'Connecting…') : state.error}
        </p>
      </div>
    );
  }

  const host = room.hostId === state.you;
  const s = room.settings;
  const teamMode = MODES[s.mode].teams;
  const set = (patch: Partial<RoomSettings>) => session.settings({ ...s, ...patch });
  const people = room.members.map((m) => ({ id: m.id, name: m.name, helmet: m.helmet as HelmetId, bot: false, team: m.team }));
  const most = NET.maxPlayers - people.length;
  const count = Math.min(Math.max(teamMode && people.length < 2 ? 1 : 0, s.bots), most);
  const bots = Array.from({ length: count }, (_, i) => ({ id: `bot-${i}`, name: 'Bot', helmet: (['volt', 'jet', 'phantom', 'titan', 'knight', 'astro', 'viking'] as const)[i % 7]!, bot: true, team: null as number | null }));
  // The server deals sides the same way: wishes first while there is room, then the smaller side.
  const teams: (typeof people)[] = [[], []];
  if (teamMode) {
    const half = Math.ceil((people.length + bots.length) / 2);
    const order = [...people].sort((x, y) => Number(y.team !== null) - Number(x.team !== null)).concat(bots);
    for (const p of order) {
      const smaller = teams[0]!.length <= teams[1]!.length ? 0 : 1;
      teams[p.team !== null && teams[p.team]!.length < half ? p.team : smaller]!.push(p);
    }
  } else {
    const all = [...people, ...bots];
    teams[0] = all.slice(0, Math.ceil(all.length / 2));
    teams[1] = all.slice(teams[0].length);
  }
  const mySide = teams[1]!.some((p) => p.id === state.you) ? 1 : 0;
  const copy = (what: string, text: string) =>
    navigator.clipboard?.writeText(text).then(
      () => setCopied(what),
      () => setCopied(''),
    );
  const invite = inviteLink(room.code);
  const column = (title: string, tone: string, list: typeof people) => (
    <section className={`team ${tone}`}>
      <header className="display">
        {title}
        <span>{list.length}</span>
      </header>
      <ul>
        {list.map((p) => (
          <li key={p.id}>
            {p.id === room.hostId ? <Icon name="crown" /> : <span />}
            <Picture look={{ helmet: p.helmet }} />
            <b className="display">{p.name}</b>
            <small>{p.id === state.you ? '(You)' : p.bot ? 'Bot' : 'Friend'}</small>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <div className="room-page online-page">
      {header(
        'Your room',
        <span className="code">
          Room code: <b>{room.code}</b>
          <button className="flat" onClick={() => copy('code', room.code)}>
            {copied === 'code' ? 'Copied' : 'Copy'}
          </button>
        </span>,
      )}
      <div className="teams">
        {column(teamMode ? 'Blue team' : 'Players', teamMode ? 'b' : 'a', teams[0]!)}
        <b className="versus display">{teamMode ? 'VS' : '+'}</b>
        {column(teamMode ? 'Red team' : 'Players', teamMode ? 'a red' : 'b', teams[1]!)}
      </div>
      <div className="room-setup">
        <figure>
          <img src={`${import.meta.env.BASE_URL}ui/${s.map}.jpg`} alt="" />
          <figcaption className="display">
            <Icon name="pin" /> {MAPS[s.map].name}
          </figcaption>
        </figure>
        <div className="panel options">
          <Dropdown label="Mode" value={s.mode} off={!host} options={(['ffa', 'teams', 'hill', 'capture', 'boss', 'snipers', 'tools'] as const).map((id) => ({ id, name: MODES[id].name, note: MODES[id].note }))} pick={(mode) => set({ mode })} />
          {MAP_IDS.length > 1 && <Dropdown label="Map" value={s.map} off={!host} options={MAP_IDS.map((id) => ({ id, name: MAPS[id].name, note: MAP_NOTES[id] }))} pick={(map) => set({ map })} />}
          <BotChoice count={count} least={teamMode && people.length < 2 ? 1 : 0} most={most} off={!host} pick={(bots) => set({ bots })} />
          <Dropdown label="Bot difficulty" value={s.difficulty} off={!host || count === 0} options={(Object.keys(DIFFICULTIES) as DifficultyId[]).map((id) => ({ id, name: DIFFICULTIES[id].name }))} pick={(difficulty) => set({ difficulty })} />
          <Dropdown label="Health" value={s.health} off={!host} options={(Object.keys(HEALTH_MODES) as HealthMode[]).map((id) => ({ id, name: HEALTH_MODES[id].name }))} pick={(health) => set({ health })} />
        </div>
        <button className="primary start display" disabled={!host || loading || room.playing} onClick={() => session.start()}>
          <Icon name="play" /> {host ? 'Start match' : 'Waiting for the host'}
        </button>
      </div>
      <div className="room-share">
        {teamMode && (
          <button className="flat" onClick={() => session.team(1 - mySide)}>
            <Icon name="swords" /> Switch to {mySide === 0 ? 'red' : 'blue'} team
          </button>
        )}
        <button className="flat" onClick={() => copy('link', invite)}>
          <Icon name="link" /> {copied === 'link' ? 'Invite link copied' : 'Copy invite link'}
        </button>
        <button className="flat" onClick={() => session.leave()}>
          <Icon name="back" /> Leave room
        </button>
      </div>
      <p className={state.error ? 'status bad' : 'status'} role="status">
        {state.error}
      </p>
    </div>
  );
}
