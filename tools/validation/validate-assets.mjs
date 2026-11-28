// Checks every production GLB against its spec and writes ASSET_MANIFEST.json.
// Run: npm run assets:validate   (exits non-zero if a built asset fails a check)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { BETA_IDS, MESHY_ASSETS, fileName } from '../asset-processing/meshy-assets.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const library = JSON.parse(readFileSync(join(root, 'shared/constants/materials.json'), 'utf8'));

/** size is glTF [width X, height Y, depth Z] in metres. */
const BLENDER_ASSETS = [
  { file: 'hw_helmet_trooper', name: 'Trooper helmet (earlier design, unused in game)', category: 'helmet', envelope: [0.74, 0.65, 0.72], tris: [500, 2000], attach: ['head socket (origin)'] },
  // Character sheet V1: 1.4 m wide and 1.3 m tall; the hood and crown add a little.
  ...[['hw_zipper', 'Zipper'], ['hw_sidekick', 'Sidekick'], ['hw_tagger', 'Tagger'], ['hw_stinger', 'Stinger'], ['hw_hauler', 'Hauler'], ['hw_eagle', 'Eagle'], ['hw_whisper', 'Whisper'], ['hw_thumper', 'Thumper'], ['hw_buzzsaw', 'Buzzsaw'], ['hw_cannon', 'Cannon']].map(([file, name]) => ({
    file, name: `${name} with gloves`, category: 'helmet', source: 'tools/blender/characters.py', envelope: [0.45, 0.75, 1.55], tris: [200, 16000], attach: ['receiver centre (origin)'],
  })),
  ...['hw_blaster', 'hw_boomstick', 'hw_longshot', 'hw_zipper', 'hw_sidekick', 'hw_tagger', 'hw_stinger', 'hw_hauler', 'hw_eagle', 'hw_whisper', 'hw_thumper', 'hw_buzzsaw', 'hw_cannon'].map((file) => ({
    file: `${file}_icon`, name: `${file} menu picture model`, category: 'helmet', source: 'tools/blender/characters.py', envelope: [0.45, 0.75, 1.8], tris: [100, 16000], attach: ['receiver centre (origin)'],
  })),
  ...['wrench', 'pickaxe', 'hammer', 'katana', 'axe', 'bat', 'shovel', 'crowbar'].flatMap((shape) =>
    ['', '_icon'].map((kind) => ({
      file: `hw_tool_${shape}${kind}`, name: `${shape} tool${kind ? ' menu picture model' : ' with glove'}`, category: 'helmet', source: 'tools/blender/characters.py', envelope: [0.45, 1.15, 0.8], tris: [50, 8000], attach: ['grip (origin)'],
    })),
  ),
  ...['frag', 'impulse', 'smoke'].map((kind) => ({
    file: `hw_grenade_${kind}`, name: `${kind} grenade`, category: 'helmet', source: 'tools/blender/characters.py', envelope: [0.45, 0.5, 0.45], tris: [50, 4000], attach: ['centre (origin)'],
  })),
  ...['Knight', 'Astro', 'Viking', 'Samurai', 'Diver', 'Robot', 'Pumpkin', 'Shark', 'Dragon', 'Alien', 'Wizard', 'Gladiator', 'Cat', 'Frog', 'Bunny', 'Cowboy', 'King', 'Unicorn', 'Reaper'].map((name) => ({
    file: `hw_char_${name.toLowerCase()}`, name: `${name} helmet`, category: 'helmet', source: 'tools/blender/characters.py',
    envelope: [1.9, 2.0, 1.9], tris: [500, 45000], attach: ['helmet centre (origin)'],
  })),
  ...['Striker', 'Titan', 'Phantom', 'Volt', 'Jet', 'Overlord'].map((name) => ({
    file: `hw_char_${name.toLowerCase()}`, name: `${name} helmet character`, category: 'helmet', source: 'tools/blender/characters.py',
    envelope: [1.65, 1.65, 1.75], tris: [500, 45000], attach: ['helmet centre (origin)'],
  })),
  { file: 'hw_boomstick', name: 'Boomstick with gloves', category: 'helmet', source: 'tools/blender/characters.py', envelope: [0.5, 0.65, 1.45], tris: [200, 16000], attach: ['receiver centre (origin)'] },
  { file: 'hw_longshot', name: 'Longshot with gloves', category: 'helmet', source: 'tools/blender/characters.py', envelope: [0.5, 0.7, 1.8], tris: [200, 16000], attach: ['receiver centre (origin)'] },
  { file: 'hw_blaster', name: 'Ripper with gloves', category: 'helmet', source: 'tools/blender/characters.py', envelope: [0.45, 0.65, 1.4], tris: [200, 16000], attach: ['receiver centre (origin)'] },
  // Nominal sizes match SIZE in shared/game-config/maps/scrapyard.ts; some models extend a little past them.
  ...[
    ['hw_container_closed', 'Shipping container', [10, 3.2, 3.6], 3500],
    ['hw_crate_wood', 'Wooden crate', [2.6, 2.4, 2.6], 1200],
    ['hw_crate_metal', 'Metal crate', [2.6, 2.4, 2.6], 1200],
    ['hw_barrier_concrete', 'Concrete barrier', [6, 1.5, 1.2], 1000],
    ['hw_barrel_hazard', 'Hazard barrel', [1.5, 1.8, 1.5], 1000],
    ['hw_drum', 'Drum', [1.2, 1.6, 1.2], 1000],
    ['hw_ibc_tote', 'IBC tote', [2.2, 2.3, 2.2], 1000],
    ['hw_ramp_metal', 'Metal ramp', [8, 4, 6], 1000],
    ['hw_stairs', 'Stairs with handrails', [9, 5.1, 3.6], 3000],
    ['hw_catwalk', 'Walkway section', [8, 3.6, 3.6], 1000],
    ['hw_railing', 'Railing', [4, 1.1, 0.24], 1000],
    ['hw_wall_industrial', 'Perimeter wall section', [8, 5.8, 1], 1000],
    ['hw_fuel_tank', 'Fuel tank', [12.65, 4.2, 4.8], 3000],
    ['hw_floodlight', 'Floodlight mast', [2.7, 10.95, 1.2], 1000],
    ['hw_forklift', 'Forklift (stand-in for the Meshy model)', [4.5, 3.1, 2.45], 3000],
    ['hw_tire_stack', 'Tire stack', [2.2, 1.35, 2.14], 1000],
    ['hw_pallet_stack', 'Pallet of bricks', [2.4, 1.9, 2.4], 3000],
    ['hw_jump_pad', 'Jump pad', [4, 0.18, 4], 1000],
    ['hw_emblem', 'Helmet emblem', [1.78, 1.3, 0.05], 1000],
    ['hw_banner', 'Banner', [3.2, 3.7, 0.14], 1000],
    ['hw_item_health', 'Health pack', [1.02, 0.87, 0.6], 1500],
    ['hw_item_shield', 'Shield pickup', [1.04, 1.08, 0.31], 1500],
    ['hw_item_speed', 'Speed pickup', [0.7, 1.1, 0.26], 1500],
    ['hw_item_jump', 'Jump pickup', [1.04, 1.07, 0.24], 1500],
    ['hw_item_damage', 'Damage pickup', [1.26, 1.26, 0.14], 1500],
    ['hw_item_refresh', 'Ability refresh pickup', [1.03, 1.1, 0.17], 1500],
    ['hw_item_golden', 'Golden helmet pickup', [1.1, 0.73, 1.1], 1500],
    ['hw_item_ammo', 'Ammo pack', [1.14, 0.73, 0.68], 1500],
    ['hw_item_armor', 'Armor pickup', [1.2, 1.0, 0.45], 1500],
    ['hw_station_healing', 'Healing station', [2.4, 0.32, 2.4], 1500],
    ['hw_station_ammo', 'Ammo station', [2.4, 0.32, 2.4], 1500],
    ['hw_station_weapon', 'Weapon station', [2.4, 0.32, 2.4], 1500],
    ['hw_barrel_explosive', 'Explosive barrel', [1.2, 1.7, 1.2], 1500],
    ['hw_bounce_pad', 'Bounce pad', [2, 0.69, 2], 1500],
    ['hw_zip_post', 'Zipline post', [0.7, 3.2, 0.7], 1500],
    ['hw_item_base', 'Pickup pedestal', [1.92, 0.19, 1.92], 3000],
    ['hw_wall_pipes', 'Wall pipe run', [6, 0.7, 0.35], 1500],
    ['hw_wall_vent', 'Wall vent', [2.2, 1.6, 0.25], 1500],
    ['hw_warning_sign', 'Warning sign', [1.4, 1.3, 0.1], 1500],
    ['hw_cable_spool', 'Cable spool', [2, 1.8, 1.6], 2000],
    ['hw_workbench', 'Workbench', [3, 1.3, 1.2], 2000],
    ['hw_container_open', 'Walk-through shipping container', [10, 3.2, 3.8], 3500],
    ['hw_shelf', 'Warehouse shelving', [4, 3, 1.4], 1000],
    ['hw_cone', 'Traffic cone', [0.8, 1.1, 0.8], 1000],
    ['hw_sign_a', 'Sign A', [3, 3, 0.15], 1000],
    ['hw_sign_b', 'Sign B', [3, 3, 0.15], 1000],
    ['hw_helipad', 'Roof helipad', [5.6, 0.12, 5.6], 1000],
    ['hw_wall_lamp', 'Wall lamp', [1.2, 0.5, 0.46], 1000],
    ['hw_gate', 'Chain-link gate', [8, 3, 0.15], 3000],
    ['hw_pipe_elbow', 'Pipe elbow', [3.6, 2.4, 1.05], 1500],
    ['hw_crane_platform', 'Crane platform', [20, 4, 19], 3500],
    ['hw_crane', 'Tower crane (stand-in for the Meshy model)', [27.5, 19.4, 4.36], 4500],
    ['hw_warehouse_north', 'North warehouse', [19.1, 9.4, 11.7], 3000],
    ['hw_warehouse_east', 'East warehouse', [14.7, 9.4, 22.7], 3000],
  ].map(([file, name, size, max]) => ({ file, name, size, tris: [20, max * 8], centred: !['hw_crane', 'hw_emblem', 'hw_banner', 'hw_wall_lamp', 'hw_pipe_elbow', 'hw_wall_pipes', 'hw_wall_vent', 'hw_warning_sign'].includes(file) && !file.startsWith('hw_item_') })),
  // Desert models (tools/blender/desert_assets.py), nominal sizes as in the map kit.
  ...[
    ['hw_dune_rock', 'Sandstone rock block', [4, 3.4, 4], 3000],
    ['hw_dune_temple', 'Temple block', [4, 3.4, 4], 6000],
    ['hw_dune_deck', 'Stone roof section', [4, 1, 4], 1500],
    ['hw_dune_adobe', 'Adobe wall section', [4, 3.6, 0.6], 3000],
    ['hw_dune_roof', 'Plank roof section', [4, 0.4, 4], 1500],
    ['hw_dune_stairs', 'Stone stairs', [9, 4.9, 3.6], 2000],
    ['hw_dune_ramp', 'Stone ramp', [8, 4, 6], 1500],
    ['hw_dune_rail', 'Rope fence', [4, 1.1, 0.24], 800],
    ['hw_dune_post', 'Stone pillar', [1.2, 3.6, 1.2], 800],
    ['hw_dune_wall', 'Desert boundary wall', [8.4, 5, 1], 4000],
    ['hw_dune_boulder', 'Boulder cover', [3, 1.5, 2.4], 800],
    ['hw_dune_cactus', 'Cactus', [1.2, 2.6, 1.2], 1000],
    ['hw_dune_jars', 'Clay jars', [1.6, 1.4, 1.6], 1500],
    ['hw_dune_obelisk', 'Obelisk', [1.6, 9, 1.6], 1500],
    ['hw_dune_palm', 'Palm tree', [6.5, 9.7, 6.5], 2500],
    ['hw_dune_brazier', 'Fire bowl', [1, 1.54, 1], 800],
  ].map(([file, name, size, max]) => ({ file, name, size, tris: [20, max], centred: true })),
];
const TOLERANCE = 0.45;

