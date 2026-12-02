import type { WeaponId } from '@helmet-wars/shared';

/**
 * Gunfire, blasts and weapon handling, worked out sample by sample in code (original: nothing is
 * recorded or downloaded). Pure maths with no browser parts, so tests can check the results.
 */

/** A repeatable stream of random numbers from -1 to 1. */
export function noiseFrom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 2147483648 - 1;
  };
}

/** A two-pole filter whose pitch can move while it runs. */
export function filter(rate: number, resonance = 0.7): (x: number, cutoff: number) => { low: number; band: number; high: number } {
  let a = 0;
  let b = 0;
  const k = 1 / resonance;
  return (x, cutoff) => {
    const g = Math.tan((Math.PI * Math.min(cutoff, rate * 0.45)) / rate);
    const h = 1 / (1 + g * (g + k));
    const v1 = h * (a + g * (x - b));
    const v2 = b + g * v1;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    return { low: v2, band: v1, high: x - k * v1 - v2 };
  };
}

/** Scales a sound so that its loudest moment sits at `peak`. */
export function level(samples: Float32Array, peak: number): Float32Array {
  let most = 0;
  for (const s of samples) most = Math.max(most, Math.abs(s));
  if (most > 0) for (let i = 0; i < samples.length; i++) samples[i]! *= peak / most;
  return samples;
}

interface Gun {
  /** The sharp first crack: its length in seconds and how loud. */
  crack: number;
  snap: number;
  /** The roar of gas after it: brightness at the start, and how quickly it dies. */
  roar: number;
  burn: number;
  /** The chest thump: pitch, how quickly it dies and how loud. */
  thump: number;
  hold: number;
  weight: number;
  /** Echo off the walls: how long and how loud. */
  tail: number;
  echo: number;
  /** How hard the sound is pushed into distortion. */
  drive: number;
  /** Seconds until the action is heard cycling. 0 for none. */
  action: number;
  loud: number;
}

const GUNS: Record<WeaponId, Gun> = {
  ripper: { crack: 0.007, snap: 1, roar: 5200, burn: 0.045, thump: 130, hold: 0.06, weight: 0.8, tail: 0.5, echo: 0.2, drive: 2.6, action: 0.055, loud: 0.8 },
  zipper: { crack: 0.005, snap: 0.9, roar: 6400, burn: 0.028, thump: 175, hold: 0.04, weight: 0.55, tail: 0.32, echo: 0.14, drive: 2.2, action: 0.04, loud: 0.62 },
  boomstick: { crack: 0.012, snap: 0.9, roar: 3200, burn: 0.12, thump: 85, hold: 0.16, weight: 1.2, tail: 0.95, echo: 0.3, drive: 3.4, action: 0.38, loud: 0.98 },
  // Placeholder RPG sounds: a heavy, slow thump until real ones are made.
  rocket: { crack: 0.012, snap: 0.9, roar: 2600, burn: 0.16, thump: 70, hold: 0.2, weight: 1.3, tail: 1.2, echo: 0.4, drive: 3, action: 0.4, loud: 1 },
  cluster: { crack: 0.012, snap: 0.9, roar: 3000, burn: 0.14, thump: 80, hold: 0.18, weight: 1.2, tail: 1.1, echo: 0.36, drive: 3, action: 0.38, loud: 0.95 },
  longshot: { crack: 0.01, snap: 1.2, roar: 4600, burn: 0.1, thump: 95, hold: 0.15, weight: 1.1, tail: 1.5, echo: 0.4, drive: 3.2, action: 0.5, loud: 1 },
  sidekick: { crack: 0.006, snap: 1, roar: 5600, burn: 0.034, thump: 160, hold: 0.045, weight: 0.65, tail: 0.38, echo: 0.16, drive: 2.3, action: 0.05, loud: 0.66 },
  tagger: { crack: 0.006, snap: 1.05, roar: 5800, burn: 0.038, thump: 145, hold: 0.05, weight: 0.65, tail: 0.5, echo: 0.2, drive: 2.4, action: 0.05, loud: 0.7 },
  stinger: { crack: 0.005, snap: 0.95, roar: 6800, burn: 0.026, thump: 190, hold: 0.035, weight: 0.5, tail: 0.3, echo: 0.13, drive: 2.1, action: 0.035, loud: 0.6 },
  hauler: { crack: 0.008, snap: 0.95, roar: 4200, burn: 0.055, thump: 105, hold: 0.08, weight: 1, tail: 0.6, echo: 0.22, drive: 2.9, action: 0.065, loud: 0.85 },
  eagle: { crack: 0.009, snap: 1.15, roar: 4800, burn: 0.07, thump: 115, hold: 0.11, weight: 1, tail: 0.85, echo: 0.28, drive: 3, action: 0.11, loud: 0.9 },
  whisper: { crack: 0.003, snap: 0.25, roar: 1500, burn: 0.03, thump: 135, hold: 0.03, weight: 0.45, tail: 0.14, echo: 0.04, drive: 1.3, action: 0.032, loud: 0.34 },
  thumper: { crack: 0.01, snap: 0.9, roar: 3600, burn: 0.085, thump: 90, hold: 0.12, weight: 1.15, tail: 0.7, echo: 0.24, drive: 3.1, action: 0.16, loud: 0.9 },
  buzzsaw: { crack: 0.004, snap: 0.9, roar: 6000, burn: 0.022, thump: 150, hold: 0.032, weight: 0.55, tail: 0.28, echo: 0.12, drive: 2.5, action: 0.028, loud: 0.58 },
  deadeye: { crack: 0.014, snap: 1.2, roar: 3000, burn: 0.14, thump: 75, hold: 0.22, weight: 1.1, tail: 1.1, echo: 0.36, drive: 3, action: 0.3, loud: 1 },
  vanguard: { crack: 0.006, snap: 1, roar: 5600, burn: 0.034, thump: 160, hold: 0.045, weight: 0.65, tail: 0.38, echo: 0.16, drive: 2.3, action: 0.05, loud: 0.66 },
  cannon: { crack: 0.012, snap: 1.1, roar: 3400, burn: 0.13, thump: 70, hold: 0.2, weight: 1.35, tail: 1.2, echo: 0.34, drive: 3.5, action: 0.3, loud: 1 },
};

