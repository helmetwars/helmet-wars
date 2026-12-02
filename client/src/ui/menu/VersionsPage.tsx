import versions from '../../data/versions.json';
import { Icon } from '../icons';

interface Entry {
  hash: string;
  date: string;
  title: string;
  pr: number | null;
}

const GITHUB = 'https://github.com/helmetwars/helmetwars.github.io';

/** Every change made to the game, newest first. Generated from git history by `npm run versions`. */
export function VersionsPage() {
  const entries = versions as Entry[];
  return (
    <div className="room-page versions">
      <header>
        <h1 className="display">Versions</h1>
      </header>
      <p className="board-note">Every change to the game, newest first. {entries.length} so far.</p>
      <section className="versions-section">
        <h2 className="display versions-title">Changes</h2>
        <ol className="changes">
          {entries.map((entry) => (
            <li key={entry.hash}>
              <span className="change-date">{entry.date}</span>
              <span className="change-title">{entry.title}</span>
              {entry.pr && (
                <a className="change-link" href={`${GITHUB}/pull/${entry.pr}`} target="_blank" rel="noreferrer">
                  <Icon name="link" /> #{entry.pr}
                </a>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
