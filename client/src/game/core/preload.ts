import * as THREE from 'three';
import files from 'virtual:game-files';

/**
 * Fetches every model and picture before the menu appears, so nothing has to be waited for once
 * you are playing. The loaders read the same files back from memory.
 */
export async function preloadFiles(progress: (share: number) => void): Promise<void> {
  THREE.Cache.enabled = true;
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  let done = 0;
  const waiting = [...files];
  const base = import.meta.env.BASE_URL;
  // A few at a time: all at once would stall slow connections.
  const worker = async () => {
    for (let file = waiting.shift(); file; file = waiting.shift()) {
      const url = `${base}${file.path}`;
      try {
        if (file.path.endsWith('.glb')) await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(url);
        else await fetch(url).then((r) => r.blob());
      } catch (error) {
        // Whatever needs it asks again later, and says so if it still fails.
        console.warn(`Could not preload ${file.path}:`, error);
      }
      done += file.bytes;
      progress(total ? done / total : 1);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}