/** Adds a short metallic knock: a burst of noise and a few ringing, out-of-tune notes. */
function knock(out: Float32Array, rate: number, at: number, pitch: number, loud: number, random: () => number): void {
  const start = Math.floor(at * rate);
  const f = filter(rate, 1.2);
  const rings = [1, 1.47, 2.09, 2.87].map((r) => ({ f: pitch * r * (1 + random() * 0.03), phase: random() * 3 }));
  for (let i = 0; i < rate * 0.07 && start + i < out.length; i++) {
    const t = i / rate;
    let ring = 0;
    for (const [n, r] of rings.entries()) ring += Math.sin(2 * Math.PI * r.f * t + r.phase) * Math.exp(-t / (0.012 / (n + 1)));
    out[start + i]! += loud * (f(random(), pitch * 2.2).band * Math.exp(-t / 0.006) + ring * 0.22);
  }
}

/** One shot of a gun. Different seeds give slightly different shots, as real ones are. */
export function renderShot(weapon: WeaponId, rate: number, seed: number): Float32Array {
  const g = GUNS[weapon];
  const random = noiseFrom(seed * 7919 + weapon.length * 31 + weapon.charCodeAt(0));
  const vary = () => 1 + random() * 0.08;
  const length = Math.ceil(rate * (0.12 + g.tail + (g.action ? g.action * 0.5 : 0)));
  const dry = new Float32Array(length);
  const crackLength = g.crack * vary();
  const burn = g.burn * vary();
  const pitch = g.thump * vary();
  const roar = filter(rate, 0.6);
  const air = filter(rate, 0.7);
  const grit = filter(rate, 0.9);
  const rumble = filter(rate, 1.1);
  let flutter = 1;
  let gust = 1;
  let phase = 0;
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    const rise = Math.min(1, t / 0.0004);
    const crack = air(random(), 1800).high * Math.exp(-t / (crackLength * 0.45)) * g.snap * 1.5;
    // The gas cloud: bright at first, then darkening and crackling as it spreads.
    const cutoff = 220 + g.roar * Math.exp(-t / (burn * 1.6));
    const body = roar(random(), cutoff).low * (Math.exp(-t / burn) + 0.25 * Math.exp(-t / (burn * 3.5))) * 1.6;
    const mid = grit(random(), 900).band * Math.exp(-t / (burn * 1.3)) * 0.7;
    phase += (2 * Math.PI * (pitch * 0.42 + pitch * 1.4 * Math.exp(-t / 0.018))) / rate;
    // The thump is half note, half rumble: a pure note would sound electronic.
    const thump = (Math.sin(phase) * 0.6 + rumble(random(), pitch * 1.6).low * 1.5) * Math.exp(-t / g.hold) * g.weight;
    // The blast tears and flutters as it leaves the muzzle.
    if (random() > 1 - 900 / rate) gust = 1 + random() * 0.75;
    flutter += (gust - flutter) * 0.02;
    // Pushed into distortion, then let off sharply, so the bang stands well above its own roar.
    dry[i] = Math.tanh((crack + (body + mid) * flutter + thump) * rise * g.drive) * (0.42 + 0.58 * Math.exp(-t / 0.035));
  }
  if (g.action) {
    knock(dry, rate, g.action, 1900, 0.14, random);
    if (g.action > 0.1) knock(dry, rate, g.action + 0.085, 1350, 0.16, random);
  }
  // Echoes: a few distinct slaps off nearby walls, then a darkening wash.
  const out = Float32Array.from(dry);
  const slaps = [0.047, 0.083, 0.131, 0.206].map((d, i) => ({ at: Math.floor(d * vary() * rate), gain: g.echo * (0.75 - i * 0.14), f: filter(rate, 0.6), cutoff: 2600 - i * 480 }));
  const wash = filter(rate, 0.6);
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    for (const s of slaps) if (i >= s.at) out[i]! += s.f(dry[i - s.at]!, s.cutoff).low * s.gain;
    const swell = Math.min(1, Math.max(0, (t - 0.02) / 0.05));
    out[i]! += wash(random(), 180 + 1500 * Math.exp(-t / (g.tail * 0.3))).low * swell * Math.exp(-t / (g.tail * 0.28)) * g.echo * 1.4;
    // End in silence, so nothing clicks when it stops.
    out[i]! *= Math.min(1, (length - i) / (rate * 0.05));
  }
  return level(out, g.loud);
}

