// Pemain, kendaraan, lalu lintas, warga, patroli, kamera, dan pencari rute (GPS).
import * as THREE from 'three';
import { GB, clamp, lerp, damp, angDiff, dist2, pick, ri, TAU } from './util.js';
import { makeHuman, poseHuman, HEROES, VEH, CAR_COLORS, makeCar, carGeos, glassMat, trimMat, paintMat } from './models.js';
import { N, STEP, HALF, nodeX, resolve, walkable, groundY, onRoad, lightAt, blockedAt, blk, typeAt, state as wstate, ISLE } from './world.js';

/* ---------- Rute ---------- */
const nid = (i, j) => i * N + j, ISN = N * N, NODES = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) NODES.push([nodeX(i), nodeX(j)]); NODES.push([302, 0]);
const nbr = n => { if (n === ISN) return [nid(6, 3)]; const i = Math.floor(n / N), j = n % N, o = []; if (i) o.push(nid(i - 1, j)); if (i < N - 1) o.push(nid(i + 1, j)); if (j) o.push(nid(i, j - 1)); if (j < N - 1) o.push(nid(i, j + 1)); if (n === nid(6, 3)) o.push(ISN); return o; };
function snap(x, z) {
  if (x > 186 && (x > 215 || Math.abs(z) < 8)) return { p: [Math.min(x, 302), 0], n: x > 302 ? [ISN] : [nid(6, 3), ISN] };
  const cx = clamp(x, -HALF, HALF), cz = clamp(z, -HALF, HALF), i = Math.round((cx + HALF) / STEP), j = Math.round((cz + HALF) / STEP);
  if (Math.abs(cx - nodeX(i)) < Math.abs(cz - nodeX(j))) { const a = clamp(Math.floor((cz + HALF) / STEP), 0, N - 2); return { p: [nodeX(i), cz], n: [nid(i, a), nid(i, a + 1)] }; }
  const a = clamp(Math.floor((cx + HALF) / STEP), 0, N - 2); return { p: [cx, nodeX(j)], n: [nid(a, j), nid(a + 1, j)] };
}
export function route(ax, az, bx, bz) {
  const A = snap(ax, az), B = snap(bx, bz), D = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]);
  if (A.n.length === B.n.length && A.n.every(n => B.n.includes(n))) return [A.p, B.p, [bx, bz]];
  const d = new Array(ISN + 1).fill(1e9), pr = [], done = []; for (const n of A.n) d[n] = D(A.p, NODES[n]);
  for (; ;) { let u = -1; for (let i = 0; i <= ISN; i++) if (!done[i] && d[i] < 1e9 && (u < 0 || d[i] < d[u])) u = i; if (u < 0) break; done[u] = 1; for (const v of nbr(u)) { const w = d[u] + D(NODES[u], NODES[v]); if (w < d[v]) { d[v] = w; pr[v] = u; } } }
  let e = B.n[0]; for (const n of B.n) if (d[n] + D(NODES[n], B.p) < d[e] + D(NODES[e], B.p)) e = n; const o = [[bx, bz], B.p]; for (let n = e; n != null; n = pr[n]) o.push(NODES[n]); o.push(A.p); return o.reverse();
}
export const pathLen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist2(...p[i - 1], ...p[i]); return s; };

