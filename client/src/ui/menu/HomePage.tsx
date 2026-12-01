import { ABILITIES, COSMETICS, HELMETS, PASS_REWARDS, QUESTS, XP_PER_LEVEL, cosmetic, questClaimed, type HelmetId, type ModeId } from '@helmet-wars/shared';
import { useEffect, useState } from 'react';
import { claimDaily, levelOf } from '../../game/core/progress';
import { recommend } from '../../game/core/recommend';
import { Icon } from '../icons';
import { AdminPanel } from './AdminPanel';
import { QuickMaps } from './QuickMaps';
import { Bar, Currency, ItemArt, Panel, Picture, RewardArt, equip, owns, rewardName, type MenuProps } from './common';

function untilMidnight(): string {
  const now = new Date();
  const minutes = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()) / 60000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** Items for sale that you lack, in an order that changes each day. */
export function featured(owned: (id: string) => boolean, count: number) {
  const day = Math.floor(Date.now() / 86400000);
  const order = (id: string) => {
    let hash = day;
    for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
    return hash;
  };
  return COSMETICS.filter((c) => c.price && !owned(c.id))
    .sort((a, b) => order(a.id) - order(b.id))
    .slice(0, count);
}

const Heads = ({ ids }: { ids: [HelmetId, number][] }) => (
  <>
    {ids.map(([id, turn], i) => (
      <Picture key={i} look={{ helmet: id, turn }} />
    ))}
  </>
);

