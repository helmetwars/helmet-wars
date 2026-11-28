// Renders fixed views of the map from the running dev server into docs/screenshots/.
// Needs Google Chrome, and `npm run dev` in another terminal. Run: npm run screenshots
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = fileURLToPath(new URL('../../', import.meta.url));
const page = join(root, 'client/_shot.html');
/** name: [camera position, look-at target, vertical field of view] */
const VIEWS = {
  '1-aerial': [[34, 46, 64], [-1, -2, 4], 47],
  '2-top-down': [[0, 128, 0.01], [0, 0, 0], 37],
  '3-warehouse-and-crane': [[-27, 1.7, -14], [4, 7, -17], 68],
  '4-under-the-crane': [[0, 2.2, 30], [0, 5.6, 0], 62],
  '5-walkway': [[12.2, 5.4, 39], [-14, 2.6, 26], 68],
  '6-warehouse-inside': [[-11, 2.2, -31.5], [-26, 2, -37], 75],
  '9-items': [[8.5, 7.6, 14.5], [-3, 3, -4], 68],
  '10-pickup-closeup': [[-14.5, 2.2, -33.6], [-19.5, 0.8, -32.3], 55],
  '11-open-container': [[-14, 1.35, 37], [-14, 1.4, 20], 70],
  '12-roof-stair': [[37.7, 1.35, 25.2], [37.6, 5.5, 12], 75],
  '13-rooftop': [[38, 8.95, 7], [26, 7.8, 18], 75],
  '14-south-lane': [[19, 1.35, 31], [-8, 2.5, 8], 75],
  '15-side-door': [[-35.5, 1.35, -30], [-22, 2, -35], 70],
  '16-crate-closeup': [[-1.6, 1.5, 16.2], [-5, 1.1, 20], 62],
  '17-container-doors': [[14.2, 1.5, 21.4], [8.4, 1.5, 24.6], 62],
  '7-evening-aerial': [[34, 46, 64], [-1, -2, 4], 47],
  '8-evening-yard': [[30, 3.4, -3], [4, 4, 4], 70],
};

writeFileSync(
  page,
  `<!doctype html><html><body style="margin:0;overflow:hidden"><canvas></canvas><script type="module">
import * as THREE from 'three';
import { SCRAPYARD } from '@helmet-wars/shared';
import { addEnvironment, EXPOSURE } from '/src/game/maps/environment.ts';
import { buildScrapyardScene, loadProp } from '/src/game/maps/scrapyardScene.ts';
import { createGlow } from '/src/game/core/postprocessing.ts';
import { VEHICLES, createPracticeState } from '@helmet-wars/shared';
import { PracticeView } from '/src/game/items/practiceView.ts';
const view = new URLSearchParams(location.search).get('v');
const [from, to, fov] = ${JSON.stringify(VIEWS)}[view];
const scene = new THREE.Scene();
const environment = addEnvironment(scene, SCRAPYARD, view.includes('evening') ? 'dusk' : 'day');
for (const v of SCRAPYARD.vehicles) {
  const mesh = await loadProp(VEHICLES[v.kind].model);
  mesh.position.copy(v.position);
  mesh.rotation.y = v.yaw + Math.PI / 2;
  scene.add(mesh);
}
const items = new PracticeView(SCRAPYARD);
await items.load();
items.sync(createPracticeState(SCRAPYARD), 0, new THREE.Vector3(...from));
scene.add(items.group);
const built = await buildScrapyardScene(SCRAPYARD);
if (built.missing.length) throw new Error('missing models: ' + built.missing.join(', '));
scene.add(built.art);
if (from[1] > 100) scene.fog = null;
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true });
renderer.setSize(1600, 1000);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = EXPOSURE;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(fov, 1.6, 0.1, 600);
camera.position.set(...from);
camera.lookAt(...to);
environment.reflections(renderer);
const glow = createGlow(renderer, scene, camera);
glow.resize(1600, 1000);
glow.render(camera);
</script></body></html>
`,
);
const profile = mkdtempSync(join(tmpdir(), 'hw-chrome-'));
try {
  for (const name of Object.keys(VIEWS)) {
    const output = join(root, `docs/screenshots/scrapyard-${name}.png`);
    rmSync(output, { force: true });
    await promisify(execFile)(
      CHROME,
      ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--use-angle=metal',
        '--window-size=1600,1087', '--virtual-time-budget=20000', `--screenshot=${output}`, `http://localhost:5173/_shot.html?v=${name}`],
      { timeout: 45000 },
    ).catch((error) => console.warn(`${name}: ${error.killed ? 'Chrome did not exit; checking the file' : error.message}`));
    console.log(name);
  }
} finally {
  rmSync(page, { force: true });
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
