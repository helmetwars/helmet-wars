import type { WeaponId } from '@helmet-wars/shared';
import * as THREE from 'three';
import { poseParts, splitGun, type GunParts } from './parts';
import { SWING_SECONDS, swingPose } from './swingPose';

/** What the gun needs to know each frame. */
export interface GunPose {
  speed: number;
  grounded: boolean;
  aiming: boolean;
  /** 0 when not reloading, otherwise progress up to 1. */
  reload: number;
  /** How far the weapon is still lowered while being drawn, 0 to 1. */
  draw: number;
  yaw: number;
  pitch: number;
}

const SCALE = 0.62;
const HIP = new THREE.Vector3(0.24, -0.245, -0.7);

/** Where each model's muzzle and sight are (model units, as authored in Blender), and how hard it kicks. */
const SHAPES: Record<WeaponId, { muzzle: number; bore: number; sight: number; kick: number }> = {
  ripper: { muzzle: 0.74, bore: 0.03, sight: 0.205, kick: 0.75 },
  boomstick: { muzzle: 0.8, bore: 0.05, sight: 0.125, kick: 1.5 },
  longshot: { muzzle: 1.1, bore: 0.035, sight: 0.2, kick: 1.7 },
  zipper: { muzzle: 0.57, bore: 0.012, sight: 0.165, kick: 0.45 },
  sidekick: { muzzle: 0.35, bore: 0.05, sight: 0.128, kick: 1.3 },
  tagger: { muzzle: 0.72, bore: 0.025, sight: 0.25, kick: 0.65 },
  stinger: { muzzle: 0.54, bore: 0.035, sight: 0.165, kick: 0.5 },
  hauler: { muzzle: 0.86, bore: 0.03, sight: 0.17, kick: 0.85 },
  eagle: { muzzle: 0.93, bore: 0.03, sight: 0.18, kick: 1.35 },
  whisper: { muzzle: 0.73, bore: 0.035, sight: 0.17, kick: 0.4 },
  thumper: { muzzle: 0.65, bore: 0.04, sight: 0.165, kick: 1.1 },
  buzzsaw: { muzzle: 0.84, bore: 0, sight: 0.215, kick: 0.35 },
  cannon: { muzzle: 0.45, bore: 0.07, sight: 0.157, kick: 1.8 },
  // Placeholder heavy pistols: shaped like the revolver and the sidearm.
  deadeye: { muzzle: 0.45, bore: 0.07, sight: 0.157, kick: 1.8 },
  vanguard: { muzzle: 0.35, bore: 0.05, sight: 0.128, kick: 1.3 },
  // Placeholder RPG shapes: the rocket and cluster reuse the Longshot and Thumper models.
  rocket: { muzzle: 1.1, bore: 0.035, sight: 0.2, kick: 1.7 },
  cluster: { muzzle: 0.65, bore: 0.04, sight: 0.165, kick: 1.1 },
};

function flashTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.translate(64, 64);
  g.fillStyle = 'rgba(255, 190, 70, 0.9)';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const radius = i % 2 ? 14 : i % 4 ? 38 : 62;
    g.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  g.fill();
  const core = g.createRadialGradient(0, 0, 0, 0, 0, 30);
  core.addColorStop(0, 'rgba(255, 255, 235, 1)');
  core.addColorStop(1, 'rgba(255, 220, 120, 0)');
  g.fillStyle = core;
  g.fillRect(-30, -30, 60, 60);
  return new THREE.CanvasTexture(canvas);
}

/**
 * The blaster and gloved hands seen in first person, drawn on top of the world so they never poke
 * into walls.
 */
