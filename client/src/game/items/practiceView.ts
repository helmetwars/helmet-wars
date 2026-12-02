import { buildRocket } from './rocket';
import { COSMETICS, GRENADES, ITEMS, blastConfig, LOCKS, type Destructible, type GrenadeKind, type ItemKind, type MapDefinition, type PracticeState, type Vec3 } from '@helmet-wars/shared';
import * as THREE from 'three';
import type { Broken } from '../player/breakage';
import { shard } from '../player/shard';
import { nameTag } from '../core/labels';
import { loadProp } from '../maps/scrapyardScene';
import { loadHelmet, loadModel } from '../player/helmet';

/** Draws pickups, breakables, ziplines and the short-lived effects around them. */

interface Effect {
  object: THREE.Object3D;
  age: number;
  life: number;
  update(t: number, dt: number): void;
}

interface PickupView {
  root: THREE.Group;
  model: THREE.Object3D;
  ring: THREE.Mesh;
  colour: THREE.Color;
  tag: THREE.Sprite;
}

const SPARKS_PER_PICKUP = 4;
const SPARK_LIMIT = 128;

function fadingColumn(bottom: number, top: number, height: number): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(top, bottom, height, 28, 6, true).translate(0, height / 2, 0);
  const position = geometry.attributes.position!;
  const colour = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) colour.fill((1 - position.getY(i) / height) ** 2, i * 3, i * 3 + 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  return geometry;
}

/** Name tags show within this distance of the viewer, metres. */
const LABEL_RANGE = 9;

/** The prize pickup is the Overlord helmet itself. */
async function overlordPickup(): Promise<THREE.Group> {
  const helmet = (await loadHelmet('overlord')).clone();
  helmet.scale.setScalar(0.7);
  helmet.position.y = 0.45;
  return new THREE.Group().add(new THREE.Group().add(helmet));
}

