/** The loading screen written into index.html, so it shows before any code has arrived. */
const el = (id: string) => document.getElementById(id);

export function splashProgress(share: number, doing: string): void {
  const percent = Math.round(Math.min(1, share) * 100);
  const bar = el('splash-bar');
  if (bar) bar.style.width = `${percent}%`;
  const text = el('splash-text');
  if (text) text.textContent = `${doing} ${percent}%`;
}

export function splashDone(): void {
  const splash = el('splash');
  if (!splash) return;
  splash.classList.add('gone');
  setTimeout(() => splash.remove(), 450);
}
