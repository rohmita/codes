// Gua Gema (misi 4): labirin gelap yang hanya "terlihat" lewat denyut suara.
import * as THREE from 'three';
import { W, gua, letup } from './dunia.js';
import { pem, kam, pindahKe } from './pemain.js';
import { bentukKelelawar } from './fauna.js';
import { env } from './langit.js';
import { efek } from './bunyi.js';
import { noise, dist2, clamp, TAU, bus } from './util.js';

const PETA = [
  '#################',
  '#S..#.....#....a#',
  '#.#.#.###.#.###.#',
  '#.#...#...#.#...#',
  '#.#####.#.#.#.###',
  '#.....#.#...#...#',
  '###.#.#.#####.#.#',
  '#...#.........#.#',
  '#.#####.#######.#',
  '#.....#...#.....#',
  '#.###.###.#.###.#',
  '#b..#.....#...#c#',
  '#################',
];
export const SEL = 3.6, X0 = 2000, Z0 = 0, TINGGI = 5;
const nx = PETA[0].length, nz = PETA.length;
const sel = (x, z) => [Math.floor((x - X0) / SEL), Math.floor((z - Z0) / SEL)];
const batu = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz || PETA[j][i] === '#';
export const pusat = (i, j) => [X0 + (i + 0.5) * SEL, Z0 + (j + 0.5) * SEL];
const cari = c => { for (let j = 0; j < nz; j++) { const i = PETA[j].indexOf(c); if (i >= 0) return pusat(i, j); } };
export const PETA_GUA = PETA;
export const keluarDi = cari('S');
let g, mU, lantaiY;
export const bayi = [];
const dn = (x, y, z, k) => noise(x * 0.55 + k * 31, z * 0.55 + y * 0.7) * 0.5 + noise(x * 1.5 + y, z * 1.5 + k * 7) * 0.16;

