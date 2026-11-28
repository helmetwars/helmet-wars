import type { WeaponId } from '@helmet-wars/shared';

/** Sighting that is felt rather than seen: zoom steps, hand sway and holding your breath. */
export interface ScopeConfig {
  /** Horizontal field of view at each zoom step, degrees. */
  zooms: number[];
  /** Sway while standing still, radians. */
  sway: number;
}

export const SCOPES: Partial<Record<WeaponId, ScopeConfig>> = {
  longshot: { zooms: [28, 14], sway: 0.0045 },
  eagle: { zooms: [40, 24], sway: 0.0032 },
};

/** Seconds of steady breath, how fast it returns, and what sway becomes while held or spent. */
export const BREATH = { seconds: 3, recover: 0.8, steady: 0.12, spent: 2.2 } as const;

export class ScopeAim {
  zoom = 0;
  /** 0 empty to 1 full. */
  breath = 1;
  steadying = false;
  /** Offsets added to where you look, radians. */
  yaw = 0;
  pitch = 0;
  private clock = 0;
  /** Breath ran out: it must come back part way before it can be held again. */
  private winded = false;

  /** Advances one tick while scoped. `unsteady` runs from 1 standing still upward. */
  step(config: ScopeConfig, hold: boolean, unsteady: number, dt: number): void {
    this.clock += dt;
    if (this.breath <= 0) this.winded = true;
    else if (this.breath > 0.35) this.winded = false;
    this.steadying = hold && !this.winded;
    this.breath = Math.min(1, Math.max(0, this.breath + (this.steadying ? -dt / BREATH.seconds : (dt / BREATH.seconds) * BREATH.recover)));
    const size = config.sway * unsteady * (this.steadying ? BREATH.steady : this.winded ? BREATH.spent : 1);
    // Two slow waves that never quite repeat.
    this.yaw = (Math.sin(this.clock * 1.25) + 0.4 * Math.sin(this.clock * 2.9)) * size;
    this.pitch = (Math.cos(this.clock * 1.7) * 0.8 + 0.3 * Math.sin(this.clock * 3.7)) * size;
  }

  /** Lowering the scope settles the hands and gets your breath back. */
  rest(dt: number): void {
    this.yaw = this.pitch = 0;
    this.steadying = false;
    this.breath = Math.min(1, this.breath + (dt / BREATH.seconds) * BREATH.recover);
  }
}
