import { filter, noiseFrom } from './synth';

/**
 * The game's original score, played into a seamless loop in code: war drums, a driving bass,
 * bowed strings and horns in a stone hall. Notes are nudged off the grid and vary in strength,
 * the way people play.
 */
export type Mood = 'menu' | 'match';

const BARS = 8;
export const TEMPO: Record<Mood, number> = { menu: 96, match: 138 };

/** Chords of the eight bars, as semitones from A4: D minor, B flat, C, G minor and A. */
const CHORDS = [
  [-19, -16, -12], [-19, -16, -12], [-23, -19, -16], [-21, -17, -14],
  [-19, -16, -12], [-19, -16, -12], [-26, -23, -19], [-24, -20, -17],
];
/** The horn line over the second half: [bar, beat, beats, note]. */
const THEME: [number, number, number, number][] = [
  [4, 0, 1.5, -7], [4, 1.5, 0.5, -5], [4, 2, 2, -4],
  [5, 0, 1.5, -4], [5, 1.5, 0.5, -5], [5, 2, 2, -7],
  [6, 0, 1.5, -2], [6, 1.5, 0.5, -4], [6, 2, 2, -5],
  [7, 0, 2, -5], [7, 2, 1, -8], [7, 3, 1, -5],
];

const hertz = (note: number) => 440 * Math.pow(2, note / 12);

/** A sawtooth with its harsh edge smoothed. `phase` runs from 0 to 1. */
function saw(phase: number, step: number): number {
  let v = 2 * phase - 1;
  if (phase < step) {
    const t = phase / step;
    v -= t + t - t * t - 1;
  } else if (phase > 1 - step) {
    const t = (phase - 1) / step;
    v -= t * t + t + t + 1;
  }
  return v;
}

