import type { EmoteId, WeaponId } from '@helmet-wars/shared';
import * as THREE from 'three';
import { EMOTE_SECONDS, emotePose } from './emotes';
import type { Kit } from './helmet';

/** Where the helmet floats on each page, as fractions of the window, with its size. */
export type HeroPlace = {
  x: number;
  y: number;
  size: number;
  trio?: boolean;
  /** Point the weapon to the left of the screen. */
  left?: boolean;
  /** Show the whole yard from above, softly, behind this page. */
  aerial?: boolean;
};

/** A soft round spot, fading to nothing at the edge. */
function radial(rgb: string, strength: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, `rgba(${rgb}, ${strength})`);
  fade.addColorStop(0.5, `rgba(${rgb}, ${strength * 0.35})`);
  fade.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The big floating helmet and blaster in front of the spinning yard. */
export class MenuHero {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  private readonly holder = new THREE.Group();
  private clock = 0;
  private readonly gun = new THREE.Group();
  private readonly left = new THREE.Group();
  private readonly right = new THREE.Group();
  private readonly ring = new THREE.Group();
  /** Turn and tip added by dragging; they ease back after a pause. */
  private turn = 0;
  private tip = 0;
  private held = 0;
  private readonly shadow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: radial('10, 8, 22', 0.75), transparent: true, depthWrite: false }),
  );

  constructor() {
    this.camera.position.set(0, 0, 6);
    for (const [radius, tube, opacity] of [[0.95, 0.018, 1], [0.95, 0.07, 0.22]] as const) {
      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 8, 64).rotateX(Math.PI / 2 - 0.2),
        new THREE.MeshBasicMaterial({ color: '#ff9a2e', transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      this.ring.add(loop);
    }
    this.scene.add(this.left, this.right, this.ring);
    const key = new THREE.DirectionalLight('#ffe3bd', 2.2);
    key.position.set(-2, 3, 4);
    const rim = new THREE.DirectionalLight('#8fc2ff', 2.4);
    rim.position.set(3, 1, -2);
    this.scene.add(new THREE.HemisphereLight('#d6e2ff', '#8a6358', 1.3), key, rim, this.shadow, this.holder);
  }

  setKit(kit: Kit, weapon: WeaponId): void {
    this.holder.clear();
    this.gun.clear();
    this.gun.add(kit.guns[weapon].clone());
    this.holder.add(kit.helmet.clone(), this.gun);
  }

  /** Turns the helmet with a mouse drag, in screen pixels. */
  drag(dx: number, dy: number): void {
    this.turn += dx * 0.011;
    this.tip = THREE.MathUtils.clamp(this.tip + dy * 0.006, -0.6, 0.6);
    this.held = 2.5;
  }

  place: HeroPlace = { x: 0.64, y: 0.4, size: 0.74 };
  /** An emote being shown off, over and over. */
  emote: EmoteId | undefined;
  /** Holds the animation still for people who prefer less motion. */
  still = false;

  /** Two more helmets either side, for the battle pass. */
  setFriends(left: THREE.Object3D, right: THREE.Object3D): void {
    this.left.clear();
    this.right.clear();
    this.left.add(left);
    this.right.add(right);
  }

  render(renderer: THREE.WebGLRenderer, environment: THREE.Texture | null, aspect: number, dt: number): void {
    if (!this.still) this.clock += dt;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    const height = 2 * 6 * Math.tan((this.camera.fov * Math.PI) / 360);
    const AT = this.place;
    const size = AT.size * Math.min(1, aspect / 1.5);
    this.holder.position.set((AT.x - 0.5) * height * aspect, (0.5 - AT.y) * height + Math.sin(this.clock * 1.6) * 0.07, 0);
    this.holder.scale.setScalar(size);
    const x = (AT.x - 0.5) * height * aspect;
    const y = (0.5 - AT.y) * height;
    for (const [side, friend] of [[-1, this.left], [1, this.right]] as const) {
      friend.visible = !!AT.trio;
      friend.position.set(x + side * size * 1.25, y + size * 0.05 + Math.sin(this.clock * 1.3 + side) * 0.05, -1.1);
      friend.rotation.y = -side * 0.5;
      friend.scale.setScalar(size * 0.82);
    }
    // A glowing ring on the floor under the helmet.
    this.ring.position.set(x, y - size * 1.02, 0);
    this.ring.scale.setScalar(size);
    this.ring.visible = !AT.trio && !AT.aerial;
    // The shadow stays put and breathes as the helmet bobs above it.
    this.shadow.position.set(x, y - size * 1.02, 0);
    this.shadow.scale.set(size * (1.9 - Math.sin(this.clock * 1.6) * 0.12), size * 0.34, 1);
    this.held -= dt;
    if (this.held <= 0) {
      const ease = Math.exp(-2 * dt);
      // Come back the short way round.
      this.turn = Math.atan2(Math.sin(this.turn), Math.cos(this.turn)) * ease;
      this.tip *= ease;
    }
    this.holder.rotation.set(0.04 + this.tip, (AT.left ? -0.34 : 0.18) + this.turn + Math.sin(this.clock * 0.55) * 0.2, Math.sin(this.clock * 1.1) * 0.02);
    // The weapon floats a little out of step with the helmet. Muzzle toward the right of the screen.
    const side = AT.left ? -1 : 1;
    this.gun.position.set(AT.left ? -0.42 : 0.26, -0.66 + Math.sin(this.clock * 1.6 + 1.4) * 0.035, 0.84);
    this.gun.rotation.set(0.06 + Math.sin(this.clock * 0.9) * 0.03, side * (0.82 + Math.sin(this.clock * 0.7) * 0.05), -0.05 * side);
    this.gun.scale.setScalar(1.12);
    // A short rest between each performance.
    const pose = emotePose(this.emote, (this.clock % (EMOTE_SECONDS + 0.6)) / EMOTE_SECONDS);
    this.holder.position.y += pose.lift * size;
    this.holder.rotation.x += pose.pitch;
    this.holder.rotation.y += pose.turn;
    this.holder.rotation.z += pose.roll;
    this.holder.scale.multiplyScalar(pose.grow);
    this.holder.scale.y *= 1 + pose.stretch;
    this.holder.scale.x *= 1 - pose.stretch * 0.5;
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.6;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = true;
  }
}
