/** Colours for up to seven sides. Sides 0 and 1 keep the blue and red they always had. */
export const SIDE_COLORS = ['#35b8ff', '#ff5a3c', '#7dff6a', '#ffd23f', '#c77dff', '#ff8fd8', '#ffffff'] as const;

/** Names for the sides, used in messages. */
export const SIDE_NAMES = ['blue', 'red', 'green', 'yellow', 'purple', 'pink', 'white'] as const;

/** The colour of a side; any number outside the list gets the first colour. */
export const sideColor = (side: number): string => SIDE_COLORS[side] ?? SIDE_COLORS[0];

/** The name of a side, as shown in messages. */
export const sideName = (side: number): string => SIDE_NAMES[side] ?? `side ${side + 1}`;
