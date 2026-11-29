/**
 * What a thumb on the stick means: -1 to 1 each way. A small slack in the middle, and full speed
 * well before the edge.
 */
export function stickValue(dx: number, dy: number, radius: number): { x: number; z: number } {
  const far = Math.hypot(dx, dy);
  const slack = radius * 0.16;
  if (far <= slack) return { x: 0, z: 0 };
  const strength = Math.min(1, (far - slack) / (radius * 0.75 - slack));
  // Up on the screen is forward.
  return { x: (dx / far) * strength, z: (-dy / far) * strength || 0 };
}