/** An explosion: a crack, a long low roar and debris falling afterwards. */
export function renderBlast(rate: number, seed: number): Float32Array {
  const random = noiseFrom(seed * 104729 + 3);
  const out = new Float32Array(Math.ceil(rate * 2));
  const roar = filter(rate, 0.6);
  const rumble = filter(rate, 1.1);
  const debris = filter(rate, 2.5);
  let phase = 0;
  let chunk = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const body = roar(random(), 120 + 4200 * Math.exp(-t / 0.12)).low * (Math.exp(-t / 0.22) * 1.8 + Math.exp(-t / 0.7) * 0.6);
    const low = rumble(random(), 90).low * Math.exp(-t / 0.6) * 2.4;
    phase += (2 * Math.PI * (32 + 90 * Math.exp(-t / 0.09))) / rate;
    const thump = Math.sin(phase) * Math.exp(-t / 0.3) * 1.3;
    if (t > 0.2 && Math.abs(random()) < 14 / rate) chunk = 1;
    chunk *= 0.995;
    const bits = debris(random(), 2400).band * chunk * Math.exp(-t / 0.6) * 0.5;
    out[i] = Math.tanh((body + low + thump) * Math.min(1, t / 0.001) * 2.2) + bits;
    out[i]! *= Math.min(1, (out.length - i) / (rate * 0.15));
  }
  return level(out, 1);
}

/** The magazine out, a fresh one pushed home, and the action pulled and let go. */
export function renderReload(rate: number, seconds: number, seed: number): Float32Array {
  const random = noiseFrom(seed * 31 + 11);
  const out = new Float32Array(Math.ceil(rate * (seconds + 0.2)));
  const slide = filter(rate, 1.4);
  for (const [at, pitch, loud] of [[0.14, 760, 0.7], [0.52, 520, 0.8], [0.57, 1100, 0.9], [0.8, 1700, 0.8], [0.9, 1250, 1]] as const) {
    knock(out, rate, at * seconds, pitch, loud, random);
  }
  // The scrape of metal on metal between the knocks.
  for (const [from, to] of [[0.16, 0.24], [0.45, 0.52], [0.81, 0.88]] as const) {
    for (let i = Math.floor(from * seconds * rate); i < to * seconds * rate && i < out.length; i++) {
      const part = (i / rate / seconds - from) / (to - from);
      out[i]! += slide(random(), 1500 + 1400 * part).band * Math.sin(Math.PI * Math.min(1, part)) * 0.16;
    }
  }
  return level(out, 0.6);
}
