// Inti mesin: renderer, waktu harian, cahaya, cuaca, dan pemuatan dunia.
import * as THREE from 'three';
import { clamp, lerp, smooth, damp } from './util.js';
import { makeTextures, makeSigns, T } from './textures.js';
import { makeMats, uNight, uWet, uTime, uWind } from './geo.js';
import * as L from './layout.js';
import { makeSky, makeTerrain, makeWater, Flora, Grass, uSun, uSunCol, uHor, uZen, uCloud } from './nature.js';
import { registerPads, buildWorld, Grid, SPOTS, P } from './world.js';
import { Post } from './post.js';

export const Q = {
  rendah: { pr: 0.7, msaa: 0, ao: 0, bloom: 0, rays: 0, smaa: 0, shadow: 1024, sr: 55, far: 420, small: 90, near: 130, grass: 1600, peds: 10, cars: 8, det: 130 },
  sedang: { pr: 1, msaa: 0, ao: 0, bloom: 1, rays: 1, smaa: 1, shadow: 2048, sr: 75, far: 620, small: 150, near: 170, grass: 5200, peds: 18, cars: 12, det: 200 },
  tinggi: { pr: 1.25, msaa: 4, ao: 1, bloom: 1, rays: 1, smaa: 0, shadow: 3072, sr: 90, far: 850, small: 220, near: 220, grass: 10000, peds: 26, cars: 16, det: 290 },
  ultra: { pr: 2, msaa: 4, ao: 2, bloom: 1, rays: 1, smaa: 0, shadow: 4096, sr: 110, far: 1300, small: 320, near: 280, grass: 16000, peds: 36, cars: 22, det: 420 },
};
const C = (h) => new THREE.Color(h);
// kunci warna per jam: [jam, zenit, cakrawala, cahaya, kuat cahaya, kuat lingkungan, eksposur, hangat]
const KEYS = [
  [0, '#05091a', '#131d36', '#7f9fe0', 0.55, 0.62, 1.5, 0], [5, '#0b1434', '#3a3752', '#8f9fd0', 0.5, 0.6, 1.45, 0.1], [5.9, '#26416e', '#e79a68', '#ffab6b', 1.3, 0.75, 1.2, 0.7], [7, '#2f6cb0', '#f0c9a0', '#ffd09a', 3.0, 0.9, 1.02, 0.5],
  [9.5, '#2465b4', '#b9d9ec', '#fff0da', 4.1, 1, 0.92, 0.18], [13, '#1454b4', '#9fd0f2', '#fff6e8', 4.5, 1, 0.88, 0.1], [15.6, '#2465b2', '#c3d8e4', '#ffeccd', 4.2, 0.98, 0.92, 0.35], [17.1, '#2f69b4', '#efcfa4', '#ffcf98', 3.7, 0.9, 1.0, 0.85], [18.05, '#3a4a92', '#f59a72', '#ff9258', 2.7, 0.8, 1.14, 1], [18.7, '#1b2554', '#a8656e', '#c98a88', 0.75, 0.7, 1.34, 0.6], [19.6, '#080e26', '#1e2746', '#7f9fe0', 0.5, 0.62, 1.5, 0.1], [24, '#05091a', '#131d36', '#7f9fe0', 0.55, 0.62, 1.5, 0],
].map((k) => [k[0], C(k[1]), C(k[2]), C(k[3]), ...k.slice(4)]);

