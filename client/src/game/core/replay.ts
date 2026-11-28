/** One remembered moment: where everyone stood and which way they looked. */
export interface Moment {
  at: Map<string, { x: number; y: number; z: number; yaw: number; pitch: number }>;
}

/** Ticks between remembered moments, and how many are kept: about four seconds. */
export const REPLAY_EVERY = 2;
const KEPT = 120;

/** The last few seconds, for showing how you were eliminated. */
export class Memory {
  private moments: Moment[] = [];
  private ticks = 0;

  record(everyone: () => Moment['at']): void {
    if (this.ticks++ % REPLAY_EVERY) return;
    this.moments.push({ at: everyone() });
    if (this.moments.length > KEPT) this.moments.shift();
  }

  /** A copy of what happened, oldest first. */
  take(): Moment[] {
    return this.moments.slice(-100);
  }

  clear(): void {
    this.moments = [];
  }
}
