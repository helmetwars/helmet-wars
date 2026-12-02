import * as THREE from 'three';

/**
 * A rocket launcher built in code, so the RPGs look like launchers until real models exist (placeholder).
 * Muzzle toward +Z, the tip at `muzzle` (model units, as viewmodel.ts places it). Cosmetic only.
 */
export function buildLauncher(variant: 'rocket' | 'cluster', muzzle: number): THREE.Group {
  const body = new THREE.MeshStandardMaterial({ color: '#3d4a33', roughness: 0.6, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.7, metalness: 0.4 });
  const accent = new THREE.MeshStandardMaterial({ color: variant === 'rocket' ? '#ffb02e' : '#9be564', roughness: 0.5, metalness: 0.1 });
  const group = new THREE.Group();

  // The tube: a thick barrel that flares toward the muzzle, like a real RPG.
  const profile = [
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.1, 0.25),
    new THREE.Vector2(0.14, 0.7),
    new THREE.Vector2(0.17, 1.02),
    new THREE.Vector2(0.19, 1.12),
  ];
  const tube = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), body);
  tube.rotation.x = Math.PI / 2; // lathe axis (Y) to Z
  tube.position.z = muzzle - 1.12;
  group.add(tube);

  // The bore: a dark ring at the muzzle, and an orange band for the warhead type.
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), dark);
  bore.position.z = muzzle + 0.005;
  group.add(bore);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 24), accent);
  band.rotation.x = Math.PI / 2;
  band.position.z = muzzle - 0.2;
  group.add(band);

  // Grip under the tube, and a rear shoulder pad.
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.12), dark);
  grip.position.set(0, -0.26, muzzle - 0.6);
  grip.rotation.x = -0.25;
  group.add(grip);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.08), dark);
  pad.position.set(0, 0.02, muzzle - 1.2);
  group.add(pad);

  // A sight on top.
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.18), dark);
  sight.position.set(0, 0.2, muzzle - 0.7);
  group.add(sight);

  if (variant === 'cluster') {
    // Three bomblet tubes poking out of the front, so it reads as a cluster launcher.
    for (const [x, y] of [[-0.08, 0.06], [0.08, 0.06], [0, -0.1]] as const) {
      const bomb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), accent);
      bomb.rotation.x = Math.PI / 2;
      bomb.position.set(x, y, muzzle + 0.04);
      group.add(bomb);
    }
  }
  return group;
}
