// Pemain, kendaraan, kamera, drone lebah.
import * as THREE from 'three';
import { hAt, waterAt, riverAt, slopeAt, P } from './terrain.js';
import { colsAt } from './flora.js';
import { W, tinggiPijak, dorong, gua, letup } from './dunia.js';
import { orang, gerakOrang, TOKOH, kendaraan, kotak, sayapLayang } from './bangun.js';
import { U } from './mats.js';
import { S } from './store.js';
import { env } from './langit.js';
import { efek } from './bunyi.js';
import { clamp, damp, dampAng, dist2, lerp, smooth, TAU, bus } from './util.js';

export const pem = { x: P.gerbang.x, y: 7, z: P.gerbang.z, vx: 0, vz: 0, vy: 0, yaw: Math.PI, v: 0, mode: 'jalan', darat: true, skala: 1, tSkala: 1, sayap: false, layang: false, kend: null, cepat: 0, menari: 0, drone: null, jala: 0, beku: false, orang: null };
export const kam = { yaw: Math.PI, pitch: 0.24, dist: 6.4, z: 1, px: 0, py: 0, pz: 0, geser: 0, paksa: null };
export const inp = { k: {}, jx: 0, jz: 0, lari: false, naik: false, turun: false, tekanNaik: false };
let sayap, wrn;
export function buatPemain() { if (pem.orang) W.scene.remove(pem.orang.g); pem.orang = orang({ ...TOKOH[S.tokoh || 'raka'], ...(S.warna.baju ? { baju: S.warna.baju } : {}), ...(S.warna.kerudung && S.tokoh === 'dina' ? { kerudung: S.warna.kerudung } : {}) }); W.scene.add(pem.orang.g); if (!sayap) sayap = sayapLayang(); sayap.position.set(0, 1.35, -0.32); sayap.rotation.x = -0.9; sayap.visible = pem.sayap; pem.orang.badan.add(sayap); }
export const setSayap = v => { pem.sayap = v; if (sayap) sayap.visible = v; if (!v) pem.layang = false; };

/* kendaraan */
export function panggilKend(id) {
  let v = W.kend[id]; if (!v) { const m = kendaraan(id); W.scene.add(m.g); v = W.kend[id] = { id, m, v: 0, vy: 0, yaw: 0, x: 0, y: 0, z: 0 }; if (S.warna[id]) m.cat.color.set(S.warna[id]); }
  if (pem.kend) turun(); let x = pem.x + Math.sin(kam.yaw + 0.7) * 5, z = pem.z + Math.cos(kam.yaw + 0.7) * 5, jauh = 0;
  if (v.m.jenis === 'air') { let b = null, bd = 1e9; if (waterAt(x, z) - hAt(x, z) > 1.1) b = [x, z]; else { const r = riverAt(pem.x, pem.z); bd = dist2(pem.x, pem.z, r.x, r.z); b = [r.x, r.z]; const lz = 352; const dl = dist2(pem.x, pem.z, pem.x, lz); if (dl < bd) { bd = dl; b = [pem.x, lz]; } } [x, z] = b; jauh = dist2(pem.x, pem.z, x, z); }
  else if (hAt(x, z) < waterAt(x, z) - 0.3) { x = pem.x; z = pem.z; }
  Object.assign(v, { x, z, y: Math.max(tinggiPijak(x, z, pem.y + 3), waterAt(x, z)) + 0.2, yaw: kam.yaw, v: 0, vy: 0 }); letup(x, v.y + 1, z, '#9ff0ff', 40, 5); efek('sihir'); tempatKend(v); return { v, jauh };
}
const tempatKend = v => { v.m.g.position.set(v.x, v.y, v.z); v.m.g.rotation.y = v.yaw; };
export function naik(v) { pem.kend = v; pem.layang = false; pem.mode = 'kend'; kam.geser = 0; efek('klik'); }
export function turun() { const v = pem.kend; if (!v) return; pem.kend = null; pem.mode = 'jalan'; let ok = false; for (const a of [1.57, -1.57, 3.14, 0]) { const x = v.x + Math.sin(v.yaw + a) * (v.m.rad + 1), z = v.z + Math.cos(v.yaw + a) * (v.m.rad + 1); if (hAt(x, z) > waterAt(x, z) - 0.8 || v.m.jenis === 'air') { pem.x = x; pem.z = z; ok = true; if (hAt(x, z) > waterAt(x, z) - 0.8) break; } } if (!ok) { pem.x = v.x; pem.z = v.z; } pem.y = Math.max(v.y, tinggiPijak(pem.x, pem.z, v.y + 1)); pem.vy = 0; pem.vx = pem.vz = 0; pem.darat = false; }
export const kendDekat = () => { let b = null, d = 5.5; for (const k in W.kend) { const v = W.kend[k], e = Math.hypot(v.x - pem.x, v.z - pem.z, (v.y - pem.y) * 0.5); if (e < d) { d = e; b = v; } } return b; };