function inspect(path) {
  const buffer = readFileSync(path);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('not a binary glTF');
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString('utf8'));
  const bounds = new THREE.Box3();
  let triangles = 0;
  const visit = (index, parent) => {
    const node = json.nodes[index];
    const local = node.matrix
      ? new THREE.Matrix4().fromArray(node.matrix)
      : new THREE.Matrix4().compose(
          new THREE.Vector3(...(node.translation ?? [0, 0, 0])),
          new THREE.Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
          new THREE.Vector3(...(node.scale ?? [1, 1, 1])),
        );
    const world = parent.clone().multiply(local);
    if (node.mesh !== undefined) {
      for (const primitive of json.meshes[node.mesh].primitives) {
        const position = json.accessors[primitive.attributes.POSITION];
        triangles += (primitive.indices !== undefined ? json.accessors[primitive.indices].count : position.count) / 3;
        bounds.union(new THREE.Box3(new THREE.Vector3(...position.min), new THREE.Vector3(...position.max)).applyMatrix4(world));
      }
    }
    for (const child of node.children ?? []) visit(child, world);
  };
  for (const index of json.scenes[json.scene ?? 0].nodes) visit(index, new THREE.Matrix4());
  return {
    triangles,
    bounds,
    materials: (json.materials ?? []).map((m) => m.name),
    textures: (json.images ?? []).length,
    bytes: buffer.length,
  };
}

