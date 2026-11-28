// Draws docs/scrapyard-blueprint.svg from the real map data and writes docs/scrapyard-analysis.md.
// Run: npm run blueprint
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const { module: hw } = await runnerImport(fileURLToPath(new URL('../../shared/index.ts', import.meta.url)));
const map = hw.SCRAPYARD;
const S = 11;
const HALF = 41;
const W = HALF * 2 * S;
const px = (v) => ((v + HALF) * S).toFixed(1);

const fill = {
  ground: '#e9e5da', wall: '#292D35', building: '#4b5360', roof: 'none', deck: '#9aa4b0', platform: '#9aa4b0', rail: '#FFB814', ramp: '#c3cad2',
  container: '#FF7924', containerPanel: '#c85a14', crate: '#b98a52', barrier: '#78828E', barrel: '#24CEDD', cover: '#78828E', pillar: '#292D35',
};

const shapes = [...map.solids]
  .filter((s) => s.kind !== 'boundary')
  .sort((a, b) => a.max.y - b.max.y)
  .map((s) => {
    const rect = `x="${px(s.min.x)}" y="${px(s.min.z)}" width="${((s.max.x - s.min.x) * S).toFixed(1)}" height="${((s.max.z - s.min.z) * S).toFixed(1)}"`;
    if (s.kind === 'roof') return `<rect ${rect} fill="#4b5360" fill-opacity="0.18" stroke="#292D35" stroke-dasharray="6 4"/>`;
    const opacity = s.kind === 'deck' ? 0.75 : 1;
    let out = `<rect ${rect} fill="${fill[s.kind]}" fill-opacity="${opacity}" stroke="#292D35" stroke-width="0.8"/>`;
    if (s.ramp) {
      const { axis, dir } = s.ramp;
      const cx = (s.min.x + s.max.x) / 2;
      const cz = (s.min.z + s.max.z) / 2;
      const half = (s.max[axis] - s.min[axis]) / 2 - 0.6;
      const from = { x: cx, z: cz, [axis]: (axis === 'x' ? cx : cz) - dir * half };
      const to = { x: cx, z: cz, [axis]: (axis === 'x' ? cx : cz) + dir * half };
      out += `<line x1="${px(from.x)}" y1="${px(from.z)}" x2="${px(to.x)}" y2="${px(to.z)}" stroke="#292D35" stroke-width="1.5" marker-end="url(#up)"/>`;
    }
    return out;
  });

const pads = map.jumpPads.map(
  (p) => `<rect x="${px(p.min.x)}" y="${px(p.min.z)}" width="${(p.max.x - p.min.x) * S}" height="${(p.max.z - p.min.z) * S}" rx="6" fill="#7BE04A" stroke="#292D35"/><text x="${px((p.min.x + p.max.x) / 2)}" y="${+px((p.min.z + p.max.z) / 2) + 4}" class="t">J</text>`,
);
const dot = (m, colour, label) =>
  `<circle cx="${px(m.position.x)}" cy="${px(m.position.z)}" r="8" fill="${colour}" stroke="#292D35"/><text x="${px(m.position.x)}" y="${+px(m.position.z) + 4}" class="t">${label}</text>`;
const spawns = map.spawns.map((s) => dot(s, '#F4F3ED', 'S'));
const objectives = map.objectives.map((m) => dot(m, '#ffd23f', 'O'));
const pickups = map.items.map((m) => dot(m, '#ff6fa5', '+'));

const labels = [
  ['Crane deck (4 m)', 0, 4], ['North warehouse', -18.7, -34.5], ['East warehouse', 33, 15], ['North walkway', 7.5, -38],
  ['South walkway', 5, 38.5], ['East walkway', 34, -8], ['Container top', -30, 14], ['Fuel tank', 22.5, -37.4],
].map(([t, x, z]) => `<text x="${px(x)}" y="${px(z)}" class="l">${t}</text>`);