export function HomePage({ settings, change, profile, refresh, open, loading, play, online }: MenuProps) {
  const [left, setLeft] = useState(untilMidnight);
  useEffect(() => {
    const timer = setInterval(() => setLeft(untilMidnight()), 30000);
    return () => clearInterval(timer);
  }, []);
  /** Quick play is asking which map. */
  const [choosing, setChoosing] = useState(false);
  const { level, xp } = levelOf(profile);
  const { wallet } = profile;
  const rewards = PASS_REWARDS.map((reward, i) => ({ reward, level: i + 1 }))
    .filter((r) => !wallet.claimedLevels.includes(r.level))
    .slice(0, 4);
  const helmets = COSMETICS.filter((c) => c.type === 'helmet');
  const mine = helmets.filter((c) => owns(wallet, c.id));
  // The one you wear comes first.
  const shown = [...mine].sort((a, b) => Number(b.helmet === settings.helmet) - Number(a.helmet === settings.helmet)).slice(0, 3);
  const start = (mode: ModeId) => {
    change({ mode });
    play(true);
  };
  /** Online games with other people in them, shown as a note under the button. */
  const [joinNote, setJoinNote] = useState('');
  const joinGame = async () => {
    setJoinNote('Looking for a game…');
    const rooms = await online.session.openRooms();
    if (rooms === null) return setJoinNote('No online server answered. Try again in a minute.');
    // Only games with more than one person in them.
    const busy = rooms.find((r) => r.people > 1);
    if (!busy) return setJoinNote('No game has more than one person right now. Create one with Custom Battle.');
    setJoinNote('');
    online.session.join(busy.code, online.you());
    open('online');
  };

  return (
    <>
      <div className="welcome">
        <em className="display season-tag">
          <Icon name="crown" /> Season 1
        </em>
        <p className="display over">Welcome to</p>
        <h2 className="display">
          Helmet <span>Wars</span>
        </h2>
        <p className="display under">
          Fast-paced browser shooter
          <br />
          with helmet characters.
        </p>
      </div>

      {choosing && (
        <QuickMaps
          last={settings.map}
          difficulty={settings.difficulty}
          setDifficulty={(difficulty) => change({ difficulty })}
          close={() => setChoosing(false)}
          pick={(map) => {
            change({ map });
            start('ffa');
          }}
        />
      )}

      <button className="quick display" disabled={loading} onClick={() => setChoosing(true)}>
        <i className="badge">
          <Icon name="play" />
        </i>
        <span>
          {loading ? 'Loading…' : 'Quick play'}
          <small>Free for all against bots</small>
        </span>
        <i className="arrows" aria-hidden>
          ›››
        </i>
      </button>

      <button className="join-game display" disabled={loading} onClick={joinGame}>
        <Icon name="link" /> Join game
      </button>
      {joinNote && <p className="status" role="status">{joinNote}</p>}

      <div className="modes">
        <button className="mode team" disabled={loading} onClick={() => start('teams')}>
          <b className="display">Team</b>
          <span className="display">Battle</span>
          <div>
            <Heads ids={[['volt', 0.55], ['volt', 0.4], ['samurai', -0.4], ['samurai', -0.55]]} />
          </div>
          <em className="display">Play</em>
        </button>
        <button className="mode duel" disabled={loading} onClick={() => start('hill')}>
          <b className="display">King of</b>
          <span className="display">The Hill</span>
          <div>
            <Icon name="crown" />
            <Picture look={{ helmet: 'knight', turn: -0.35 }} />
          </div>
          <em className="display">Play</em>
        </button>
        <button className="mode custom" onClick={() => open('room')}>
          <b className="display">Custom</b>
          <span className="display">Battle</span>
          <div>
            <Icon name="wrench" />
          </div>
          <em className="display">Set up</em>
        </button>
      </div>

      {/* Who you are playing as, under the floating helmet. */}
      <button className="nameplate" onClick={() => open('locker')} title="Change helmet">
        <b className="display">{HELMETS[settings.helmet].name}</b>
        <span>
          <Icon name="bolt" /> {ABILITIES[HELMETS[settings.helmet].ability].name}
        </span>
      </button>

      <div className="side">
        <AdminPanel refresh={refresh} />
        <Panel icon="bolt" title="Recommended" className="tips">
          {recommend(profile, 0).map((tip) => (
            <button key={tip.text} className="tip" onClick={() => open(tip.target)}>
              {tip.text}
            </button>
          ))}
        </Panel>

        <Panel icon="people" title="Play with friends" className="party">
          <p className="friend-note">Create a room and share its code, or type a friend's room code to join.</p>
          <button className="join-friend display" onClick={() => open('online')}>
            <Icon name="plus" /> Create room
          </button>
          <button className="join-friend display" onClick={() => open('online')}>
            <Icon name="link" /> Join room
          </button>
        </Panel>

        <Panel icon="calendar" title="Daily quests" className="quests" action={<em><Icon name="clock" /> {left}</em>}>
          {QUESTS.map((quest) => {
            const value = Math.min(profile.daily[quest.id], quest.goal);
            const taken = questClaimed(wallet, quest.id, profile.day);
            const ready = value >= quest.goal && !taken;
            return (
              <div key={quest.id} className={ready ? 'quest ready' : taken ? 'quest taken' : 'quest'}>
                <span>{quest.name}</span>
                <Bar value={value} max={quest.goal} />
                <small>
                  {value} / {quest.goal}
                </small>
                {ready ? (
                  <button
                    className="claim"
                    onClick={() => {
                      claimDaily(quest.id);
                      refresh();
                    }}
                  >
                    Claim
                  </button>
                ) : (
                  <b>
                    {taken ? (
                      <Icon name="check" />
                    ) : (
                      (quest.reward.kind === 'coins' || quest.reward.kind === 'gems') && (
                        <>
                          <Currency kind={quest.reward.kind} /> {quest.reward.amount}
                        </>
                      )
                    )}
                  </b>
                )}
              </div>
            );
          })}
        </Panel>
      </div>

      <div className="shelf">
        <Panel icon="ticket" title="Battle pass" className="pass" action={<em className="season display">Season 1</em>}>
          <div className="pass-level">
            <strong className="display">Lv. {level}</strong>
            <span>
              {xp.toLocaleString('en')} / {XP_PER_LEVEL.toLocaleString('en')} XP
            </span>
            <Bar value={xp} max={XP_PER_LEVEL} />
          </div>
          <div className="prize">
            <Picture look={{ helmet: 'astro', paint: cosmetic('skin:void-walker')?.paint }} />
          </div>
          <h3 className="display">Featured rewards</h3>
          <div className="rewards">
            {rewards.map((r) => (
              <button key={r.level} className={r.level <= level ? 'ready' : ''} title={`Level ${r.level}: ${rewardName(r.reward)}`} onClick={() => open('pass')}>
                <RewardArt reward={r.reward} />
                <em>{r.level}</em>
              </button>
            ))}
          </div>
        </Panel>
        <Panel icon="shop" title="Shop" className="store" action={<button className="view display" onClick={() => open('shop')}>View shop →</button>}>
          <h3 className="display">Featured skins</h3>
          <div className="offers">
            {featured((id) => owns(wallet, id), 3).map((item, i) => (
              <button key={item.id} className="offer-card" onClick={() => open('shop')}>
                {i === 0 && <em className="display">New!</em>}
                <ItemArt item={item} />
                <span>{item.name}</span>
                <b>
                  <Currency kind={item.price!.currency} /> {item.price!.amount.toLocaleString('en')}
                </b>
              </button>
            ))}
          </div>
        </Panel>
        <Panel icon="locker" title="Locker" className="wardrobe" action={<button className="view display" onClick={() => open('locker')}>View locker →</button>}>
          <h3 className="display">
            Your helmets ({mine.length}/{helmets.length})
          </h3>
          <div className="mine">
            {shown.map((item) => (
              <button key={item.id} aria-pressed={settings.helmet === item.helmet} title={item.name} onClick={() => change(equip(settings, item))}>
                <Picture look={{ helmet: item.helmet, paint: cosmetic(settings.skins[item.helmet!] ?? '')?.paint }} />
              </button>
            ))}
            <button className="more" onClick={() => open('locker')}>
              <Icon name="lock" />
              <span>+{helmets.length - shown.length}</span>
            </button>
          </div>
        </Panel>
      </div>
    </>
  );
}
