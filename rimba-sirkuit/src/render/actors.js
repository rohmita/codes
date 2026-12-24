// Tokoh orisinal: teknisi muda bercaping dan robot pemandu Kunang.
import * as THREE from 'three';
import { materials, haloTexture } from './devices.js';

const lambert = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
};

export function createTechnician() {
  const g = new THREE.Group();
  const jacket = lambert(0xe8803a);
  const skin = lambert(0xc68a5c);
  const pants = lambert(0x2e4a63);
  const dark = lambert(0x222c2c);
  const legs = [-0.13, 0.13].map((x) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.55, 0);
    leg.add(mesh(new THREE.BoxGeometry(0.18, 0.55, 0.2), pants, 0, -0.27, 0));
    g.add(leg);
    return leg;
  });
  g.add(mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.55, 10), jacket, 0, 0.82, 0));
  g.add(mesh(new THREE.BoxGeometry(0.36, 0.38, 0.18), lambert(0x2f7a6a), 0, 0.86, 0.27));
  g.add(mesh(new THREE.SphereGeometry(0.22, 14, 12), skin, 0, 1.3, 0));
  for (const x of [-0.08, 0.08]) g.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), dark, x, 1.32, -0.205));
  g.add(mesh(new THREE.ConeGeometry(0.46, 0.24, 16), materials().hat, 0, 1.56, 0));
  g.add(mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 18), lambert(0xd9483b), 0, 1.47, 0)).rotation.x = Math.PI / 2;
  return {
    group: g,
    update(walking, time) {
      const s = walking ? Math.sin(time * 10) * 0.6 : 0;
      legs[0].rotation.x = s;
      legs[1].rotation.x = -s;
    },
  };
}

export function createRobot() {
  const g = new THREE.Group();
  const shell = lambert(0xf2efe2);
  const teal = lambert(0x2f7a6a);
  g.add(mesh(new THREE.SphereGeometry(0.2, 18, 14), shell));
  g.add(mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 24), teal)).rotation.x = Math.PI / 2;
  g.add(mesh(new THREE.SphereGeometry(0.085, 14, 10), lambert(0x16302c), 0, 0.03, -0.165));
  g.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd35a }), 0, 0.04, -0.245));
  const belly = mesh(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd35a }), 0, -0.16, 0.02);
  g.add(belly);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: 0xffd35a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.set(0, -0.17, 0);
  halo.scale.setScalar(0.8);
  g.add(halo);
  g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), teal, 0, 0.26, 0));
  const rotor = new THREE.Group();
  rotor.position.y = 0.34;
  for (const s of [-1, 1]) {
    const leaf = mesh(new THREE.SphereGeometry(0.13, 10, 6), lambert(0x6bbf59), s * 0.14, 0, 0);
    leaf.scale.set(1.25, 0.1, 0.55);
    rotor.add(leaf);
  }
  g.add(rotor);
  return {
    group: g,
    update(time) {
      rotor.rotation.y = time * 14;
      halo.material.opacity = 0.6 + Math.sin(time * 3) * 0.25;
    },
  };
}
