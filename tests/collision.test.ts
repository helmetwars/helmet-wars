import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SCRAPYARD } from '../shared';

/** Every part of a model that a player could touch must have collision where it is drawn. */

type Triangle = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

function triangles(model: string): Triangle[] {
  const buffer = readFileSync(`client/public/assets/maps/${model.startsWith('hw_dune_') ? 'dunes' : 'scrapyard'}/${model}.glb`);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'));
  const bin = buffer.subarray(20 + jsonLength + 8);
  const read = (index: number): number[] => {
    const a = json.accessors[index];
    const view = json.bufferViews[a.bufferView];
    const size = a.type === 'VEC3' ? 3 : 1;
    const bytes = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1;
    const stride = view.byteStride ?? size * bytes;
    const start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const out: number[] = [];
    for (let i = 0; i < a.count; i++) {
      for (let k = 0; k < size; k++) {
        const at = start + i * stride + k * bytes;
        out.push(a.componentType === 5126 ? bin.readFloatLE(at) : bytes === 4 ? bin.readUInt32LE(at) : bytes === 2 ? bin.readUInt16LE(at) : bin.readUInt8(at));
      }
    }
    return out;
  };
  const result: Triangle[] = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...((node.translation ?? [0, 0, 0]) as [number, number, number])),
      new THREE.Quaternion(...((node.rotation ?? [0, 0, 0, 1]) as [number, number, number, number])),
      new THREE.Vector3(...((node.scale ?? [1, 1, 1]) as [number, number, number])),
    );
    for (const primitive of json.meshes[node.mesh].primitives) {
      const position = read(primitive.attributes.POSITION);
      const index = read(primitive.indices);
      const point = (i: number) => new THREE.Vector3(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]).applyMatrix4(matrix);
      for (let i = 0; i < index.length; i += 3) result.push([point(index[i]!), point(index[i + 1]!), point(index[i + 2]!)]);
    }
  }
  return result;
}

/** Points spread over a triangle, at most `gap` apart. */
function* samples([a, b, c]: Triangle, gap: number) {
  const steps = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / gap));
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps - i; j++) {
      yield a.clone().addScaledVector(b.clone().sub(a), i / steps).addScaledVector(c.clone().sub(a), j / steps);
    }
  }
}

/** How far a drawn surface may stick out past collision, in metres. */
const SLACK = 0.42;

/** The solids close enough to a triangle to cover any point on it. */
function near([a, b, c]: Triangle): typeof SCRAPYARD.solids {
  const axes = ['x', 'y', 'z'] as const;
  return SCRAPYARD.solids.filter((s) =>
    axes.every((k) => s.max[k] + SLACK >= Math.min(a[k], b[k], c[k]) && s.min[k] - SLACK <= Math.max(a[k], b[k], c[k])),
  );
}

function covered(p: THREE.Vector3, solids: typeof SCRAPYARD.solids): boolean {
  return solids.some((s) => {
    const dx = Math.max(s.min.x - p.x, 0, p.x - s.max.x);
    const dz = Math.max(s.min.z - p.z, 0, p.z - s.max.z);
    const dy = Math.max(s.min.y - p.y, 0, p.y - s.max.y);
    return Math.hypot(dx, dy, dz) <= SLACK;
  });
}

describe('collision matches the art', () => {
  it('has nothing a player can walk through', () => {
    const cache = new Map<string, Triangle[]>();
    const problems = new Map<string, { count: number; example: string }>();
    const up = new THREE.Vector3(0, 1, 0);
    for (const prop of SCRAPYARD.props) {
      let mesh = cache.get(prop.model);
      if (!mesh) cache.set(prop.model, (mesh = triangles(prop.model)));
      const matrix = new THREE.Matrix4().compose(
        new THREE.Vector3().copy(prop.position),
        new THREE.Quaternion().setFromAxisAngle(up, (prop.turns * Math.PI) / 2),
        new THREE.Vector3(...prop.scale),
      );
      for (const triangle of mesh) {
        const world = triangle.map((v) => v.clone().applyMatrix4(matrix)) as Triangle;
        const nearby = near(world);
        for (const p of samples(world, 0.3)) {
          // Only the arena, between ankle height and the highest place a player can reach.
          if (Math.abs(p.x) > 39.55 || Math.abs(p.z) > 39.55 || p.y < 0.48 || p.y > (prop.model === 'hw_warehouse_east' ? 9.5 : 7)) continue;
          // Hanging out of reach under a deck or high on the crane.
          if (prop.model === 'hw_crane' && p.y > 6) continue;
          if (covered(p, nearby)) continue;
          const entry = problems.get(prop.model) ?? { count: 0, example: p.toArray().map((v) => v.toFixed(1)).join(', ') };
          entry.count++;
          problems.set(prop.model, entry);
        }
      }
    }
    expect(Object.fromEntries(problems)).toEqual({});
  }, 120000);
});