const round = (v) => Math.round(v * 1000) / 1000;
const failures = [];
const previous = existsSync(join(root, 'ASSET_MANIFEST.json'))
  ? JSON.parse(readFileSync(join(root, 'ASSET_MANIFEST.json'), 'utf8')).assets
  : [];
const assets = [];

for (const spec of BLENDER_ASSETS) {
  const helmet = spec.category === 'helmet';
  const place = spec.file.startsWith('hw_dune_') ? 'dunes' : 'scrapyard';
  const production = helmet
    ? `assets/characters/helmets/${spec.file}.glb`
    : `assets/environments/${place}/${spec.file}.glb`;
  const served = helmet ? `client/public/assets/helmets/${spec.file}.glb` : `client/public/assets/maps/${place}/${spec.file}.glb`;
  const entry = {
    id: spec.file,
    name: spec.name,
    category: spec.category ?? 'environment',
    creator: 'Claude (procedural)',
    sourceTool: 'Blender 5.3 + Python',
    sourceFile: spec.source ?? (helmet ? 'tools/blender/helmet_trooper.py' : `tools/blender/${place === 'dunes' ? 'desert' : 'scrapyard'}_assets.py`),
    productionFile: production,
    dimensions: null,
    triangles: null,
    materials: [],
    textures: 0,
    attachmentPoints: spec.attach ?? ['footprint centre on the ground (origin)'],
    status: 'Planned',
    license: 'Original work made for Helmet Wars',
    dependencies: ['shared/constants/materials.json'],
  };
  assets.push(entry);
  if (!existsSync(join(root, production))) continue;

  const info = inspect(join(root, production));
  const size = info.bounds.getSize(new THREE.Vector3()).toArray().map(round);
  const problems = [];
  if (spec.size) {
    spec.size.forEach((want, i) => Math.abs(size[i] - want) > TOLERANCE && problems.push(`axis ${'XYZ'[i]} is ${size[i]} m, expected ${want}`));
    const c = info.bounds.getCenter(new THREE.Vector3());
    if (spec.centred && (Math.abs(info.bounds.min.y) > TOLERANCE || Math.abs(c.x) > 0.7 || Math.abs(c.z) > 0.7)) {
      problems.push('origin is not at the centre of the footprint on the ground');
    }
  } else {
    spec.envelope.forEach((max, i) => size[i] > max && problems.push(`axis ${'XYZ'[i]} is ${size[i]} m, over the ${max} envelope`));
    if (info.bounds.min.y > 0 || info.bounds.max.y < 0) problems.push('origin is outside the helmet');
  }
  if (info.triangles < spec.tris[0] || info.triangles > spec.tris[1]) problems.push(`${info.triangles} triangles, budget ${spec.tris.join('-')}`);
  const unknown = info.materials.filter((m) => !library.materials[m]);
  if (unknown.length) problems.push(`materials outside the library: ${unknown.join(', ')}`);
  if (!existsSync(join(root, served)) || !readFileSync(join(root, served)).equals(readFileSync(join(root, production)))) {
    problems.push(`client copy ${served} is missing or stale`);
  }

  Object.assign(entry, {
    dimensions: { widthX: size[0], heightY: size[1], depthZ: size[2] },
    triangles: info.triangles,
    materials: info.materials,
    textures: info.textures,
    fileBytes: info.bytes,
    // Helmets are not attached to a body yet, so they stop at "Optimized".
    status: problems.length ? 'Needs cleanup' : helmet ? 'Optimized' : 'Integrated',
  });
  if (problems.length) failures.push(`${spec.file}: ${problems.join('; ')}`);
  else console.log(`ok  ${spec.file.padEnd(22)} ${String(info.triangles).padStart(5)} tris  ${size.join(' x ')} m`);
}

