import * as THREE from 'three';

/**
 * An RPG round in flight: a warhead with fins, nose toward +Z. Built in code (placeholder until a model exists).
 * `cluster` makes it a small clustered round, `bomblet` a tiny one.
 */
export function buildRocket(kind: 'rocket' | 'cluster' | 'bomblet'): THREE.Group {
  const scale = kind === 'bomblet' ? 0.45 : 1;
  const body = new THREE.MeshStandardMaterial({ color: kind === 'rocket' ? '#8b8f96' : '#6b8f3a', roughness: 0.5, metalness: 0.4 });
  const warhead = new THREE.MeshStandardMaterial({ color: kind === 'rocket' ? '#c94a1f' : '#9be564', roughness: 0.4 });
  const fin = new THREE.MeshStandardMaterial({ color: '#33363b', roughness: 0.7, metalness: 0.3 });
  const group = new THREE.Group();

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 14), body);
  tube.rotation.x = Math.PI / 2;
  group.add(tube);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 14), warhead);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.41;
  group.add(nose);
  // Four fins at the tail.
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.14), fin);
    f.rotation.z = (i * Math.PI) / 2;
    f.position.z = -0.26;
    group.add(f);
  }
  group.scale.setScalar(scale);
  return group;
}
