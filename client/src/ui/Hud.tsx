import { GRENADE_RULES, NO_KILL_LIMIT, WEAPONS, type AbilityId, type WeaponId } from '@helmet-wars/shared';
import { useEffect, useState, type CSSProperties } from 'react';
import { FLAIR } from '../game/player/emotes';
import type { BattleState, HudState } from '../game/core/Game';
import { PORTRAIT } from '../game/player/portrait';
import { sideColor } from '../game/core/teams';
import { TOUCH } from '../game/core/touch';
import { Icon, type IconName } from './icons';
import { Minimap } from './Minimap';
import { Picture } from './menu/common';
import { Scope } from './Scope';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The clock and the score to beat at the top, and who eliminated whom in the corner. */
function Score({ battle }: { battle: BattleState }) {
  const you = battle.players.find((p) => p.you)!;
  // Without teams: your score against the best of the others (points on the hill, otherwise kills).
  const rival = battle.players.find((p) => !p.you)?.score ?? 0;
  const [ours, theirs] = battle.teams ?? [you.score, rival];
  // With more than two sides, the second number is the best of the other sides.
  const hill = battle.mode === 'hill';
  return (
    <>
      <div className={battle.team === null ? 'matchbar' : `matchbar side-${battle.team}`} style={battle.team === null || battle.team < 2 ? undefined : { ['--ours' as string]: sideColor(battle.team) }} title={battle.scoreLimit >= NO_KILL_LIMIT ? 'Most kills when time runs out' : `First to ${battle.scoreLimit}`}>
        {/* Two team scores only mean something in team modes; free for all shows the clock alone. */}
        {battle.teams && <em className="ours">{ours}</em>}
        <b className="display">{clock(battle.seconds)}</b>
        {battle.teams && <em className="theirs">{theirs}</em>}
      </div>
      {!battle.teams && (
        <table className="tally">
          <thead>
            <tr>
              <th>Player</th>
              {hill && <th>Points</th>}
              <th>Kills</th>
            </tr>
          </thead>
          <tbody>
            {battle.players.map((p, i) => (
              <tr key={i} className={p.you ? 'you' : ''}>
                <td>{p.name}</td>
                {hill && <td>{p.score}</td>}
                <td>{p.kills}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <ul className="feed">
        {battle.feed.slice(-3).map((entry) => (
          <li key={entry.id} className={entry.yours ? 'yours' : ''}>
            <b>{entry.killer}</b>
            <i>
              {entry.weapon && <Picture look={{ weapon: entry.weapon }} />}
              {entry.weapon ? WEAPONS[entry.weapon].name : entry.melee ? 'Tool' : 'Blast'}
            </i>
            <span>{entry.victim}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Blocks in the health bar. */
const SEGMENTS = 10;

const ABILITY_ICON: Record<AbilityId, IconName> = { dash: 'dash', shield: 'shield', cloak: 'ghost', shock: 'bolt', boost: 'rocket' };

/** Green while healthy, amber when hurt, red when nearly gone. */
// Prefixed names: "hurt" alone is already the damage direction marker.
const healthTone = (share: number) => (share > 0.6 ? 'health-good' : share > 0.3 ? 'health-hurt' : 'health-critical');

export function Hud({ hud, onAirdrop }: { hud: HudState; onAirdrop?: (gun: WeaponId) => void }) {
  const [largeMap, setLargeMap] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.code === 'KeyM' && !e.repeat && setLargeMap((open) => !open);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const part = (value: number, max: number) => `${Math.max(0, Math.min(100, (value / max) * 100))}%`;
  const active = hud.weapons.find((w) => w.active)!;
  const { grenade, ability, decoy } = hud;
  const tone = healthTone(hud.health / hud.maxHealth);
  return (
    <>
      <Minimap state={hud.map} large={largeMap} />
      {hud.battle && <Score battle={hud.battle} />}
      {hud.goal && (
        <div className="goal">
          {hud.goal.boss && (
            <span className="boss">
              <b className="display">{hud.goal.boss.name}</b>
              <i>
                <s style={{ width: `${hud.goal.boss.share * 100}%` }} />
              </i>
            </span>
          )}
          <p>{hud.goal.text}</p>
        </div>
      )}
      {hud.airdrop && (
        <div className="airdrop-pick">
          <small className="display">Airdrop · choose one</small>
          <div>
            {hud.airdrop.map((gun) => (
              <button key={gun} type="button" onClick={() => onAirdrop?.(gun)}>
                <b className="display">{WEAPONS[gun].name}</b>
                <span>{WEAPONS[gun].kind}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {hud.lesson && (
        <div className="lesson">
          <small>
            {hud.lesson.step > hud.lesson.total ? 'Tutorial' : `Tutorial · step ${hud.lesson.step} of ${hud.lesson.total}`}
          </small>
          <b className="display">{hud.lesson.title}</b>
          <p>{hud.lesson.text}</p>
          <span className="bar">
            <i style={{ width: `${hud.lesson.share * 100}%` }} />
          </span>
          {hud.lesson.step <= hud.lesson.total && !TOUCH && (
            <em>
              <kbd>N</kbd> skip this step
            </em>
          )}
        </div>
      )}
      {hud.scope && <Scope scope={hud.scope} />}
      {!hud.overview && !hud.scope && !hud.toolsOnly && (
        <div className={`crosshair ${hud.weapon}`}>
          <i />
          <i />
          <i />
          <i />
        </div>
      )}
      {!hud.overview && !hud.scope && (
        <div className="portrait" style={{ left: PORTRAIT.left, bottom: PORTRAIT.bottom, width: PORTRAIT.size, height: PORTRAIT.size }} />
      )}
      {!hud.toolsOnly && !hud.overview && hud.ammo + hud.reserve === 0 && (
        <div className="empty" role="status">
          <b className="display">Out of ammo</b>
          <span>{hud.weapons.some((w) => w.ammo + w.reserve > 0) ? 'Switch weapon, or find an ammo pack' : `Find an ammo pack (orange on the map). ${TOUCH ? 'Tool' : 'V'} swings your tool.`}</span>
        </div>
      )}
      {hud.emote && !hud.overview && (
        // The key replays the pop-in for each new emote.
        <div key={hud.emote.seq} className="said" style={{ '--flair': FLAIR[hud.emote.id][1] } as CSSProperties}>
          <b className="display">{hud.emote.line}</b>
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 31) % 100}%`, animationDelay: `${(i % 5) * 0.16}s` }}>
              {FLAIR[hud.emote!.id][0]}
            </i>
          ))}
        </div>
      )}
      {hud.prompt && <div className="prompt">{hud.prompt}</div>}
      {hud.message && <div className="toast">{hud.message}</div>}

      <div className={`vitals ${tone}`}>
        <header>
          <b className="display">{hud.name}</b>
          <em>{{ 'health-good': 'Healthy', 'health-hurt': 'Damaged', 'health-critical': 'Critical' }[tone]}</em>
        </header>
        <div className="reading">
          <Icon name="heart" />
          <strong className="display">{hud.health}</strong>
          <small>/ {hud.maxHealth}</small>
          {hud.shield > 0 && (
            <span className="armor" title="Shield">
              <Icon name="shield" /> {hud.shield}
            </span>
          )}
        </div>
        <span className="lifebar">
          {Array.from({ length: SEGMENTS }, (_, i) => {
            // How much of this block is left.
            const fill = Math.max(0, Math.min(1, (hud.health / hud.maxHealth) * SEGMENTS - i));
            return (
              <i key={i}>
                <s style={{ width: `${fill * 100}%` }} />
              </i>
            );
          })}
        </span>
        {hud.boosts.length > 0 && <p>{hud.boosts.map((b) => `${b.kind} ${b.seconds}s`).join(' · ')}</p>}
      </div>

      <div className={ability.wait > 0 ? 'ability' : 'ability ready'}>
        <span className="dial" style={{ background: `conic-gradient(var(--orange-lit) ${ability.ready * 360}deg, rgb(255 255 255 / 0.14) 0)` }}>
          <b>{ability.wait > 0 ? <span className="display">{ability.wait}</span> : <Icon name={ABILITY_ICON[ability.id]} />}</b>
        </span>
        <strong className="display">{ability.name}</strong>
        <small>{ability.active || (ability.wait > 0 ? 'Recharging' : 'Ready')}</small>
        {decoy > 0 ? <small className="decoy-wait display">Decoy {decoy}s</small> : null}
        <kbd>X</kbd>
      </div>

      <div className="arsenal">
        {grenade.count > 0 && (
          <div className={grenade.count ? 'grenades' : 'grenades none'}>
            <span>
              <small>Grenades</small>
              <b className="display">{grenade.count ? grenade.name : 'None'}</b>
            </span>
            {Array.from({ length: Math.max(GRENADE_RULES.perLife, grenade.count) }, (_, i) => (
              <i key={i} className={i < grenade.count ? 'full' : ''}>
                <Picture look={{ grenade: grenade.kind }} />
              </i>
            ))}
            <strong className="display">{grenade.count}</strong>
            <kbd>Q</kbd>
          </div>
        )}
        {hud.toolsOnly ? (
          <div className="ammo brawl">
            <span>
              <small>Tool brawl</small>
              <b className="display">Click to swing</b>
            </span>
          </div>
        ) : (
        <div className={hud.reloading || hud.ammo + hud.reserve === 0 || hud.ammo <= hud.magazine * 0.25 ? 'ammo low' : 'ammo'}>
          <Picture look={{ weapon: hud.weapon }} />
          <span>
            <small>
              {active.name}
              {hud.evolved && <em className="evolved"> {hud.evolved}</em>}
            </small>
            {hud.reloading ? (
              <b className="display reloading">Reloading…</b>
            ) : hud.ammo + hud.reserve === 0 ? (
              <b className="display reloading">No ammo</b>
            ) : (
              <b className="display" title="Loaded / spare">
                {hud.ammo}
                <span> / {hud.reserve}</span>
              </b>
            )}
          </span>
          <span className="rounds">
            <i style={{ width: part(hud.ammo, hud.magazine) }} />
          </span>
          <p>
            <kbd>1</kbd>
            <kbd>2</kbd> switch <kbd>R</kbd> reload <kbd>V</kbd> swing
          </p>
        </div>
        )}
      </div>
    </>
  );
}