export class PracticeView {
  readonly group = new THREE.Group();
  private readonly models = new Map<string, THREE.Group>();
  private readonly pickups = new Map<string, PickupView>();
  private readonly destructibles = new Map<string, THREE.Object3D>();
  private readonly looks = new Map<ItemKind, { base: THREE.Object3D; beam: THREE.Material; ring: THREE.Material; colour: THREE.Color; tag: THREE.SpriteMaterial }>();
  /** A column of light that fades out toward the top. */
  private readonly beamGeometry = fadingColumn(0.62, 0.46, 2.3);
  private readonly ringGeometry = new THREE.TorusGeometry(0.82, 0.025, 8, 40).rotateX(Math.PI / 2);
  /** All sparkles share one draw call. */
  private readonly sparks = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.06),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    SPARK_LIMIT,
  );
  private readonly cube = new THREE.BoxGeometry(1, 1, 1);
  private readonly ball = new THREE.IcosahedronGeometry(1, 2);
  private readonly disc = new THREE.CircleGeometry(0.085, 10);
  private effects: Effect[] = [];
  private readonly pickupModels = new Map<string, THREE.Group>();
  private readonly thrown = new Map<number, THREE.Object3D>();
  private readonly clouds = new Map<object, THREE.Group>();
  private readonly puff = new THREE.IcosahedronGeometry(1, 3);
  private clock = 0;

  constructor(private readonly map: MapDefinition) {}

  async load(): Promise<void> {
    this.sparks.frustumCulled = false;
    this.sparks.count = 0;
    this.group.add(this.sparks);
    // Grenade pickups reuse the grenade models, loaded below.
    const names = [...Object.values(ITEMS).map((i) => i.model).filter((m) => !m.startsWith('hw_grenade_')), 'hw_item_base', 'hw_crate_wood', 'hw_crate_metal', 'hw_barrel_explosive'];
    await Promise.all(
      names.map(async (name) => {
        try {
          this.models.set(name, await loadProp(name));
        } catch (error) {
          console.warn(`Could not load ${name}:`, error);
          this.models.set(name, new THREE.Group().add(new THREE.Mesh(this.cube, new THREE.MeshStandardMaterial({ color: '#ff8a1e' }))));
        }
      }),
    );

    try {
      this.models.set(ITEMS.golden.model, await overlordPickup());
    } catch (error) {
      console.warn('Using the simple golden helmet:', error);
    }

    await Promise.all(
      (Object.keys(GRENADES) as GrenadeKind[]).map(async (kind) => {
        try {
          this.models.set(GRENADES[kind].model, await loadModel(GRENADES[kind].model));
        } catch (error) {
          console.warn(`Could not load the ${kind} grenade:`, error);
          this.models.set(GRENADES[kind].model, new THREE.Group().add(new THREE.Mesh(this.cube, new THREE.MeshStandardMaterial({ color: GRENADES[kind].color }))));
        }
      }),
    );

    for (const kind of Object.keys(GRENADES) as GrenadeKind[]) {
      // Bigger than the thrown one, so it reads as a pickup.
      const shown = this.models.get(GRENADES[kind].model)!.clone();
      shown.scale.setScalar(2.4);
      shown.position.y = 0.45;
      this.pickupModels.set(GRENADES[kind].model, new THREE.Group().add(new THREE.Group().add(shown)));
    }

    for (const d of this.map.destructibles) {
      if (d.kind === 'chest') {
        const chest = await this.chest(d);
        this.destructibles.set(d.id, chest);
        this.group.add(chest);
        continue;
      }
      const object = this.models.get(d.kind === 'crate' ? 'hw_crate_wood' : 'hw_barrel_explosive')!.clone();
      // Authored sizes: crate 2.6 x 2.4, barrel 1.2 x 1.7.
      const [width, height] = d.kind === 'crate' ? [2.6, 2.4] : [1.2, 1.7];
      object.scale.set(d.size / width, d.height / height, d.size / width);
      object.position.copy(d.position);
      this.destructibles.set(d.id, object);
      this.group.add(object);
    }

    const steel = new THREE.MeshStandardMaterial({ color: '#ffb814', roughness: 0.5, emissive: '#6b4400' });
    for (const line of this.map.ziplines) {
      const [a, b] = line.posts.map((p) => new THREE.Vector3(p.x, p.y + 3.05, p.z)) as [THREE.Vector3, THREE.Vector3];
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, a.distanceTo(b), 6), steel);
      cable.position.copy(a).add(b).multiplyScalar(0.5);
      cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      this.group.add(cable);
    }
  }

  /** A locked crate: painted bands in its colour, and the tool that opens it turning above. */
  private async chest(d: Destructible): Promise<THREE.Group> {
    const lock = LOCKS[d.lock!];
    const chest = new THREE.Group();
    chest.position.copy(d.position);
    const box = this.models.get('hw_crate_metal')!.clone();
    box.scale.set(d.size / 2.6, d.height / 2.4, d.size / 2.6);
    const paint = new THREE.MeshStandardMaterial({ color: lock.color, emissive: lock.color, emissiveIntensity: 0.45, roughness: 0.45 });
    for (const [y, tall] of [[d.height * 0.22, 0.14], [d.height * 0.74, 0.14]] as const) {
      const band = new THREE.Mesh(this.cube, paint);
      band.scale.set(d.size * 1.04, tall, d.size * 1.04);
      band.position.y = y;
      chest.add(band);
    }
    const tag = new THREE.Sprite(nameTag(lock.name, lock.color));
    tag.position.y = d.height + 1.45;
    tag.scale.set(2.1, 0.44, 1);
    chest.add(box, tag);
    const key = new THREE.Group();
    key.position.y = d.height + 0.65;
    key.rotation.z = -0.5;
    const shown = COSMETICS.find((c) => c.type === 'tool' && c.free && c.tool === lock.tools[0])!;
    try {
      const tool = (await loadModel(`hw_tool_${shown.tool}`, undefined, shown.paint)).clone();
      // Centred on its middle, so it turns on the spot.
      const centre = new THREE.Box3().setFromObject(tool).getCenter(new THREE.Vector3());
      tool.position.sub(centre);
      key.add(tool);
      key.scale.setScalar(1.3);
    } catch (error) {
      console.warn(`Could not load the ${shown.tool}:`, error);
    }
    const spinner = new THREE.Group().add(key);
    spinner.name = 'key';
    chest.add(spinner);
    return chest;
  }

  private look(kind: ItemKind) {
    let look = this.looks.get(kind);
    if (!look) {
      const { color } = ITEMS[kind];
      const base = this.models.get('hw_item_base')!.clone();
      base.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        // The tintable parts glow in the item's colour.
        if ((node.material as THREE.Material).name.startsWith('HW_PaintTint')) {
          node.material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.35 });
        }
      });
      const additive = (opacity: number, extra: THREE.MeshBasicMaterialParameters = {}) =>
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, ...extra });
      look = {
        base,
        beam: additive(0.13, { vertexColors: true, side: THREE.DoubleSide }),
        ring: additive(0.55),
        colour: new THREE.Color(color),
        tag: nameTag(ITEMS[kind].name, color),
      };
      this.looks.set(kind, look);
    }
    return look;
  }

  private makePickup(kind: ItemKind): PickupView {
    const look = this.look(kind);
    const root = new THREE.Group();
    const base = look.base.clone();
    const beam = new THREE.Mesh(this.beamGeometry, look.beam);
    beam.position.y = 0.18;
    const ring = new THREE.Mesh(this.ringGeometry, look.ring);
    const model = (this.pickupModels.get(ITEMS[kind].model) ?? this.models.get(ITEMS[kind].model)!).clone();
    const tag = new THREE.Sprite(look.tag);
    tag.position.y = 2.15;
    tag.scale.set(2.1, 0.44, 1);
    // The golden helmet is the big prize: taller light, bigger tag.
    if (kind === 'golden') {
      beam.scale.set(1.15, 2.1, 1.15);
      tag.position.y = 2.5;
      tag.scale.multiplyScalar(1.25);
    }
    root.add(base, beam, ring, model, tag);
    this.group.add(root);
    return { root, model, ring, colour: look.colour, tag };
  }

  /** Matches the scene to the item state. `viewer` is the camera position, for the name tags. */
  sync(state: PracticeState, dt: number, viewer?: THREE.Vector3): void {
    this.clock += dt;
    const live = new Set<string>();
    const spark = new THREE.Matrix4();
    let sparkCount = 0;
    for (const [index, p] of state.pickups.entries()) {
      live.add(p.id);
      let view = this.pickups.get(p.id);
      if (!view) this.pickups.set(p.id, (view = this.makePickup(p.kind)));
      view.root.position.copy(p.position);
      // Crate drops appear at once; their short cooldown only delays collecting.
      view.root.visible = p.cooldown <= 0 || p.life !== Infinity;
      view.tag.visible = !viewer || viewer.distanceTo(view.root.position) < LABEL_RANGE;
      const phase = this.clock * 2.2 + index;
      view.model.position.y = 0.62 + Math.sin(phase) * 0.13;
      view.model.rotation.y = this.clock * 1.3 + index;
      view.ring.position.y = 0.3 + ((this.clock * 0.55 + index * 0.37) % 1) * 1.5;
      view.ring.scale.setScalar(1 - view.ring.position.y * 0.22);
      for (let i = 0; view.root.visible && i < SPARKS_PER_PICKUP && sparkCount < SPARK_LIMIT; i++) {
        const turn = this.clock * 1.1 + (i / SPARKS_PER_PICKUP) * Math.PI * 2;
        const rise = (this.clock * 0.4 + i * 0.25) % 1;
        spark.makeScale(1, 1, 1).multiplyScalar(Math.sin(rise * Math.PI) * 1.3);
        spark.setPosition(p.position.x + Math.cos(turn) * 0.78, p.position.y + 0.2 + rise * 1.7, p.position.z + Math.sin(turn) * 0.78);
        this.sparks.setMatrixAt(sparkCount, spark);
        this.sparks.setColorAt(sparkCount++, view.colour);
      }
    }
    for (const [id, view] of this.pickups) {
      if (live.has(id)) continue;
      this.group.remove(view.root);
      this.pickups.delete(id);
    }
    this.sparks.count = sparkCount;
    this.sparks.instanceMatrix.needsUpdate = true;
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
    for (const d of state.destructibles) {
      const object = this.destructibles.get(d.spec.id)!;
      object.visible = d.cooldown <= 0;
      const key = object.getObjectByName('key');
      if (key) key.rotation.y = this.clock * 1.6;
    }

    this.syncGrenades(state);

    for (const effect of this.effects) {
      effect.age += dt;
      effect.update(Math.min(1, effect.age / effect.life), dt);
      if (effect.age >= effect.life) {
        this.group.remove(effect.object);
        effect.object.traverse((node) => {
          if (node instanceof THREE.Mesh) (node.material as THREE.Material).dispose();
        });
      }
    }
    this.effects = this.effects.filter((e) => e.age < e.life);
  }

  /** Grenades in flight and the smoke they leave behind. */
  private syncGrenades(state: PracticeState): void {
    const flying = new Set(state.grenades.map((g) => g.id));
    for (const g of state.grenades) {
      // RPG rounds look like rounds: they fly nose first. Grenades tumble.
      const round = g.kind === 'rocket' || g.kind === 'cluster' || g.kind === 'bomblet';
      let object = this.thrown.get(g.id);
      if (!object) {
        object = round ? buildRocket(g.kind as 'rocket' | 'cluster' | 'bomblet') : this.models.get(blastConfig(g.kind).model)!.clone();
        this.thrown.set(g.id, object);
        this.group.add(object);
      }
      object.position.set(g.position.x, g.position.y, g.position.z);
      if (round && g.velocity) object.lookAt(g.position.x + g.velocity.x, g.position.y + g.velocity.y, g.position.z + g.velocity.z);
      else object.rotation.set(this.clock * 7, this.clock * 4, 0);
    }
    for (const [id, object] of this.thrown) {
      if (flying.has(id)) continue;
      this.group.remove(object);
      this.thrown.delete(id);
    }
    for (const smoke of state.smokes) {
      let cloud = this.clouds.get(smoke);
      if (!cloud) {
        const material = new THREE.MeshStandardMaterial({ color: '#d3d9e4', roughness: 1, transparent: true, depthWrite: false });
        cloud = new THREE.Group();
        // Overlapping puffs fill the cloud.
        for (let i = 0; i < 22; i++) {
          const puff = new THREE.Mesh(this.puff, material);
          const angle = i * 2.4;
          const out = i === 0 ? 0 : (0.25 + ((i * 7) % 10) / 14) * smoke.radius * 0.75;
          puff.position.set(Math.cos(angle) * out, 0.5 + ((i * 3) % 7) * 0.36, Math.sin(angle) * out);
          puff.userData.size = smoke.radius * (0.3 + ((i * 5) % 6) / 24);
          cloud.add(puff);
        }
        cloud.position.set(smoke.position.x, smoke.position.y, smoke.position.z);
        this.clouds.set(smoke, cloud);
        this.group.add(cloud);
      }
      const age = GRENADES.smoke.smoke - smoke.left;
      for (const [i, puff] of cloud.children.entries()) {
        puff.scale.setScalar((puff.userData.size as number) * Math.min(1, 0.25 + age * 1.6) * (1 + Math.sin(this.clock + i) * 0.04));
      }
      const material = (cloud.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
      material.opacity = 0.82 * Math.min(1, smoke.left / 1.5);
    }
    for (const [smoke, cloud] of this.clouds) {
      if (state.smokes.includes(smoke as PracticeState['smokes'][number])) continue;
      this.group.remove(cloud);
      this.clouds.delete(smoke);
    }
  }

  private add(object: THREE.Object3D, life: number, update: Effect['update']): void {
    this.group.add(object);
    this.effects.push({ object, age: 0, life, update });
  }

  private basic(color: string): THREE.MeshBasicMaterial {
    return new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  }

  /** A bright bolt that races to the target, with a thin trail behind it. */
  tracer(from: THREE.Vector3, to: THREE.Vector3, colors: readonly [string, string] = ['#ff9a2e', '#fff3c4']): void {
    const length = from.distanceTo(to);
    const along = to.clone().sub(from).normalize();
    const streak = (width: number, color: string) => {
      const mesh = new THREE.Mesh(this.cube, this.basic(color));
      mesh.position.copy(from);
      mesh.lookAt(to);
      mesh.scale.set(width, width, 0.001);
      return mesh;
    };
    const trail = streak(0.018, colors[0]);
    trail.position.copy(from).add(to).multiplyScalar(0.5);
    trail.scale.z = length;
    this.add(trail, 0.14, (t) => ((trail.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.55));
    const bolt = new THREE.Group().add(streak(0.1, colors[0]), streak(0.045, colors[1]));
    const size = Math.min(3.5, length);
    const place = (t: number) => {
      const head = Math.min(length, size * 0.6 + t * length);
      const tail = Math.max(0, head - size);
      for (const mesh of bolt.children) {
        mesh.position.copy(from).addScaledVector(along, (head + tail) / 2);
        mesh.scale.z = head - tail;
      }
    };
    place(0);
    this.add(bolt, Math.min(0.2, Math.max(0.07, length / 220)), place);
  }

  /** Sparks, a flash and a scorch mark where a round lands. */
  impact(at: THREE.Vector3, normal: THREE.Vector3, onTarget: boolean): void {
    const colour = onTarget ? '#ff5a2a' : '#ffd27a';
    const flash = new THREE.Mesh(this.ball, this.basic('#fff0c0'));
    flash.position.copy(at).addScaledVector(normal, 0.05);
    this.add(flash, 0.12, (t) => flash.scale.setScalar((onTarget ? 0.36 : 0.22) * (1 - t) + 0.02));

    const sparks = new THREE.Group();
    const flying = Array.from({ length: onTarget ? 10 : 6 }, () => {
      const mesh = new THREE.Mesh(this.cube, this.basic(colour));
      mesh.position.copy(at);
      const velocity = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .multiplyScalar(7)
        .addScaledVector(normal, 3 + Math.random() * 4);
      sparks.add(mesh);
      return { mesh, velocity };
    });
    this.add(sparks, 0.3, (t, dt) => {
      for (const { mesh, velocity } of flying) {
        velocity.y -= 18 * dt;
        mesh.position.addScaledVector(velocity, dt);
        mesh.lookAt(mesh.position.clone().add(velocity));
        mesh.scale.set(0.025, 0.025, 0.2 * (1 - t) + 0.02);
      }
    });
    // Marks only on surfaces that stay put.
    if (onTarget) return;
    const mark = new THREE.Mesh(
      this.disc,
      new THREE.MeshBasicMaterial({ color: '#1a1216', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    );
    mark.position.copy(at).addScaledVector(normal, 0.015);
    mark.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    this.add(mark, 7, (t) => ((mark.material as THREE.MeshBasicMaterial).opacity = Math.min(0.75, (1 - t) * 4)));
  }

  /** An opponent's muzzle flash. */
  flash(at: THREE.Vector3): void {
    const light = new THREE.Mesh(this.ball, this.basic('#ffd27a'));
    light.position.copy(at);
    this.add(light, 0.07, (t) => light.scale.setScalar(0.3 * (1 - t) + 0.05));
  }

  burst(at: Vec3, color: string, radius: number): void {
    const material = this.basic(color);
    const sphere = new THREE.Mesh(this.ball, material);
    sphere.position.set(at.x, at.y + 0.8, at.z);
    this.add(sphere, 0.45, (t) => {
      sphere.scale.setScalar(0.3 + radius * Math.sqrt(t));
      material.opacity = (1 - t) * 0.85;
    });
  }

  /** A shock's box: a see-through wall of the shock's real radius that flashes out and fades. */
  shockBox(at: Vec3, color: string, radius: number): void {
    const material = this.basic(color);
    material.side = THREE.DoubleSide;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 3, 56, 1, true), material);
    wall.position.set(at.x, at.y + 1.5, at.z);
    this.add(wall, 0.7, (t) => {
      wall.scale.set(0.85 + 0.15 * Math.min(1, t * 4), 1, 0.85 + 0.15 * Math.min(1, t * 4));
      material.opacity = (1 - t) * 0.3;
    });
  }

  /** A piece of a helmet breaking off and falling to the floor it came from. */
  piece(broken: Broken, floor: number): void {
    const falling = shard(broken, floor + 0.08);
    this.add(falling.mesh, 3, (_t, dt) => falling.step(dt));
  }

  debris(at: Vec3, color: string, count: number): void {
    const root = new THREE.Group();
    const pieces = Array.from({ length: count }, () => {
      const mesh = new THREE.Mesh(this.cube, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
      mesh.position.set(at.x, at.y + 0.8, at.z);
      mesh.scale.setScalar(0.14 + Math.random() * 0.28);
      const velocity = new THREE.Vector3((Math.random() - 0.5) * 9, 3 + Math.random() * 6, (Math.random() - 0.5) * 9);
      root.add(mesh);
      return { mesh, velocity };
    });
    this.add(root, 0.9, (_t, dt) => {
      for (const { mesh, velocity } of pieces) {
        velocity.y -= 22 * dt;
        mesh.position.addScaledVector(velocity, dt);
        if (mesh.position.y < 0.1) mesh.position.y = 0.1;
        mesh.rotation.x += dt * 7;
        mesh.rotation.z += dt * 5;
      }
    });
  }
}
