// Writes every change on main (newest first) to client/src/data/versions.json, for the in-game Versions tab.
// Run: npm run versions
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const log = execFileSync('git', ['log', 'main', '--format=%h%x09%ad%x09%s', '--date=short'], { cwd: root, encoding: 'utf8' });
const entries = log
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [hash, date, ...subject] = line.split('\t');
    const text = subject.join('\t');
    const pr = /\(#(\d+)\)\s*$/.exec(text);
    return { hash, date, title: text.replace(/\s*\(#\d+\)\s*$/, ''), pr: pr ? Number(pr[1]) : null };
  });
const out = resolve(root, 'client/src/data/versions.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(entries, null, 2) + '\n');
console.log(`Wrote ${entries.length} changes to ${out}`);
