// Builds bot navigation: links two nodes only if the real movement simulation can walk between them.
// Run after changing the map: npm run nav
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const { module: hw } = await runnerImport(fileURLToPath(new URL('../../shared/index.ts', import.meta.url)));

/** [id, x, y, z] */
const SCRAPYARD_NODES = [
  // Outer ring.
  ['nw', -33, 0, -25], ['n1', -18.7, 0, -26], ['n2', -7, 0, -31], ['n3', 8, 0, -31.5], ['n4', 15.5, 0, -27], ['ne', 28.5, 0, -25],
  ['w1', -34.5, 0, -3], ['w2', -33.5, 0, 24], ['sw', -29, 0, 36.5], ['s1', -18, 0, 36], ['s2', -9, 0, 32.5], ['s3', 2, 0, 33],
  ['s4', 17, 0, 31], ['se', 31, 0, 30], ['e1', 22, 0, 18], ['e2', 23, 0, 0], ['e3', 27.5, 0, -9], ['e4', 34, 0, -24],
  // Inner ring.
  ['i1', -24, 0, -12], ['i2', -23, 0, 3], ['i3', -22, 0, 21], ['i4', -7, 0, 21], ['i5', 7, 0, 18], ['i6', 14, 0, 11],
  ['i7', 14, 0, -6], ['i8', 12, 0, -19], ['i9', -7, 0, -22], ['i10', -23, 0, -4],
  // Passage under the crane deck.
  ['u1', 0, 0, 10.8], ['u2', 0, 0, -1], ['u3', 0, 0, -13],
  // Crane deck and its approaches.
  ['rampW', -20, 0, -1], ['dW', -8, 4, -1], ['dNW', -7, 4, -8], ['dNE', 7, 4, -8], ['dE', 7, 4, -1], ['dSE', 7, 4, 6], ['dSW', -7, 4, 6],
  ['sNWb', -7, 0, -21], ['sNEb', 7, 0, -21], ['sSWb', -7, 0, 19], ['sSEb', 7, 0, 19],
  // North warehouse.
  ['hn1', -18.7, 0, -33.5], ['hn2', -12, 0, -33.5], ['hn3', -6.5, 0, -33.5],
  // East warehouse.
  ['he1', 23.5, 0, 15], ['he2', 31, 0, 15], ['he3', 31, 0, 6.5], ['he4', 31, 0, 1.5],
  // Stair inside the east warehouse and the roof above it.
  ['hsB', 37.7, 0, 24.8], ['hsT', 37.7, 7.6, 8.4], ['roof1', 33, 7.6, 11], ['roof2', 30, 7.6, 17],
  // North and south walkways.
  ['cnB', -7, 0, -38.2], ['cn1', 2.5, 3.6, -38.2], ['cn2', 11.5, 3.6, -38.2],
  ['csB', -10.6, 0, 38.2], ['cs1', -1.5, 3.6, 38.2], ['cs2', 9.5, 3.6, 38.2],
  // East walkway.
  ['ceB', 28.5, 0, -1.7], ['ce1', 38, 3.4, -1.7], ['ce2', 38, 3.4, 1.8],
  // Top of the south-west container.
  ['ctB', -18.5, 0, 12.6], ['ct1', -29.6, 3.2, 12.6],
];
/** Raised places on Frostbite, written once and turned half way round for the other side. */
const FROSTBITE_RAISED = [
  ['rampB', -18, 0, 0], ['deck1', -5.5, 4, 0], ['deck2', -1, 4, -3.4], ['deck3', -1, 4, 3.4],
  ['walkB', -30.5, 0, -38.2], ['walk1', -19, 3.6, -38.2], ['walk2', -12.8, 3.6, -37.6],
];

