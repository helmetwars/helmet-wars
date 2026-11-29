/**
 * Whether this is a phone or tablet played with fingers. Add ?touch=1 to the address to try the
 * touch controls with a mouse.
 */
export const TOUCH: boolean =
  typeof window !== 'undefined' &&
  (new URLSearchParams(window.location.search).get('touch') === '1' || window.matchMedia?.('(hover: none) and (pointer: coarse)').matches === true);

/** How much further a finger turns you than a mouse, per pixel. */
export const TOUCH_LOOK = 2.6;

/** Full screen and sideways, where the browser allows it. Must be called from a tap. */
export function goLandscape(): void {
  const root = document.documentElement;
  const turn = () => (screen.orientation as unknown as { lock?(o: string): Promise<void> } | undefined)?.lock?.('landscape').catch(() => {});
  if (!document.fullscreenElement && root.requestFullscreen) root.requestFullscreen().then(turn, () => {});
  else void turn();
}
