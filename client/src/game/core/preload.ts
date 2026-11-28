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
  // Many small files, so fetch plenty side by side; all at once would stall slow connections.
  const worker = async () => {
    for (let file = waiting.shift(); file; file = waiting.shift()) {
      const url = `${base}${file.path}`;
      // A dropped connection is common on weak Wi-Fi: try a few times, waiting longer each time.
      for (let attempt = 1; ; attempt++) {
        try {
          if (file.path.endsWith('.glb')) await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(url);
          else await fetch(url).then((r) => r.blob());
          break;
        } catch (error) {
          if (attempt === 4) {
            // Whatever needs it asks again later, and says so if it still fails.
            console.warn(`Could not preload ${file.path}:`, error);
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, attempt * 700));
        }
      }
      done += file.bytes;
      progress(total ? done / total : 1);
    }
  };
  await Promise.all(Array.from({ length: 16 }, worker));
}