/* ---------- Kendaraan ---------- */
export class Vehicle {
  constructor(G, kind, color, x, z, h = 0) { this.G = G; this.kind = kind; this.spec = VEH[kind]; this.mesh = makeCar(kind, color); this.color = color; this.x = x; this.z = z; this.y = 0; this.h = h; this.vx = this.vz = this.vy = 0; this.steer = 0; this.pitch = 0; this.roll = 0; this.air = 0; this.imp = 0; this.sync(); G.scene.add(this.mesh); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return this.vx * Math.sin(this.h) + this.vz * Math.cos(this.h); }
  setColor(c) { this.color = c; this.mesh.userData.paint.color.set(c); }
  dispose() { this.G.scene.remove(this.mesh); this.mesh.userData.paint.dispose(); this.dead = true; }
  drive(dt, thr, st, hb = false, maxMul = 1) {
    const S = this.spec, fx = Math.sin(this.h), fz = Math.cos(this.h); let f = this.vx * fx + this.vz * fz, l = this.vx * -fz + this.vz * fx; const mx = S.max * maxMul, grass = !onRoad(this.x, this.z) && this.kind !== 'badak' ? .8 : 1;
    this.steer = damp(this.steer, st, 9, dt);
    if (this.y <= groundY(this.x, this.z) + .06) {
      if (thr > 0) f += (f < 0 ? 26 : S.acc * Math.max(0, 1 - f / (mx * grass))) * thr * dt; else if (thr < 0) f += (f > .5 ? 26 : S.acc * .7 * Math.max(0, 1 + f / 8)) * thr * dt;
      f -= f * (.06 + (thr === 0 ? .7 : 0) + (f > mx * grass ? 1 : 0)) * dt; if (hb) f -= Math.sign(f) * Math.min(Math.abs(f), 13 * dt);
      l *= Math.exp(-(hb ? 1.6 : S.grip) * dt); this.h -= this.steer * S.turn * clamp(f / 7, -1, 1) * (1 - .45 * clamp(Math.abs(f) / 34, 0, 1)) * (hb ? 1.35 : 1) * dt;
      const nx = Math.sin(this.h), nz = Math.cos(this.h); const kx = lerp(fx, nx, .82), kz = lerp(fz, nz, .82), n = Math.hypot(kx, kz) || 1; this.vx = kx / n * f - kz / n * l; this.vz = kz / n * f + kx / n * l; this.slip = Math.abs(l);
    }
    this.move(dt);
  }
  move(dt) {
    const px = this.x, pz = this.z, g0 = groundY(px, pz); this.x += this.vx * dt; this.z += this.vz * dt; this.imp = 0;
    if (!walkable(this.x, this.z) || groundY(this.x, this.z) - this.y > .8) { const okx = walkable(this.x, pz) && groundY(this.x, pz) - this.y < .8, okz = walkable(px, this.z) && groundY(px, this.z) - this.y < .8; this.imp = this.speed; if (!okx || okz) { this.x = px; this.vx *= -.3; } if (!okz || okx) { this.z = pz; this.vz *= -.3; } }
    const fx = Math.sin(this.h), fz = Math.cos(this.h), sm = this.kind === 'skuter', off = sm ? 0 : 1.15, r = sm ? .55 : .95;
    for (const s of sm ? [0] : [1, -1]) { const p = { x: this.x + fx * off * s, z: this.z + fz * off * s }, ox = p.x, oz = p.z, n = resolve(p, r, this.y); if (n) { this.x += p.x - ox; this.z += p.z - oz; const vn = this.vx * n.x + this.vz * n.z; if (vn < 0) { this.vx -= n.x * vn * 1.35; this.vz -= n.z * vn * 1.35; this.imp = Math.max(this.imp, -vn); this.h += (fx * n.z - fz * n.x) * s * clamp(-vn * .012, 0, .12) * -1; } } }
    const g = groundY(this.x, this.z);
    // Di tanah: ikuti permukaan. Lepas dari ujung ramp: terlontar sesuai kemiringan yang baru dilewati.
    if (this.air > 0 || this.y > g + .06) { if (!this.air) this.vy = (this.lastUp || 0) * 1.6; this.lastUp = 0; this.vy -= 19 * dt; this.y += this.vy * dt; this.air += dt; if (this.y <= g) { this.land = { t: this.air, d: dist2(this.x, this.z, this.ax, this.az) }; this.y = g; this.vy = 0; this.air = 0; } }
    else { const up = (g - g0) / Math.max(dt, .004); this.lastUp = up > 1 && g > .4 ? Math.min(up, 9) : 0; this.vy = 0; this.y = g; this.ax = this.x; this.az = this.z; }
    this.sync(dt);
  }
  sync(dt = .016) { const m = this.mesh; m.position.set(this.x, this.y, this.z); const sl = this.air ? -this.vy * .03 : (groundY(this.x + Math.sin(this.h) * 1.2, this.z + Math.cos(this.h) * 1.2) - groundY(this.x - Math.sin(this.h) * 1.2, this.z - Math.cos(this.h) * 1.2)) / 2.4; this.pitch = damp(this.pitch, -clamp(sl, -.6, .6), 9, dt); this.roll = damp(this.roll, this.steer * clamp(this.speed / 24, 0, 1) * (this.kind === 'skuter' ? -.35 : .07) * -1 * (this.kind === 'skuter' ? -1 : 1), 8, dt); m.rotation.set(this.pitch, this.h, this.roll, 'YXZ'); }
}