/** Sunscorch's raised places and tunnel mouths, written once and turned half way round. */
const DUNES_RAISED = [
  // Temple: stair, ramp, roof and the tunnels beneath.
  ['stairB', -6.4, 0, -19.4], ['ramp1', 19.6, 0, 5.4], ['t1', -6.4, 4.4, -7.4], ['t2', -4, 4.4, -4.4], ['t3', 0, 4.4, -5.6], ['t4', 5.4, 4.4, -3.2],
  ['t5', 6.4, 4.4, 4], ['t6', 7.6, 4.4, 5.4], ['t7', -4.6, 4.4, 0], ['tunN', 0, 0, -7], ['tunNo', 0, 0, -11], ['tunE', 7, 0, 0], ['tunEo', 11, 0, 0], ['mid', 0, 0, 0],
  // Bridge, mesa top and its tunnels.
  ['br1', 6.4, 4.4, -10], ['br2', 6.4, 4.4, -18.5], ['br3', 11, 4.4, -18.5], ['br4', 16.5, 4.4, -18.8], ['m1', 17.5, 4.4, -25], ['m2', 23, 4.4, -27], ['m3', 29, 4.4, -26], ['m4', 24, 4.4, -19.5],
  ['mrampB', 3.8, 0, -27.2], ['mramp1', 16, 4.4, -27.2], ['mt0', 23.2, 0, -14], ['mt1', 23.2, 0, -19], ['mt2', 23.2, 0, -25], ['mt3', 23.2, 0, -31], ['mt4', 23.2, 0, -35.5], ['mt5', 29, 0, -25], ['mt6', 35.5, 0, -25],
  // Gatehouse and village.
  ['g1', -3.5, 0, -23.5], ['g2', -3.5, 0, -29.5], ['g3', -3.5, 0, -35.5],
  ['h1', -26, 0, -20.5], ['h2', -26, 0, -27], ['h3', -18.5, 0, -25.4], ['h4', -22.5, 0, -25.4], ['h5', -22.6, 0, -13], ['h6', -29, 0, -13], ['h7', -29, 0, -19.5],
  ['sB', -11, 0, -29.5], ['r1', -22.4, 3.6, -29.5], ['r2', -28.8, 3.6, -26], ['r3', -28.8, 3.6, -20], ['r4', -28.8, 3.6, -13],
];

/** Ridgeline's ridge tops and knoll, written for the north and mirrored for the south by gridNodes. */
const RIDGELINE_RAISED = [
  // The ridge ramp: foot on the valley floor, then the ridge top beyond its high end.
  ['r-foot', -32.5, 0, -31], ['r-top', -15, 6, -31], ['r-b', 0, 6, -31], ['r-c', 12, 6, -31], ['r-d', 24, 6, -31],
  // The knoll ramp on the west side, and the top of the knoll.
  ['k-foot', -12, 0, 0], ['k-a', -2, 3, -2], ['k-b', 2, 3, -2],
];

/** Open ground gets an even grid, wherever there is room to stand; the rest is listed by hand. */
function gridNodes(map, raised, extra = []) {
  const nodes = [...extra];
  for (const [id, x, y, z] of raised) nodes.push([`w-${id}`, x, y, z], [`e-${id}`, -x, y, -z]);
  for (let x = -35; x <= 35; x += 7) {
    for (let z = -35; z <= 35; z += 7) {
      // Not on a jump pad: nobody can stand there on purpose.
      const flung = map.jumpPads.some((p) => x > p.min.x - 1 && x < p.max.x + 1 && z > p.min.z - 1 && z < p.max.z + 1);
      if (!flung && !hw.boxBlocked(map.solids, x, 0.31, z, 0.9, 1.8)) nodes.push([`g${x}_${z}`, x, 0, z]);
    }
  }
  return nodes;
}

/** Frostbite is open ground, so an even grid covers it, wherever there is room to stand. */
function frostbiteNodes(map) {
  const nodes = [['deck4', 1, 4, 0]];
  for (const [id, x, y, z] of FROSTBITE_RAISED) {
    nodes.push([`w-${id}`, x, y, z], [`e-${id}`, -x, y, -z]);
  }
  for (let x = -34; x <= 34; x += 6.8) {
    for (let z = -33; z <= 33; z += 6.6) {
      if (!hw.boxBlocked(map.solids, x, 0.31, z, 0.9, 1.8)) nodes.push([`g${Math.round(x)}_${Math.round(z)}`, x, 0, z]);
    }
  }
  return nodes;
}

