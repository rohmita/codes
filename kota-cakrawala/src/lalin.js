import * as THREE from 'three';
import { Mobil } from './mobil.js';
import { Orang } from './orang.js';
import { P, NODE, TEPI, nodeX, sinyal, rute } from './city.js';
import { Q, clamp, damp, sudutBeda } from './gfx.js';
const D = [[1, 0], [0, 1], [-1, 0], [0, -1]], LJ = 3.3; // lajur kiri, seperti di Indonesia
const kiri = d => [D[d][1] * LJ, -D[d][0] * LJ], acak = a => a[Math.random() * a.length | 0];
const WARNA = ['#ff4f8b', '#12b5a6', '#ffd23f', '#f4f1ea', '#5f3dc4', '#ff9a3c', '#2f6fed', '#3b3550'];
const ok = (i, j) => i >= 0 && j >= 0 && i < NODE && j < NODE;

export class LaluLintas {
  constructor(scene, kota, nMobil, nOrang) {
    this.scene = scene; this.kota = kota; this.mobil = []; this.orang = []; this.polisi = []; this.pegang = new Map();
    for (let k = 0; k < nMobil; k++) { const m = new Mobil(acak(['kota', 'kota', 'jip', 'pikap', 'sport']), WARNA[k % WARNA.length], false); scene.add(m.akar); this.mobil.push(m); m.baru = true; }
    const kul = ['#c98d63', '#8d5a36', '#b87848', '#d9a57c'], ram = ['#1c1318', '#2a1820', '#5b3a24', '#7c4dff', '#0b7a75', '#ff9fc4'], gy = ['pendek', 'keriting', 'kuncir', 'hijab', 'bob', 'jabrik', 'hijab', 'sanggul'];
    for (let k = 0; k < nOrang; k++) { const g = gy[k % 8], o = new Orang({ kulit: acak(kul), rambut: g === 'hijab' ? ram[3 + k % 3] : ram[k % 3], gaya: g, baju: WARNA[(k * 3) % 8], celana: ['#27406e', '#3b2a5c', '#4a4a58', '#6b4a30'][k % 4], sepatu: '#f4f1ea', kacamata: k % 5 === 0, t: .98 + (k % 4) * .045 }, { rinci: false }); scene.add(o.akar); this.orang.push({ o, baru: true, u: 0, arah: k % 2 ? 1 : -1, v: 1.1 + Math.random() * .6, jeda: 0, x: 0, z: 0, geser: 0 }); }
  }
  tempatkan(m, fx, fz, awal) {
    for (let c = 0; c < 24; c++) { const i = Math.random() * NODE | 0, j = Math.random() * NODE | 0, d = Math.random() * 4 | 0; if (!ok(i + D[d][0], j + D[d][1])) continue; const s = 14 + Math.random() * 30, x = nodeX(i) + D[d][0] * s, z = nodeX(j) + D[d][1] * s, r = Math.hypot(x - fx, z - fz); if (r < (awal ? 22 : 85) || r > 175) continue; if (this.mobil.some(o => o !== m && !o.baru && o.jarak(x, z) < 12)) continue; m.i = i; m.j = j; m.d = d; m.s = s; m.kurva = null; m.v = 6; m.macet = 0; m.baru = false; this.pos(m); m.y = null; return; }
  }
  pos(m) { const [lx, lz] = kiri(m.d); m.x = nodeX(m.i) + D[m.d][0] * m.s + lx; m.z = nodeX(m.j) + D[m.d][1] * m.s + lz; m.h = Math.atan2(D[m.d][0], D[m.d][1]); }
  update(dt, t, pm, peluit) { // pm: {x,z,laju,mobil,orang}
    for (const [k, v] of this.pegang) if (t - v.t > 6) this.pegang.delete(k);
    for (const m of this.mobil) {
      if (this.sepi) { m.akar.visible = false; m.x = 1e4; continue; } // jalur dikosongkan saat misi gerbang
      const r = m.jarak(pm.x, pm.z); if (m.baru || r > 200) { this.tempatkan(m, pm.x, pm.z, m.baru); if (m.baru) { m.akar.visible = false; continue; } } m.akar.visible = true;
      let tj = 9.5; const fx = Math.sin(m.h), fz = Math.cos(m.h); const cek = (x, z, rr) => { const dx = x - m.x, dz = z - m.z, a = dx * fx + dz * fz, b = Math.abs(dx * fz - dz * fx); if (a > 0 && a < 5 + m.v * .9 + rr && b < rr) tj = Math.min(tj, a < 4.2 + rr ? 0 : (a - 4.2 - rr) * 1.1); };
      if (m.macet < 9) { for (const o of this.mobil) if (o !== m && Math.abs(o.x - m.x) < 18 && Math.abs(o.z - m.z) < 18) cek(o.x, o.z, 1.7); } cek(pm.x, pm.z, pm.naik ? 1.9 : 1.5); for (const o of this.polisi) cek(o.x, o.z, 1.8); for (const o of pm.ikut) cek(o.x, o.z, 1.3);
      if (!m.kurva) {
        const sisa = P - m.s, ni = m.i + D[m.d][0], nj = m.j + D[m.d][1], key = ni * 10 + nj, sb = m.d % 2 ? 'z' : 'x';
        if (sisa < 26 && sisa > 11.5) { const s = sinyal(ni, nj, sb); let henti = s === 'm' || (s === 'k' && sisa > 14 && this.lampuAktif); const p = this.pegang.get(key); if (!henti && p && p.m !== m && p.sb !== sb && sisa < 18) henti = true; if (henti) tj = Math.min(tj, Math.max(0, (sisa - 13) * .9)); else if (sisa < 16) this.pegang.set(key, { m, sb, t }); }
        m.v += clamp(tj - m.v, -14 * dt, 4 * dt); m.s += m.v * dt; if (P - m.s < 7.5) { const pil = [0, 1, 3].map(k => (m.d + k) % 4).filter(d => ok(ni + D[d][0], nj + D[d][1])), nd = Math.random() < .5 && pil.includes(m.d) ? m.d : acak(pil); const [a, b] = kiri(m.d), [c, e] = kiri(nd), cx = nodeX(ni), cz = nodeX(nj); m.kurva = { u: 0, nd, ni, nj, a: [cx - D[m.d][0] * 7.5 + a, cz - D[m.d][1] * 7.5 + b], b: nd === m.d ? null : [cx + (m.d % 2 ? a : c), cz + (m.d % 2 ? e : b)], c: [cx + D[nd][0] * 7.5 + c, cz + D[nd][1] * 7.5 + e] }; m.kurva.b ||= [(m.kurva.a[0] + m.kurva.c[0]) / 2, (m.kurva.a[1] + m.kurva.c[1]) / 2]; m.kurva.l = Math.hypot(m.kurva.b[0] - m.kurva.a[0], m.kurva.b[1] - m.kurva.a[1]) + Math.hypot(m.kurva.c[0] - m.kurva.b[0], m.kurva.c[1] - m.kurva.b[1]); } else this.pos(m);
      } else { const k = m.kurva; tj = Math.min(tj, k.nd === m.d ? 9 : 5.5); m.v += clamp(tj - m.v, -14 * dt, 4 * dt); k.u += m.v * dt / k.l; const u = Math.min(k.u, 1), q = 1 - u, X = q * q * k.a[0] + 2 * q * u * k.b[0] + u * u * k.c[0], Z = q * q * k.a[1] + 2 * q * u * k.b[1] + u * u * k.c[1], hx = q * (k.b[0] - k.a[0]) + u * (k.c[0] - k.b[0]), hz = q * (k.b[1] - k.a[1]) + u * (k.c[1] - k.b[1]); m.x = X; m.z = Z; m.h = Math.atan2(hx, hz); if (u >= 1) { m.i = k.ni; m.j = k.nj; m.d = k.nd; m.s = 7.5; m.kurva = null; this.pos(m); } }
      m.macet = m.v < .4 ? m.macet + dt : 0; if (m.macet > 25 && r > 60) m.baru = true; m.tampil(dt, t, this.kota);
    }
    for (const p of this.orang) this.jalan(p, dt, pm, peluit);
  }
  titik(p) { const e = 23.3 - p.geser, u = ((p.u % 4) + 4) % 4, k = u | 0, f = (u - k) * 2 - 1; const [x, z] = [[f, -1], [1, f], [-f, 1], [-1, -f]][k]; return [p.cx + x * e, p.cz + z * e, k]; }
  jalan(p, dt, pm, peluit) {
    const r = Math.hypot(p.x - pm.x, p.z - pm.z); if (p.baru || r > 105) { for (let c = 0; c < 12; c++) { p.cx = nodeX(Math.random() * 6 | 0) + 32; p.cz = nodeX(Math.random() * 6 | 0) + 32; p.u = Math.random() * 4; const [x, z] = this.titik(p), q = Math.hypot(x - pm.x, z - pm.z); if ((q > 45 || p.baru) && q < 95) { p.x = x; p.z = z; p.baru = false; break; } } if (p.baru) { p.o.akar.visible = false; return; } }
    p.o.akar.visible = true; p.jeda -= dt; p.ding = (p.ding || 0) - dt; let v = p.jeda > 0 ? 0 : p.v;
    if (pm.naik && r < 6 && pm.laju > 5 && p.ding <= 0) { const dx = p.x - pm.x, dz = p.z - pm.z, a = dx * Math.sin(pm.h) + dz * Math.cos(pm.h); if (a > 0 && Math.abs(dx * Math.cos(pm.h) - dz * Math.sin(pm.h)) < 2.4) { p.lompat = 3.2; p.jeda = 2.6; p.ding = 6; p.o.gerak('melompat', .8); peluit?.(p); } } p.lompat = damp(p.lompat || 0, p.jeda > 0 ? p.lompat : 0, 2, dt); p.geser = damp(p.geser, p.lompat > .1 && p.jeda > 0 ? 4 : 0, 7, dt);
    if (!pm.naik && r < 1.3) v = 0; p.u += p.arah * v * dt / 46.6; if (Math.random() < dt * .03) { p.jeda = 2 + Math.random() * 4; p.o.gerak(acak(['berpikir', 'melambai', 'mengangguk']), 2); } const [x, z, k] = this.titik(p); p.x = x; p.z = z; const h = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][k] + (p.arah < 0 ? Math.PI : 0); p.o.akar.position.set(x, .15, z); p.h = (p.h ?? h) + sudutBeda(p.h ?? h, h) * (1 - Math.exp(-dt * 8)); p.o.akar.rotation.y = p.h; if (r < 70) p.o.update(dt, v);
  }
  // ---- Patroli ----
  aturPolisi(n, pm) {
    while (this.polisi.length < n) { const m = new Mobil('polisi', '#ffffff'); let b = null, bs = 1e9; for (let i = 0; i < NODE; i++) for (let j = 0; j < NODE; j++) { const x = nodeX(i), z = nodeX(j), d = Math.hypot(x - pm.x, z - pm.z); if (d > 75 && !this.polisi.some(o => o.jarak(x, z) < 15)) { const s = d + Math.random() * 40; if (s < bs) { bs = s; b = [x, z]; } } } m.taruh(b[0], b[1], Math.atan2(pm.x - b[0], pm.z - b[1])); m.nyala = true; this.scene.add(m.akar); this.polisi.push(m); }
    while (this.polisi.length > n) this.scene.remove(this.polisi.pop().akar);
  }
  kejar(dt, t, pm, bintang) {
    let dekat = 1e9; for (const m of this.polisi) {
      const d = m.jarak(pm.x, pm.z); dekat = Math.min(dekat, d); let tx = pm.x, tz = pm.z; if (d > 26) { m.tr = (m.tr || 0) - dt; if (m.tr <= 0 || !m.rt) { m.rt = rute(m.x, m.z, pm.x, pm.z).slice(1); m.tr = 1.6; } while (m.rt.length > 1 && Math.hypot(m.rt[0][0] - m.x, m.rt[0][1] - m.z) < 7) m.rt.shift(); [tx, tz] = m.rt[0]; }
      const b = sudutBeda(m.h, Math.atan2(tx - m.x, tz - m.z)), henti = d < 8; let gas = henti ? (m.v > 1 ? -1 : 0) : Math.abs(b) > 1.2 ? .45 : 1; const vm = 9 + bintang * 2.6 - Math.abs(b) * 5; if (m.v > vm) gas = -.3; m.mund = (m.mund || 0) - dt; if (!henti && Math.abs(m.v) < .6) { m.diam = (m.diam || 0) + dt; if (m.diam > 1.4) { m.mund = 1.1; m.diam = 0; m.tr = 0; } } else m.diam = 0; if (m.mund > 0) gas = -.8; m.fisika(dt, gas, clamp(-b * 2.2, -1, 1) * (m.mund > 0 ? -1 : 1), false, this.kota);
      for (const o of this.polisi) if (o !== m) { const dx = m.x - o.x, dz = m.z - o.z, q = Math.hypot(dx, dz); if (q < 4 && q > .01) { m.x += dx / q * (4 - q) * .5; m.z += dz / q * (4 - q) * .5; } } if (d < 4 && d > .01) { m.x += (m.x - pm.x) / d * (4 - d) * .5; m.z += (m.z - pm.z) / d * (4 - d) * .5; } m.tampil(dt, t, this.kota);
    } return dekat;
  }
}