/* ---------- Pemain ---------- */
export class Player {
  constructor(G) { this.G = G; this.x = 8; this.z = 192; this.y = .15; this.vy = 0; this.h = Math.PI; this.veh = null; this.spd = 0; this.setHero(G.save.char || 'bima'); }
  setHero(id) { if (this.mesh) this.G.scene.remove(this.mesh); this.hero = id; this.mesh = makeHuman(HEROES[id]); this.G.scene.add(this.mesh); this.sync(); }
  sync() { if (!this.veh) { this.mesh.position.set(this.x, this.y, this.z); this.mesh.rotation.set(0, this.h, 0); } }
  enter(v) { this.veh = v; const s = v.spec.seat; this.mesh.position.set(s[0], s[1] - .42 + (v.spec.open ? .22 : 0), s[2]); this.mesh.rotation.set(0, 0, 0); this.mesh.scale.setScalar(v.spec.open ? 1 : .8); v.mesh.add(this.mesh); this.mesh.visible = !!v.spec.open; }
  exit() { const v = this.veh; if (!v) return; this.veh = null; this.G.scene.add(this.mesh); this.mesh.visible = true; this.mesh.scale.setScalar(1); for (const [s, f] of [[-1.7, 0], [1.7, 0], [0, -3], [0, 3]]) { const x = v.x - Math.cos(v.h) * s + Math.sin(v.h) * f, z = v.z + Math.sin(v.h) * s + Math.cos(v.h) * f; if (walkable(x, z) && !blockedAt(x, z, .3)) { this.x = x; this.z = z; break; } this.x = v.x; this.z = v.z; } this.y = groundY(this.x, this.z); this.h = v.h; this.sync(); }
  get pos() { return this.veh || this; }
  update(dt, ix, iy, run, jump, yaw) {
    if (this.veh) { poseHuman(this.mesh, this.veh.spec.open ? 'idle' : 'drive', dt); if (this.veh.spec.open) { const u = this.mesh.userData; u.aL.rotation.x = u.aR.rotation.x = -.95; } this.x = this.veh.x; this.z = this.veh.z; this.h = this.veh.h; return; }
    const m = Math.min(1, Math.hypot(ix, iy)), g = groundY(this.x, this.z), max = (run ? 7.6 : 3.4) * (this.hero === 'nara' && run ? 1.2 : 1);
    this.spd = damp(this.spd, m * max, 10, dt);
    if (m > .08) { const fx = Math.sin(yaw), fz = Math.cos(yaw), dx = fx * iy - fz * ix, dz = fz * iy + fx * ix; this.h += angDiff(this.h, Math.atan2(dx, dz)) * (1 - Math.exp(-12 * dt)); }
    const nx = this.x + Math.sin(this.h) * this.spd * dt, nz = this.z + Math.cos(this.h) * this.spd * dt, ok = (x, z) => walkable(x, z) && groundY(x, z) - this.y < .7;
    if (ok(nx, nz)) { this.x = nx; this.z = nz; } else if (ok(nx, this.z)) this.x = nx; else if (ok(this.x, nz)) this.z = nz;
    const p = { x: this.x, z: this.z }; resolve(p, .38, this.y); if (walkable(p.x, p.z)) { this.x = p.x; this.z = p.z; }
    if (jump && this.y <= g + .05) { this.vy = 7; this.G.audio?.sfx('jump'); } this.vy -= 19 * dt; this.y += this.vy * dt; const g2 = groundY(this.x, this.z); if (this.y <= g2 || (this.vy <= 0 && this.y - g2 < .25)) { this.y = g2; this.vy = 0; }
    this.sync(); poseHuman(this.mesh, this.act || (this.y > g2 + .12 ? 'air' : this.spd > 4.6 ? 'run' : this.spd > .4 ? 'walk' : 'idle'), dt, this.spd / 3.2);
  }
}