export class Viewmodel {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.01, 10);
  private readonly rig = new THREE.Group();
  private readonly model = new THREE.Group();
  private readonly muzzle = new THREE.Object3D();
  private readonly flash = new THREE.Group();
  private readonly light = new THREE.PointLight('#ffb44a', 0, 2.5);
  private flashTime = 0;
  /** The melee tool, shown only while swinging. */
  private readonly tool = new THREE.Group();
  /** Seconds since the swing began. */
  private swung = 9;
  /** Swings alternate: down from the right, then back from the left. */
  private backhand = true;
  /** The streak of air behind the strike. */
  private readonly streak = new THREE.Mesh(
    new THREE.RingGeometry(0.26, 0.31, 32, 1, 0.2, 1.4),
    new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
  );
  /** Tool brawl: the tool is always in hand. */
  brawl = false;
  private kick = 0;
  private bob = 0;
  private aim = 0;
  private readonly aimed = new THREE.Vector3();
  /** The weapon sways as you move. */
  shake = true;
  private sway = new THREE.Vector2();
  private last = new THREE.Vector2();

  constructor() {
    // The model faces +Z; the view looks toward -Z.
    this.model.rotation.y = Math.PI;
    this.model.scale.setScalar(SCALE);
    this.rig.add(this.model);
    this.tool.visible = false;

    const material = new THREE.MeshBasicMaterial({ map: flashTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const plane = new THREE.PlaneGeometry(0.26, 0.26);
    const front = new THREE.Mesh(plane, material);
    const side = new THREE.Mesh(plane, material);
    side.rotation.y = Math.PI / 2;
    const flat = new THREE.Mesh(plane, material);
    flat.rotation.x = Math.PI / 2;
    this.flash.add(front, side, flat);
    this.flash.visible = false;
    this.muzzle.add(this.flash, this.light);
    this.rig.add(this.muzzle);

    const key = new THREE.DirectionalLight('#ffe2bc', 1.8);
    key.position.set(-1, 2, 1);
    this.streak.visible = false;
    this.scene.add(new THREE.HemisphereLight('#c4d4ff', '#8a6a60', 1.4), key, this.rig, this.tool, this.streak);
    this.rig.position.copy(HIP);
    this.place('ripper');
  }

  private shape = SHAPES.ripper;
  private gun: GunParts | null = null;
  /** Seconds since the last shot. */
  private shot = 9;
  /** Turn of the minigun's barrels or the revolver's cylinder, and how fast they are turning. */
  private spin = 0;
  private spinSpeed = 0;
  private turned = 0;

  private place(weapon: WeaponId): void {
    this.shape = SHAPES[weapon];
    this.muzzle.position.set(0, this.shape.bore * SCALE, -this.shape.muzzle * SCALE);
  }

  /** Swaps in the weapon in hand, painted for the current helmet. */
  setGun(gun: THREE.Object3D, weapon: WeaponId): void {
    this.model.clear();
    this.gun = splitGun(gun, weapon);
    this.model.add(this.gun.model);
    this.place(weapon);
    this.shot = 9;
  }

  setTool(tool: THREE.Object3D): void {
    this.tool.clear();
    const held = tool.clone();
    // The model faces +Z; the view looks toward -Z.
    held.rotation.y = Math.PI;
    this.tool.add(held);
  }

  swing(): void {
    this.swung = 0;
    this.backhand = !this.backhand;
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  fire(): void {
    this.shot = 0;
    this.spinSpeed = 28;
    // A revolver moves on one chamber.
    this.turned += Math.PI / 3;
    this.kick = Math.min(1.8, this.kick + this.shape.kick);
    this.flashTime = 0.05;
    this.flash.rotation.z = Math.random() * Math.PI;
    this.flash.scale.setScalar(0.8 + Math.random() * 0.5);
  }

  update(pose: GunPose, dt: number): void {
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    this.aim = THREE.MathUtils.lerp(this.aim, pose.aiming && !pose.reload && !pose.draw ? 1 : 0, ease(18));
    this.kick *= Math.exp(-14 * dt);
    this.flashTime -= dt;
    this.flash.visible = this.flashTime > 0;
    this.light.intensity = this.flash.visible ? 5 : 0;

    // The gun trails slightly behind mouse movement.
    const turn = Math.atan2(Math.sin(pose.yaw - this.last.x), Math.cos(pose.yaw - this.last.x));
    const tilt = pose.pitch - this.last.y;
    this.last.set(pose.yaw, pose.pitch);
    this.sway.lerp(new THREE.Vector2(THREE.MathUtils.clamp(turn, -0.06, 0.06), THREE.MathUtils.clamp(-tilt, -0.06, 0.06)), ease(10));

    const moving = pose.grounded && this.shake ? Math.min(1, pose.speed / 8) : 0;
    this.bob += dt * (4 + pose.speed * 0.8);
    const still = 1 - this.aim * 0.85;
    // Reload: tip the gun over and hold it there while the parts work.
    const reload = Math.min(1, pose.reload);
    const hold = THREE.MathUtils.smoothstep(reload, 0, 0.14) * (1 - THREE.MathUtils.smoothstep(reload, 0.84, 1));
    const jolt = reload > 0.76 && reload < 0.88 ? Math.sin(((reload - 0.76) / 0.12) * Math.PI) : 0;
    const dip = Math.sin(Math.min(1, pose.draw) * Math.PI);
    this.shot += dt;
    this.spinSpeed *= Math.exp(-2.2 * dt);
    // The barrels wind up while reloading too.
    this.spin += (this.spinSpeed + hold * 5) * dt;
    if (this.gun) {
      const revolver = this.gun.parts.some((p) => p.kind === 'cylinder');
      poseParts(this.gun, reload >= 1 ? 0 : reload, this.shot, revolver ? this.turned : this.spin);
    }
    // Aiming lines the sight up with the middle of the screen.
    this.rig.position.lerpVectors(HIP, this.aimed.set(0, -this.shape.sight * SCALE, -0.52), this.aim);
    this.rig.position.x += (Math.cos(this.bob * 0.5) * 0.014 * moving + this.sway.x * 0.5) * still;
    this.rig.position.y += (Math.abs(Math.sin(this.bob * 0.5)) * 0.016 * moving + this.sway.y * 0.5) * still - dip * 0.08 + hold * 0.12 + jolt * 0.02;
    this.rig.position.x -= hold * 0.04;
    this.rig.position.z -= hold * 0.06;
    this.rig.position.z += this.kick * 0.055 + jolt * 0.035;
    this.rig.rotation.set(this.kick * 0.09 * still + dip * 0.35 + hold * 0.2 + jolt * 0.09, this.sway.x * still + (1 - this.aim) * 0.06 + hold * 0.42, dip * 0.7 - hold * 0.6);
    // A swing: the gun ducks out of the way while the tool whips across, then comes back up.
    this.swung += dt;
    const t = this.swung / SWING_SECONDS;
    const swinging = t < 1;
    const away = swinging ? THREE.MathUtils.smoothstep(t, 0, 0.16) * (1 - THREE.MathUtils.smoothstep(t, 0.66, 1)) : 0;
    this.rig.position.y -= away * 0.48;
    this.rig.position.x += away * 0.16;
    this.rig.rotation.z -= away * 0.7;
    this.rig.rotation.x -= away * 0.4;
    this.rig.visible = !this.brawl;
    this.tool.visible = swinging || this.brawl;
    this.tool.scale.setScalar(0.66);
    // Held ready on the right in a brawl.
    const ready = [0.36 + Math.cos(this.bob * 0.5) * 0.012 * moving, -0.34 + Math.abs(Math.sin(this.bob * 0.5)) * 0.015 * moving, -0.78, -0.15, 0.35, -0.2] as const;
    // The backhand is the same swing, seen in a mirror.
    const side = this.backhand ? -1 : 1;
    if (swinging) {
      const [x, y, z, rx, ry, rz] = swingPose(t, this.brawl ? ready : undefined);
      // Only the middle of the swing is mirrored, so it still starts and ends in the same hand.
      const mirror = 1 + (side - 1) * (this.brawl ? Math.sin(Math.PI * t) : 1);
      this.tool.position.set(x * mirror + (side < 0 ? 0.06 : 0), y, z);
      this.tool.rotation.set(rx, ry * mirror, rz * mirror);
    } else if (this.brawl) {
      this.tool.position.set(ready[0], ready[1], ready[2]);
      this.tool.rotation.set(ready[3], ready[4], ready[5]);
    }
    const flash = swinging ? Math.max(0, 1 - Math.abs(t - 0.52) / 0.17) : 0;
    this.streak.visible = flash > 0;
    this.streak.material.opacity = flash * 0.22;
    this.streak.position.set(0, -0.2, -0.95);
    // Sweeps along with the head of the tool.
    this.streak.rotation.set(0, side < 0 ? Math.PI : 0, 1.9 - (t - 0.52) * 7);
  }

  /** Where the muzzle appears in the world, so tracers start at the drawn barrel. */
  muzzleInWorld(view: THREE.PerspectiveCamera): THREE.Vector3 {
    this.rig.updateMatrixWorld(true);
    this.camera.updateMatrixWorld();
    view.updateMatrixWorld();
    const screen = this.muzzle.getWorldPosition(new THREE.Vector3()).project(this.camera);
    const ray = new THREE.Vector3(screen.x, screen.y, 0.5).unproject(view).sub(view.position).normalize();
    return ray.multiplyScalar(0.9).add(view.position);
  }

  /** Draws over the finished world picture. */
  render(renderer: THREE.WebGLRenderer, environment: THREE.Texture | null): void {
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.5;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = true;
  }
}