for (const a of MESHY_ASSETS) {
  const source = `assets/source/meshy/${fileName(a)}`;
  const received = existsSync(join(root, source));
  assets.push({
    id: a.id,
    name: a.name,
    category: a.category,
    creator: 'Meshy (to be generated)',
    sourceTool: 'Meshy',
    sourceFile: source,
    productionFile: null,
    dimensions: a.size,
    triangles: null,
    triangleTarget: a.tris,
    materials: a.materials,
    textures: null,
    attachmentPoints: a.attach,
    status: received ? 'Generated' : 'Awaiting Meshy',
    license: 'Pending: depends on the Meshy plan used (see LICENSES.md)',
    dependencies: [`prompts/meshy/${a.id}.md`],
    requiredForBeta: BETA_IDS.includes(a.id),
  });
}

// Blender stand-ins for models that Meshy is planned to supply.
for (const entry of assets) {
  if (['hw_crane', 'hw_forklift'].includes(entry.id) && entry.status === 'Integrated') entry.status = 'Placeholder';
}

// A person marks an asset "Approved"; keep that unless a check now fails.
for (const entry of assets) {
  const old = previous.find((p) => p.id === entry.id);
  if (old?.status === 'Approved' && entry.status !== 'Needs cleanup') entry.status = 'Approved';
}

writeFileSync(join(root, 'ASSET_MANIFEST.json'), `${JSON.stringify({ version: 1, units: 'metres', upAxis: 'Y', forward: '+Z', assets }, null, 2)}\n`);
console.log(`\nASSET_MANIFEST.json: ${assets.length} entries`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