/* ---------- Lalu lintas (berjalan di lajur kiri) ---------- */
const KINDS = ['gesit', 'badak', 'taksi', 'boks', 'gesit'], _o = new THREE.Object3D(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _c = new THREE.Color();
export class Traffic {
  constructor(G, n) {
    this.G = G; this.cars = []; this.on = true; this.im = {};
    for (let i = 0; i < n; i++) { const kind = KINDS[i % KINDS.length]; this.cars.push({ kind, color: kind === 'taksi' ? '#ffd23e' : kind === 'boks' ? '#f3efe6' : pick(CAR_COLORS)[1], v: 0, stun: 0, x: 0, z: 0, h: 0, cruise: 8 + Math.random() * 4 }); }
    for (const k of new Set(KINDS)) { const L = this.cars.filter(c => c.kind === k), g = carGeos(k), pm = paintMat('#fff'); pm.envMap = paintMat.env || null; this.im[k] = { L, m: [[g.paint, pm], [g.glass, glassMat], [g.trim, trimMat], [g.light, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })]].map(([a, b], i) => { const m = new THREE.InstancedMesh(a, b, L.length); m.frustumCulled = false; m.castShadow = i < 3; G.scene.add(m); if (!i) L.forEach((c, q) => m.setColorAt(q, _c.set(c.color))); return m; }) }; }
    this.cars.forEach(c => this.place(c, true));
  }
  seg(c, i, j, d) { c.i = i; c.j = j; c.d = d; const [dx, dz] = d, x = nodeX(i), z = nodeX(j), lx = dz * 3, lz = -dx * 3; c.p = [[x + lx + dx * 10, z + lz + dz * 10], null, [x + lx + dx * 49, z + lz + dz * 49]]; c.len = 39; c.t = 0; c.turn = false; c.ni = i + dx; c.nj = j + dz; }
  place(c, any) { const P = this.G.player || { x: 0, z: 100 }; for (let k = 0; k < 30; k++) { const i = ri(0, 6), j = ri(0, 6), d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); if (i + d[0] < 0 || i + d[0] > 6 || j + d[1] < 0 || j + d[1] > 6) continue; const x = nodeX(i) + d[0] * 30, z = nodeX(j) + d[1] * 30, D = dist2(x, z, P.x, P.z); if (!any && (D < 85 || D > 175)) continue; if (any && D < 30) continue; if (this.cars.some(o => o !== c && o.p && dist2(o.x, o.z, x, z) < 12)) continue; this.seg(c, i, j, d); c.t = any ? Math.random() * 30 : 0; c.v = 6; c.stun = 0; this.upd(c); return; } if (!c.p) { this.seg(c, 0, 0, [1, 0]); this.upd(c); } }
  upd(c) { const u = clamp(c.t / c.len, 0, 1); let hx, hz; if (c.turn) { const [a, b, e] = c.p; c.x = (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * e[0]; c.z = (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * e[1]; hx = (1 - u) * (b[0] - a[0]) + u * (e[0] - b[0]); hz = (1 - u) * (b[1] - a[1]) + u * (e[1] - b[1]); } else { const [a, , e] = c.p; c.x = lerp(a[0], e[0], u); c.z = lerp(a[1], e[1], u);[hx, hz] = c.d; } c.h = Math.atan2(hx, hz); }
  update(dt, t) {
    const G = this.G, P = G.player.pos, foot = !G.player.veh;
    for (const c of this.cars) {
      if (!this.on) { if (c.y !== -50) c.y = -50; continue; } c.y = 0;
      if (dist2(c.x, c.z, P.x, P.z) > 190) { this.place(c); continue; }
      let tgt = c.turn ? Math.min(6.5, c.cruise) : c.cruise; const fx = Math.sin(c.h), fz = Math.cos(c.h);
      if (!c.turn && c.t > c.len - 14) { const s = lightAt(c.ni, c.nj, c.d[0] ? 'x' : 'z', t); if (s !== 'g') { const rem = c.len - c.t; if (s === 'r' || rem > 5) tgt = Math.min(tgt, Math.max(0, (rem - .6) * 1.1)); } }
      const ahead = (x, z, r) => { const dx = x - c.x, dz = z - c.z, a = dx * fx + dz * fz, b = Math.abs(dx * fz - dz * fx); return a > 0 && a < 11 && b < r ? a : 99; };
      let gap = ahead(P.x, P.z, foot ? 1.9 : 2.2); for (const o of this.cars) if (o !== c) gap = Math.min(gap, ahead(o.x, o.z, 1.9)); for (const o of G.vehicles) if (o !== G.player.veh && !o.dead) gap = Math.min(gap, ahead(o.x, o.z, 1.9)); if (gap < 99) tgt = Math.min(tgt, Math.max(0, (gap - 5.4) * 1.6));
      if (c.stun > 0) { c.stun -= dt; tgt = 0; } c.v = tgt < c.v ? Math.max(tgt, c.v - 16 * dt) : Math.min(tgt, c.v + 5 * dt); c.t += c.v * dt; c.wait = c.v < .3 ? (c.wait || 0) + dt : 0; if (c.wait > 22 && dist2(c.x, c.z, P.x, P.z) > 45) this.place(c);
      if (c.t >= c.len) {
        if (c.turn) { this.seg(c, c.ni, c.nj, c.nd); }
        else { const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => !(d[0] === -c.d[0] && d[1] === -c.d[1]) && c.ni + d[0] >= 0 && c.ni + d[0] <= 6 && c.nj + d[1] >= 0 && c.nj + d[1] <= 6); let nd = c.plan?.length ? c.plan.shift() : pick(o); if (!o.some(d => d[0] === nd[0] && d[1] === nd[1])) nd = pick(o); const x = nodeX(c.ni), z = nodeX(c.nj), a = c.p[2], e = [x + nd[1] * 3 + nd[0] * 10, z - nd[0] * 3 + nd[1] * 10], st = nd[0] === c.d[0]; c.p = [a, st ? [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2] : (c.d[0] ? [e[0], a[1]] : [a[0], e[1]]), e]; c.nd = nd; c.len = dist2(...a, ...e) * (st ? 1 : 1.1); c.t = 0; c.turn = true; }
      }
      this.upd(c);
    }
    for (const k in this.im) { const { L, m } = this.im[k]; L.forEach((c, i) => { _o.position.set(c.x, c.y || 0, c.z); _o.rotation.set(0, c.h, c.stun > 0 ? Math.sin(c.stun * 20) * .03 : 0); _o.updateMatrix(); for (const q of m) q.setMatrixAt(i, _o.matrix); }); for (const q of m) q.instanceMatrix.needsUpdate = true; }
  }
}