function arahInput() { const k = inp.k; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + inp.jx, z = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + inp.jz; const L = Math.hypot(x, z); if (L > 1) { x /= L; z /= L; } return pem.beku ? [0, 0] : [x, z]; }
const tabrak = (p, r) => { for (const c of colsAt(p.x, p.z)) { if (p.y > c.y1 || p.y + 1.5 < c.y0) continue; const dx = p.x - c.x, dz = p.z - c.z, R = c.r + r, d = Math.hypot(dx, dz); if (d < R) { const k = d > 0.001 ? (R - d) / d : 0; p.x += d > 0.001 ? dx * k : R; p.z += dz * k; } } dorong(kotak, p, r); };
const batasPeta = p => { if (gua.aktif) return; p.x = clamp(p.x, -384, 384); p.z = clamp(p.z, -384, 470); };

export function updatePemain(dt, t) {
  const [mx, mz] = arahInput(), naikT = (inp.k.Space || inp.naik) && !pem.beku, turunT = inp.k.KeyC || inp.turun, tepi = naikT && !inp.lama; inp.lama = naikT; const lari = inp.k.ShiftLeft || inp.k.ShiftRight || inp.lari;
  pem.skala = damp(pem.skala, pem.tSkala, 2.5, dt); if (pem.cepat > 0) pem.cepat -= dt; if (pem.menari > 0) pem.menari -= dt; if (pem.jala > 0) pem.jala -= dt; const o = pem.orang, sk = pem.skala;
  const f = [Math.sin(kam.yaw), Math.cos(kam.yaw)], dx = f[0] * mz - f[1] * mx, dz = f[1] * mz + f[0] * mx;
  if (pem.drone) return updateDrone(dt, t, dx, dz, mx, mz, naikT, turunT);
  if (pem.kend) { updateKend(dt, t, mx, mz, naikT, turunT); const v = pem.kend, m = v.m; pem.x = v.x; pem.y = v.y; pem.z = v.z; pem.yaw = v.yaw; pem.v = Math.abs(v.v); const d = m.duduk || [0, m.berdiri, 0]; o.g.position.copy(m.b.localToWorld(new THREE.Vector3(d[0], d[1] - (m.duduk ? 0.42 : 0), d[2]))); o.g.quaternion.setFromEuler(new THREE.Euler(m.b.rotation.x, v.yaw, m.b.rotation.z, 'YXZ')); o.g.scale.setScalar(1); gerakOrang(o, dt, 0, m.duduk ? 'duduk' : 'jalan', t); if (!m.duduk) o.g.rotation.y += -0.6; return; }
  const wy = gua.aktif ? -99 : waterAt(pem.x, pem.z), gy0 = tinggiPijak(pem.x, pem.z, pem.y), dalam = wy - gy0;
  if (pem.layang) {
    const v = 12 + mz * 5, dep = hAt(pem.x + Math.sin(pem.yaw) * 14, pem.z + Math.cos(pem.yaw) * 14) - hAt(pem.x, pem.z); let lift = clamp(dep / 14 * 10, 0, 6.5) * smooth(60, 12, pem.y - hAt(pem.x, pem.z)); lift += env.wind > 0.6 ? 1.2 : 0; pem.yaw -= mx * 1.5 * dt; pem.v = damp(pem.v, v, 2, dt); pem.vy = damp(pem.vy, (mz > 0.2 ? -4.2 : mz < -0.2 ? -1.9 : -1.7) + lift, 2, dt); pem.x += Math.sin(pem.yaw) * pem.v * dt; pem.z += Math.cos(pem.yaw) * pem.v * dt; pem.y += pem.vy * dt; batasPeta(pem); tabrak(pem, 0.5); const g = Math.max(tinggiPijak(pem.x, pem.z, pem.y), wy); if (pem.y <= g + 0.1 || tepi) { pem.layang = false; pem.y = Math.max(pem.y, g); pem.vx = Math.sin(pem.yaw) * 6; pem.vz = Math.cos(pem.yaw) * 6; } o.g.rotation.set(0, pem.yaw, mx * 0.5, 'YXZ'); o.g.position.set(pem.x, pem.y, pem.z); gerakOrang(o, dt, 0, 'layang', t); if (!kam.seret) kam.yaw = dampAng(kam.yaw, pem.yaw, 2.2, dt); pem.mode = 'layang'; return;
  }
  const renang = dalam > 1.15 * sk && pem.y < wy - 0.75 * sk; let vm = (lari ? 9.4 : 5.2) * (pem.cepat > 0 ? 2.3 : 1) * lerp(1, sk > 1 ? 1.75 : 0.45, clamp(Math.abs(sk - 1) / 0.85)); if (renang) vm = 3.9 * Math.max(0.5, sk); if (pem.jala > 0) vm = 0; if (dalam > 0.4 * sk && !renang) vm *= 0.65; if (env.snow > 0.4) vm *= 0.95;
  const ax = renang || !pem.darat ? 4 : env.snow > 0.5 ? 2.2 : 11; pem.vx = damp(pem.vx, dx * vm, ax, dt); pem.vz = damp(pem.vz, dz * vm, ax, dt); let nx = pem.x + pem.vx * dt, nz = pem.z + pem.vz * dt; if (renang && !gua.aktif) { const r = riverAt(pem.x, pem.z); if (dist2(pem.x, pem.z, r.x, r.z) < r.w && pem.z < 320) { nx += r.tx * 1.5 * dt; nz += r.tz * 1.5 * dt; } }
  if (!gua.aktif && pem.darat && !renang && sk < 1.5) { const g0 = tinggiPijak(pem.x, pem.z, pem.y), g1 = tinggiPijak(nx, nz, pem.y); const L = Math.hypot(nx - pem.x, nz - pem.z); if (L > 0.001 && g1 - g0 > L * 1.35 && slopeAt(nx, nz) > 1.2) { pem.vx *= 0.2; pem.vz *= 0.2; nx = pem.x; nz = pem.z; } }
  pem.x = nx; pem.z = nz; batasPeta(pem); if (gua.aktif) gua.tolak(pem, 0.45); else tabrak(pem, 0.38 * Math.min(1.6, sk));
  const g = tinggiPijak(pem.x, pem.z, pem.y); pem.v = Math.hypot(pem.vx, pem.vz);
  if (renang) { const ty = wy - 1.05 * sk; pem.vy = 0; pem.y = damp(pem.y, Math.max(ty, g), 5, dt); pem.darat = false; if (pem.mode !== 'renang') efek('cebur'), letup(pem.x, wy, pem.z, '#cfffff', 26, 4); pem.mode = 'renang'; if (naikT && dalam < 2.6 * sk) pem.vy = 5; }
  else {
    pem.mode = 'jalan'; const G = 21 * W.grav; if (pem.darat && tepi) { pem.vy = 8.1 * (sk > 1 ? 1.5 : lerp(0.45, 1, sk)); pem.darat = false; efek('lompat'); } else if (!pem.darat && tepi && pem.sayap && pem.y > g + 1.2) { pem.layang = true; pem.vy = 0; pem.yaw = kam.yaw; efek('sihir'); bus.emit('layang'); return; }
    if (!pem.darat || pem.y > g + 0.55) { pem.vy -= G * dt; pem.y += pem.vy * dt; pem.darat = false; if (pem.y <= g) { pem.y = g; pem.vy = 0; pem.darat = true; } } else { pem.y = damp(pem.y, g, 24, dt); if (pem.y < g) pem.y = lerp(pem.y, g, 0.5); pem.vy = 0; } if (pem.y < g - 0.4) pem.y = g;
  }
  if (pem.v > 0.4) pem.yaw = dampAng(pem.yaw, Math.atan2(pem.vx, pem.vz), 11, dt); o.g.position.set(pem.x, pem.y, pem.z); o.g.rotation.set(0, pem.yaw, 0); o.g.scale.setScalar(sk); gerakOrang(o, dt, pem.v / (sk > 1.4 ? 12 : 6), pem.menari > 0 ? 'menari' : pem.jala > 0 ? 'jala' : renang ? 'renang' : !pem.darat && Math.abs(pem.vy) > 2 ? 'udara' : 'jalan', t); if (renang) o.g.position.y += 0.55 * sk;
}
function updateKend(dt, t, mx, mz, up, dn) {
  const v = pem.kend, m = v.m, J = m.jenis; const belok = clamp(Math.abs(v.v) / 5, J === 'udara' || J === 'layang' ? 0.6 : 0, 1) * (J === 'air' ? 1.25 : 1.75); v.st = damp(v.st || 0, mx, 6, dt); v.yaw -= v.st * belok * dt * (v.v < -0.5 ? -1 : 1); const maks = m.maks * (mz < 0 ? 0.45 : 1) * (pem.cepat > 0 ? 1.4 : 1); v.v += (mz * maks - v.v) * (1 - Math.exp(-dt * (mz ? m.acc / m.maks * 1.6 : 1.3))); const sl = env.snow > 0.5 ? 0.5 : 1; v.gx = damp(v.gx ?? 0, Math.sin(v.yaw) * v.v, 7 * sl, dt); v.gz = damp(v.gz ?? 0, Math.cos(v.yaw) * v.v, 7 * sl, dt); const ox = v.x, oz = v.z, p = { x: v.x + v.gx * dt, y: v.y, z: v.z + v.gz * dt }; if (J === 'air') { const r = riverAt(v.x, v.z); if (v.z < 320 && dist2(v.x, v.z, r.x, r.z) < r.w + 3) { p.x += r.tx * 1.8 * dt; p.z += r.tz * 1.8 * dt; } }
  batasPeta(p); const bx = p.x, bz = p.z; tabrak(p, m.rad * 0.8); if (dist2(bx, bz, p.x, p.z) > 0.05) v.v *= 0.9; let w = waterAt(p.x, p.z), g = tinggiPijak(p.x, p.z, v.y + 0.4);
  if (J === 'air') { if (w - hAt(p.x, p.z) < 0.55) { const r = riverAt(p.x, p.z); const dr = dist2(p.x, p.z, r.x, r.z); if (dr < r.w + 8 && p.z < 330) { p.x = lerp(ox, r.x, 0.02); p.z = lerp(oz, r.z, 0.02); } else { p.x = ox; p.z = oz; } v.v *= 0.86; v.gx *= 0.7; v.gz *= 0.7; w = waterAt(p.x, p.z); if (w < -50) w = v.y; } v.y = damp(v.y, w - 0.12 + Math.sin(t * 1.7) * 0.07, 6, dt); if (Math.abs(v.v) > 6 && Math.random() < dt * 22) letup(v.x - Math.sin(v.yaw) * 2, v.y + 0.2, v.z - Math.cos(v.yaw) * 2, '#dffcff', 3, 2.5); }
  else if (J === 'udara') { v.vy = damp(v.vy, up ? 9 : dn ? -9 : 0, 3.5, dt); v.y += v.vy * dt; const lo = Math.max(g, w) + 0.15; if (v.y < lo) { v.y = lo; v.vy = 0; } v.y = Math.min(v.y, 235); if (Math.abs(v.v) > 1 && v.y < lo + 1.2 && mz) v.y = damp(v.y, lo + 1.2, 2, dt); }
  else if (J === 'layang') { const lo = Math.max(g, w); v.hy = v.hy ?? 0; if (up && v.y < lo + 0.6) v.vy = 7.5; v.vy -= 20 * W.grav * dt; v.y += v.vy * dt; if (v.y < lo + 0.16) { v.y = damp(v.y, lo + 0.2, 18, dt); if (v.y < lo) v.y = lo; v.vy = 0; } }
  else { if (w - hAt(p.x, p.z) > (m.id === 'gajah' ? 1.6 : 0.85) && g < w - 0.4) { p.x = ox; p.z = oz; v.v *= -0.25; v.gx = v.gz = 0; g = tinggiPijak(ox, oz, v.y + 0.4); if (!wrn || t > wrn) { wrn = t + 12; bus.emit('airDalam'); } } const L = dist2(ox, oz, p.x, p.z); if (L > 0.01 && g - v.y > L * 1.5 && slopeAt(p.x, p.z) > 1.15) { p.x = ox; p.z = oz; v.v *= 0.3; g = tinggiPijak(ox, oz, v.y + 0.4); } if (v.y > g + 0.3) { v.vy -= 21 * W.grav * dt; v.y += v.vy * dt; if (v.y < g) v.y = g; } else { v.y = damp(v.y, g, 16, dt); v.vy = 0; if (up && m.id !== 'gajah') { v.vy = 7; v.y += 0.35; } } }
  v.x = p.x; v.z = p.z; tempatKend(v); const s = Math.sin(v.yaw), c = Math.cos(v.yaw), h1 = J === 'air' || J === 'udara' ? 0 : hAt(v.x + s * 1.5, v.z + c * 1.5) - hAt(v.x - s * 1.5, v.z - c * 1.5), h2 = J === 'air' || J === 'udara' ? 0 : hAt(v.x + c * 1.1, v.z - s * 1.1) - hAt(v.x - c * 1.1, v.z + s * 1.1); const plat = v.y > hAt(v.x, v.z) + 0.5; m.b.rotation.x = damp(m.b.rotation.x, (plat ? 0 : -Math.atan2(h1, 3)) + (J === 'udara' ? v.v * 0.012 : 0), 7, dt); m.b.rotation.z = damp(m.b.rotation.z, (plat ? 0 : Math.atan2(h2, 2.2)) + v.st * (J === 'udara' || J === 'layang' ? 0.32 : 0.05) * clamp(Math.abs(v.v) / 8), 6, dt);
  m.roda.forEach((r, i) => { r.rotation.x += v.v * dt / 0.52; r.rotation.y = i < 2 ? -v.st * 0.4 : 0; }); m.kaki.forEach((k, i) => (k.rotation.x = Math.sin(t * 5.5 + (i === 0 || i === 3 ? 0 : Math.PI)) * clamp(Math.abs(v.v) / 6) * 0.45)); if (m.id === 'gajah') m.b.position.y = Math.abs(Math.sin(t * 5.5)) * clamp(Math.abs(v.v) / 6) * 0.12;
  if (!kam.seret && t > (kam.lepas || 0) + 0.8 && Math.abs(v.v) > 2) kam.yaw = dampAng(kam.yaw, v.yaw, 2.4, dt);
}
export function animKend(dt, t) { const v = W.kend.capung; if (v) { const on = pem.kend === v || v.y > Math.max(hAt(v.x, v.z), waterAt(v.x, v.z)) + 0.6; if (pem.kend !== v && on) { v.y -= dt * 6; tempatKend(v); } v.m.sayap.forEach(([w, s, z], i) => { w.rotation.z = on ? Math.sin(t * 34 + i * 1.6) * 0.42 : -0.05; w.rotation.y = s > 0 ? z * 0.5 : Math.PI - z * 0.5; }); } }
function updateDrone(dt, t, dx, dz, mx, mz, up, dn) { const d = pem.drone; d.vx = damp(d.vx || 0, dx * 8, 4, dt); d.vz = damp(d.vz || 0, dz * 8, 4, dt); d.vy = damp(d.vy || 0, up ? 5 : dn ? -5 : 0, 5, dt); d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const L = dist2(d.x, d.z, d.cx, d.cz); if (L > 36) { d.x = d.cx + (d.x - d.cx) * 36 / L; d.z = d.cz + (d.z - d.cz) * 36 / L; } const g = hAt(d.x, d.z); d.y = clamp(d.y, g + 0.6, g + 12); const v = Math.hypot(d.vx, d.vz); if (v > 0.4) d.yaw = dampAng(d.yaw || 0, Math.atan2(d.vx, d.vz), 8, dt); d.o.g.position.set(d.x, d.y + Math.sin(t * 5) * 0.06, d.z); d.o.g.rotation.set(v * 0.03, d.yaw || 0, 0); d.o.sy.forEach((s, i) => (s.rotation.z = Math.sin(t * 60 + i) * 0.5)); gerakOrang(pem.orang, dt, 0, 'jalan', t); d.cek && d.cek(dt); }

