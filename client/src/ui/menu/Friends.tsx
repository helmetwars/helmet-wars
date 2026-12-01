import { FRIEND, isFriendCode, type FriendRow } from '@helmet-wars/shared';
import { useEffect, useState } from 'react';
import { myFriendCode } from '../../game/networking/friends';
import { loadSettings } from '../../game/core/settings';
import { Icon } from '../icons';
import type { MenuProps } from './common';

/** How often the friend lists are refreshed while the menu is open. */
const CHECK_MS = 15000;

interface Lists {
  incoming: FriendRow[];
  outgoing: FriendRow[];
  friends: FriendRow[];
}

const EMPTY: Lists = { incoming: [], outgoing: [], friends: [] };

/**
 * Friends: a request must be accepted before two people are friends. You can see the requests you
 * have sent, the requests waiting for you, and your friends (with their room, if they are in one).
 */
export function Friends({ online, open }: Pick<MenuProps, 'online' | 'open'>) {
  const [lists, setLists] = useState<Lists>(EMPTY);
  /** Null until the first answer; false when no server answered. */
  const [reached, setReached] = useState<boolean | null>(null);
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const me = myFriendCode();
  const name = loadSettings().name;

  const act = async (op: 'list' | 'send' | 'accept' | 'decline' | 'remove', code?: string) => {
    const reply = await online.session.friendRequest(op, me, name, code);
    if (!reply) {
      setReached(false);
      return;
    }
    setReached(true);
    setLists({ incoming: reply.incoming, outgoing: reply.outgoing, friends: reply.friends });
    if (op !== 'list') setMessage(reply.message ?? '');
  };

  useEffect(() => {
    let live = true;
    const refresh = async () => {
      if (!document.hidden) await act('list');
      if (!live) return;
    };
    void refresh();
    const timer = setInterval(() => void refresh(), CHECK_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);

  const copy = () =>
    navigator.clipboard?.writeText(me).then(
      () => setCopied(true),
      () => setMessage('Could not copy: read your code out instead.'),
    );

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

      {reached === false && <p className="friend-note">Friends are not reachable right now. The server may be asleep.</p>}

      {lists.incoming.length > 0 && (
        <>
          <p className="friend-note">Wants to be friends</p>
          {lists.incoming.map((r) => (
            <div key={r.code} className="friend">
              <i>
                <Icon name="person" />
              </i>
              <span>
                <b>{r.name}</b>
                <small>{r.code}</small>
              </span>
              <button className="join-now display" onClick={() => void act('accept', r.code)}>
                Accept
              </button>
              <button aria-label={`Decline ${r.name}`} onClick={() => void act('decline', r.code)}>
                ×
              </button>
            </div>
          ))}
        </>
      )}

      {lists.friends.length === 0 && lists.incoming.length === 0 && lists.outgoing.length === 0 && (
        <p className="friend-note">Add a friend with their code. They must accept before you are friends.</p>
      )}

      {lists.friends.map((f) => (
        <div key={f.code} className="friend">
          <i>
            <Icon name="person" />
          </i>
          <span>
            <b>{f.name}</b>
            <small>{f.room ? `In room ${f.room}` : 'Not in a room'}</small>
          </span>
          {f.room && (
            <button
              className="join-now display"
              disabled={online.state.status === 'connecting'}
              onClick={() => {
                online.session.join(f.room, online.you());
                open('online');
              }}
            >
              Join
            </button>
          )}
          <button aria-label={`Remove ${f.name}`} onClick={() => void act('remove', f.code)}>
            ×
          </button>
        </div>
      ))}

      {lists.outgoing.map((r) => (
        <div key={r.code} className="friend pending">
          <i>
            <Icon name="person" />
          </i>
          <span>
            <b>{r.name}</b>
            <small>Waiting for them to accept</small>
          </span>
        </div>
      ))}

      <form
        className="friend-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (isFriendCode(typed)) void act('send', typed);
          else setMessage(`A friend code is ${FRIEND.length} letters or numbers.`);
          setTyped('');
        }}
      >
        <input
          className="display"
          value={typed}
          maxLength={FRIEND.length}
          placeholder="Friend code"
          aria-label="Friend code"
          autoCapitalize="characters"
          onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        />
        <button className="display" disabled={typed.length !== FRIEND.length}>
          Send request
        </button>
      </form>
      {message && (
        <p className="status" role="status">
          {message}
        </p>
      )}

      <button className="join-friend display" onClick={() => open('online')}>
        <Icon name="link" /> Play with friends
      </button>
    </>
  );
}