writeFileSync(
  new URL('../../docs/scrapyard-blueprint.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W + 40}" font-family="Arial, sans-serif">
<defs><marker id="up" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#292D35"/></marker></defs>
<style>.t{font-size:11px;font-weight:700;text-anchor:middle;fill:#292D35}.l{font-size:12px;font-weight:700;text-anchor:middle;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:3px}.k{font-size:14px;fill:#292D35}</style>
<rect width="${W}" height="${W + 40}" fill="#fff"/>
${[...shapes, ...pads, ...spawns, ...objectives, ...pickups, ...labels].join('\n')}
<text x="12" y="${W + 26}" class="k">Scrapyard, north up, 80 x 80 m. S spawn · J jump pad · O objective · + pickup · arrows point up ramps · dashed = roof</text>
</svg>
`,
);

// --- Spawn exposure and sightlines ---
const eye = hw.MOVEMENT.standEye;
const at = (p, y = eye) => ({ x: p.x, y: p.y + y, z: p.z });
const pairs = [];
for (let i = 0; i < map.spawns.length; i++) {
  for (let j = i + 1; j < map.spawns.length; j++) {
    const a = map.spawns[i].position;
    const b = map.spawns[j].position;
    if (hw.hasLineOfSight(map.solids, at(a), at(b))) pairs.push({ a, b, d: Math.hypot(a.x - b.x, a.z - b.z) });
  }
}

/** Longest and share-of-long horizontal views from a grid of points at a given standing height. */
function sightlines(points) {
  let longest = { d: 0 };
  let long = 0;
  let total = 0;
  for (const p of points) {
    const origin = at(p);
    for (let k = 0; k < 72; k++) {
      const angle = (k / 72) * Math.PI * 2;
      const dir = { x: Math.cos(angle), y: 0, z: Math.sin(angle) };
      const d = hw.raycastWorld(map.solids, origin, dir, 100)?.distance ?? 100;
      total++;
      if (d > 30) long++;
      if (d > longest.d) longest = { d, p };
    }
  }
  return { longest, share: (long / total) * 100 };
}
const grid = [];
for (let x = -39; x <= 39; x += 1) {
  for (let z = -39; z <= 39; z += 1) {
    if (!hw.boxBlocked(map.solids, x, 0.01, z, hw.MOVEMENT.halfWidth, hw.MOVEMENT.standHeight)) grid.push({ x, y: 0, z });
  }
}
const fmt = (p) => `(${p.x}, ${p.z})`;
const ground = sightlines(grid);
const perches = [
  ['Crane deck', { x: 0, y: 4, z: 4 }],
  ['North walkway', { x: 7, y: 3.6, z: -37.5 }],
  ['South walkway', { x: 5, y: 3.6, z: 37.5 }],
  ['Container top', { x: -30.2, y: 6.4, z: 6.5 }],
];
/** Share of walkable ground positions a perch can see (chest height). */
const coverage = (p) => (grid.filter((g) => hw.hasLineOfSight(map.solids, at(p), at(g, 1))).length / grid.length) * 100;
/** Share of those positions that can shoot back at the perch's chest. */
const exposure = (p) => (grid.filter((g) => hw.hasLineOfSight(map.solids, at(g), at(p, 1))).length / grid.length) * 100;

const report = `# Scrapyard sightline analysis

Generated by \`npm run blueprint\` from the map data. These are geometric checks, not playtests.

- Walkable ground samples (1 m grid): ${grid.length}
- Ground views longer than 30 m: ${ground.share.toFixed(1)}% of rays
- Longest ground view: ${ground.longest.d.toFixed(1)} m from ${fmt(ground.longest.p)}
- Spawn pairs that can see each other at spawn: ${pairs.length} of ${(map.spawns.length * (map.spawns.length - 1)) / 2}
${pairs.map((p) => `  - ${fmt(p.a)} and ${fmt(p.b)}: ${p.d.toFixed(0)} m`).join('\n')}

| Perch | Ground it can see | Ground that can see it |
| --- | --- | --- |
${perches.map(([n, p]) => `| ${n} | ${coverage(p).toFixed(0)}% | ${exposure(p).toFixed(0)}% |`).join('\n')}
`;
writeFileSync(new URL('../../docs/scrapyard-analysis.md', import.meta.url), report);
console.log(report);
