import * as THREE from 'three';

/**
 * As a wearer is hurt their helmet falls apart: real holes open through it, more and bigger the
 * worse things get, and the scraps fall away. It is whole again on healing. The holes are cut by
 * the helmet's own materials, so they suit every helmet shape.
 */

/** A hole, as a direction from the middle of the helmet (+Z is the face): size and the damage at which it opens. */
const HOLES: readonly [x: number, y: number, z: number, size: number, at: number][] = [
  [0.62, 0.66, 0.42, 0.2, 0.1],
  [-0.8, 0.45, -0.4, 0.22, 0.18],
  [0.15, 0.25, -0.95, 0.24, 0.26],
  [-0.35, 0.85, 0.4, 0.2, 0.34],
  [0.95, -0.15, -0.25, 0.22, 0.4],
  [0.05, 0.98, -0.15, 0.24, 0.47],
  [-0.85, -0.3, 0.42, 0.2, 0.53],
  [0.45, 0.35, -0.82, 0.27, 0.59],
  [0.55, 0.1, 0.83, 0.2, 0.64],
  [-0.6, 0.25, -0.76, 0.28, 0.69],
  [0.7, 0.62, -0.35, 0.28, 0.73],
  [-0.97, 0.12, -0.1, 0.28, 0.77],
  [-0.42, 0.5, 0.76, 0.24, 0.81],
  [0.2, -0.45, -0.87, 0.3, 0.84],
  [0.75, -0.5, 0.42, 0.24, 0.87],
  [-0.15, 0.7, -0.7, 0.34, 0.9],
];

/** The holes that also drop a scrap, so the floor is not buried. */
const DROPS = new Set([0, 1, 3, 5, 7, 9, 11, 13, 15]);

/** Roughly where the shell is, in model units. */
const RADIUS = 0.66;

/** A piece that has just come off, in the world. */
export interface Broken {
  position: THREE.Vector3;
  /** Which way it flies. */
  outward: THREE.Vector3;
  color: THREE.Color;
  size: number;
}

const declare = /* glsl */ `
  uniform float damage;
  uniform vec4 holes[${HOLES.length}];
  uniform float opens[${HOLES.length}];
  varying vec3 vAt;
  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
`;

/** Throws away what lies in a hole, and notes how close the rest is to a broken edge. */
const cut = /* glsl */ `
  float brink = 0.0;
  {
    vec3 d = normalize(vAt);
    for (int i = 0; i < ${HOLES.length}; i++) {
      if (damage < opens[i]) continue;
      vec3 from = holes[i].xyz;
      float away = acos(clamp(dot(d, from), -1.0, 1.0));
      vec3 right = normalize(cross(from, vec3(0.13, 1.0, 0.07)));
      float angle = atan(dot(d, cross(right, from)), dot(d, right));
      // A ragged outline: straight edges between nine corners. Old holes keep widening.
      float turn = (angle / 6.28318 + 0.5) * 9.0;
      float corner = floor(turn);
      float a = hash(float(i) * 13.0 + mod(corner, 9.0));
      float b = hash(float(i) * 13.0 + mod(corner + 1.0, 9.0));
      float rim = holes[i].w * (0.55 + 0.85 * mix(a, b, fract(turn))) * (1.0 + (damage - opens[i]) * 0.35);
      if (away < rim) discard;
      brink = max(brink, 1.0 - smoothstep(rim, rim + 0.03, away));
    }
  }
`;

/** The broken edge catches the light; the inside of the shell is dark. */
const finish = /* glsl */ `
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.5, 0.52, 0.58), step(0.01, brink) * 0.75);
  if (!gl_FrontFacing) gl_FragColor.rgb *= 0.16;
`;

const areas = new WeakMap<THREE.BufferGeometry, number>();

/** Total surface of a mesh, worked out once per shape. */
function area(geometry: THREE.BufferGeometry): number {
  let total = areas.get(geometry);
  if (total !== undefined) return total;
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const corner = new THREE.Triangle();
  total = 0;
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const at = (n: number) => index?.getX(i + n) ?? i + n;
    corner.a.fromBufferAttribute(position, at(0));
    corner.b.fromBufferAttribute(position, at(1));
    corner.c.fromBufferAttribute(position, at(2));
    total += corner.getArea();
  }
  areas.set(geometry, total);
  return total;
}

export class Breakage {
  private readonly damage = { value: 0 };
  private parts: { mesh: THREE.Mesh; whole: THREE.Material; holed: THREE.Material }[] = [];
  private helmet: THREE.Object3D | null = null;
  private readonly color = new THREE.Color('#c8ccd8');

  /** Makes a helmet just added to the scene breakable. `helmet` is the model's root. */
  wear(helmet: THREE.Object3D): void {
    this.clear();
    this.helmet = helmet;
    helmet.updateWorldMatrix(true, true);
    const inverse = helmet.matrixWorld.clone().invert();
    const meshes: THREE.Mesh[] = [];
    helmet.traverse((node) => node instanceof THREE.Mesh && meshes.push(node));
    // Scraps take the color of the shell: the paint with the most surface, leaving out near-black trim.
    let most = 0;
    for (const mesh of meshes) {
      const { color } = mesh.material as THREE.MeshStandardMaterial;
      if (!color || color.r + color.g + color.b < 0.12) continue;
      const size = area(mesh.geometry);
      if (size > most) {
        most = size;
        this.color.copy(color);
      }
    }
    for (const mesh of meshes) {
      const whole = mesh.material as THREE.Material;
      const holed = whole.clone();
      holed.side = THREE.DoubleSide;
      const toHelmet = { value: inverse.clone().multiply(mesh.matrixWorld) };
      const uniforms = {
        damage: this.damage,
        holes: { value: HOLES.map(([x, y, z, size]) => new THREE.Vector4(...new THREE.Vector3(x, y, z).normalize().toArray(), size)) },
        opens: { value: HOLES.map((h) => h[4]) },
        toHelmet,
      };
      holed.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform mat4 toHelmet;\nvarying vec3 vAt;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (toHelmet * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${declare}`)
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${cut}`)
          .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${finish}`);
      };
      holed.customProgramCacheKey = () => 'helmet-holes';
      this.parts.push({ mesh, whole, holed });
    }
    this.show();
  }

  /** 0 is unhurt, 1 is barely holding together. Returns the scraps that have just come off. */
  set(damage: number): Broken[] {
    const before = this.damage.value;
    this.damage.value = THREE.MathUtils.clamp(damage, 0, 1);
    this.show();
    const helmet = this.helmet;
    if (!helmet || this.damage.value <= before) return [];
    helmet.updateWorldMatrix(true, false);
    const centre = new THREE.Vector3().setFromMatrixPosition(helmet.matrixWorld);
    const scale = new THREE.Vector3().setFromMatrixScale(helmet.matrixWorld).x;
    return HOLES.filter((h, i) => DROPS.has(i) && before < h[4] && this.damage.value >= h[4]).map(([x, y, z, size]) => {
      const position = new THREE.Vector3(x, y, z).normalize().multiplyScalar(RADIUS).applyMatrix4(helmet.matrixWorld);
      return { position, outward: position.clone().sub(centre).normalize(), color: this.color.clone(), size: size * scale };
    });
  }

  /** A whole helmet keeps its ordinary materials, which cost less to draw. */
  private show(): void {
    const broken = this.damage.value >= HOLES[0]![4];
    for (const part of this.parts) part.mesh.material = broken ? part.holed : part.whole;
  }

  private clear(): void {
    for (const part of this.parts) {
      part.mesh.material = part.whole;
      part.holed.dispose();
    }
    this.parts = [];
  }
}