/* ---------- Warga ---------- */
const SH = ['#ff5a5f', '#12a79d', '#ffb02e', '#2f7de1', '#7a4fd0', '#ffffff', '#3fae5a', '#ff8fb8'], PN = ['#26345e', '#3a3a44', '#6b5136', '#1f2a44', '#5a5f75'], SK = ['#c98a5c', '#e0ab7f', '#a8683f', '#d79b6c', '#e6b48a'], HR = ['#1d1512', '#3a2318', '#241411', '#7a4fd0', '#12a79d', '#b0357a', '#555'];
export class Crowd {
  constructor(G, n) {
    this.G = G; this.n = n; this.on = true; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), B = f => { const b = new GB(); f(b); return b.build(); };
    const mk = (g, k) => { const m = new THREE.InstancedMesh(g, mat, k); m.frustumCulled = false; m.castShadow = true; G.scene.add(m); return m; };
    this.torso = mk(B(b => b.cap(.2, .34, '#fff', 0, 1.18, 0)), n); this.head = mk(B(b => b.sph(.21, '#fff', 0, 1.76, 0, 1, 1.08, 1, 12).sph(.034, '#221', .08, 1.78, .185).sph(.034, '#221', -.08, 1.78, .185)), n);
    this.hair = [mk(B(b => b.add(new THREE.SphereGeometry(.23, 12, 8, 0, 6.3, 0, 1.45), '#fff', 0, 1.79, -.02, -.32)), n), mk(B(b => b.add(new THREE.SphereGeometry(.245, 14, 9, Math.PI / 2 + .8, Math.PI * 2 - 1.6), '#fff', 0, 1.775, -.02).add(new THREE.SphereGeometry(.245, 14, 5, 0, 6.3, 0, .8), '#fff', 0, 1.775, -.02).add(new THREE.ConeGeometry(.28, .32, 12, 1, true), '#fff', 0, 1.52, 0)), n)];
    this.arm = mk(B(b => b.cap(.062, .4, '#fff', 0, -.22, 0)), n * 2); this.leg = mk(B(b => b.cap(.085, .56, '#fff', 0, -.38, 0).box(.15, .1, .27, '#ddd', 0, -.78, .05)), n * 2);
    this.L = []; for (let i = 0; i < n; i++) { const p = { i, state: 'walk', tm: 0, ph: Math.random() * 6, k: .92 + Math.random() * .16, ask: i % 6 === 0, hijab: i % 3 === 1 }; this.L.push(p); this.tint(p); this.place(p, true); }
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  tint(p) { const i = p.i; const s = _c.set(pick(SH)); this.torso.setColorAt(i, s); this.arm.setColorAt(i * 2, s); this.arm.setColorAt(i * 2 + 1, s); this.head.setColorAt(i, _c.set(pick(SK))); this.hair[0].setColorAt(i, _c.set(pick(HR))); this.hair[1].setColorAt(i, _c.set(pick(SH))); _c.set(pick(PN)); this.leg.setColorAt(i * 2, _c); this.leg.setColorAt(i * 2 + 1, _c); }
  place(p, any) { const P = this.G.player || { x: 0, z: 150 }; for (let k = 0; k < 24; k++) { const r = ri(0, 5), c = ri(0, 5), [x, z] = blk(r, c), D = dist2(x, z, P.x, P.z); if (D > 105 || (!any && D < 45)) continue; p.r = r; p.c = c; p.s = Math.random() * 175; p.dir = Math.random() < .5 ? 1 : -1; p.spd = 1.1 + Math.random() * .8; p.state = 'walk'; p.ox = p.oz = 0; p.done = false; this.at(p); return; } p.r = p.c = 2; p.s = 0; p.dir = 1; p.spd = 1; p.ox = p.oz = 0; this.at(p); }
  at(p) { const h = 21.4, L = 2 * h; p.s = (p.s + 8 * h) % (8 * h); const e = Math.floor(p.s / L), u = p.s - e * L - h, [cx, cz] = blk(p.r, p.c); let x, z, a; if (e === 0) [x, z, a] = [u, -h, Math.PI / 2]; else if (e === 1) [x, z, a] = [h, u, 0]; else if (e === 2) [x, z, a] = [-u, h, -Math.PI / 2]; else [x, z, a] = [-h, -u, Math.PI]; p.x = cx + x + p.ox; p.z = cz + z + p.oz; p.h = a + (p.dir < 0 ? Math.PI : 0); }
  update(dt) {
    const G = this.G, P = G.player.pos, V = G.player.veh, vs = V ? V.speed : 0; let near = null, nd = 3.2;
    for (const p of this.L) {
      const D = dist2(p.x, p.z, P.x, P.z); if (D > 115) this.place(p); p.y = .15; p.tilt = 0;
      if (p.state === 'walk') {
        if (V && D < 7 && vs > 4) { const fx = V.vx / vs, fz = V.vz / vs, ax = (p.x - V.x) * fx + (p.z - V.z) * fz, lat = (p.x - V.x) * fz - (p.z - V.z) * fx; if (D < 1.7) { p.state = 'dizzy'; p.tm = 3.2; const s = Math.sign(lat) || 1; p.kx = fz * s * 3; p.kz = -fx * s * 3; G.onViolation?.('ped', p); } else if (ax > 0 && Math.abs(lat) < 2.6) { p.state = 'hop'; p.tm = .45; const s = Math.sign(lat) || 1; p.kx = fz * s * 5; p.kz = -fx * s * 5; G.audio?.sfx('hop'); } }
        else if (!V && D < 2.6 && p.ask && !p.done) { p.h += angDiff(p.h, Math.atan2(P.x - p.x, P.z - p.z)) * Math.min(1, dt * 6); p.idle = true; } else { p.idle = false; p.s += p.dir * p.spd * dt; p.ox *= 1 - dt; p.oz *= 1 - dt; this.at(p); }
      } else { p.tm -= dt; const f = p.state === 'hop' ? 1 : Math.max(0, p.tm - 2.6); p.ox += p.kx * dt * f; p.oz += p.kz * dt * f; const h = p.h; this.at(p); p.h = h; if (p.state === 'hop') p.y += Math.sin((.45 - p.tm) / .45 * Math.PI) * .7; else { p.tilt = p.tm > .5 ? -1.35 : -1.35 * p.tm * 2; p.y += .1; } if (p.tm <= 0) p.state = 'walk'; }
      if (p.ask && !p.done && !V && D < nd) { nd = D; near = p; }
      p.ph += dt * p.spd * 5; const i = p.i, sw = p.state === 'walk' && !p.idle ? Math.sin(p.ph) * .6 : 0; _o.position.set(p.x, this.on ? p.y : -50, p.z); _o.rotation.set(p.tilt, p.h, 0, 'YXZ'); _o.scale.setScalar(p.k); _o.updateMatrix(); const M = _o.matrix;
      this.torso.setMatrixAt(i, M); this.head.setMatrixAt(i, M); this.hair[p.hijab ? 1 : 0].setMatrixAt(i, M); this.hair[p.hijab ? 0 : 1].setMatrixAt(i, this.zero);
      for (const s of [0, 1]) { const g = s ? 1 : -1; _m.makeRotationX(p.state === 'hop' ? -2.6 : -sw * g); _m.setPosition(g * .26, 1.4, 0); this.arm.setMatrixAt(i * 2 + s, _m2.multiplyMatrices(M, _m)); _m.makeRotationX(sw * g); _m.setPosition(g * .1, .9, 0); this.leg.setMatrixAt(i * 2 + s, _m2.multiplyMatrices(M, _m)); }
    }
    for (const m of [this.torso, this.head, ...this.hair, this.arm, this.leg]) m.instanceMatrix.needsUpdate = true; this.near = near;
  }
}

