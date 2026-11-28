import * as THREE from 'three';
import type { Broken } from './breakage';

/** A curved scrap of shell, one unit across. */
export const shardGeometry = (() => {
  const geometry = new THREE.SphereGeometry(1, 5, 3, 0, 1.15, 0.9, 0.85);
  geometry.center();
  return geometry;
})();

/**
 * A broken piece falling away: flies outward, tumbles, and settles on `floor`. Returns its mesh and
 * a step to call each frame.
 */
export function shard(piece: Broken, floor: number): { mesh: THREE.Mesh; step(dt: number): void } {
  const mesh = new THREE.Mesh(shardGeometry, new THREE.MeshStandardMaterial({ color: piece.color, roughness: 0.45, side: THREE.DoubleSide }));
  mesh.position.copy(piece.position);
  mesh.scale.setScalar(piece.size * 1.5);
  mesh.lookAt(piece.position.clone().add(piece.outward));
  const velocity = piece.outward.clone().multiplyScalar(2.2).add(new THREE.Vector3(0, 2.4, 0));
  const spin = new THREE.Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
  return {
    mesh,
    step(dt) {
      if (mesh.position.y <= floor) return;
      velocity.y -= 14 * dt;
      mesh.position.addScaledVector(velocity, dt);
      mesh.rotation.x += spin.x * dt;
      mesh.rotation.y += spin.y * dt;
      mesh.rotation.z += spin.z * dt;
      if (mesh.position.y <= floor) {
        // Lie flat where it landed.
        mesh.position.y = floor;
        mesh.rotation.set(-Math.PI / 2, 0, mesh.rotation.z);
      }
    },
  };
}
