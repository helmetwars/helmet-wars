// Lists solid blocks that overlap each other on every map. Run: node tools/map/overlaps.mjs
import { runnerImport } from 'vite';
import { fileURLToPath } from 'node:url';

const { module: hw } = await runnerImport(fileURLToPath(new URL('../../shared/index.ts', import.meta.url)));
const overlap = (a, b) => ['x', 'y', 'z'].every((k) => a.min[k] < b.max[k] - 0.01 && b.min[k] < a.max[k] - 0.01);
for (const [id, map] of Object.entries(hw.MAPS)) {
  const solids = map.solids.filter((s) => !['ground', 'boundary', 'wall', 'rail', 'ramp'].includes(s.kind));
  const pairs = [];
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) if (overlap(solids[i], solids[j])) pairs.push([solids[i], solids[j]]);
  console.log(`${id}: ${solids.length} solids, ${pairs.length} overlapping pairs`);
  for (const [a, b] of pairs.slice(0, 12)) {
    const at = (s) => `${s.kind} x${s.min.x.toFixed(1)}..${s.max.x.toFixed(1)} y${s.min.y.toFixed(1)}..${s.max.y.toFixed(1)} z${s.min.z.toFixed(1)}..${s.max.z.toFixed(1)}`;
    console.log('  ', at(a), ' <-> ', at(b));
  }
}
