import { FRIEND, type FriendStatus } from '@helmet-wars/shared';
import { useEffect, useState } from 'react';
import { addFriend, loadFriends, myFriendCode, MAX_FRIENDS, removeFriend, saveFriends, type Friend } from '../../game/networking/friends';
import { Icon } from '../icons';
import type { MenuProps } from './common';

/** How often friends are asked whether they are in a room. */
const CHECK_MS = 15000;

/** Your friend code, your friends and whether they are in a room, with a way to join them. */
export function Friends({ online, open }: Pick<MenuProps, 'online' | 'open'>) {
  const [friends, setFriends] = useState<Friend[]>(loadFriends);
  /** Who is in a room, from the last check. Undefined until the first answer; null when no server answered. */
  const [seen, setSeen] = useState<Record<string, FriendStatus> | null>();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const me = myFriendCode();
  // Ask again only when the list of codes changes, not on every edit of a name.
  const codes = friends.map((f) => f.code).join(',');

  useEffect(() => {
    let live = true;
    const check = async () => {
      const list = codes ? codes.split(',') : [];
      const result = list.length ? await online.session.friendsOnline(list) : {};
      if (!live) return;
      setSeen(result);
      // Keep the names friends play under, so the list reads well while they are away.
      if (result) {
        setFriends((current) => {
          const next = current.map((f) => (result[f.code] && result[f.code]!.name !== f.name ? { ...f, name: result[f.code]!.name } : f));
          if (next.every((f, i) => f === current[i])) return current;
          saveFriends(next);
          return next;
        });
      }
    };
    void check();
    const timer = setInterval(() => {
      if (!document.hidden) void check();
    }, CHECK_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [codes, online.session]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const result = addFriend(friends, typed);
    setError(result.error);
    if (!result.error) {
      setFriends(result.friends);
      setTyped('');
    }
  };

  const copy = () =>
    navigator.clipboard?.writeText(me).then(
      () => setCopied(true),
      () => setError('Could not copy: read your code out instead.'),
    );

  const busy = online.state.status === 'connecting';

  return (
    <>
      <div className="friend-code">
        <span>
          Your friend code <b className="display">{me}</b>
        </span>
        <button className="flat" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {friends.length === 0 && <p className="friend-note">Add a friend with their code, and see when they are in a room.</p>}

      {friends.map((friend) => {
        const here = seen?.[friend.code];
        return (
          <div key={friend.code} className="friend">
            <i>
              <Icon name="person" />
            </i>
            <span>
              <b>{friend.name}</b>
              <small>{seen === undefined ? 'Checking…' : seen === null ? 'Server asleep' : here ? `In room ${here.room}` : 'Not in a room'}</small>
            </span>
            {here && (
              <button
                className="join-now display"
                disabled={busy}
                onClick={() => {
                  online.session.join(here.room, online.you());
                  open('online');
                }}
              >
                Join
              </button>
            )}
            <button aria-label={`Remove ${friend.name}`} onClick={() => setFriends(removeFriend(friends, friend.code))}>
              ×
            </button>
          </div>
        );
      })}

      <form className="friend-add" onSubmit={add}>
        <input
          className="display"
          value={typed}
          maxLength={FRIEND.length}
          placeholder="Friend code"
          aria-label="Friend code"
          autoCapitalize="characters"
          onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        />
        <button className="display" disabled={typed.length !== FRIEND.length || friends.length >= MAX_FRIENDS}>
          Add
        </button>
      </form>
      {error && <p className="status bad" role="status">{error}</p>}

      <button className="join-friend display" onClick={() => open('online')}>
        <Icon name="link" /> Play with friends
      </button>
    </>
  );
}