/* ---------- Patroli: mengejar pelanggar, tanpa kekerasan ---------- */
export class Police {
  constructor(G) { this.G = G; this.L = []; this.heat = 0; this.calm = 0; this.hold = 0; }
  get stars() { return Math.min(5, Math.floor(this.heat + .001)); }
  add(v) { this.heat = Math.min(5, this.heat + v); this.calm = 0; }
  clear() { this.heat = 0; this.calm = 0; this.hold = 0; for (const c of this.L) c.leave = true; }
  spawn() { const P = this.G.player; let best = null; for (let k = 0; k < 40; k++) { const i = ri(0, 6), j = ri(0, 6), D = dist2(nodeX(i), nodeX(j), P.x, P.z); if (D > 55 && D < 115 && !this.L.some(c => dist2(c.x, c.z, nodeX(i), nodeX(j)) < 10)) { best = [nodeX(i), nodeX(j)]; break; } } if (!best) return; const v = new Vehicle(this.G, 'polisi', '#f3efe6', best[0], best[1], Math.random() * 6); v.rt = 0; v.stuck = 0; this.L.push(v); }
  update(dt, t) {
    const G = this.G, P = G.player.pos, stars = this.stars, want = stars ? Math.min(3, Math.ceil(stars * .7)) : 0; const act = this.L.filter(c => !c.leave).length; if (act < want && !G.frozen) { this.sp = (this.sp || 0) + dt; if (this.sp > 1.2) { this.sp = 0; this.spawn(); } }
    let close = 99;
    for (const c of this.L) {
      const D = dist2(c.x, c.z, P.x, P.z), si = c.mesh.userData.siren, b = Math.floor(t * 6) % 2, on = !c.leave && stars; si[0].material.color.set(on && b ? '#ff2b3c' : '#4a1018'); si[1].material.color.set(on && !b ? '#2b7bff' : '#101f4a');
      if (c.leave) { if (D > 90 || (c.lt = (c.lt || 0) + dt) > 25) { c.dispose(); continue; } } else close = Math.min(close, D);
      if (G.frozen) continue; c.rt -= dt; if (c.rt <= 0 || !c.path) { c.rt = .6; if (c.leave) c.goal = c.goal || [nodeX(c.x > P.x ? 6 : 0), nodeX(c.z > P.z ? 6 : 0)]; const g = c.leave ? c.goal : [P.x, P.z]; c.path = route(c.x, c.z, ...g); }
      let tx = P.x, tz = P.z; if (c.leave || D > 26) { let q = c.path.find((p, i) => i > 0 && dist2(c.x, c.z, ...p) > 7) || c.path.at(-1);[tx, tz] = q; }
      const a = angDiff(c.h, Math.atan2(tx - c.x, tz - c.z)); let thr = Math.abs(a) > 1.2 ? .35 : 1; const mx = c.leave ? .4 : .55 + stars * .055; if (!c.leave && D < 11 && G.player.pos.speed < 5) thr = D < 7.5 ? -1 : 0; if (c.back > 0) { c.back -= dt; c.drive(dt, -1, Math.sign(a), false, mx); } else { if (thr < 0 && c.fwd < .5) { c.vx *= .8; c.vz *= .8; thr = 0; } c.drive(dt, thr, clamp(-a * 2.2, -1, 1), false, mx); }
      if (c.speed < 1 && D > 13) { c.stuck += dt; if (c.stuck > 1.4) { c.stuck = 0; c.back = .9; c.bk = (c.bk || 0) + 1; if (c.bk > 3 && D > 50) { c.dispose(); } } } else c.stuck = 0;
    }
    this.L = this.L.filter(c => !c.dead); this.close = close;
    if (stars) { if (close > 45) { this.calm += dt; if (this.calm > 5.5) { this.calm = 0; this.heat = Math.max(0, Math.floor(this.heat) - 1); if (!this.stars) { this.clear(); G.onEvaded?.(); } } } else this.calm = Math.max(0, this.calm - dt * 2); const sp = G.player.veh ? G.player.veh.speed : G.player.spd * .6; if (close < 9.5 && sp < 3.2) { this.hold += dt; if (this.hold > 2.4) { this.hold = 0; G.onBusted?.(); } } else this.hold = Math.max(0, this.hold - dt); }
    else if (this.heat > 0) this.heat = Math.max(0, this.heat - dt * .02);
  }
}

