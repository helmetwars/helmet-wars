import { useState } from 'react';
import { Icon } from './icons';

/** The address that brings a friend straight to this room. */
export const inviteLink = (code: string) => `${window.location.origin}${window.location.pathname}?room=${code}`;

/** The room code with buttons to copy it or the invite link, for letting a friend in mid-match. */
export function Invite({ code }: { code: string }) {
  const [said, setSaid] = useState('');
  const copy = (what: string, text: string) =>
    navigator.clipboard?.writeText(text).then(
      () => setSaid(`${what} copied`),
      () => setSaid('Could not copy: read the code out instead'),
    ) ?? setSaid('Could not copy: read the code out instead');
  return (
    <div className="invite">
      <span>
        Room code <b>{code}</b>
      </span>
      <div>
        <button type="button" onClick={() => copy('Code', code)}>
          Copy code
        </button>
        <button type="button" onClick={() => copy('Link', inviteLink(code))}>
          <Icon name="link" /> Copy link
        </button>
      </div>
      <small role="status">{said || 'Friends can join while the match is running.'}</small>
    </div>
  );
}