export function buatGua() {
  if (g) return; g = new THREE.Group(); g.visible = false;
  lantaiY = (x, z) => noise(x * 0.5 + 62, z * 0.5) * 0.18;
  const pos = [], idx = [];
  const bidang = (o, u, v, n) => { const b = pos.length / 3, N = n; for (let a = 0; a <= N; a++) for (let c = 0; c <= N; c++) { let x = o[0] + u[0] * a / N + v[0] * c / N, y = o[1] + u[1] * a / N + v[1] * c / N, z = o[2] + u[2] * a / N + v[2] * c / N; const kk = y < 0.01 ? 0 : 1; const X = x, Z = z, Y = y; if (kk) { x += dn(X, Y, Z, 1); z += dn(X, Y, Z, 2); } y = y < 0.01 ? lantaiY(X, Z) : y + dn(X, Y, Z, 3) * (Y > TINGGI - 0.01 ? 1.6 : 0.5); pos.push(x, y, z); } for (let a = 0; a < N; a++) for (let c = 0; c < N; c++) { const q = b + a * (N + 1) + c; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (batu(i, j)) continue; const x = X0 + i * SEL, z = Z0 + j * SEL, H = TINGGI, s = SEL;
    bidang([x, 0, z], [0, 0, s], [s, 0, 0], 4); bidang([x, H, z], [s, 0, 0], [0, 0, s], 5);
    if (batu(i, j - 1)) bidang([x, 0, z], [s, 0, 0], [0, H, 0], 6); if (batu(i, j + 1)) bidang([x + s, 0, z + s], [-s, 0, 0], [0, H, 0], 6);
    if (batu(i - 1, j)) bidang([x, 0, z + s], [0, 0, -s], [0, H, 0], 6); if (batu(i + 1, j)) bidang([x + s, 0, z], [0, 0, s], [0, H, 0], 6);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  mU = { uP: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 99)) }, uKita: { value: new THREE.Vector3() }, uTerang: { value: 1 }, uPintu: { value: new THREE.Vector3(keluarDi[0], 1, keluarDi[1]) }, uT: { value: 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: mU, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec4 uP[4]; uniform vec3 uKita,uPintu; uniform float uTerang,uT;
    float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 n=normalize(cross(dFdx(p),dFdy(p))); vec3 v=normalize(cameraPosition-p); if(dot(n,v)<0.) n=-n; float t=ns(p.xz*2.+p.y)*.5+ns(p.xy*5.+p.z)*.5; float tepi=pow(1.-abs(dot(n,v)),1.5);
     vec3 c=vec3(0.); for(int i=0;i<4;i++){ float d=distance(p,uP[i].xyz), r=uP[i].w*15.; if(r>d){ float a=exp(-(r-d)*.2)*exp(-d*.035); float gar=smoothstep(.6,.0,abs(fract(d*.5)-.5))*.35; c+=mix(vec3(.12,.75,.95),vec3(.72,.5,1.),clamp(d/26.,0.,1.))*a*(.22+tepi*1.1+t*.35+gar); c+=vec3(1.)*smoothstep(.5,0.,abs(r-d))*exp(-d*.05)*.8; } }
     float k=distance(p,uKita); c+=vec3(.42,.36,.5)*(.35+.65*max(dot(n,normalize(uKita-p)),0.))*(.6+t*.5)*exp(-k*k*.09)*.38*uTerang;
     c+=vec3(1.,.82,.5)*exp(-distance(p,uPintu)*.42)*(.5+t*.4); gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }` });
  const e = new THREE.Mesh(geo, m); e.frustumCulled = false; g.add(e);
  for (const c of 'abc') { const [x, z] = cari(c), k = bentukKelelawar('#a2728a'); k.g.scale.setScalar(1.3); k.g.position.set(x, 1.5, z); g.add(k.g); const s = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffb8f0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); k.g.add(s); bayi.push({ c, x, z, k, s, ikut: false, nyala: 0, bunyi: 0 }); }
  W.scene.add(g);
}
const y = (x, z) => lantaiY(x, z);
const padat = (x, z) => { const [i, j] = sel(x, z); return batu(i, j); };
function tolak(p, r) { const R = r + 0.35; for (let q = 0; q < 2; q++) { const [i, j] = sel(p.x, p.z); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!batu(i + a, j + b)) continue; const x0 = X0 + (i + a) * SEL, z0 = Z0 + (j + b) * SEL, cx = clamp(p.x, x0, x0 + SEL), cz = clamp(p.z, z0, z0 + SEL); const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < R && d > 1e-5) { p.x += dx / d * (R - d); p.z += dz / d * (R - d); } else if (d <= 1e-5) { const [ex, ez] = pusat(i, j); p.x += (ex - p.x) * 0.2 + 0.01; p.z += (ez - p.z) * 0.2; } } } }
let sem = [], asal = null;
export function masukGua(sudah = []) {
  buatGua(); asal = { x: pem.x, z: pem.z }; Object.assign(gua, { aktif: true, y, padat, tolak }); env.gua = true; pem.tSkala = 1;
  sem = W.scene.children.filter(c => c.visible && c !== g && c !== pem.orang.g && c !== W.zetta.g && !c.isLight && !c.userData.tetap); sem.forEach(c => (c.visible = false)); g.visible = true;
  bayi.forEach(b => { b.ikut = sudah.includes(b.c); b.k.g.position.set(b.x, 1.5, b.z); }); pindahKe(keluarDi[0], keluarDi[1] + SEL, 0.1, 0); kam.pitch = 0.3; mU.uP.value.forEach(v => (v.w = 99));
}
export function keluarGua() { if (!gua.aktif) return; gua.aktif = false; env.gua = false; g.visible = false; sem.forEach(c => (c.visible = true)); const q = W.bangunan.gua; pindahKe(q.x + Math.sin(q.yaw) * 6, q.z + Math.cos(q.yaw) * 6, null, q.yaw); void asal; }
let ip = 0, jedaP = 0;
/** Kirim denyut. Kembali {jarak, waktu} gema dari dinding di depan. */
export function denyut() {
  if (!gua.aktif || jedaP > 0) return null; jedaP = 0.8; const v = mU.uP.value[ip++ % 4]; v.set(pem.x, pem.y + 1.3, pem.z, 0); efek('ping');
  const s = Math.sin(pem.yaw), c = Math.cos(pem.yaw); let d = 0; while (d < 60 && !padat(pem.x + s * d, pem.z + c * d)) d += 0.1;
  for (const b of bayi) if (!b.ikut) { const q = dist2(b.x, b.z, pem.x, pem.z); if (q < 17) { b.jawab = 0.25 + q / 15; } } return { jarak: d, waktu: 2 * d / 340 };
}
export function updateGua(dt, t) {
  if (!gua.aktif) return; if (jedaP > 0) jedaP -= dt; for (const v of mU.uP.value) if (v.w < 90) v.w += dt; mU.uKita.value.set(pem.x, pem.y + 1.2, pem.z); mU.uTerang.value = W.senter ? 2.2 : 1; mU.uT.value = t;
  bayi.forEach((b, i) => {
    const p = b.k.g.position; b.k.sy.forEach((s, q) => (s.rotation.z = Math.sin(t * 17 + q * Math.PI + i) * 0.7)); if (b.jawab > 0) { b.jawab -= dt; if (b.jawab <= 0) { b.nyala = 3; efek('bicara'); bus.emit('jawabBayi', b); } }
    b.nyala = Math.max(0, b.nyala - dt); b.s.material.opacity = Math.min(0.55, b.nyala * 0.5) + (b.ikut ? 0.12 : 0.05);
    if (b.ikut) { const a = t * 1.2 + i * TAU / 3; p.x += (pem.x + Math.cos(a) * 1.1 - p.x) * dt * 4; p.z += (pem.z + Math.sin(a) * 1.1 - p.z) * dt * 4; p.y += (pem.y + 2 + Math.sin(t * 3 + i) * 0.15 - p.y) * dt * 4; b.k.g.rotation.y = -a; }
    else { p.set(b.x, 1.5 + Math.sin(t * 1.6 + i) * 0.12, b.z); if (dist2(b.x, b.z, pem.x, pem.z) < 1.9) { b.ikut = true; efek('benih'); letup(b.x, 1.6, b.z, '#ffb8f0', 30, 3); bus.emit('bayi', b, bayi.filter(q => q.ikut).length); } }
  });
}