/* ---------- Kamera orang ketiga ---------- */
export class Cam {
  constructor(cam) { this.c = cam; this.yaw = Math.PI; this.pit = .26; this.d = 5.5; this.off = 0; this.idle = 9; this.look = new THREE.Vector3(8, 1.5, 192); this.shake = 0; this.zoom = 1; }
  drag(dx, dy) { this.idle = 0; this.yaw -= dx * .0052; this.pit = clamp(this.pit + dy * .0036, -.12, 1.15); }
  update(dt, P, moving) {
    this.idle += dt; const V = P.veh, sp = V ? V.speed : P.spd;
    if (V) { if (this.idle > 1.1 && V.speed > 2) { this.yaw += angDiff(this.yaw, V.fwd < -2 ? V.h + Math.PI : V.h) * (1 - Math.exp(-3.2 * dt)); this.pit = damp(this.pit, .24, 2, dt); } }
    else if (this.idle > 1.4 && moving) { const a = angDiff(this.yaw, P.h); if (Math.abs(a) < 2.4) this.yaw += a * (1 - Math.exp(-1.3 * dt)); }
    const D = (V ? (V.kind === 'boks' ? 9.5 : 7.4) + sp * .085 : 4.9) * this.zoom, H = V ? 1.5 : 1.55, tx = P.x, ty = (V ? V.y : P.y) + H, tz = P.z; this.look.x = damp(this.look.x, tx, 18, dt); this.look.y = damp(this.look.y, ty, 10, dt); this.look.z = damp(this.look.z, tz, 18, dt); if (dist2(this.look.x, this.look.z, tx, tz) > 12) this.look.set(tx, ty, tz);
    const cp = Math.cos(this.pit), dx = -Math.sin(this.yaw) * cp, dy = Math.sin(this.pit), dz = -Math.cos(this.yaw) * cp; let d = D; for (let k = 1; k <= 12; k++) { const q = D * k / 12; if (blockedAt(this.look.x + dx * q, this.look.z + dz * q, this.look.y + dy * q)) { d = Math.max(1.2, q - D / 12 - .2); break; } }
    this.d = d < this.d ? damp(this.d, d, 22, dt) : damp(this.d, d, 4, dt); const s = this.shake; this.shake = damp(s, 0, 7, dt); this.c.position.set(this.look.x + dx * this.d + (Math.random() - .5) * s, Math.max(.4, this.look.y + dy * this.d + (Math.random() - .5) * s), this.look.z + dz * this.d); this.c.lookAt(this.look.x, this.look.y + .25, this.look.z);
    const f = 60 + clamp(sp - 8, 0, 26) * .55 * (V ? 1 : 0); if (Math.abs(this.c.fov - f) > .1) { this.c.fov = damp(this.c.fov, f, 4, dt); this.c.updateProjectionMatrix(); }
  }
}