/** Renders one loop as left and right samples. */
export function renderMusic(mood: Mood, rate: number): [Float32Array, Float32Array] {
  const match = mood === 'match';
  const beat = 60 / TEMPO[mood];
  const length = Math.round(BARS * 4 * beat * rate);
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const hall = new Float32Array(length);
  const random = noiseFrom(match ? 4242 : 1717);
  const human = () => random() * 0.006;
  const strength = (v: number) => v * (1 + random() * 0.14);

  /** Writes one sound, wrapping past the end back to the start so the loop has no seam. */
  const add = (at: number, seconds: number, pan: number, send: number, sample: (t: number, i: number) => number) => {
    const start = Math.round(at * rate);
    const l = Math.cos(((pan + 1) * Math.PI) / 4);
    const r = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < seconds * rate; i++) {
      const v = sample(i / rate, i);
      const j = (((start + i) % length) + length) % length;
      left[j]! += v * l;
      right[j]! += v * r;
      hall[j]! += v * send;
    }
  };

  // ---------- Instruments ----------
  const drum = (at: number, pitch: number, ring: number, loud: number, pan = 0, send = 0.25) => {
    const skin = filter(rate, 0.7);
    let phase = 0;
    add(at, ring * 4, pan, send, (t) => {
      phase += (2 * Math.PI * pitch * (1 + 1.3 * Math.exp(-t / 0.022))) / rate;
      const hit = skin(random(), 1600).low * Math.exp(-t / 0.018) * 0.8;
      return Math.tanh((Math.sin(phase) * Math.exp(-t / ring) + hit) * 1.7) * loud * Math.min(1, t / 0.001);
    });
  };
  const snare = (at: number, loud: number) => {
    const wires = filter(rate, 0.8);
    add(at, 0.32, 0.08, 0.3, (t) =>
      (wires(random(), 3200).band * Math.exp(-t / 0.085) + Math.sin(2 * Math.PI * 188 * t) * Math.exp(-t / 0.05) * 0.6) * loud);
  };
  const cymbal = (at: number, ring: number, loud: number, pan: number) => {
    const metal = filter(rate, 0.9);
    add(at, ring * 4, pan, 0.15, (t) => metal(random(), 7800).high * Math.exp(-t / ring) * loud * Math.min(1, t / 0.002));
  };
  /** Several slightly out-of-tune strings or horns playing one note together. */
  const section = (at: number, seconds: number, note: number, voice: { loud: number; attack: number; release: number; dark: number; bright: number; pan: number; send: number; vibrato: number; voices: number }) => {
    // Each player has their own tuning, vibrato and moment of starting.
    const players = Array.from({ length: voice.voices }, (_, n) => ({
      phase: (random() + 1) / 2,
      detune: 1 + (n - (voice.voices - 1) / 2) * 0.0045 + random() * 0.0018,
      sway: 5.3 + random() * 0.9,
      from: random() * 3,
      late: Math.abs(random()) * Math.min(0.022, voice.attack),
    }));
    const bow = filter(rate, 0.9);
    const tone = filter(rate, 0.8);
    const f = hertz(note);
    add(at, seconds + voice.release, voice.pan, voice.send, (t) => {
      const shape = Math.min(1, t / voice.attack) * (t < seconds ? 1 : Math.max(0, 1 - (t - seconds) / voice.release));
      const deep = voice.vibrato * (0.35 + Math.min(1, Math.max(0, t - 0.2) * 3));
      // A slight scoop into the note.
      const scoop = 1 - 0.012 * Math.exp(-t / 0.03);
      let sum = 0;
      for (const p of players) {
        if (t < p.late) continue;
        const step = (f * p.detune * scoop * (1 + deep * Math.sin(2 * Math.PI * p.sway * t + p.from))) / rate;
        p.phase = (p.phase + step) % 1;
        sum += saw(p.phase, step);
      }
      // Bow hair and breath: a little noise riding on the note.
      const grain = bow(random(), Math.min(5200, f * 6)).band * 0.07;
      return (tone(sum / voice.voices, voice.dark + voice.bright * shape * Math.exp(-t / (seconds * 1.2))).low + grain) * shape * voice.loud;
    });
  };

  // ---------- The arrangement ----------
  for (let bar = 0; bar < BARS; bar++) {
    const chord = CHORDS[bar]!;
    const root = chord[0]!;
    const start = bar * 4 * beat;
    const at = (b: number) => start + b * beat + human();

    // War drums.
    if (match) {
      for (const [b, loud] of [[0, 1], [0.75, 0.55], [1.5, 0.8], [2, 0.95], [3, 0.7], [3.5, 0.55]] as const) drum(at(b), 52, 0.2, strength(loud * 0.62));
      for (const b of [1, 3]) snare(at(b), strength(0.42));
      for (let i = 0; i < 16; i++) cymbal(at(i / 4), 0.018, strength(i % 4 === 2 ? 0.13 : i % 2 ? 0.05 : 0.08), 0.35);
      for (const b of [1.75, 2.5, 3.75]) drum(at(b), 105, 0.09, strength(0.26), -0.45);
      if (bar % 4 === 0) cymbal(at(0), 0.55, 0.2, -0.2);
      // A roll into the next half.
      if (bar % 4 === 3) for (let i = 0; i < 8; i++) {
        snare(at(2 + i / 4), strength(0.12 + i * 0.035));
        drum(at(2 + i / 4), 130 - i * 9, 0.1, strength(0.2 + i * 0.025), 0.5 - i * 0.14);
      }
    } else {
      drum(at(0), 49, 0.34, strength(0.42), 0, 0.5);
      drum(at(2.5), 49, 0.25, strength(0.24), 0, 0.5);
      if (bar % 2) drum(at(3.5), 88, 0.14, strength(0.18), -0.4, 0.5);
      if (bar % 4 === 0) cymbal(at(0), 0.8, 0.07, 0.2);
    }

    // Bass: driving eighths in a match, long notes in the menu.
    const bass = { attack: 0.006, release: 0.04, dark: 170, bright: match ? 1100 : 300, pan: 0, send: 0.04, vibrato: 0, voices: 3 };
    if (match) for (let i = 0; i < 8; i++) section(at(i / 2), beat * 0.34, root - 12 + (i === 5 ? 12 : 0), { ...bass, loud: strength(i % 4 === 0 ? 0.6 : 0.44) });
    else section(at(0), beat * 3.7, root - 12, { ...bass, attack: 0.12, release: 0.3, loud: 0.34 });

    // Bowed strings: short, urgent strokes climbing through the chord.
    const strings = { attack: 0.014, release: 0.07, dark: 500, bright: match ? 3000 : 1500, send: 0.28, vibrato: 0.002, voices: 4 };
    const climb = match ? [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 1, 3, 2] : [0, 1, 2, 3, 2, 1, 2, 1];
    climb.forEach((n, i) => {
      const note = n === 3 ? root + 12 : chord[n]!;
      const each = 4 / climb.length;
      section(at(i * each), beat * each * (match ? 0.6 : 0.75), note + 12, { ...strings, pan: -0.35, loud: strength(match ? (i % 4 === 0 ? 0.25 : 0.16) : 0.13) });
    });

    // A warm bed of held notes underneath.
    chord.forEach((note, i) => section(start, beat * 3.9, note + 12, { loud: match ? 0.065 : 0.11, attack: 0.25, release: 0.35, dark: 380, bright: 900, pan: (i - 1) * 0.5, send: 0.35, vibrato: 0.004, voices: 3 }));

    // Brass punches at the top of each bar.
    if (match) for (const [b, long] of bar % 2 ? ([[0, 0.5], [2.5, 0.35]] as const) : ([[0, 0.8]] as const)) {
      for (const note of [root, root + 7, root + 12]) section(at(b), beat * long, note, { loud: 0.17, attack: 0.025, release: 0.12, dark: 260, bright: 2600, pan: 0.25, send: 0.3, vibrato: 0, voices: 3 });
    }
  }
  // Horns carry the tune.
  for (const [bar, b, long, note] of THEME) {
    const when = (bar * 4 + b) * beat + human();
    const horn = { loud: match ? 0.27 : 0.18, attack: match ? 0.05 : 0.12, release: 0.18, dark: 420, bright: match ? 2000 : 1100, pan: 0.15, send: 0.4, vibrato: 0.006, voices: 3 };
    section(when, long * beat * 0.95, note, horn);
    section(when, long * beat * 0.95, note - 12, { ...horn, loud: horn.loud * 0.7, pan: -0.1 });
  }

  // ---------- The hall ----------
  const echo = (to: Float32Array, delays: number[]) => {
    const combs = delays.map((d) => ({ buffer: new Float32Array(Math.round(d * rate)), at: 0, held: 0 }));
    const passes = [0.0051, 0.0017].map((d) => ({ buffer: new Float32Array(Math.round(d * rate)), at: 0 }));
    // Twice round, keeping the second: the end of the loop then rings into its start.
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < length; i++) {
        let wet = 0;
        for (const c of combs) {
          const out = c.buffer[c.at]!;
          c.held = out * 0.7 + c.held * 0.3;
          c.buffer[c.at] = hall[i]! + c.held * 0.78;
          c.at = (c.at + 1) % c.buffer.length;
          wet += out;
        }
        for (const p of passes) {
          const out = p.buffer[p.at]!;
          p.buffer[p.at] = wet + out * 0.5;
          p.at = (p.at + 1) % p.buffer.length;
          wet = out - wet * 0.5;
        }
        if (round === 1) to[i]! += wet * 0.2;
      }
    }
  };
  echo(left, [0.0297, 0.0371, 0.0411, 0.0437]);
  echo(right, [0.0311, 0.0359, 0.0423, 0.0461]);

  // Glue it together: gently squash the peaks.
  let most = 0;
  for (let i = 0; i < length; i++) most = Math.max(most, Math.abs(left[i]!), Math.abs(right[i]!));
  const push = 2 / most;
  const top = Math.tanh(2);
  for (let i = 0; i < length; i++) {
    left[i] = (Math.tanh(left[i]! * push) / top) * 0.85;
    right[i] = (Math.tanh(right[i]! * push) / top) * 0.85;
  }
  return [left, right];
}
