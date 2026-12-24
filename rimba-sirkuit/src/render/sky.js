// Siang dan malam. time: 0 = tengah malam, 0.25 = terbit, 0.75 = terbenam.
import * as THREE from 'three';
import { rng } from '../logic/worldgen.js';

export { isDaytime } from './daytime.js';

const STOPS = [
  [0, 0x0d1b33], [0.2, 0x1b2b4d], [0.26, 0xf0a37c], [0.33, 0x9fd6dc], [0.5, 0x8fd0e0],
  [0.68, 0xa6d8d6], [0.74, 0xf29163], [0.8, 0x1f2a50], [1, 0x0d1b33],
];

function skyColor(t, out) {
  let i = 0;
  while (t > STOPS[i + 1][0]) i++;
  const [a, ca] = STOPS[i];
  const [b, cb] = STOPS[i + 1];
  return out.set(ca).lerp(new THREE.Color(cb), (t - a) / (b - a));
}

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.color = new THREE.Color();
    scene.background = this.color;
    scene.fog = new THREE.Fog(this.color, 26, 70);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x4a5a40, 1);
    this.sun = new THREE.DirectionalLight(0xfff1d6, 1.6);
    this.sun.shadow.mapSize.set(1024, 1024);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -18;
    cam.right = cam.top = 18;
    cam.near = 1;
    cam.far = 90;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    scene.add(this.hemi, this.sun, this.sun.target);

    const r = rng(99);
    const pts = [];
    for (let i = 0; i < 380; i++) {
      const a = r() * Math.PI * 2;
      const h = 0.12 + r() * 0.88;
      const rad = Math.sqrt(1 - h * h);
      pts.push(Math.cos(a) * rad * 85, h * 85, Math.sin(a) * rad * 85);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true }));
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false }));
    scene.add(this.stars, this.orb);
  }

  update(time, focus, far, bright = false) {
    skyColor(time, this.color);
    this.scene.fog.color.copy(this.color);
    const angle = (time - 0.25) * Math.PI * 2;
    const height = Math.sin(angle);
    const day = THREE.MathUtils.clamp(height * 2.5 + 0.45, 0, 1);
    this.hemi.intensity = 0.62 + day * 0.75;
    this.hemi.color.set(0x8fa8ff).lerp(new THREE.Color(0xffffff), day);
    this.sun.intensity = 0.35 + day * 1.35;
    this.sun.color.set(0x8fb0ff).lerp(new THREE.Color(0xfff1d6), day);
    // meja rakit tetap terbaca di malam hari: cahaya kerja netral
    if (bright) {
      this.hemi.intensity = Math.max(this.hemi.intensity, 1.2);
      this.hemi.color.lerp(new THREE.Color(0xffffff), 0.6);
    }
    const up = height >= 0 ? 1 : -1;
    const dir = new THREE.Vector3(Math.cos(angle) * up * 0.7, Math.abs(height) * 0.8 + 0.35, 0.35).normalize();
    this.sun.target.position.set(focus.x, 4, focus.z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(dir, 45);
    this.orb.position.copy(focus).addScaledVector(dir, 80);
    this.orb.material.color.set(height >= 0 ? 0xfff0b8 : 0xdbe6ff);
    this.stars.position.set(focus.x, 0, focus.z);
    this.stars.material.opacity = 1 - day;
    this.stars.visible = day < 0.95;
    this.scene.fog.near = far * 0.4;
    this.scene.fog.far = far;
  }
}
