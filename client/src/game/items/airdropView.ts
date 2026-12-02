import * as THREE from 'three';

/** Placeholder look for the airdrop crate: a plain wooden box with a gold band and a light column. Not final art. */
const CRATE = '#8a6a3a';
const BAND = '#ffd23f';

const glow = (color: string, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

/** The airdrop box that lands every minute: a crate you walk to and take with E, with a ring and column so it shows from afar. */
export class AirdropView {
  readonly group = new THREE.Group();
  private readonly crate: THREE.Group;
  private clock = 0;

  constructor() {
    this.crate = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), new THREE.MeshStandardMaterial({ color: CRATE, roughness: 0.8 }));
    body.position.y = 0.45;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 1.14), new THREE.MeshBasicMaterial({ color: BAND, toneMapped: false }));
    band.position.y = 0.45;
    this.crate.add(body, band);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.9, 48).rotateX(-Math.PI / 2), glow(BAND, 0.85));
    ring.position.y = 0.06;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 8, 48, 1, true), glow(BAND, 0.12));
    column.position.y = 4;
    this.group.add(this.crate, ring, column);
    this.group.visible = false;
  }

  /** Puts the crate at `at` (ground point), or hides it when there is no drop. */
  sync(at: { x: number; y: number; z: number } | null, dt: number): void {
    this.group.visible = !!at;
    if (!at) return;
    this.clock += dt;
    this.group.position.set(at.x, at.y, at.z);
    this.crate.rotation.y = this.clock * 0.8;
    this.crate.position.y = Math.sin(this.clock * 2.4) * 0.12;
  }
}
