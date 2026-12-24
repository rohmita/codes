import * as THREE from 'three';
import { JENIS_BLOK } from './peta.js';
import { Geo, mat, fasad, papan, rng, mtx, Q, clamp, lerp, kanvas, tekstur } from './gfx.js';

export const P = 64, NODE = 7, TEPI = 192, RW = 7; // jarak antarjalan, banyak simpul, tepi, setengah lebar jalan
export const nodeX = i => -TEPI + i * P;
export const sdfPulau = (x, z) => { const qx = Math.abs(x) - 175, qz = Math.abs(z - 10) - 182; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 40; };
export const MERCU = { x: 292, z: 64, r: 30 };
const sdfMercu = (x, z) => Math.hypot(x - MERCU.x, z - MERCU.z) - MERCU.r;
const JB = { x0: 206, x1: 272, z: 64, w: 5 };
const muka = s => s < -9 ? 0 : -2.6 * (t => t * t * (3 - 2 * t))(clamp((s + 9) / 26, 0, 1));

// Penempatan sinyal lalu lintas; semua mobil memakai fungsi yang sama.
export const lampu = { aktif: false, t: 0 };
export function sinyal(i, j, sumbu) { // sumbu 'x' (timur-barat) atau 'z'
  if (!lampu.aktif) return 'k';
  const f = (lampu.t + ((i * 3 + j * 5) % 4) * 4.5) % 18, a = sumbu === 'x' ? f : (f + 9) % 18; return a < 7 ? 'h' : a < 8.8 ? 'k' : 'm';
}

