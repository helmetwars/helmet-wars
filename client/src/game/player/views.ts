/**
 * The ways you can watch yourself play, cycled with T. They move only the camera: shots still
 * leave from your eyes toward whatever is under the crosshair, whichever you pick.
 */
export type ViewId = 'first' | 'right' | 'left' | 'far';

export const VIEWS: Record<ViewId, { name: string; back: number; side: number; up: number }> = {
  first: { name: 'First person', back: 0, side: 0, up: 0 },
  right: { name: 'Over right shoulder', back: 4.2, side: 1.1, up: 0.5 },
  left: { name: 'Over left shoulder', back: 4.2, side: -1.1, up: 0.5 },
  far: { name: 'Far behind', back: 7.5, side: 0, up: 1.5 },
};

export const VIEW_IDS = Object.keys(VIEWS) as ViewId[];
export const nextView = (view: ViewId): ViewId => VIEW_IDS[(VIEW_IDS.indexOf(view) + 1) % VIEW_IDS.length]!;