const _t = new THREE.Vector3(), _d = new THREE.Vector3();
export function updateKamera(dt, cam) {
  if (kam.paksa) { const k = kam.paksa; cam.position.lerp(k.p, 1 - Math.exp(-dt * (k.k || 2))); (kam._l ||= k.l.clone()).lerp(k.l, 1 - Math.exp(-dt * (k.k || 2))); cam.lookAt(kam._l); U.uEye.value.copy(cam.position); U.uFocus.value.copy(kam._l); return; }
  const d = pem.drone, K = pem.kend; let tx = pem.x, ty = pem.y + 1.5 * pem.skala, tz = pem.z, D = kam.dist * kam.z * (pem.skala > 1 ? pem.skala * 0.85 : lerp(0.2, 1, clamp((pem.skala - 0.1) / 0.9))); if (K) { ty = pem.y + (K.id === 'gajah' ? 3.3 : 1.9); D *= K.id === 'gajah' ? 1.8 : 1.45; } if (pem.layang) D *= 1.35; if (d) { tx = d.x; ty = d.y + 0.25; tz = d.z; D = 3.7 * kam.z; } if (gua.aktif) D = Math.min(D, 3.6);
  const r = 1 - Math.exp(-dt * 14); kam.px = lerp(kam.px, tx, r); kam.py = lerp(kam.py, ty, 1 - Math.exp(-dt * 9)); kam.pz = lerp(kam.pz, tz, r); if (dist2(kam.px, kam.pz, tx, tz) > 30) { kam.px = tx; kam.py = ty; kam.pz = tz; }
  const cp = Math.cos(kam.pitch), sp = Math.sin(kam.pitch); _d.set(-Math.sin(kam.yaw) * cp, sp, -Math.cos(kam.yaw) * cp); let L = D; for (let i = 1; i <= 10; i++) { const q = D * i / 10, x = kam.px + _d.x * q, y = kam.py + _d.y * q, z = kam.pz + _d.z * q; const lo = gua.aktif ? (gua.padat(x, z) ? 999 : gua.y(x, z)) : Math.max(hAt(x, z), waterAt(x, z)); if (y < lo + 0.3) { L = Math.max(0.9 * Math.min(1, pem.skala), D * (i - 1) / 10); break; } } kam.L = L < (kam.L ?? L) ? L : damp(kam.L ?? L, L, 4, dt);
  cam.position.set(kam.px + _d.x * kam.L, kam.py + _d.y * kam.L, kam.pz + _d.z * kam.L); if (!gua.aktif) cam.position.y = Math.max(cam.position.y, hAt(cam.position.x, cam.position.z) + 0.35); _t.set(kam.px, kam.py, kam.pz); cam.lookAt(_t); U.uEye.value.copy(cam.position); U.uFocus.value.copy(_t); const n = pem.skala < 0.5 ? 0.02 : 0.1; if (cam.near !== n) { cam.near = n; cam.updateProjectionMatrix(); }
}
export function pindahKe(x, z, y, yaw) { if (pem.kend) turun(); pem.layang = false; pem.x = x; pem.z = z; pem.y = y ?? tinggiPijak(x, z, 999); if (y == null) pem.y = hAt(x, z) + 0.05; pem.vx = pem.vz = pem.vy = 0; pem.darat = true; if (yaw != null) { pem.yaw = yaw; kam.yaw = yaw; } kam.px = x; kam.py = pem.y + 1.5; kam.pz = z; kam.L = undefined; }
void TAU;
