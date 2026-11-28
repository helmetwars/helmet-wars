import { XP_PER_LEVEL, cosmetic } from '@helmet-wars/shared';
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { levelOf } from '../../game/core/progress';
import type { HeroPlace } from '../../game/player/menuHero';
import { AdminCode } from '../AdminCode';
import { Coin, Icon, type IconName } from '../icons';
import { Bar, Picture, type MenuProps, type Tab } from './common';
import { AdminPage } from './AdminPage';
import { ArmoryPage } from './ArmoryPage';
import { CareerPage } from './CareerPage';
import { HomePage } from './HomePage';
import { LockerPage } from './LockerPage';
import { OnlinePage } from './OnlinePage';
import { PassPage } from './PassPage';
import { PlayPage } from './PlayPage';
import { RoomPage } from './RoomPage';
import { SettingsPage } from './SettingsPage';
import { ShopPage } from './ShopPage';

const TABS: [Tab, string, IconName][] = [
  ['home', 'Home', 'home'], ['play', 'Play', 'play'], ['armory', 'Armory', 'gun'], ['locker', 'Locker', 'helmet'], ['shop', 'Shop', 'shop'],
  ['pass', 'Battle pass', 'crown'], ['career', 'Career', 'career'], ['settings', 'Settings', 'settings'],
];

/** Where the floating helmet appears on each page. */
const PLACES: Partial<Record<Tab, HeroPlace>> = {
  home: { x: 0.515, y: 0.39, size: 0.66, left: true, aerial: true },
  play: { x: 0.505, y: 0.4, size: 0.7 },
  locker: { x: 0.505, y: 0.4, size: 0.8 },
};

/** An invisible area over the floating helmet: drag to turn it. */
function Turntable({ place, drag }: { place: HeroPlace; drag(dx: number, dy: number): void }) {
  const last = useRef<{ x: number; y: number } | null>(null);
  const move = (e: ReactPointerEvent) => {
    if (!last.current) return;
    drag(e.clientX - last.current.x, e.clientY - last.current.y);
    last.current = { x: e.clientX, y: e.clientY };
  };
  return (
    <div
      className="turntable"
      title="Drag to turn"
      style={{ left: `${place.x * 100}%`, top: `${place.y * 100}%`, width: `${place.size * 28}%`, height: `${place.size * 46}%` }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={move}
      onPointerUp={() => (last.current = null)}
      onPointerCancel={() => (last.current = null)}
    />
  );
}

export function Menu(props: MenuProps & { tab: Tab; place(place: HeroPlace | null): void; drag(dx: number, dy: number): void }) {
  const { tab, open, profile, settings, place } = props;
  const { level, xp } = levelOf(profile);
  const hero = PLACES[tab];
  // Also after loading: on the first render the game does not exist yet.
  useEffect(() => place(hero ?? null), [hero, place, props.loading]);
  const current = tab === 'room' || tab === 'online' ? 'play' : tab;

  return (
    <>
      <div className={`shade on-${tab}`} />
      <nav className={settings.admin ? 'nav with-admin' : 'nav'}>
        <button className="logo" onClick={() => open('home')}>
          <img src={`${import.meta.env.BASE_URL}ui/logo.png`} alt="Helmet Wars" draggable={false} />
        </button>
        {[...TABS, ...(settings.admin ? ([['admin', 'Admin', 'wrench']] as typeof TABS) : [])].map(([id, label, icon]) => (
          <button key={id} className="tab" aria-current={current === id} onClick={() => open(id)}>
            <Icon name={icon} />
            {label}
          </button>
        ))}
        <div className="wallet" title="Earned by playing. Nothing is sold for real money.">
          <span>
            <Coin /> {profile.wallet.coins.toLocaleString('en')}
            <button aria-label="How to earn coins" onClick={() => open('pass')}>
              <Icon name="plus" />
            </button>
          </span>
          <span>
            <Icon name="gem" /> {profile.wallet.gems.toLocaleString('en')}
            <button aria-label="How to earn gems" onClick={() => open('pass')}>
              <Icon name="plus" />
            </button>
          </span>
        </div>
        <button className="profile" onClick={() => open('career')}>
          <Picture look={{ helmet: settings.helmet, paint: cosmetic(settings.skins[settings.helmet] ?? '')?.paint }} />
          <span>
            <b className="display">{settings.name}</b>
            <small>Lv. {level}</small>
            <Bar value={xp} max={XP_PER_LEVEL} />
          </span>
        </button>
      </nav>

      {hero && <Turntable place={hero} drag={props.drag} />}
      <div key={tab} className={`screen ${tab}`}>
        {tab === 'home' && <HomePage {...props} />}
        {tab === 'play' && <PlayPage {...props} />}
        {tab === 'room' && <RoomPage {...props} />}
        {tab === 'online' && <OnlinePage {...props} />}
        {tab === 'armory' && <ArmoryPage {...props} />}
        {tab === 'locker' && <LockerPage {...props} />}
        {tab === 'shop' && <ShopPage {...props} />}
        {tab === 'pass' && <PassPage {...props} />}
        {tab === 'career' && <CareerPage {...props} />}
        {tab === 'settings' && <SettingsPage {...props} />}
        {tab === 'admin' && settings.admin && <AdminPage {...props} />}
      </div>
      {tab !== 'admin' && (
        <AdminCode
          admin={settings.admin}
          unlocked={() => {
            props.change({ admin: true });
            props.refresh();
            open('admin');
          }}
          controls={() => open('admin')}
        />
      )}
    </>
  );
}
