import { renderMusic, type Mood } from './music';

/** Works out a music loop away from the game, so nothing stutters while it does. */
const worker = self as unknown as Worker;
worker.onmessage = ({ data }: MessageEvent<{ mood: Mood; rate: number }>) => {
  const sides = renderMusic(data.mood, data.rate);
  worker.postMessage({ mood: data.mood, sides }, sides.map((s) => s.buffer as ArrayBuffer));
};
