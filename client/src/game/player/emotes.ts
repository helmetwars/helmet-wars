import type { EmoteId } from '@helmet-wars/shared';

/** How far an emote moves the helmet from where it rests. Angles in radians. */
export interface Pose {
  lift: number;
  pitch: number;
  turn: number;
  roll: number;
  grow: number;
  /** Taller and thinner above zero, squashed flat and wide below it. */
  stretch: number;
}

export const EMOTE_SECONDS = 2.4;

const still: Pose = { lift: 0, pitch: 0, turn: 0, roll: 0, grow: 1, stretch: 0 };

/** 0 before `from`, 1 after `to`, easing between. */
const ease = (t: number, from: number, to: number) => {
  const u = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
};
/** A swing past the mark and back, as springy things settle. */
const spring = (t: number, from: number, to: number) => {
  const u = Math.min(1, Math.max(0, (t - from) / (to - from)));
  const v = u - 1;
  return 1 + 2.7 * v * v * v + 1.7 * v * v;
};
/** One jump between two moments: crouch first, stretch in the air, squash on landing. */
function hop(t: number, from: number, to: number, height: number): { lift: number; stretch: number } {
  const crouch = (to - from) * 0.28;
  if (t < from - crouch || t > to + crouch) return { lift: 0, stretch: 0 };
  if (t < from) return { lift: 0, stretch: -0.26 * Math.sin(((t - from + crouch) / crouch) * Math.PI * 0.5) };
  if (t > to) return { lift: 0, stretch: -0.3 * Math.sin((1 - (t - to) / crouch) * Math.PI * 0.5) };
  const u = (t - from) / (to - from);
  return { lift: 4 * u * (1 - u) * height, stretch: Math.abs(1 - 2 * u) * 0.2 };
}
/** Several jumps one after another. */
function hops(t: number, count: number, height: number): { lift: number; stretch: number } {
  const each = 0.9 / count;
  const n = Math.min(count - 1, Math.max(0, Math.floor((t - 0.05) / each)));
  return hop(t, 0.05 + n * each + each * 0.2, 0.05 + (n + 1) * each - each * 0.12, height);
}
const swing = (t: number, times: number) => Math.sin(t * times * Math.PI * 2);

