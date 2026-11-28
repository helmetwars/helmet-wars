/**
 * The shape of a tool swing, shared by the first-person view and the helmets you watch: wind up,
 * whip through, carry on past and settle. Looks only; what a swing hits is decided elsewhere.
 */
export const SWING_SECONDS = 0.52;

/** Where the tool is: position, then turn. */
export type ToolPose = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number];

/** Moments through the swing, 0 to 1, with a pose for each. The strike is squeezed into the middle. */
const KEYS: readonly (readonly [number, ToolPose])[] = [
  [0, [0.42, -0.55, -0.62, 0.15, 0.35, -0.4]],
  [0.22, [0.43, -0.1, -0.66, 0.7, 0.72, -0.75]],
  [0.34, [0.38, -0.07, -0.69, 0.6, 0.66, -0.62]],
  [0.48, [0.07, -0.18, -0.84, -0.75, 0.3, 0.35]],
  [0.62, [-0.24, -0.38, -0.74, -1.5, -0.1, 1.05]],
  [0.78, [-0.2, -0.46, -0.68, -1.3, -0.02, 0.9]],
  [1, [0.3, -0.62, -0.64, -0.25, 0.35, -0.15]],
];

/**
 * The pose at `t`, on a smooth curve through every key (so nothing changes speed with a jerk).
 * `rest`, if given, is where the swing starts from and returns to.
 */
export function swingPose(t: number, rest?: ToolPose): ToolPose {
  const keys = rest ? KEYS.map(([at, pose], i) => [at, i === 0 || i === KEYS.length - 1 ? rest : pose] as const) : KEYS;
  const now = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < keys.length - 2 && now > keys[i + 1]![0]) i++;
  const [from, a] = keys[i]!;
  const [to, b] = keys[i + 1]!;
  const span = to - from;
  const u = (now - from) / span;
  const u2 = u * u;
  const u3 = u2 * u;
  return a.map((value, n) => {
    // How fast each end is moving, judged from the keys on either side.
    const speed = (k: number) => {
      const before = keys[k - 1];
      const after = keys[k + 1];
      return before && after ? (after[1][n]! - before[1][n]!) / (after[0] - before[0]) : 0;
    };
    return (2 * u3 - 3 * u2 + 1) * value + (u3 - 2 * u2 + u) * span * speed(i) + (-2 * u3 + 3 * u2) * b[n]! + (u3 - u2) * span * speed(i + 1);
  }) as unknown as ToolPose;
}
