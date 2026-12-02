import * as THREE from 'three';

/**
 * A chunky rocket launcher built in code, after the Fortnite-style reference: a heavy receiver, a fat front
 * tube, a pistol grip, a rear box and a side sight. The cluster version has four tubes at the front.
 * Muzzle toward +Z, the front of the tube at `muzzle` (model units, as viewmodel.ts places it). Placeholder.
 */
export function buildLauncher(variant: 'rocket' | 'cluster', muzzle: number): THREE.Group {
  const paint = new THREE.MeshStandardMaterial({ color: variant === 'rocket' ? '#4a5a2c' : '#3b4a6b', roughness: 0.45, metalness: 0.3 });
  const trim = new THREE.MeshStandardMaterial({ color: '#25282d', roughness: 0.6, metalness: 0.4 });
  const accent = new THREE.MeshStandardMaterial({ color: variant === 'rocket' ? '#ffb02e' : '#9be564', roughness: 0.4 });
  const bore = new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.9 });
  const group = new THREE.Group();
  const box = (w: number, h: number, d: number, z: number, y = 0, mat = paint) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(0, y, z);
    group.add(m);
    return m;
  };
  const tube = (r: number, len: number, z: number, x = 0, y = 0, mat = paint) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), mat);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };

  // Receiver: the chunky main body the rest hangs from.
  box(0.34, 0.3, 0.9, muzzle - 0.75, 0.02);
  // Front tube: the big barrel that ends at the muzzle.
  const front = muzzle - 0.2;
  if (variant === 'rocket') {
    tube(0.2, 0.9, front - 0.25, 0, 0.03);
    // Bore ring at the tip, and an orange band.
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), bore);
    ring.position.set(0, 0.03, muzzle + 0.005);
    group.add(ring);
    tube(0.215, 0.07, front + 0.05, 0, 0.03, accent);
  } else {
    // A pod of six small tubes (two rows of three) at the front: the cluster launcher reads differently at a glance.
    box(0.44, 0.36, 0.5, front - 0.12, 0.02, paint);
    for (const x of [-0.12, 0, 0.12]) {
      for (const y of [0.1, -0.06]) {
        tube(0.075, 0.5, front + 0.02, x, y, dark);
        const hole = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), bore);
        hole.position.set(x, y, muzzle + 0.005);
        group.add(hole);
      }
    }
    box(0.46, 0.05, 0.3, front - 0.12, 0.2, accent);
  }

  // Pistol grip, angled back under the receiver.
  const grip = box(0.12, 0.34, 0.14, muzzle - 0.72, -0.3, trim);
  grip.rotation.x = -0.35;
  // Front foregrip.
  box(0.1, 0.2, 0.14, muzzle - 0.28, -0.22, trim);
  // Rear box (the loader), a bulky block at the back.
  // Pushed well back and kept small, so it does not cover the view when you aim down the sight.
  box(0.26, 0.26, 0.24, muzzle - 1.6, -0.02, trim);
  // Side sight and a top rail.
  box(0.06, 0.12, 0.22, muzzle - 0.62, 0.2, trim);
  box(0.05, 0.03, 0.9, muzzle - 0.72, 0.19, trim);
  // Keep the view clear: the sight stands above the barrel.
  return group;
}