const MOVES: Record<EmoteId, (t: number) => Partial<Pose>> = {
  nod: (t) => ({ pitch: swing(t, 2.5) * 0.45, stretch: -Math.max(0, swing(t, 2.5)) * 0.14, lift: 0.1 }),
  victory: (t) => ({ ...hop(t, 0.22, 0.68, 0.95), turn: spring(t, 0.22, 0.72) * Math.PI * 2, roll: t > 0.75 ? swing(t, 6) * 0.2 : 0 }),
  dance: (t) => {
    const beat = Math.abs(swing(t, 3));
    return { lift: beat * 0.34, stretch: beat * 0.26 - 0.13, roll: swing(t, 1.5) * 0.55, turn: swing(t, 1.5) * 0.9 };
  },
  wave: (t) => ({ lift: 0.22 + Math.abs(swing(t, 2)) * 0.12, roll: swing(t, 3.5) * 0.55, turn: 0.35 * ease(t, 0, 0.2) }),
  salute: (t) => {
    const up = spring(t, 0.08, 0.3) * (1 - ease(t, 0.72, 0.9));
    return { pitch: up * 0.28, roll: -up * 0.55, lift: up * 0.25, stretch: up * 0.12 };
  },
  spin: (t) => ({ turn: ease(t, 0, 0.18) * -0.7 + ease(t, 0.18, 0.85) * (Math.PI * 6 + 0.7), stretch: Math.sin(ease(t, 0.18, 0.85) * Math.PI) * 0.22, lift: Math.sin(t * Math.PI) * 0.3 }),
  flip: (t) => ({ ...hop(t, 0.2, 0.78, 1.25), pitch: -ease(t, 0.24, 0.74) * Math.PI * 2 }),
  cheer: (t) => ({ ...hops(t, 3, 0.65), pitch: -Math.abs(swing(t, 1.5)) * 0.3, roll: swing(t, 1.5) * 0.18 }),
  flex: (t) => {
    const puff = spring(t, 0.15, 0.4) * (1 - ease(t, 0.78, 0.94));
    return { grow: 1 + puff * 0.38, roll: swing(t, 9) * 0.07 * puff, pitch: -puff * 0.18, lift: puff * 0.3 };
  },
  bounce: (t) => ({ ...hops(t, 4, 0.8), roll: swing(t, 2) * 0.25 }),
  headbang: (t) => {
    const down = Math.max(0, swing(t, 4));
    return { pitch: down * 0.95 - 0.15, stretch: -down * 0.2, lift: Math.max(0, -swing(t, 4)) * 0.25 };
  },
  tornado: (t) => ({ turn: ease(t, 0.1, 0.9) * Math.PI * 12, lift: Math.sin(ease(t, 0.1, 0.92) * Math.PI) * 1.1, stretch: Math.sin(t * Math.PI) * 0.32, roll: swing(t, 3) * 0.3 * Math.sin(t * Math.PI) }),
  float: (t) => ({ lift: Math.sin(t * Math.PI) * 1 + swing(t, 2) * 0.08, roll: swing(t, 1) * 0.4, pitch: -0.3 * Math.sin(t * Math.PI), turn: swing(t, 0.5) * 0.7 }),
  wiggle: (t) => ({ turn: swing(t, 5) * 0.75, roll: swing(t + 0.05, 5) * 0.25, stretch: Math.abs(swing(t, 5)) * 0.14 - 0.07 }),
  bow: (t) => {
    const down = ease(t, 0.12, 0.38) * (1 - spring(t, 0.68, 0.92));
    return { pitch: down * 1.05, lift: -down * 0.18, stretch: -down * 0.1, turn: (1 - down) * swing(t, 0.5) * 0.2 };
  },
  slam: (t) => {
    if (t < 0.45) return { lift: ease(t, 0.05, 0.45) * 1.5, stretch: 0.18, pitch: -ease(t, 0.05, 0.45) * 0.5 };
    if (t < 0.55) return { lift: 1.5 * (1 - ease(t, 0.45, 0.55)), stretch: 0.34, pitch: 0.4 };
    const settle = 1 - ease(t, 0.55, 0.85);
    return { stretch: -0.5 * settle * Math.abs(Math.cos((t - 0.55) * 22)), grow: 1 + 0.2 * settle, roll: swing(t, 12) * 0.08 * settle };
  },
  laugh: (t) => {
    const shake = Math.abs(swing(t, 6));
    return { pitch: -0.45 + shake * 0.22, lift: shake * 0.2, stretch: shake * 0.18 - 0.09, roll: swing(t, 1.5) * 0.22 };
  },
  robot: (t) => {
    // Sharp steps, one pose at a time.
    const step = Math.floor(t * 8) % 4;
    return { turn: [0.85, 0, -0.85, 0][step]!, pitch: [0, 0.42, 0, -0.42][step]!, lift: step % 2 ? 0.22 : 0.05, stretch: step % 2 ? 0.12 : -0.08 };
  },
  dizzy: (t) => ({ roll: swing(t, 2) * 0.6, pitch: Math.cos(t * Math.PI * 4) * 0.4, turn: swing(t, 1) * 1.1, lift: 0.15 + swing(t, 3) * 0.08 }),
  peek: (t) => {
    const hide = ease(t, 0.05, 0.25) * (1 - ease(t, 0.45, 0.55));
    const boo = spring(t, 0.45, 0.65) * (1 - ease(t, 0.8, 0.95));
    return { lift: -hide * 0.55 + boo * 0.45, stretch: -hide * 0.35 + boo * 0.2, grow: 1 + boo * 0.3, roll: swing(t, 7) * 0.12 * boo };
  },
  roll: (t) => ({ roll: spring(t, 0.15, 0.82) * Math.PI * 4, lift: Math.sin(t * Math.PI) * 0.7, turn: swing(t, 1) * 0.3 }),
};

/** What floats around the helmet during each emote, and in what color. */
export const FLAIR: Record<EmoteId, [string, string]> = {
  nod: ['\u2714', '#6eea7a'], victory: ['\u2605', '#ffd23f'], dance: ['\u266a', '#ff6ac2'], wave: ['\u2726', '#6fd0ff'], salute: ['\u2605', '#6fa8ff'],
  spin: ['\u2727', '#8ff0ff'], flip: ['\u2726', '#ffb03a'], cheer: ['!', '#ffd23f'], flex: ['\u26a1', '#ffd23f'], bounce: ['\u25cf', '#7dec6e'],
  headbang: ['\u266b', '#ff5a4a'], tornado: ['\u2727', '#c9d6ff'], float: ['\u2601', '#dfeaff'], wiggle: ['HA', '#ffd23f'], bow: ['\u2740', '#ff9ad0'],
  slam: ['\u2739', '#ff5a3c'], laugh: ['HA', '#ffb03a'], robot: ['01', '#6ff0c0'], dizzy: ['\u272a', '#c58cff'], peek: ['!', '#ff6a5a'], roll: ['\u2726', '#8ff0ff'],
};

/** The pose part-way through an emote, `t` from 0 to 1. */
export function emotePose(id: EmoteId | undefined, t: number): Pose {
  if (!id || t < 0 || t >= 1) return still;
  const move = { ...still, ...MOVES[id](t) };
  // Starts and ends at rest. Whole turns are left alone, or they would unwind.
  const fade = Math.min(ease(t, 0, 0.07), 1 - ease(t, 0.93, 1));
  return { ...move, lift: move.lift * fade, grow: 1 + (move.grow - 1) * fade, stretch: move.stretch * fade };
}
