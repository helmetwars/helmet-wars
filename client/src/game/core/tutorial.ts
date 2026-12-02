/**
 * The first lesson: one thing at a time, in practice, each step finished by doing it. This only
 * watches what you do; it changes nothing about the game.
 */
export type Deed = 'look' | 'move' | 'jump' | 'slide' | 'aim' | 'shoot' | 'reload' | 'switch' | 'swing' | 'ability' | 'break' | 'pad' | 'grenade' | 'decoy' | 'emote' | 'airdrop' | 'read';

interface Step {
  deed: Deed;
  /** How much of it: radians, metres, seconds or times. */
  need: number;
  title: string;
  text: string;
  /** The same instruction for fingers. */
  touch: string;
}

export const LESSON: readonly Step[] = [
  { deed: 'look', need: 3, title: 'Look around', text: 'Move the mouse to turn.', touch: 'Drag on the right side of the screen.' },
  { deed: 'move', need: 10, title: 'Move', text: 'W A S D to move. You run by yourself going forward.', touch: 'Drag on the left side. Push far forward to run.' },
  { deed: 'jump', need: 2, title: 'Jump', text: 'Press Space. Press it again in the air to jump twice.', touch: 'Tap Jump. Tap again in the air to jump twice.' },
  { deed: 'slide', need: 1, title: 'Slide', text: 'While running, press C or Ctrl.', touch: 'While running, tap Slide.' },
  { deed: 'aim', need: 1.5, title: 'Aim', text: 'Hold Shift or the right mouse button.', touch: 'Tap Aim. Tap it again to stop.' },
  { deed: 'shoot', need: 8, title: 'Shoot', text: 'Hold the left mouse button, or F.', touch: 'Hold Fire. Slide your finger to keep turning.' },
  { deed: 'reload', need: 1, title: 'Reload', text: 'Press R.', touch: 'Tap Reload.' },
  { deed: 'switch', need: 1, title: 'Switch weapon', text: 'Press 2, or turn the mouse wheel.', touch: 'Tap Swap gun.' },
  { deed: 'swing', need: 1, title: 'Use your tool', text: 'Press V to swing it. Each tool opens one kind of locked crate.', touch: 'Tap Tool. Each tool opens one kind of locked crate.' },
  { deed: 'ability', need: 1, title: 'Helmet ability', text: 'Press X. Every helmet has its own.', touch: 'Tap your ability button.' },
  { deed: 'break', need: 1, title: 'Break a crate', text: 'Shoot a wooden crate until it breaks, then collect what drops.', touch: 'Shoot a wooden crate until it breaks, then collect what drops.' },
  { deed: 'grenade', need: 1, title: 'Grenades', text: 'Press Q to throw a grenade. You start each life with one frag, one flash and one smoke.', touch: 'Tap the grenade button to throw.' },
  { deed: 'decoy', need: 1, title: 'Decoy', text: 'Press H. A grey copy of you wanders for 8 seconds and draws fire. It cannot shoot.', touch: 'Tap Decoy to put one out.' },
  { deed: 'emote', need: 1, title: 'Emote', text: 'Press B to wave. Everyone can see it.', touch: 'Tap Emote.' },
  { deed: 'airdrop', need: 1, title: 'Airdrops', text: 'A box lands on the map every minute. Walk to it and press E for one of three strong guns.', touch: 'Walk to the box and tap Interact.' },
  { deed: 'read', need: 6, title: 'Teams', text: 'In team battle, blue and red are the two sides. Teammates cannot hurt each other, and a blue or red ring shows whose side someone is on.', touch: 'Blue and red rings show the sides. Teammates cannot hurt each other.' },
  { deed: 'read', need: 6, title: 'Leaderboard', text: 'Every finished match counts. Tap a name on the leaderboard to see that player\'s career.', touch: 'Tap a name on the leaderboard to see that career.' },
  { deed: 'pad', need: 1, title: 'Jump pad', text: 'Run onto a blue pad. It flings you the way you are moving.', touch: 'Run onto a blue pad. It flings you the way you are moving.' },
];

export interface LessonState {
  /** Counting from 1; one past the last when finished. */
  step: number;
  total: number;
  title: string;
  text: string;
  /** How far through this step, 0 to 1. */
  share: number;
}

export class Tutorial {
  constructor(private readonly fingers = false) {}

  private at = 0;
  private amount = 0;

  get finished(): boolean {
    return this.at >= LESSON.length;
  }

  /** You did something. Returns true if that completed the current step. */
  note(deed: Deed, amount = 1): boolean {
    const step = LESSON[this.at];
    if (!step || step.deed !== deed) return false;
    this.amount += amount;
    // Allow for the rounding in many small amounts.
    if (this.amount < step.need - 1e-6) return false;
    this.skip();
    return true;
  }

  skip(): void {
    if (this.finished) return;
    this.at++;
    this.amount = 0;
  }

  state(): LessonState {
    const step = LESSON[this.at];
    return {
      step: this.at + 1,
      total: LESSON.length,
      title: step?.title ?? 'Lesson complete',
      text: step
        ? this.fingers ? step.touch : step.text
        : this.fingers ? 'You know the basics. Tap Pause, leave to home, and tap Quick play.' : 'You know the basics. Press Esc, leave to home, and press Quick play.',
      share: step ? Math.min(1, this.amount / step.need) : 1,
    };
  }
}