export class Kota {
  constructor(scene) {
    this.scene = scene; this.solid = []; this.sel = new Map(); this.papan = []; this.listrik = 0; this.jembatan = false; this.lampuPos = [];
    this.R = rng(20261224); this.pohon = []; this.palem = []; this.lampuJalan = []; this.fas = [fasad(0), fasad(1), fasad(2)];
    this.bahan = mat({ roughness: .82 }); this.pancar = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.potong = {}; this.nyala = new Geo();
    this.tanah(); this.jalan(); this.blok(); this.mercusuar(); this.jembatanBangun(); this.props(); this.sinyalBangun(); this.selesai();
  }
  g(x, z, s = 'p') { const k = `${Math.floor((x + 200) / 134)}_${Math.floor((z + 200) / 134)}_${s}`; return this.potong[k] ||= new Geo(); }
  tabrak(x, z, w, d, h = 8) { this.solid.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h }); }
  // ---- permukaan ----
  tinggi(x, z) {
    if (Math.abs(z - JB.z) < JB.w && x > JB.x0 && x < JB.x1) { const a = clamp((x - JB.x0) / 10, 0, 1), b = clamp((JB.x1 - x) / 8, 0, 1); return .9 * Math.min(a, b) + .02; }
    if (Math.abs(x - 60) < 2.6 && z > 213) return .04;
    if (Math.abs(x) < 199 && Math.abs(z) < 199) { const bx = ((x + TEPI) % P + P) % P, bz = ((z + TEPI) % P + P) % P; return bx > RW && bx < P - RW && bz > RW && bz < P - RW && Math.abs(x) < 192 && Math.abs(z) < 192 ? .15 : .02; }
    return x > 240 ? muka(sdfMercu(x, z)) : muka(sdfPulau(x, z)) - .02;
  }
  bolehPijak(x, z) {
    if (Math.abs(z - JB.z) < JB.w - .6 && x > JB.x0 - 4 && x < JB.x1 + 4) return this.jembatan || x < 226 || x > 252;
    if (Math.abs(x - 60) < 2.3 && z > 213) return z < 239;
    return Math.min(sdfPulau(x, z), sdfMercu(x, z)) < 3;
  }
  tanah() {
    const g = new THREE.PlaneGeometry(540, 520, 180, 174).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color('#f0d9a8'), b = new THREE.Color('#7fae4f'), w = new THREE.Color('#b99a68'), k = new THREE.Color(), R = this.R;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 60, z = p.getZ(i) + 10, s1 = sdfPulau(x, z), s2 = sdfMercu(x, z), s = Math.min(s1, s2); p.setX(i, x); p.setZ(i, z);
      p.setY(i, Math.max(muka(s) - .05, -2.6)); const pasir = z > 196 ? 1 : clamp((s + 13) / 6, 0, 1); k.copy(b).lerp(a, pasir).lerp(w, clamp((s - 1) / 4, 0, 1)).multiplyScalar(.93 + R() * .1); c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat({ roughness: 1 })); m.receiveShadow = true; this.scene.add(m);
  }
  jalan() {
    const as = kanvas(256, 256, g => { g.fillStyle = '#6c6d84'; g.fillRect(0, 0, 256, 256); const R = rng(3); for (let i = 0; i < 5000; i++) { const v = 88 + R() * 48; g.fillStyle = `rgba(${v},${v},${v + 9},.5)`; g.fillRect(R() * 256, R() * 256, 2, 2); } });
    const t = tekstur(as, true); t.repeat.set(66, 66); const m = this.aspal = new THREE.Mesh(new THREE.PlaneGeometry(398, 398).rotateX(-Math.PI / 2), mat({ map: t, vertexColors: false, roughness: .9 })); m.position.y = .015; m.receiveShadow = true; this.scene.add(m);
    const g = new Geo(), W = '#f3efe6', K = '#ffd23f';
    for (let i = 0; i < NODE; i++) for (let j = 0; j < NODE; j++) {
      const x = nodeX(i), z = nodeX(j);
      if (i < NODE - 1) { for (let k = 14; k < P - 13; k += 6) g.quad(x + k + 1.5, .04, z, 3, .22, K); this.zebra(g, x + 9.3, z, 0, W); this.zebra(g, x + P - 9.3, z, 0, W); g.quad(x + 11.6, .04, z + 3.4, .45, 6.4, W); g.quad(x + P - 11.6, .04, z - 3.4, .45, 6.4, W); }
      if (j < NODE - 1) { for (let k = 14; k < P - 13; k += 6) g.quad(x, .04, z + k + 1.5, .22, 3, K); this.zebra(g, x, z + 9.3, 1, W); this.zebra(g, x, z + P - 9.3, 1, W); g.quad(x - 3.4, .04, z + 11.6, 6.4, .45, W); g.quad(x + 3.4, .04, z + P - 11.6, 6.4, .45, W); }
    }
    const mk = new THREE.Mesh(g.build(), mat({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: .7 })); mk.receiveShadow = true; this.scene.add(mk);
  }
  zebra(g, x, z, s, W) { for (let k = -5.6; k <= 5.7; k += 1.6) s ? g.quad(x + k, .04, z, .8, 2.8, W) : g.quad(x, .04, z + k, 2.8, .8, W); }
  // ---- blok kota ----
  blok() {
    const R = this.R, T = JENIS_BLOK;
    const hijau = { taman: 1, kebun: 1, kebun2: 1, sains: 1, energi: 1, turbin: 1, plaza: 0 };
    this.jenis = T;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      const x = nodeX(c) + P / 2, z = nodeX(r) + P / 2, j = T[r][c], g = this.g(x, z);
      g.box(x, 0, z, 50, .15, 50, '#c9c2bd'); g.box(x, .02, z, 43, .145, 43, hijau[j] ? '#86b557' : j === 'gudang' || j === 'pelabuhan' || j === 'parkir' ? '#7d7a85' : '#e3d9cf');
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.lampuJalan.push([x + a * 24.2, z + b * 12, a > 0 ? 0 : Math.PI]);
      for (let k = -1; k <= 1; k += 2) for (const u of [-16, 0, 16]) { const dep = (j === 'balai' || j === 'sekolah' || j === 'rs' || j === 'perpus' || j === 'pasar') && u === 0; if (!dep && R() < .8) (r >= 4 || R() < .25 ? this.palem : this.pohon).push([x + u + R() * 2 - 1, z + k * 22.4, .8 + R() * .45, R() * 6]); }
      this['b_' + j]?.(x, z, g, R);
    }
    // Pantai: palem, payung, dermaga
    for (let x = -180; x < 190; x += 15) this.palem.push([x + R() * 6, 203 + R() * 5, .9 + R() * .5, R() * 6]);
    const g = this.g(0, 190); for (let i = 0; i < 16; i++) { const x = -165 + i * 21 + R() * 8, z = 213 + R() * 5, c = ['#ff4f8b', '#ffd23f', '#12b5a6', '#ff9a3c'][i % 4]; if (Math.abs(x - 60) < 9 || Math.abs(x - 96) < 7) continue; const y = this.tinggi(x, z); g.cyl(x, y, z, .05, .05, 2.4, '#fff', 6); g.add(new THREE.ConeGeometry(1.7, .7, 10), mtx(x, y + 2.5, z), c); g.box(x + 1.4, y + .2, z, .8, .12, 2, '#fff'); g.box(x + 1.4, y + .3, z - .8, .8, .5, .12, c); }
    for (let k = 0; k < 13; k++) { g.box(60, -.12, 214 + k * 2, 5, .16, 1.85, k % 2 ? '#a9794e' : '#b98858'); for (const s of [-2.3, 2.3]) if (k % 3 === 0) g.cyl(60 + s, -3, 214 + k * 2, .16, .16, 3.9, '#7b5433', 7); }
    this.tanda('PANTAI\nCAKRAWALA', 60, 3.4, 200.6, 9, 2.8, Math.PI, '#ff4f8b', 1);
    // Papan iklan pendidikan
    [['SUDAH BERTANYA\n"MENGAPA" HARI INI?', -64 - 10.2, -64 - 14, '#5f3dc4', 1], ['0,5 = 1/2 = 50%', 64 + 10.2, 64 + 15, '#0b7a75', 0], ['POHON = KIPAS ANGIN\nPALING HEMAT', -128 + 10.2, 128 - 15, '#2f7d32', 0], ['2 × CEPAT =\n4 × JARAK REM', 128 - 10.2, -64 + 15, '#c2255c', 1]].forEach(([t, x, z, c, b]) => { this.tanda(t, x, 6.2, z, 8, 3.4, b ? Math.PI / 2 : -Math.PI / 2, c, 1); });
  }
  tanda(t, x, y, z, w, h, ry, bg = '#1d1238', tiang = 0, fg = '#fff') {
    for (const b of tiang ? [0, 1] : [0]) { const m = papan(t, w, h, { bg, fg }); m.position.set(x + Math.sin(ry) * (b ? -.13 : .13), y, z + Math.cos(ry) * (b ? -.13 : .13)); m.rotation.y = ry + b * Math.PI; this.scene.add(m); this.papan.push(m); }
    if (tiang) { const g = this.g(x, z); g.box(x, y - h / 2, z, w + .2, h, .16, '#2b2340', ry); const s = w * .36; for (const k of [-s, s]) g.cyl(x + Math.cos(ry) * k, 0, z - Math.sin(ry) * k, .13, .13, y - h / 2, '#4b4460', 8); }
  }
  gedung(x, z, w, d, h, s, warna, { atap = '#5b5566', solid = 1, y = .15, cap = 1 } = {}) {
    h = Math.round(h / 3.4) * 3.4; this.g(x, z, 'f' + s).wall(x, y, z, w, h, d, warna); const g = this.g(x, z); g.box(x, y + h - .02, z, w + (cap ? .5 : 0), cap ? .5 : .1, d + (cap ? .5 : 0), atap);
    if (h > 12) { g.box(x - w * .2, y + h + .4, z + d * .1, w * .25, 1.6, d * .25, '#a7a2ad'); g.cyl(x + w * .2, y + h + .4, z - d * .15, 1, 1, 1.8, '#8d8896', 10); }
    if (solid) this.tabrak(x, z, w, d, y + h); return y + h;
  }
  b_menara(x, z, g, R) {
    const W = ['#cfe6ff', '#ffd9c9', '#d9d2ff', '#c9f2ec']; const n = R() < .5;
    const tg = 46 + R() * 34; let h = this.gedung(x - (n ? 7 : 6), z, 20, 24, tg, 0, W[R() * 4 | 0]); const y = h; h = this.gedung(x - (n ? 7 : 6), z, 14, 17, 10, 0, W[R() * 4 | 0], { solid: 0, y }); g.cyl(x - 7, h, z, .3, .06, 12, '#e8e4ee', 6); this.nyala.sph(x - 7, h + 12.2, z, .35, '#ff3b5c');
    h = this.gedung(x + 13, z - 7, 13, 24, 22 + R() * 16, R() < .5 ? 0 : 1, W[R() * 4 | 0]); this.gedung(x + 13, z + 13, 12, 11, 8, 2, '#ffb38a'); this.pitaNeon(x - 7, z, 20.3, 24.3, y - 1, ['#ff4f8b', '#19e0cf', '#ffd23f'][R() * 3 | 0]);
  }
  pitaNeon(x, z, w, d, y, c) { const n = this.nyala; n.box(x, y, z + d / 2, w, .28, .1, c); n.box(x, y, z - d / 2, w, .28, .1, c); n.box(x + w / 2, y, z, .1, .28, d, c); n.box(x - w / 2, y, z, .1, .28, d, c); }
  b_kantor(x, z, g, R) {
    const W = ['#ffe1c4', '#f6c9c0', '#d8e8d0', '#e9d8f5', '#cfe3f2'];
    this.gedung(x - 11, z - 9, 17, 19, 16 + R() * 18, R() < .5 ? 1 : 0, W[R() * 5 | 0]); this.gedung(x + 10, z - 10, 18, 17, 12 + R() * 16, 1, W[R() * 5 | 0]); this.gedung(x + 9, z + 11, 20, 15, 10 + R() * 10, 1, W[R() * 5 | 0]);
    if (Math.abs(x + 32) > 1 || Math.abs(z + 32) > 1) this.gedung(x - 11, z + 12, 14, 12, 8 + R() * 8, 0, W[R() * 5 | 0]); else { g.box(x + 21, .15, z + 13.2, 2, 2.5, 2, '#f4f1ea'); g.box(x + 21, 2.6, z + 13.2, 2.6, .2, 2.6, '#c2255c'); this.tabrak(x + 21, z + 13.2, 2, 2, 3); }
  }
  b_hotel(x, z, g, R) {
    const w = ['#ff9fbf', '#8fe0d8'][x > 0 ? 1 : 0], h = this.gedung(x, z - 6, 36, 15, 28, 1, w); this.pitaNeon(x, z - 6, 36.2, 15.2, h - 1.2, x > 0 ? '#ff4f8b' : '#19e0cf');
    for (let k = 0; k < 3; k++) g.box(x + 18.3 - k * .02, 1, z - 6, .5, h + 3, 3, '#fff'); g.box(x, .16, z + 12, 24, .12, 10, '#f7efe4'); this.kolam(x, z + 12, 18, 6); this.tanda(x > 0 ? 'HOTEL SENJA' : 'HOTEL FAJAR', x, h - 5, z + 1.6, 16, 2.6, 0, '#1d1238', 0, '#ffd23f');
  }
  kolam(x, z, w, d) { this.nyala.box(x, .2, z, w, .1, d, '#35c9d8'); }
  b_toko(x, z, g, R) {
    const W = ['#ffcf9f', '#ff9f9f', '#a7dfc9', '#b9c7ff', '#ffe28a', '#f2b5d8'], A = ['#c2255c', '#0b7a75', '#e8590c', '#5f3dc4'];
    for (const [s, zz] of [[1, z + 13], [-1, z - 13]]) for (let k = 0; k < 4; k++) { const xx = x - 15 + k * 10, w = W[R() * 6 | 0]; this.gedung(xx, zz, 9.6, 14, 7 + (R() * 3 | 0) * 3.4, 2, w, { atap: '#7a5f66' }); g.box(xx, 2.9, zz + s * 7.6, 8.6, .18, 1.6, A[k]); g.box(xx, .2, zz + s * 7.05, 7.6, 2.5, .1, '#3d4f66'); this.nyala.box(xx, 3.3, zz + s * 7.08, 6, .5, .08, ['#ffd98a', '#ff9fc4', '#9df0e6', '#ffe9b0'][k]); }
  }
  b_rumah(x, z, g, R) {
    const W = ['#fff3dc', '#ffd8c2', '#d6efe6', '#e6defa', '#ffe59e', '#cfe6f7'], A = ['#b5533c', '#8a3f4f', '#5a6b8c', '#a8663a'];
    for (const [a, b] of [[-12.5, -12.5], [0, -12.5], [12.5, -12.5], [-12.5, 12.5], [0, 12.5], [12.5, 12.5]]) {
      const h = R() < .35 ? 6.8 : 3.4, xx = x + a, zz = z + b, s = Math.sign(b), at = A[R() * 4 | 0]; this.gedung(xx, zz, 8.6, 8.6, h, 2, W[R() * 6 | 0], { atap: at, cap: 0 });
      g.add(new THREE.ConeGeometry(7, 3, 4), mtx(xx, .15 + h + 1.5, zz, 0, Math.PI / 4), at, .25); g.box(xx + 2, .15, zz + s * 4.35, 1.3, 2.3, .1, '#7a4a2c'); g.box(xx, .15, zz + s * 7.6, 9, .8, .12, '#ffffff'); if (R() < .6) this.pohon.push([xx - 3.2, zz + s * 6.2, .5 + R() * .2, R() * 6]);
    }
    this.pohon.push([x - 6, z, .9, 1], [x + 7, z + 1, 1, 2]);
  }
  b_gudang(x, z, g, R) {
    for (const s of [-1, 1]) { const c = ['#7fa3b8', '#c98f6b', '#a7b08a'][R() * 3 | 0]; g.box(x, .15, z + s * 11, 36, 8, 16, c, 0, .2); g.add(new THREE.CylinderGeometry(8.2, 8.2, 36.4, 20, 1, false, 0, Math.PI), mtx(x, 8.1, z + s * 11, 0, 0, Math.PI / 2, 1, 1, 1).multiply(new THREE.Matrix4().makeScale(.35, 1, 1)), '#d8d4da'); for (let k = -1; k < 2; k++) g.box(x + k * 11, .15, z + s * 19.05, 5, 5, .15, '#4a5163'); this.tabrak(x, z + s * 11, 36, 16, 11); }
    g.cyl(x - 15, .15, z, 1.3, 1, 20, '#e8e4ea', 12); g.cyl(x - 15, 15, z, 1.12, 1.08, 2, '#ff4f5e', 12); this.tabrak(x - 15, z, 2.6, 2.6, 20);
  }
  b_pelabuhan(x, z, g, R) {
    const C = ['#ff4f5e', '#2f6fed', '#ffd23f', '#12b5a6', '#ff9a3c']; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const n = 1 + (R() * 3 | 0), xx = x - 12 + a * 12, zz = z - 12 + b * 11; for (let k = 0; k < n; k++) { g.box(xx, .15 + k * 2.7, zz, 9, 2.6, 3.6, C[R() * 5 | 0], 0, .15); for (let q = -4; q <= 4; q += 1) g.box(xx + q, .3 + k * 2.7, zz + 1.82, .16, 2.3, .06, '#3a3344'); } this.tabrak(xx, zz, 9, 3.6, n * 2.7); }
    for (const s of [-1, 1]) for (const q of [-5, 5]) g.box(x + s * 20, .15, z + q, .9, 18, .9, '#ff9a3c'); g.box(x, 17.5, z, 46, 1.4, 1.4, '#ff9a3c'); g.box(x - 4, 14, z, 2.6, 2, 2.6, '#1d1238');
  }
  b_bengkel(x, z, g) {
    g.box(x, .15, z - 11, 34, 8, 18, '#2f6fed', 0, .25); g.box(x, 8, z - 11, 35, .7, 19, '#1b3e8a'); for (const k of [-10, 0, 10]) { g.box(x + k, .15, z - 1.95, 7.4, 5.6, .12, '#26314a'); this.nyala.box(x + k, 5.9, z - 1.9, 7.4, .16, .1, '#19e0cf'); } this.tabrak(x, z - 11, 34, 18, 9); this.tanda('BENGKEL ROBOT', x, 7.2, z - 1.75, 15, 1.7, 0, '#1d1238', 0, '#ffd23f');
    // robot raksasa
    const X = x + 14, Z = z + 10; g.box(X, .15, Z, 5, 1, 5, '#8d8896'); g.box(X - .8, 1.1, Z, .8, 2.4, .9, '#5b6478'); g.box(X + .8, 1.1, Z, .8, 2.4, .9, '#5b6478'); g.box(X, 3.5, Z, 3, 2.8, 1.9, '#ff9a3c'); g.box(X, 6.6, Z, 2, 1.6, 1.6, '#f4f1ea'); this.nyala.box(X, 7.2, Z + .82, 1.5, .5, .06, '#19e0cf'); for (const s of [-1, 1]) g.box(X + s * 2, 3.6, Z, .7, 2.6, .8, '#5b6478'); this.tabrak(X, Z, 5, 5, 8);
    for (let k = 0; k < 3; k++) { g.cyl(x - 16 + k * 2.2, .15, z + 12, .9, .9, .5, '#2a2833', 14); g.cyl(x - 16 + k * 2.2, .65, z + 12, .9, .9, .5, '#35323f', 14); }
  }
  b_energi(x, z, g) {
    for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const xx = x - 16 + a * 9, zz = z - 15 + b * 8; g.add(new THREE.BoxGeometry(7, .16, 4), mtx(xx, 1.9, zz, .38), '#1f3f8f'); for (let k = -2; k <= 2; k++) g.add(new THREE.BoxGeometry(.06, .02, 3.9), mtx(xx + k * 1.35, 2, zz, .38), '#a9c4ff'); g.cyl(xx, .15, zz, .12, .12, 1.7, '#d8d4da', 6); this.tabrak(xx, zz, 6.6, 2.6, 2.4); }
    g.box(x + 17, .15, z + 12, 8, 4.5, 8, '#f4f1ea', 0, .15); g.box(x + 17, 4.6, z + 12, 8.6, .4, 8.6, '#ff9a3c'); this.tabrak(x + 17, z + 12, 8, 8, 5); this.tanda('LADANG ENERGI', x - 4, 3.6, z + 21, 9, 1.8, 0, '#e8590c', 1); (this.turbinPos ||= []).push([x + 17, z - 14, 24]);
  }
  b_turbin(x, z, g) { (this.turbinPos ||= []).push([x - 13, z - 12, 27], [x + 3, z + 4, 31], [x + 16, z - 13, 25]); for (const [a, b] of [[-14, 10], [14, 12], [-3, -15]]) this.pohon.push([x + a, z + b, 1, a]); }
  b_sekolah(x, z, g) {
    this.gedung(x, z - 12, 36, 12, 7, 2, '#fff1cf', { atap: '#c2255c' }); g.box(x, .15, z - 5.6, 8, 5, 1.6, '#ff9a3c'); g.add(new THREE.ConeGeometry(6, 2.6, 4), mtx(x, 6.4, z - 5.8, 0, Math.PI / 4, 0, 1, 1, .4), '#c2255c'); g.box(x, .15, z - 4.75, 3, 3, .1, '#5a3a22'); this.tanda('SEKOLAH CAKRAWALA', x, 4.2, z - 4.66, 7.4, 1, 0, '#1d1238');
    g.box(x - 9, .165, z + 9, 18, .03, 14, '#d9774f'); g.quad(x - 9, .21, z + 9, .2, 14, '#fff'); g.cyl(x + 12, .15, z + 6, .08, .08, 9, '#e8e4ea', 8); g.box(x + 13.2, 8.2, z + 6, 2.2, .7, .05, '#e03131'); g.box(x + 13.2, 7.5, z + 6, 2.2, .7, .05, '#ffffff'); this.pohon.push([x + 17, z + 15, 1.1, 0], [x + 7, z + 16, .9, 0]);
  }
  b_rs(x, z, g) { this.gedung(x, z - 10, 34, 16, 20, 1, '#eef7ff'); g.box(x, .15, z - .8, 12, 3.6, 3, '#4dabf7'); this.nyala.box(x, 14, z - 1.9, 1.4, 4.4, .1, '#ff3b5c'); this.nyala.box(x, 15.5, z - 1.9, 4.4, 1.4, .1, '#ff3b5c'); this.tabrak(x, z - .8, 12, 3, 4); this.tanda('RUMAH SAKIT', x, 2.9, z + .85, 10, 1.4, 0, '#1864ab'); g.box(x + 13, .17, z + 13, 8, .03, 8, '#4a4a58'); }
  b_balai(x, z, g) {
    g.box(x, .15, z + 13, 36, 1.2, 16, '#efe6dc'); g.box(x, 1.35, z + 14, 32, 8, 12, '#fff6ea', 0, .1); for (let k = -5; k <= 5; k++) if (k) g.cyl(x + k * 2.9, 1.35, z + 6.6, .42, .36, 7.6, '#ffffff', 12); g.box(x, 8.9, z + 12, 35, 1.1, 17, '#e8d3bd'); g.add(new THREE.CylinderGeometry(5, 5.4, 3, 24), mtx(x, 11.4, z + 14), '#fff6ea'); g.add(new THREE.SphereGeometry(5, 24, 12, 0, 7, 0, Math.PI / 2), mtx(x, 12.9, z + 14), '#ff7a5c'); g.cyl(x, 17.8, z + 14, .1, .05, 3.5, '#ffd23f', 6); this.tabrak(x, z + 14, 36, 14.5, 14);
    this.tanda('BALAI KOTA CAKRAWALA', x, 9.45, z + 3.6, 17, 1, Math.PI, '#c2255c'); g.box(x, .15, z + 4.6, 20, .6, 1.2, '#efe6dc');
    // air mancur
    const X = x, Z = z - 14; g.cyl(X, .15, Z, 5, 5, .7, '#d8cdc4', 26); this.nyala.cyl(X, .8, Z, 4.5, 4.5, .1, '#35c9d8', 26); g.cyl(X, .15, Z, .8, .5, 2.6, '#d8cdc4', 14); this.tabrak(X, Z, 8.6, 8.6, 1); this.mancurPos = [X, 2.8, Z];
    for (const s of [-1, 1]) { g.box(x + s * 13, .15, z - 13, 7, .7, 7, '#d8cdc4'); for (let i = 0; i < 16; i++) g.sph(x + s * 13 + (i % 4) * 1.6 - 2.4, 1.05, z - 15.4 + (i >> 2) * 1.6, .55, ['#ff4f8b', '#ffd23f', '#ff9a3c', '#6fae4a'][(i * 7) % 4], .8, 1, 7, 5); this.tabrak(x + s * 13, z - 13, 7, 7, 1.2); }
  }
  b_sains(x, z, g) {
    g.cyl(x, .15, z + 13, 9, 9, 3.4, '#f4f1ea', 30); g.add(new THREE.SphereGeometry(9, 30, 14, 0, 7, 0, Math.PI / 2), mtx(x, 3.5, z + 13), '#5f3dc4'); this.nyala.cyl(x, 3.4, z + 13, 9.1, 9.1, .2, '#19e0cf', 30); g.box(x, .15, z + 3.9, 3, 2.8, .4, '#1d1238'); this.tabrak(x, z + 13, 15, 15, 9); this.tanda('TAMAN SAINS', x, 3.4, z + 3.55, 7, 1, Math.PI, '#1d1238', 0, '#ffd23f');
    // model tata surya
    const W = [['#ffb52e', 1.7, 0], ['#b0a8a0', .3, 2.6], ['#e8c27a', .45, 3.6], ['#3f8fd8', .5, 4.8], ['#d9542b', .4, 6], ['#d8a877', 1, 8], ['#e8d29a', .85, 10.6]]; W.forEach(([c, r, d], i) => { const a = i * 1.1; g.sph(x - 9 + Math.cos(a) * d * .8, 2.6, z - 10 + Math.sin(a) * d * .55, r, c); g.cyl(x - 9 + Math.cos(a) * d * .8, .15, z - 10 + Math.sin(a) * d * .55, .06, .06, 2.4, '#fff', 5); });
    g.add(new THREE.CylinderGeometry(.5, .8, 5, 14), mtx(x + 12, 3, z - 10, .9, .5), '#f4f1ea'); g.cyl(x + 12, .15, z - 10, 1.2, .6, 2, '#3b2a5c', 12); this.tabrak(x + 12, z - 10, 2, 2, 4);
  }
  b_perpus(x, z, g) { this.gedung(x, z + 11, 32, 15, 10, 0, '#ffe1c4'); const C = ['#c2255c', '#ffd23f', '#12b5a6', '#5f3dc4', '#ff9a3c', '#2f6fed']; for (let k = 0; k < 6; k++) g.box(x - 13 + k * 5.2, .15, z + 2.6, 3.6, 7 + (k * 37 % 5) * .8, 2, C[k], 0, .15); this.tabrak(x, z + 2.6, 30, 2, 9); this.tanda('PERPUSTAKAAN', x, 2.2, z + 1.5, 9, 1.3, Math.PI, '#1d1238'); }
  b_pasar(x, z, g) {
    const C = ['#ff4f8b', '#ffd23f', '#12b5a6', '#ff9a3c'], B = ['#ff7b2e', '#ffd23f', '#d6336c', '#74b816', '#e03131'];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const xx = x - 15 + a * 10, zz = z - 13 + b * 13 + (b === 1 ? 1.5 : 0); if (b === 1 && (a === 1 || a === 2)) continue; g.box(xx, .15, zz, 5.4, 1, 2, '#a9794e'); for (const [p, q] of [[-2.6, -1.4], [2.6, -1.4], [-2.6, 1.4], [2.6, 1.4]]) g.cyl(xx + p, .15, zz + q, .07, .07, 2.8, '#fff', 6); for (let k = 0; k < 6; k++) g.add(new THREE.BoxGeometry(1, .12, 3.6), mtx(xx - 2.5 + k, 3 + .0, zz, .12), k % 2 ? '#fff' : C[(a + b) % 4]); for (let k = 0; k < 15; k++) g.sph(xx - 2.2 + (k % 5) * 1.1, 1.28 + (k % 3 === 1 ? .12 : 0), zz - .6 + (k / 5 | 0) * .6, .24, B[(k % 5 + a) % 5], 1, 1, 7, 5); this.tabrak(xx, zz, 5.4, 2, 1.5); }
    this.tanda('PASAR REJEKI', x, 5.2, z - 20.6, 12, 2, Math.PI, '#e8590c', 1);
  }
  b_kebun(x, z, g) {
    for (let r = 0; r < 5; r++) { const zz = z - 17 + r * 4.4; if (r === 4) continue; g.box(x, .15, zz, 36, .25, 2.4, '#6b4a30'); for (let k = 0; k < 22; k++) g.sph(x - 17 + k * 1.6, .62, zz, .42, ['#5aa03c', '#74b83f', '#3f8f4a', '#8cc152'][r], 1.1, 1, 6, 5); }
    g.box(x - 13, .15, z + 13, 9, 3.6, 7, '#c98f5a', 0, .2); g.add(new THREE.ConeGeometry(8, 3.4, 4), mtx(x - 13, 5.4, z + 13, 0, Math.PI / 4), '#8a5a34', .3); this.tabrak(x - 13, z + 13, 9, 7, 5); this.tanda('KEBUN KOTA', x + 7, 3, z + 21, 7, 1.6, 0, '#2f7d32', 1); this.pohon.push([x + 14, z + 10, 1.4, 1], [x + 6, z + 14, 1.2, 3]);
  }
  b_kebun2(x, z, g) { g.box(x, .15, z, 36, .1, 34, '#a7c957'); for (let r = 0; r < 9; r++) for (let k = 0; k < 14; k++) g.add(new THREE.ConeGeometry(.42, 1.3, 4), mtx(x - 16 + k * 2.4, .9, z - 15 + r * 3.7, 0, r), r % 2 ? '#d4c04a' : '#b9c94d'); }
  b_taman(x, z, g) { this.kolam(x + 5, z - 4, 17, 12); g.box(x + 5, .14, z - 4, 19, .08, 14, '#e8dcc2'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; this.pohon.push([x + Math.cos(a) * 17, z + Math.sin(a) * 17, .9 + (i % 3) * .2, i]); } g.box(x - 12, .15, z + 9, 5, .6, .9, '#a9794e'); g.box(x + 2, .15, z + 13, 5, .6, .9, '#a9794e'); }
  b_plaza(x, z, g) { for (let i = 0; i < 6; i++) g.box(x, .16 + i * .001, z, 40 - i * 6.6, .02 + i * .004, 40 - i * 6.6, i % 2 ? '#ffd9c0' : '#ff9d8a'); g.add(new THREE.TorusGeometry(6, .7, 12, 40), mtx(x, 7, z), '#ff4f8b'); g.add(new THREE.TorusGeometry(4, .5, 12, 40), mtx(x, 7, z, 0, Math.PI / 2), '#ffd23f'); g.cyl(x, .15, z, 1.6, 1, 1.4, '#f4f1ea', 20); this.tabrak(x, z, 3, 3, 12); for (const [a, b] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) this.palem.push([x + a, z + b, 1.2, a]); }
  b_parkir(x, z, g) { for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) g.quad(x + k * 5.4, .2, z + s * 13, .2, 9, '#fff'); this.tanda('PARKIR & ISI DAYA', x, 4.4, z, 9, 1.8, 0, '#0b7a75', 1); this.tabrak(x, z, 8, .6, 5); }
  mercusuar() {
    const g = this.g(190, 64), { x, z } = MERCU, X = x + 8; g.cyl(X, -.2, z, 5, 4.6, 1, '#8d8896', 24); for (let k = 0; k < 6; k++) g.cyl(X, .8 + k * 3.6, z, 3.2 - k * .24, 2.96 - k * .24, 3.6, k % 2 ? '#ffffff' : '#e8385a', 24); g.cyl(X, 22.4, z, 2.6, 2.6, .5, '#2b2340', 24); this.nyala.cyl(X, 22.9, z, 1.2, 1.2, 2.2, '#fff0b0', 16); g.cyl(X, 25.1, z, 2, .1, 1.8, '#e8385a', 20); this.tabrak(X, z, 6.4, 6.4, 26);
    g.box(x - 4, -.1, z - 14, 7, 4, 6, '#fff3dc', 0, .15); g.add(new THREE.ConeGeometry(5.8, 2.6, 4), mtx(x - 4, 5.2, z - 14, 0, Math.PI / 4), '#b5533c'); this.tabrak(x - 4, z - 14, 7, 6, 5); this.palem.push([x - 12, z + 12, 1.1, 0], [x + 4, z + 18, 1, 2]);
    this.sorot = new THREE.Mesh(new THREE.CylinderGeometry(1, 13, 150, 20, 1, true).translate(0, -75, 0).rotateZ(Math.PI / 2 + .06), new THREE.MeshBasicMaterial({ color: 0xffeeb0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.sorot.position.set(X, 24, z); this.scene.add(this.sorot);
  }
  jembatanBangun() {
    const g = this.g(190, 64), T = '#a9794e'; const papanJ = (G, a, b) => { for (let x = a; x < b; x += 2) { const y = this.tinggi(x + 1, JB.z); G.box(x + 1, y - .25, JB.z, 1.86, .24, 9.6, (x / 2 | 0) % 2 ? T : '#b98858'); for (const s of [-1, 1]) { if ((x | 0) % 4 === 0) { G.box(x + 1, y, JB.z + s * 4.7, .16, 1.1, .16, '#fff'); G.cyl(x + 1, y - 3.6, JB.z + s * 4, .22, .22, 3.4, '#7b5433', 7); } G.box(x + 1, y + 1, JB.z + s * 4.7, 2, .12, .12, '#fff'); } } };
    papanJ(g, JB.x0, 228); papanJ(g, 250, JB.x1); const m = new Geo(); papanJ(m, 228, 250); this.tengah = new THREE.Mesh(m.build(), this.bahan); this.tengah.visible = false; this.tengah.receiveShadow = true;
    const p = new Geo(); for (const s of [-3, 0, 3]) p.box(226.5, .9, JB.z + s, .3, 1.1, 2.6, s ? '#ffd23f' : '#ff4f5e'); this.palang = new THREE.Mesh(p.build(), this.bahan); this.scene.add(this.tengah, this.palang);
  }
  props() {
    const inst = (g, list, m, f, bay = true) => { const I = new THREE.InstancedMesh(g, m, list.length); const c = new THREE.Color(); list.forEach((a, i) => { I.setMatrixAt(i, f(a)); c.setHSL(0, 0, .82 + (i * 37 % 10) * .03); I.setColorAt(i, c); }); I.castShadow = bay; I.receiveShadow = true; I.frustumCulled = false; this.scene.add(I); return I; };
    const h = new Geo(); h.cyl(0, 0, 0, .28, .18, 2.6, '#7a5236', 7); for (const [x, y, z, r, c] of [[0, 3.9, 0, 1.7, '#5c9c3f'], [1, 3.2, .4, 1.15, '#4f8f3a'], [-.9, 3.3, -.4, 1.2, '#68ab48'], [.1, 4.9, -.2, 1.1, '#79bb55'], [-.2, 3.2, 1, 1, '#549640']]) h.add(new THREE.IcosahedronGeometry(r, 1), mtx(x, y, z), c, .35);
    const p = new Geo(); let px = 0; for (let k = 0; k < 6; k++) { p.add(new THREE.CylinderGeometry(.17 - k * .012, .2 - k * .012, 1.1, 7), mtx(px, .5 + k, 0, 0, 0, -.05 - k * .02), k % 2 ? '#a07c55' : '#8f6d49'); px += .06 + k * .025; }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; const f = new THREE.PlaneGeometry(.75, 3, 2, 5), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const v = (q.getY(i) + 1.5) / 3, w = q.getX(i) * Math.sin(Math.max(v, .06) * Math.PI) ** .6; q.setXYZ(i, w, .55 * Math.sin(v * 1.9) - v * v * 1.7 - Math.abs(w) * .5, v * 2.9); } f.computeVertexNormals(); p.add(f, mtx(px, 6, 0, 0, a), k % 2 ? '#4f9e4a' : '#6ab74f', .2); } p.sph(px, 5.85, .15, .2, '#7a5236'); p.sph(px + .2, 5.8, -.1, .18, '#6b8f3a');
    const daun = mat({ roughness: .9, side: THREE.DoubleSide }); const tm = a => mtx(a[0], this.tinggi(a[0], a[1]), a[1], 0, a[3], 0, a[2]);
    this.kebunSubur = inst(h.build(), this.pohon, mat({ roughness: .95 }), tm); inst(p.build(), this.palem, daun, tm); this.pohon.concat(this.palem).forEach(a => this.tabrak(a[0], a[1], .5, .5, 3));
    const l = new Geo(); l.cyl(0, 0, 0, .11, .07, 6, '#4b4460', 7); l.box(1, 5.9, 0, 2.2, .1, .1, '#4b4460'); inst(l.build(), this.lampuJalan, this.bahan, a => mtx(a[0], .15, a[1], 0, a[2]), false); this.lampuJalan.forEach(a => this.tabrak(a[0], a[1], .25, .25, 6));
    const k = new Geo(); k.box(1.9, 5.78, 0, .9, .12, .3, '#fff'); this.bohlam = inst(k.build(), this.lampuJalan, new THREE.MeshBasicMaterial({ color: 0x555566 }), a => mtx(a[0], .15, a[1], 0, a[2]), false);
    const pt = tekstur(kanvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,130,.75)'); q.addColorStop(.5, 'rgba(255,180,110,.25)'); q.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
    this.genang = inst(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), this.lampuJalan, new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), a => mtx(a[0] + Math.cos(a[2]) * 2, .2, a[1]), false); this.genang.receiveShadow = false;
    // turbin
    const t = new Geo(); t.cyl(0, 0, 0, .8, .4, 1, '#fff', 14); const bl = new Geo(); for (let q = 0; q < 3; q++) bl.add(new THREE.BoxGeometry(.7, 9.4, .14).translate(0, 5, 0), mtx(0, 0, 0, 0, 0, q * 2.0944), '#ffffff'); bl.sph(0, 0, .2, .6, '#ff7a5c'); this.baling = []; const bg = bl.build();
    for (const [x, z, h] of this.turbinPos) { const g = this.g(x, z); g.cyl(x, .1, z, .85, .4, h, '#f4f1ea', 14); g.box(x, h, z + .2, 1.1, 1.1, 2.6, '#f4f1ea'); const m = new THREE.Mesh(bg, this.bahan); m.position.set(x, h + .5, z + 1.7); m.castShadow = true; this.scene.add(m); this.baling.push(m); this.tabrak(x, z, 1.6, 1.6, h); }
    // air mancur
    this.mancur = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xd8f6ff, size: .22, transparent: true, opacity: .8, depthWrite: false })); const n = 160, a = this.mancurA = new Float32Array(n * 3); this.mancur.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.mancur.position.set(...this.mancurPos); this.mancur.visible = false; this.mancur.frustumCulled = false; this.scene.add(this.mancur);
  }
  sinyalBangun() {
    const L = this.tiang = [], g = new Geo(); g.cyl(0, 0, 0, .1, .08, 4.6, '#3b3550', 7); g.box(0, 3.4, 0, .5, 1.55, .4, '#1d1a28');
    for (let i = 0; i < NODE; i++) for (let j = 0; j < NODE; j++) { const x = nodeX(i), z = nodeX(j); if (i > 0) L.push([x - 11.4, z - 7.7, Math.PI * 1.5, i, j, 'x']); if (i < NODE - 1) L.push([x + 11.4, z + 7.7, Math.PI / 2, i, j, 'x']); if (j > 0) L.push([x + 7.7, z - 11.4, Math.PI, i, j, 'z']); if (j < NODE - 1) L.push([x - 7.7, z + 11.4, 0, i, j, 'z']); }
    const I = new THREE.InstancedMesh(g.build(), this.bahan, L.length), B = this.lamp3 = new THREE.InstancedMesh(new THREE.CircleGeometry(.17, 10), new THREE.MeshBasicMaterial(), L.length * 3), k = new THREE.Color('#222'); L.forEach((a, n) => { I.setMatrixAt(n, mtx(a[0], .1, a[1], 0, a[2])); for (let q = 0; q < 3; q++) { B.setMatrixAt(n * 3 + q, mtx(a[0] + Math.sin(a[2]) * .22, 4.75 - q * .47, a[1] + Math.cos(a[2]) * .22, 0, a[2])); B.setColorAt(n * 3 + q, k); } this.tabrak(a[0], a[1], .25, .25, 5); a.s = ''; }); I.frustumCulled = B.frustumCulled = false; this.scene.add(I, B);
  }
  selesai() {
    for (const k in this.potong) { const s = k.split('_')[2], g = this.potong[k].build(), m = new THREE.Mesh(g, s === 'p' ? this.bahan : this.fas[+s[1]]); m.castShadow = m.receiveShadow = true; this.scene.add(m); } this.potong = null;
    this.scene.add(new THREE.Mesh(this.nyala.build(), this.pancar)); this.nyala = null;
    for (const s of this.solid) for (let a = Math.floor(s.x0 / 16); a <= Math.floor(s.x1 / 16); a++) for (let b = Math.floor(s.z0 / 16); b <= Math.floor(s.z1 / 16); b++) { const k = a * 1000 + b; (this.sel.get(k) || this.sel.set(k, []).get(k)).push(s); }
  }
  // Dorong lingkaran keluar dari kotak; mengembalikan besar dorongan
  dorong(p, r, y = 0) {
    let D = 0; const a = Math.floor(p.x / 16), b = Math.floor(p.z / 16);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const s of this.sel.get(i * 1000 + j) || []) {
      if (y > s.h - .1 || p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue; const nx = clamp(p.x, s.x0, s.x1), nz = clamp(p.z, s.z0, s.z1), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d > r) continue; if (d > 1e-4) { p.x += dx / d * (r - d); p.z += dz / d * (r - d); D = Math.max(D, r - d); p.nx = dx / d; p.nz = dz / d; } else { const e = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], m = Math.min(...e), k = e.indexOf(m); p.nx = p.nz = 0; if (k === 0) { p.x = s.x0 - r; p.nx = -1; } else if (k === 1) { p.x = s.x1 + r; p.nx = 1; } else if (k === 2) { p.z = s.z0 - r; p.nz = -1; } else { p.z = s.z1 + r; p.nz = 1; } D = Math.max(D, r); }
    } return D;
  }
  terhalang(x, y, z) { for (const s of this.sel.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)) || []) if (y < s.h && s.x1 - s.x0 > 2 && s.z1 - s.z0 > 1.5 && x > s.x0 - .3 && x < s.x1 + .3 && z > s.z0 - .3 && z < s.z1 + .3) return true; return false; }
  setJembatan(b) { this.jembatan = b; this.tengah.visible = b; this.palang.visible = !b; }
  update(dt, t, malam, S) {
    const on = S.listrik ? 1 : .04; this.listrik = lerp(this.listrik, on, 1 - Math.exp(-dt * .8)); const e = malam * this.listrik;
    this.fas[0].emissiveIntensity = e * 1.05; this.fas[1].emissiveIntensity = e * 1.1; this.fas[2].emissiveIntensity = e * 1.1; this.pancar.color.setScalar(lerp(.85, 1.5, malam) * lerp(.35, 1, this.listrik)); this.bohlam.material.color.setRGB(.5 + e * 2.2, .48 + e * 1.6, .46 + e * .7); this.genang.material.opacity = e * .6; this.genang.visible = e > .03;
    for (const p of this.papan) p.material.emissiveIntensity = .12 + e * .75;
    const v = S.turbin ? 1.5 : .12; for (const b of this.baling) if (b.position.distanceToSquared(S.fokus) < 160000) b.rotation.z -= dt * v;
    const so = S.mercusuar ? malam * .13 : 0; this.sorot.visible = so > .004; this.sorot.material.opacity = so; this.sorot.rotation.y = t * .5;
    if ((this.mancur.visible = !!S.air)) { const a = this.mancurA; for (let i = 0; i < a.length / 3; i++) { const f = (t * .55 + i / 53) % 1, an = i * 2.4, r = f * 3.4; a[i * 3] = Math.cos(an) * r; a[i * 3 + 1] = 5.2 * f * (1 - f) * 2.2 - f * 2; a[i * 3 + 2] = Math.sin(an) * r; } this.mancur.geometry.attributes.position.needsUpdate = true; }
    lampu.aktif = !!S.lampu; lampu.t = t; let ub = false; const C = Kota.C ||= { m: new THREE.Color(3, .25, .3), k: new THREE.Color(2.6, 1.6, .1), h: new THREE.Color(.2, 2.6, .9), x: new THREE.Color('#2a2733') };
    this.tiang.forEach((a, n) => { let s = sinyal(a[3], a[4], a[5]); if (!lampu.aktif) s = t % 1.2 < .6 ? 'k' : 'x'; if (s !== a.s) { a.s = s; ub = true; ['m', 'k', 'h'].forEach((q, i) => this.lamp3.setColorAt(n * 3 + i, s === q ? C[q] : C.x)); } }); if (ub) this.lamp3.instanceColor.needsUpdate = true;
  }
}
// Rute GPS mengikuti jalan
export function rute(x, z, tx, tz) {
  const proj = (x, z) => { const c = v => clamp(Math.round((v + TEPI) / P), 0, 6), i = c(x), j = c(z), dx = Math.abs(nodeX(i) - x), dz = Math.abs(nodeX(j) - z), L = v => clamp(v, -TEPI, TEPI); return dx < dz ? { x: nodeX(i), z: L(z), s: 'z', i } : { x: L(x), z: nodeX(j), s: 'x', j }; };
  const sim = p => p.s === 'z' ? [[p.i, Math.floor((p.z + TEPI) / P)], [p.i, Math.ceil((p.z + TEPI) / P)]] : [[Math.floor((p.x + TEPI) / P), p.j], [Math.ceil((p.x + TEPI) / P), p.j]];
  const a = proj(x, z), b = proj(tx, tz); if (a.s === b.s && (a.s === 'z' ? a.i === b.i : a.j === b.j)) return [[x, z], [a.x, a.z], [b.x, b.z], [tx, tz]];
  let best = null, bd = 1e9; for (const A of sim(a)) for (const B of sim(b)) { const ax = nodeX(A[0]), az = nodeX(A[1]), bx = nodeX(B[0]), bz = nodeX(B[1]), d = Math.abs(ax - a.x) + Math.abs(az - a.z) + Math.abs(ax - bx) + Math.abs(az - bz) + Math.abs(bx - b.x) + Math.abs(bz - b.z); if (d < bd) { bd = d; best = a.s === 'x' ? [[ax, az], [bx, az], [bx, bz]] : [[ax, az], [ax, bz], [bx, bz]]; } }
  return [[x, z], [a.x, a.z], ...best, [b.x, b.z], [tx, tz]];
}