function build(map, NODES, file) {
  // The foot and the top of every ladder.
  for (const l of map.ladders) {
    NODES.push([`${l.id}-foot`, l.position.x + l.facing.x * 1.4, 0, l.position.z + l.facing.z * 1.4]);
    const height = map.id === 'scrapyard' && l.id.endsWith('roof') ? 7.6 : l.top;
    NODES.push([`${l.id}-top`, l.position.x - l.facing.x * 1.6, height, l.position.z - l.facing.z * 1.6]);
  }

  function walk(map, a, b) {
    const s = hw.createMoveState(hw.vec3(a[1], a[2] + 0.01, a[3]));
    const input = { ...hw.emptyInput() };
    for (let i = 0; i < 5; i++) hw.stepMovement(s, input, map.solids, hw.TICK_DT);
    const limit = Math.ceil((Math.hypot(b[1] - a[1], b[3] - a[3]) / hw.MOVEMENT.walkSpeed) * 60 * 1.35) + 30;
    for (let i = 0; i < limit; i++) {
      const dx = b[1] - s.position.x;
      const dz = b[3] - s.position.z;
      if (Math.hypot(dx, dz) < 1.2 && Math.abs(b[2] - s.position.y) < 1.2) return true;
      hw.stepMovement(s, { ...input, moveZ: 1, yaw: Math.atan2(-dx, -dz) }, map.solids, hw.TICK_DT, undefined, map.jumpPads);
      // A route that launches off a jump pad is not a walking route.
      if (s.velocity.y > hw.MOVEMENT.jumpVelocity) return false;
    }
    return false;
  }

  const nodes = NODES.map(([id, x, y, z]) => ({ id, position: [x, y, z], links: [] }));
  NODES.forEach((a, i) => {
    NODES.forEach((b, j) => {
      const flat = Math.hypot(b[1] - a[1], b[3] - a[3]);
      if (i === j || flat > 19 || b[2] - a[2] > flat * 0.7) return;
      if (walk(map, a, b)) nodes[i].links.push(b[0]);
    });
  });
  // Climbing joins each foot and top, both ways.
  for (const l of map.ladders) {
    const [foot, top] = [`${l.id}-foot`, `${l.id}-top`].map((id) => nodes.find((n) => n.id === id));
    for (const [a, b] of [[foot, top], [top, foot]]) if (!a.links.includes(b.id)) a.links.push(b.id);
  }
  writeFileSync(fileURLToPath(new URL(`../../shared/game-config/maps/${file}`, import.meta.url)), `${JSON.stringify(nodes)}\n`);

  // Report nodes that cannot reach, or be reached from, the first node.
  const reach = (start, edges) => {
    const seen = new Set([start]);
    for (const queue = [start]; queue.length; ) for (const id of edges(queue.shift())) if (!seen.has(id)) (seen.add(id), queue.push(id));
    return seen;
  };
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = reach(nodes[0].id, (id) => byId.get(id).links);
  const back = reach(nodes[0].id, (id) => nodes.filter((n) => n.links.includes(id)).map((n) => n.id));
  console.log(`${map.name}: ${nodes.length} nodes, ${nodes.reduce((t, n) => t + n.links.length, 0)} links`);
  console.log('unreachable:', nodes.filter((n) => !out.has(n.id)).map((n) => n.id).join(' ') || 'none');
  console.log('cannot return:', nodes.filter((n) => !back.has(n.id)).map((n) => n.id).join(' ') || 'none');
}

build(hw.SCRAPYARD, SCRAPYARD_NODES, 'scrapyard-nav.json');
build(hw.FROSTBITE, frostbiteNodes(hw.FROSTBITE), 'frostbite-nav.json');
build(hw.DUNES, gridNodes(hw.DUNES, DUNES_RAISED), 'dunes-nav.json');
build(hw.RIDGELINE, gridNodes(hw.RIDGELINE, RIDGELINE_RAISED), 'ridgeline-nav.json');