export class Core {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NoToneMapping; this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0xa9c8dd, 0.0016); this.cam = new THREE.PerspectiveCamera(60, 1, 0.12, 6000); this.hour = 16.6; this.day = 1; this.rate = 1 / 75; this.rain = 0; this.rainT = 0; this.exp = 1; this.warm = 0; this.focus = new THREE.Vector3(); this.envT = -99; this.t = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.scene.add(this.sun, this.sun.target); this.sun.castShadow = true; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.11; this.hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 0.35); this.scene.add(this.hemi);
    this.lamps = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xffb868, 0, 26, 1.7); this.scene.add(l); return l; }); this.lt = 0;
  }
  async load(prog) {
    const tick = () => new Promise((r) => setTimeout(r)); let k = 0; prog(0.02, 'Melukis batu bata, paras, dan alang-alang');
    for (const _ of makeTextures(Math.min(8, this.r.capabilities.getMaxAnisotropy()))) { prog(0.02 + ++k * 0.024, 'Melukis batu bata, paras, dan alang-alang'); await tick(); } makeSigns(); this.mats = makeMats();
    prog(0.32, 'Membentuk pantai, tebing, dan sawah berundak'); await tick(); registerPads(); for (const _ of L.buildLayout()) await tick();
    this.sky = makeSky(); this.scene.add(this.sky); this.terrain = makeTerrain(this.scene); prog(0.48, 'Mengisi Samudra Hindia'); await tick(); this.water = makeWater(this.scene); await tick();
    prog(0.55, 'Menanam kelapa, kamboja, dan beringin'); await tick(); this.flora = new Flora(); await tick(); const g = buildWorld(this.scene, this.mats, this.flora); let s; k = 0; const NM = { jalan: 'Mengaspal jalan', pura: 'Mendirikan pura', kota: 'Membangun Kuta dan Denpasar', pantai: 'Menata pantai', desa: 'Membuka desa-desa', sawah: 'Mengairi sawah' };
    while (!(s = g.next()).done) { prog(0.58 + ++k * 0.022, NM[s.value] || 'Menata pulau'); await tick(); } Object.assign(this, s.value); this.grid = new Grid(this.cols);
    this.pm = new THREE.PMREMGenerator(this.r); this.envS = new THREE.Scene(); this.envSky = this.sky.clone(); this.envS.add(this.envSky); const gr = new THREE.Mesh(new THREE.CircleGeometry(50, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x556644 })); gr.position.y = -3; this.envG = gr; this.envS.add(gr);
    this.makeRain(); prog(0.84, 'Memanggil warga'); await tick();
  }
  quality(name) { const q = (this.q = Q[name]); this.qn = name; this.prs = 1; this.setPR(); this.sun.shadow.mapSize.set(q.shadow, q.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; const c = this.sun.shadow.camera; c.left = c.bottom = -q.sr; c.right = c.top = q.sr; c.near = 1; c.far = 420; c.updateProjectionMatrix(); if (this.grass) { this.scene.remove(this.grass.g, this.grass.r); } this.grass = new Grass(this.scene, q.grass); this.post ||= new Post(this.r, this.scene, this.cam); this.post.build(q); this.envT = -99; }
  setPR() { this.r.setPixelRatio(Math.min(this.q.pr, Math.max(1, devicePixelRatio) * (this.q.pr < 1 ? this.q.pr : 1)) * this.prs); this.r.setSize(innerWidth, innerHeight); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); this.post?.c && this.post.size(innerWidth, innerHeight); }
  makeRain() { const n = 5200, p = new Float32Array(n * 6), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 40, y = Math.random() * 22, z = Math.random() * 40; p.set([x, y, z, x, y, z], i * 6); a[i * 2] = 0; a[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(a, 1)); this.rainM = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime, uC: { value: new THREE.Vector3() }, uA: { value: 0 } }, vertexShader: 'attribute float e;uniform float uTime;uniform vec3 uC;varying float vA;void main(){vec3 p=position;p.y-=uTime*17.;p.x+=uTime*1.6;p=mod(p-uC,vec3(40.,22.,40.))+uC-vec3(20.,9.,20.);p+=e*vec3(.05,-.62,0.);vA=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float uA;varying float vA;void main(){gl_FragColor=vec4(.75,.82,.9,uA*(.1+vA*.22));}' })); this.rainM.frustumCulled = false; this.rainM.visible = false; this.scene.add(this.rainM); }
  time(dt) {
    this.t += dt; uTime.value = this.t; this.hour += dt * this.rate; if (this.hour >= 24) { this.hour -= 24; this.day++; } const h = this.hour; let i = 0; while (KEYS[i + 1][0] < h) i++; const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0]);
    this.rain = damp(this.rain, this.rainT, 0.25, dt); const rn = this.rain; uWet.value = damp(uWet.value, rn, rn > uWet.value ? 0.15 : 0.03, dt); uCloud.value = lerp(0.33, 0.86, rn); uWind.value = 1 + rn * 1.4;
    uZen.value.copy(a[1]).lerp(b[1], t); uHor.value.copy(a[2]).lerp(b[2], t); const gy = C('#7e8c97').multiplyScalar(lerp(0.12, 0.72, smooth(5.5, 8, h) * smooth(19, 17, h))); uZen.value.lerp(gy, rn * 0.8); uHor.value.lerp(gy, rn * 0.8);
    const dayA = ((h - 6) / 12.35) * Math.PI, nt = h < 5.75 || h > 18.6; const el = nt ? 0.75 : Math.sin(dayA), az = nt ? -0.4 : Math.cos(dayA); uSun.value.set(nt ? 0.45 : az * 0.95, Math.max(el, nt ? 0.7 : 0.035), nt ? 0.4 : 0.32 + el * 0.22).normalize(); uSunCol.value.copy(a[3]).lerp(b[3], t).multiplyScalar(nt ? 0.4 : 1);
    const pw = lerp(a[4], b[4], t) * (1 - rn * 0.82); this.sun.color.copy(a[3]).lerp(b[3], t); const seam = Math.min(smooth(0, 0.35, Math.abs(h - 5.75)), smooth(0, 0.35, Math.abs(h - 18.6))); this.sun.intensity = pw * (0.12 + 0.88 * seam); uNight.value = Math.max(smooth(18.15, 19.1, h), smooth(6.2, 5.3, h)); this.exp = lerp(a[6], b[6], t) * 1.34; this.warm = lerp(a[7], b[7], t) * (1 - rn); this.amb = lerp(a[5], b[5], t);
    this.scene.fog.color.copy(uHor.value).lerp(uZen.value, 0.22).multiplyScalar(0.92); this.scene.fog.density = lerp(0.00092, 0.0042, rn) * lerp(1.25, 1, smooth(6, 9, h)); this.hemi.color.copy(uHor.value).lerp(uZen.value, 0.5); this.hemi.groundColor.copy(uSunCol.value).multiplyScalar(0.4); this.hemi.intensity = 0.95 * this.amb; this.scene.environmentIntensity = this.amb * 0.95; this.mats.sign.emissiveIntensity = uNight.value * 0.75;
    this.envT -= dt; if (this.envT < 0) { this.envT = 5; this.envG.material.color.copy(uSunCol.value).multiplyScalar(0.1 * (1 - uNight.value * 0.9)).add(C('#1a2412').multiplyScalar(0.6)); const o = this.env; this.env = this.pm.fromScene(this.envS, 0, 0.1, 100); this.scene.environment = this.env.texture; o?.dispose(); }
  }
  /** kumpulan objek, bayangan, lampu dekat pemain */
  cull(p, dt, force) {
    const q = this.q; this.terrain.update(p.x, p.z, q.near, force); this.water.update(p.x, p.z); this.flora.update(this.cam.position.x, this.cam.position.z, q.far, q.small); for (const c of this.chunks) { const d = Math.max(Math.abs(this.cam.position.x - c.x), Math.abs(this.cam.position.z - c.z)) - 80; c.far.visible = d < q.far; }
    this.grass.update(p.x, p.z, (x, z) => this.grid.blocked(x, z) || Math.hypot(x - P.kecak.x, z - P.kecak.z) < 11); const S = q.sr, tx = (2 * S) / q.shadow; const f = this.focus.set(this.cam.position.x, p.y, this.cam.position.z); const d = new THREE.Vector3(); this.cam.getWorldDirection(d); d.y = 0; d.normalize(); f.addScaledVector(d, S * 0.62); this.sun.position.copy(f).addScaledVector(uSun.value, 200); this.sun.target.position.copy(f); this.sun.updateMatrixWorld(); this.sun.target.updateMatrixWorld(); const m = new THREE.Matrix4().lookAt(this.sun.position, f, this.sun.up), im = m.clone().invert(), v = f.clone().applyMatrix4(im); v.x = Math.round(v.x / tx) * tx; v.y = Math.round(v.y / tx) * tx; v.applyMatrix4(m); this.sun.target.position.copy(v); this.sun.position.copy(v).addScaledVector(uSun.value, 200);
    this.lt -= dt; if (this.lt < 0) { this.lt = 0.4; const n = uNight.value; if (n > 0.02) { const s = SPOTS.lamps.map((l) => [(l[0] - p.x) ** 2 + (l[2] - p.z) ** 2, l]).sort((a, b) => a[0] - b[0]); this.lamps.forEach((l, i) => { const k = s[i][1]; l.position.set(k[0], k[1] - 0.3, k[2]); l.color.set(k[3] ? 0xff9a48 : 0xffbe78); l.intensity = n * (k[3] ? 130 : 85); }); } else for (const l of this.lamps) l.intensity = 0; }
    this.sky.position.copy(this.cam.position); this.rainM.visible = this.rain > 0.03; this.rainM.material.uniforms.uA.value = this.rain; this.rainM.material.uniforms.uC.value.copy(this.cam.position);
  }
  render(dt, o = {}) { this.r.info.reset(); this.post.render({ sun: uSun.value, sunCol: uSunCol.value, ray: (1 - uNight.value) * (1 - this.rain) * lerp(0.5, 0.16, smooth(0.1, 0.6, uSun.value.y)), exp: this.exp, warm: this.warm, blur: o.blur || 0, hit: o.hit || 0, under: o.under }, dt); }
}
