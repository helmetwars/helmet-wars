import { cosmetic, currentWeapon, eyeHeight, horizontalSpeed, playerHeight, type Match, type PlayerState } from '@helmet-wars/shared';
import * as THREE from 'three';
import { nameTag } from '../core/labels';
import { sideColor } from '../core/teams';
import { loadKit } from './helmet';
import type { Broken } from './breakage';
import { PlayerModel } from './playerModel';

interface Opponent {
  model: PlayerModel;
  tag: THREE.Sprite;
  bar: THREE.Sprite;
  /** A ring under the feet in team modes: blue or red for the side. */
  ring: THREE.Mesh;
  previous: THREE.Vector3;
  /** The helmet currently shown, so the Overlord swap loads once. */
  worn: string;
  side: string;
}

/** Draws everyone in the match except you, with a name and health bar over each. */
export class Opponents {
  readonly group = new THREE.Group();
  private readonly views = new Map<string, Opponent>();

  private view(p: PlayerState): Opponent {
    let view = this.views.get(p.id);
    if (view) return view;
    const model = new PlayerModel();
    // Teammates are marked in blue.
    const tag = new THREE.Sprite(nameTag(p.name, p.team === null ? '#ff5a3c' : sideColor(p.team)));
    tag.scale.set(1.9, 0.4, 1);
    const bar = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#6ee86e', toneMapped: false }));
    bar.center.set(0.5, 0.5);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.52, 32),
      new THREE.MeshBasicMaterial({ color: '#35b8ff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    this.group.add(model.root, tag, bar, ring);
    view = { model, tag, bar, ring, previous: new THREE.Vector3().copy(p.move.position), worn: '', side: '' };
    this.views.set(p.id, view);
    return view;
  }

  /** Call before each simulation tick, so drawing can blend between ticks. */
  remember(match: Match): void {
    for (const p of match.players.values()) if (!p.external) this.view(p).previous.copy(p.move.position);
  }

  sync(
    match: Match,
    alpha: number,
    dt: number,
    looks?: ReadonlyMap<string, { skin: string; wrap: string; tool: string }>,
    /** Called for each piece that breaks off someone, with the height of the floor under them. */
    onPiece?: (piece: Broken, floor: number) => void,
  ): void {
    const brawl = match.config.rules === 'tools';
    for (const p of match.players.values()) {
      if (p.external) continue;
      const view = this.view(p);
      const helmet = p.overlord > 0 ? 'overlord' : p.helmet;
      const weapon = currentWeapon(p.weapon).id;
      const look = looks?.get(p.id);
      // Teammates and sides can change, so the tag follows.
      const side = p.team === null ? '#ff5a3c' : sideColor(p.team);
      // Team modes: a blue or red ring under each player, so you can tell your side at a glance.
      view.ring.visible = p.team !== null && p.alive;
      view.ring.position.set(p.move.position.x, p.move.position.y + 0.03, p.move.position.z);
      (view.ring.material as THREE.MeshBasicMaterial).color.set(side);
      if (view.side !== side) {
        view.side = side;
        view.tag.material.dispose();
        view.tag.material = nameTag(p.name, side);
      }
      const wanted = `${helmet}:${weapon}:${look?.skin}:${look?.wrap}:${look?.tool}`;
      if (view.worn !== wanted) {
        view.worn = wanted;
        loadKit(helmet, look?.skin, look?.wrap, {}, look?.tool).then(
          (kit) => {
            if (view.worn !== wanted) return;
            view.model.setKit(kit, weapon);
            // A decoy is a grey copy: its own material copies, so no one else's look changes.
            if (p.id.startsWith('decoy-')) {
              view.model.root.traverse((node) => {
                const mesh = node as THREE.Mesh;
                if (!mesh.isMesh) return;
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                const grey = mats.map((m) => {
                  const copy = m.clone();
                  if ('color' in copy) (copy as THREE.MeshStandardMaterial).color.lerp(new THREE.Color('#8a94a6'), 0.7);
                  copy.transparent = true;
                  copy.opacity = 0.8;
                  return copy;
                });
                mesh.material = Array.isArray(mesh.material) ? grey : grey[0]!;
              });
            }
          },
          (error) => console.warn(`Could not load the ${helmet} helmet:`, error),
        );
      }
      const to = p.move.position;
      const moved = view.previous.distanceToSquared(to);
      // A respawn is a jump across the map: do not glide there.
      const blend = moved > 9 ? 1 : alpha;
      const x = THREE.MathUtils.lerp(view.previous.x, to.x, blend);
      const y = THREE.MathUtils.lerp(view.previous.y, to.y, blend);
      const z = THREE.MathUtils.lerp(view.previous.z, to.z, blend);
      view.model.root.visible = p.alive;
      // A cloaked player has no name or health bar to give them away.
      view.tag.visible = view.bar.visible = p.alive && p.cloak <= 0;
      view.model.setEffects(p.cloak > 0, p.guard > 0);
      view.model.setBrawl(brawl);
      view.model.update(x, y, z, p.yaw, p.pitch, horizontalSpeed(p.move), p.move.grounded, playerHeight(p.move), dt);
      // After posing, so a piece starts from where the helmet is drawn. The dead are not drawn.
      if (p.alive) for (const piece of view.model.setDamage(1 - Math.min(1, p.health / match.healthOf(p)))) onPiece?.(piece, y);
      const top = y + eyeHeight(p.move) + 0.75;
      view.tag.position.set(x, top + 0.36, z);
      view.bar.position.set(x, top, z);
      const health = Math.max(0, p.health / match.healthOf(p));
      view.bar.scale.set(1.2 * health, 0.1, 1);
      view.bar.material.color.setHSL(health * 0.32, 0.85, 0.55);
    }
  }

  /** Draws someone as they were, for a replay. Call after `sync`. */
  pose(id: string, at: { x: number; y: number; z: number; yaw: number; pitch: number }, dt: number): void {
    const view = this.views.get(id);
    if (!view) return;
    view.model.root.visible = true;
    view.model.update(at.x, at.y, at.z, at.yaw, at.pitch, 0, true, 1.8, dt);
    view.tag.position.set(at.x, at.y + 2.7, at.z);
    view.bar.visible = false;
  }

  emote(id: string, emote: string): void {
    const item = cosmetic(emote);
    if (item?.emote) this.views.get(id)?.model.perform(item.emote, item.name);
  }

  swing(id: string): void {
    this.views.get(id)?.model.swing();
  }

  fire(id: string): void {
    this.views.get(id)?.model.fire();
  }

  clear(): void {
    this.group.clear();
    this.views.clear();
  }
}
