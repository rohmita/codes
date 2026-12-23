// Peta kota: jaringan jalan, blok, bangunan, pepohonan. Utara = -Z, timur = +X. Satuan meter.
import * as THREE from 'three';
import { rng, clamp, hyp, TAU, PI } from './util.js';
import { Batch } from './batch.js';
import { M } from './mat.js';
import { NSIGN, radial, plateSign } from './tex.js';
import { buildLandmarks } from './landmarks.js';

export const VX = [-360, -180, 0, 180, 360, 540], HZ = [-540, -400, -250, -90, 70, 220, 500, 680, 800];
export const hwV = i => i === 2 ? 5.5 : 7.5, HW = 7.5, RIV = [250, 290], RAIL = -325;
export const BOUND = [-430, -610, 610, 870];
const gapV = (i, j) => i === 2 && (j === 5 || j === 6); // sumbu imajiner tertutup Kraton
export const VN = ['Jl. Wates Lama', 'Jl. Bhayangkara', 'Jl. Malioboro', 'Jl. Mataram', 'Jl. Timoho', 'Ring Road Timur'], HN = ['Ring Road Utara', 'Jl. Sudirman', 'Jl. Pasar Kembang', 'Jl. Sosrowijayan', 'Jl. Suryatmajan', 'Jl. Senopati', 'Jl. Mantrigawen', 'Jl. Mayjen Sutoyo', 'Ring Road Selatan'];

// ---------- graf jalan ----------
export const nodes = [], edges = [];
export const nid = (i, j) => j * VX.length + i;
HZ.forEach((z, j) => VX.forEach((x, i) => nodes.push({ id: nid(i, j), x, z, i, j, out: [] })));
const addE = (a, b, hw, oneway, name) => {
  const A = nodes[a], B = nodes[b], L = hyp(B.x - A.x, B.z - A.z), dx = (B.x - A.x) / L, dz = (B.z - A.z) / L, e = { a, b, L, dx, dz, hw, oneway, name, id: edges.length };
  edges.push(e); A.out.push(e); return e;
};
VX.forEach((x, i) => { for (let j = 0; j < HZ.length - 1; j++) if (!gapV(i, j)) { const ow = i === 2 && (j >= 2 && j <= 4); addE(nid(i, j), nid(i, j + 1), hwV(i), ow, VN[i]); if (!ow) addE(nid(i, j + 1), nid(i, j), hwV(i), false, VN[i]); } });
HZ.forEach((z, j) => { for (let i = 0; i < VX.length - 1; i++) { addE(nid(i, j), nid(i + 1, j), HW, false, HN[j]); addE(nid(i + 1, j), nid(i, j), HW, false, HN[j]); } });
export function streetAt(x, z) { let b = 14, n = ''; VX.forEach((X, i) => { const d = Math.abs(x - X), j = HZ.findIndex(q => q > z) - 1; if (d < b && j >= 0 && !gapV(i, j)) { b = d; n = i === 2 && j < 2 ? 'Jl. Margo Utomo' : i === 2 && j > 6 ? 'Jl. Gading' : VN[i]; } }); HZ.forEach((Z, j) => { const d = Math.abs(z - Z); if (d < b) { b = d; n = HN[j]; } }); return n; }
export function onRoad(x, z, pad = 0) {
  for (let j = 0; j < HZ.length; j++) if (Math.abs(z - HZ[j]) < HW + pad && x > VX[0] - HW && x < VX[5] + HW) return true;
  for (let i = 0; i < VX.length; i++) if (Math.abs(x - VX[i]) < hwV(i) + pad && z > HZ[0] - HW && z < HZ[8] + HW) { const j = HZ.findIndex(q => q > z) - 1; return !(j >= 0 && gapV(i, j)); }
  return hyp(x, z - HZ[1]) < 15 + pad;
}
/** Titik terdekat pada jaringan jalan. */
export function nearestEdge(x, z) { let best = null, bd = 1e9, bs = 0; for (const e of edges) { const A = nodes[e.a], s = clamp((x - A.x) * e.dx + (z - A.z) * e.dz, 0, e.L), d = hyp(A.x + e.dx * s - x, A.z + e.dz * s - z); if (d < bd) { bd = d; best = e; bs = s; } } return { e: best, s: bs, d: bd }; }
/** Dijkstra kecil: daftar titik belok dari A ke B. */
export function route(x, z, tx, tz, strict) {
  const S = nearestEdge(x, z), T = nearestEdge(tx, tz), D = nodes.map(() => 1e9), prev = {}, done = new Set();
  const pa = (e, s) => ({ x: nodes[e.a].x + e.dx * s, z: nodes[e.a].z + e.dz * s });
  if (S.e.id === T.e.id || (S.e.a === T.e.b && S.e.b === T.e.a)) return [pa(S.e, S.s), pa(T.e, T.s), { x: tx, z: tz }];
  D[S.e.b] = S.e.L - S.s; if (!S.e.oneway || !strict) D[S.e.a] = S.s;
  for (;;) { let u = -1, m = 1e9; D.forEach((d, i) => { if (!done.has(i) && d < m) { m = d; u = i; } }); if (u < 0) break; done.add(u); for (const e of nodes[u].out) if (D[u] + e.L < D[e.b]) { D[e.b] = D[u] + e.L; prev[e.b] = u; } }
  let c = D[T.e.a] + T.s < D[T.e.b] + T.e.L - T.s ? T.e.a : T.e.b; const p = [{ x: tx, z: tz }, pa(T.e, T.s)]; for (let g = 0; c !== undefined && g < 60; g++) { p.push({ x: nodes[c].x, z: nodes[c].z }); c = prev[c]; } p.push(pa(S.e, S.s)); return p.reverse();
}

// ---------- tabrakan ----------
const CELL = 16, grid = new Map(); export const cols = [];
export function addCol(x0, z0, x1, z1, h, y0 = 0) {
  const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h, y0 }; cols.push(c);
  for (let i = Math.floor(c.x0 / CELL); i <= Math.floor(c.x1 / CELL); i++) for (let j = Math.floor(c.z0 / CELL); j <= Math.floor(c.z1 / CELL); j++) { const k = i * 4096 + j; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c); }
  return c;
}
const none = []; export const colsAt = (x, z) => grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || none;
/** Dorong lingkaran keluar dari tembok. Balikkan normal bila kena. */
export function pushOut(o, r, y = 0, ht = 1.6) {
  let hit = null; const seen = [];
  for (const [ax, az] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { const L = colsAt(o.x + ax, o.z + az); if (seen.includes(L)) continue; seen.push(L);
    for (const c of L) {
      if (y >= c.h - .35 || y + ht < c.y0) continue; const px = clamp(o.x, c.x0, c.x1), pz = clamp(o.z, c.z0, c.z1), dx = o.x - px, dz = o.z - pz, d = hyp(dx, dz); if (d >= r) continue;
      if (d > 1e-4) { hit = { nx: dx / d, nz: dz / d, c, d: r - d }; } else { const a = [o.x - c.x0, c.x1 - o.x, o.z - c.z0, c.z1 - o.z], m = Math.min(...a), k = a.indexOf(m); hit = { nx: k === 0 ? -1 : k === 1 ? 1 : 0, nz: k === 2 ? -1 : k === 3 ? 1 : 0, c, d: m + r }; }
      o.x += hit.nx * hit.d; o.z += hit.nz * hit.d;
    } }
  return hit;
}
export function blocked(x, y, z) { for (const c of colsAt(x, z)) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < c.h && y > c.y0) return c; return null; }
export function los(ax, az, bx, bz, y = 1.4) { const d = hyp(bx - ax, bz - az), n = Math.ceil(d / 1.5); for (let i = 1; i < n; i++) { const t = i / n; if (blocked(ax + (bx - ax) * t, y, az + (bz - az) * t)) return false; } return true; }
export const inRiver = (x, z) => x > RIV[0] && x < RIV[1] && !HZ.some(h => Math.abs(z - h) < HW + 1.5) && Math.abs(z) < 900;
export function groundY(x, z, y = 9) {
  let g; if (inRiver(x, z)) g = -4.4; else if (x < VX[0] - 7.5 || x > VX[5] + 7.5 || z < HZ[0] - 7.5 || z > HZ[8] + 7.5) g = 0; else g = onRoad(x, z) ? 0 : .18;
  for (const c of colsAt(x, z)) if (c.h <= y + .4 && c.h > g && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) g = c.h; return g;
}

// ---------- pembangun ----------
export function buildCity(scene, q) {
  const R = rng(2025), W = { lamps: [], poi: {}, blocks: [], trees: { broad: [], beringin: [], palm: [], shrub: [] }, rice: [], lights: null, benches: [], stalls: [], parked: [], walks: [], detail: [], props: [], updaters: [] };
  const wallC = ['#efe6d2', '#e9dcc0', '#dfe6e2', '#f1d9b5', '#cfdccb', '#e6c9b4', '#d8dfe8', '#f4efe2', '#e8d28f', '#c7d6d8', '#d9b9a0', '#eee7da'], bold = ['#4f8479', '#c7a259', '#b46d59', '#607b9b', '#8ca06a', '#b9858f', '#d0b967', '#6e6083'], roofC = ['#ffffff', '#e6d2c6', '#cdb5a8', '#fff0e4', '#b9a69c'];
  const warm = ['#ffc977', '#ffb458', '#ffe0ad', '#dff0ff', '#ffd08a'], win = () => R() < .55 ? R.pick(warm) : (R() < .3 ? '#3a2a18' : '#000000');
  let B, D; const pushB = () => { B = new Batch(); D = new Batch(); }, both = (x, z, ry) => { B.at(x, z, ry, .18); D.at(x, z, ry, .18); };
  const signUV = i => { const x = i % 4, y = Math.floor(i / 4); return [x / 4 + .003, 1 - (y + 1) / 8 + .003, (x + 1) / 4 - .003, 1 - y / 8 - .003]; };
  const sign = (bt, x, y, z, w, h, i, two) => { bt.box('plain', x, y, z - .06, w + .08, h + .08, .1, 0x3a3a3c); bt.quad('sign', [x - w / 2, y + .04, z], [x + w / 2, y + .04, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], 0xffffff, signUV(i)); if (two) bt.quad('sign', [x + w / 2, y + .04, z - .12], [x - w / 2, y + .04, z - .12], [x - w / 2, y + h, z - .12], [x + w / 2, y + h, z - .12], 0xffffff, signUV(i)); };
  const window_ = (x, y, z, w, h, fr = 0xf4f0e6, style = 0) => {
    B.quad('win', [x - w / 2, y, z + .015], [x + w / 2, y, z + .015], [x + w / 2, y + h, z + .015], [x - w / 2, y + h, z + .015], win());
    D.box('plain', x - w / 2, y - .04, z + .05, .09, h + .08, .12, fr); D.box('plain', x + w / 2, y - .04, z + .05, .09, h + .08, .12, fr); D.box('plain', x, y + h, z + .05, w + .1, .09, .12, fr); D.box('plain', x, y - .1, z + .1, w + .24, .1, .26, fr); D.box('plain', x, y, z + .04, .05, h, .06, fr);
    if (style === 1) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) D.box('plain', x + s * (w / 2 + .3), y + k * h / 6, z + .06, .5, h / 6 - .04, .07, 0x2f6b55);
    if (style === 2) D.taper('concrete', x, y + h + .12, z + .32, w + .5, .7, w + .5, .5, .09, 0xffffff);
  };
  function water(x, y, z, c) { D.cyl('plain', x, y, z, .5, .5, 1.25, 10, c); D.cyl('plain', x, y + 1.25, z, .5, .18, .22, 10, c); for (const [a, b] of [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]]) D.box('metal', x + a, y - .7, z + b, .07, .7, .07, 0x777777); }

  /** Ruko: depan di z=0 menghadap +z, badan ke arah -z. */
  function ruko(w, d, fl, o = {}) {
    const st = o.st ?? R.i(0, 3), col = o.col || (R() < .22 ? R.pick(bold) : R.pick(wallC)), h1 = 3.9, hf = 3.3, H = h1 + (fl - 1) * hf, mat = st === 3 && R() < .5 ? 'brick' : 'plaster', tr = st === 1 ? 0xffffff : R.pick([0xf3eee2, 0x6b5a48, 0xd8d2c4, 0x465a55]);
    const [ax, az] = B.w(-w / 2, 0), [bx, bz] = B.w(w / 2, -d); addCol(ax, az, bx, bz, H + 1);
    B.box(mat, 0, h1, -d / 2, w, H - h1, d, col, 'd'); B.box(mat, 0, 0, -d / 2 - .6, w, h1, d - 1.2, col, 'fud');
    { const dc = R.pick(['#6d655a', '#4f5b57', '#7a4a38', '#8a8478']); for (const s of [-1, 1]) B.box('plaster', s * (w / 2 + .01), 0, -d / 2, .1, 1.05, d, dc, 'd'); B.box('plaster', 0, 0, -d - .01, w, 1.05, .1, dc, 'd'); for (const s of [-1, 1]) D.box('plaster', s * (w / 2 + .02), h1 - .12, -d / 2, .16, .2, d, tr); }
    for (const s of [-1, 1]) B.box(mat, s * (w / 2 - .22), 0, -.6, .44, h1, 1.2, tr, 'ud'); B.quad('concrete', [-w / 2, h1, -1.2], [w / 2, h1, -1.2], [w / 2, h1, 0], [-w / 2, h1, 0], 0xb8b0a4);
    // lantai dasar: rolling door atau toko terbuka
    const kind = R.i(0, 7), n = Math.max(1, Math.round((w - .9) / 3.2)), bw = (w - .88) / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + .44 + bw * (i + .5);
      if (i) B.box(mat, x - bw / 2, 0, -1.1, .22, h1, .24, tr, 'ud');
      if (R() < (o.open ?? .62)) {
        B.shop([x - bw / 2, 0, -1.19], [x + bw / 2, 0, -1.19], [x + bw / 2, h1, -1.19], [x - bw / 2, h1, -1.19], kind);
        if (R() < .35) for (let k = 0; k < 3; k++) D.box('cloth', x - bw * .3 + k * bw * .3, .82, -.38, bw * .2, .14, .4, R.pick(['#8c2b22', '#d9b36a', '#24425f', '#e9dfc6', '#3c6a4d']));
        if (R() < .4) D.box('wood', x, 0, -.35, bw * .7, .82, .6, 0xc79a6a);
      } else B.quad('roller', [x - bw / 2, 0, -1.0], [x + bw / 2, 0, -1.0], [x + bw / 2, h1, -1.0], [x - bw / 2, h1, -1.0], R.pick(['#9fb0b5', '#b9b2a2', '#6f8f87', '#a65a42', '#5c7391', '#cfcac0']));
    }
    // kanopi + papan
    const cw = w - .3, cz = o.malio ? 2.6 : R.r(1.2, 1.9);
    if (st !== 1 || o.malio) { const N = Math.round(cw / .5), a = R.pick(['#a8332a', '#2e6b56', '#2a4d7a', '#c98f2c', '#7c5a3c']), solid = R() < .5; if (solid) { D.quad('roller', [-cw / 2, h1 - .75, cz], [cw / 2, h1 - .75, cz], [cw / 2, h1 - .1, .02], [-cw / 2, h1 - .1, .02], a); D.quad('plain', [cw / 2, h1 - .77, cz], [-cw / 2, h1 - .77, cz], [-cw / 2, h1 - .12, .02], [cw / 2, h1 - .12, .02], 0x55504a); } else for (let i = 0; i < N; i++) { const x0 = -cw / 2 + i * cw / N, x1 = x0 + cw / N, c = i % 2 ? '#efe7d4' : a; D.quad('cloth', [x0, h1 - .75, cz], [x1, h1 - .75, cz], [x1, h1 - .1, .02], [x0, h1 - .1, .02], c); D.quad('cloth', [x0, h1 - .98, cz], [x1, h1 - .98, cz], [x1, h1 - .75, cz], [x0, h1 - .75, cz], c); } if (o.malio) for (const s of [-1, 1]) D.box('metal', s * (cw / 2 - .1), 0, cz - .1, .08, h1 - .75, .08, 0x33443e); }
    const si = R.i(0, NSIGN - 1), sw = Math.min(w * .72, 6.4); sign(D, R.r(-.1, .1) * w, h1 + .02, .34, sw, Math.min(sw * .27, 1.12), si);
    if (R() < (o.malio ? .9 : .4)) { D.at(...B.w((R() < .5 ? -1 : 1) * (w / 2 - .5), 1.0), B.ry + PI / 2, .18); sign(D, 0, h1 + 1.2, .06, 1.7, .95, R.i(0, NSIGN - 1), true); D.at(B.ox, B.oz, B.ry, .18); }
    // lantai atas
    const nw = Math.max(2, Math.round(w / 2.5)), gw = w / nw, ww = st === 2 ? gw * .8 : 1.15, wh = st === 1 ? 1.9 : 1.55;
    for (let f = 1; f < fl; f++) {
      const y = h1 + (f - 1) * hf + (f === 1 ? 1.25 : .85); if (f > 1) D.box('plain', 0, y - .95, .05, w, .16, .14, tr);
      for (let i = 0; i < nw; i++) window_(-w / 2 + gw * (i + .5), y, 0, ww, wh - (f === 1 ? .15 : 0), tr, st === 1 ? 1 : st === 0 ? 2 : 0);
      if (st === 2 && f > 1) { D.box('concrete', 0, y - .95, .55, w * .92, .12, 1.1, 0xffffff); for (let i = 0; i <= 14; i++) D.box('metal', -w * .45 + i * w * .9 / 14, y - .83, 1.05, .03, .9, .03, 0x2a2a2c); D.box('metal', 0, y + .05, 1.05, w * .92, .05, .05, 0x2a2a2c); }
      for (let i = 0; i < nw; i++) if (f > 1 && R() < .4) { const x = -w / 2 + gw * i + .12; D.box('plain', x + .3, y - .75, .26, .8, .56, .36, 0xdedcd4); D.cyl('plain', x + .3, y - .72, .3, .02, .02, .01, 6, 0x333333); D.box('metal', x + .3, y - .7, .445, .46, .46, .01, 0x2c2e30); }
      // sisi belakang & samping
      if (0) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const z = -d * (.3 + k * .35), X = s * (w / 2 + .012), a = [X, y, z + s * .55], b = [X, y, z - s * .55]; B.quad('win', a, b, [X, y + 1.3, z - s * .55], [X, y + 1.3, z + s * .55], win()); }
    }
    // sisi samping: jendela tiap lantai atau baliho
    for (const s of [-1, 1]) { const X = s * (w / 2 + .03); if (R() < .3 && fl > 1) { const k = R.i(0, 3), L = Math.min(d * .62, 7.6), z = -d / 2, y0 = h1 - .4, q = 1 - (k + 1) / 4; D.quad('board', [X + s * .06, y0, z + s * L / 2], [X + s * .06, y0, z - s * L / 2], [X + s * .06, y0 + L / 2, z - s * L / 2], [X + s * .06, y0 + L / 2, z + s * L / 2], 0xffffff, [0, q, 1, q + .25]); D.box('plain', X, y0 - .1, z, .1, L / 2 + .2, L + .2, 0x3a3a3c); } else for (let f = 0; f < fl; f++) for (let k = 0; k < 3; k++) { const y = f ? h1 + (f - 1) * hf + .9 : 1.3, z = -d * (.2 + k * .3); D.box('plain', X, y - .1, z, .16, 1.62, 1.32, tr); const U = X + s * .09; D.quad('win', [U, y, z + s * .56], [U, y, z - s * .56], [U, y + 1.4, z - s * .56], [U, y + 1.4, z + s * .56], win()); if (R() < .4) D.taper('concrete', X + s * .3, y + 1.6, z, .7, 1.5, .5, 1.5, .1, 0xffffff); } D.cyl('plain', X + s * .05, .1, -d + .6, .06, .06, H - .3, 6, 0xd8d4c8); }
    // atap
    if (st === 1) { D.box('plain', 0, H - .1, .18, w + .2, .3, .4, tr); D.box('plain', 0, H + .2, .06, w, .7, .24, col); D.taper('plain', 0, H + .9, .06, w * .4, .24, w * .16, .24, .7, col); B.gable('roof', mat, 0, H + .1, -d / 2, w - .2, d - .5, 2.1, .1, R.pick(roofC), col); }
    else if (R() < .35 && fl < 4) B.gable('roof', mat, 0, H, -d / 2, w, d, R.r(1.6, 2.4), .45, R.pick(roofC), col);
    else {
      for (const [x, z, a, b] of [[0, -.1, w, .2], [0, -d + .1, w, .2], [-w / 2 + .1, -d / 2, .2, d], [w / 2 - .1, -d / 2, .2, d]]) B.box(mat, x, H, z, a, .95, b, col, 'd'); D.box('plain', 0, H + .95, -.08, w + .1, .1, .36, tr);
      if (R() < .75) water(R.r(-w * .3, w * .3), H + .7, -d * R.r(.4, .8), R.pick(['#d8662a', '#2a6ea8', '#c9ccce', '#e4742e'])); if (R() < .4) { B.box(mat, w * .2, H, -d * .7, 2.8, 2.5, 3, col, 'd'); B.box('concrete', w * .2, H + 2.5, -d * .7, 3.3, .12, 3.5); }
      if (R() < .5) { const x = R.r(-w * .3, w * .3); D.cyl('metal', x, H, -d * .3, .03, .02, 4, 5, 0x888888); for (let k = 0; k < 4; k++) D.box('metal', x, H + 3 + k * .25, -d * .3, .9 - k * .12, .02, .02, 0x999999); }
    }
    return H;
  }
  function tower(w, d, fl) {
    const H = 5 + fl * 3.4, c = R.pick(['#e8e2d4', '#d3dadd', '#cbb89c', '#f0ece2']), g = R.pick([0x4d6a70, 0x7b5a3c, 0xffffff]); const [ax, az] = B.w(-w / 2, 0), [bx, bz] = B.w(w / 2, -d); addCol(ax, az, bx, bz, H);
    B.box('plaster', 0, 5, -d / 2, w, H - 5, d, c); B.box('plaster', 0, 0, -d / 2 - 1.5, w - 2, 5, d - 3, c, 'ud'); for (let i = 0; i < 5; i++) B.cyl('plaster', -w / 2 + .6 + i * (w - 1.2) / 4, 0, -.7, .38, .38, 5, 10, 0xffffff, false);
    B.shop([-w / 2 + 1, 0, -2.95], [w / 2 - 1, 0, -2.95], [w / 2 - 1, 4.6, -2.95], [-w / 2 + 1, 4.6, -2.95], 7); B.box('concrete', 0, 4.6, 1.2, w * .5, .35, 5, 0xffffff); sign(D, 0, 5, 3.7, 6, 1.6, 15);
    const F = (len, fn) => { const n = Math.floor(len / 2.6); for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) fn(-len / 2 + (i + .5) * len / n, 5.9 + f * 3.4); };
    F(w - 1, (x, y) => { B.quad('win', [x - .85, y, .015], [x + .85, y, .015], [x + .85, y + 1.9, .015], [x - .85, y + 1.9, .015], win()); D.box('plain', x, y - .3, .22, 2.2, .18, .5, g); B.quad('win', [x + .85, y, -d - .015], [x - .85, y, -d - .015], [x - .85, y + 1.9, -d - .015], [x + .85, y + 1.9, -d - .015], win()); });
    F(d - 1, (z, y) => { for (const s of [-1, 1]) { const X = s * (w / 2 + .015); B.quad('win', [X, y, -d / 2 + z + s * .8], [X, y, -d / 2 + z - s * .8], [X, y + 1.9, -d / 2 + z - s * .8], [X, y + 1.9, -d / 2 + z + s * .8], win()); } });
    B.box('plaster', 0, H, -d / 2, w * .5, 3, d * .5, c, 'd'); B.taper('roof', 0, H + 3, -d / 2, w * .56, d * .56, w * .3, .3, 3, 0xffffff, 'd'); for (const [x, z, a, b] of [[0, -.15, w, .3], [0, -d + .15, w, .3], [-w / 2 + .15, -d / 2, .3, d], [w / 2 - .15, -d / 2, .3, d]]) B.box('plaster', x, H, z, a, 1.1, b, g, 'd');
  }
  function house(w, d, o = {}) {
    const c = o.bold ? R.pick(bold) : R() < .3 ? R.pick(bold) : R.pick(wallC), two = R() < (o.two ?? .2), H = two ? 6.2 : R.r(3, 3.5), rc = R.pick(roofC), [ax, az] = B.w(-w / 2, 0), [bx, bz] = B.w(w / 2, -d); addCol(ax, az, bx, bz, H + 1.2);
    B.box('plaster', 0, 0, -d / 2, w, H, d, c, 'ud');
    for (let f = 0; f < (two ? 2 : 1); f++) { const y = f * 3.1; window_(-w * .28, y + 1, 0, 1.1, 1.3, 0x5a3d28); if (!f) { B.quad('wood', [w * .1, 0, .02], [w * .1 + 1, 0, .02], [w * .1 + 1, 2.15, .02], [w * .1, 2.15, .02], R.pick(['#ffffff', '#6c9a88', '#b06a48'])); D.box('plain', w * .1 + .5, 2.15, .05, 1.2, .1, .12, 0x5a3d28); } window_(w * .36, y + 1, 0, .8, 1.3, 0x5a3d28); for (const s of [-1, 1]) { const X = s * (w / 2 + .012), z = -d / 2; B.quad('win', [X, y + 1.1, z + s * .5], [X, y + 1.1, z - s * .5], [X, y + 2.2, z - s * .5], [X, y + 2.2, z + s * .5], win()); } }
    const t = R(); if (t < .5) B.gable('roof', 'plaster', 0, H, -d / 2, w, d, d * .26, .55, rc, c); else if (t < .85) { B.taper('roof', 0, H - .25, -d / 2, w + 1.3, d + 1.3, w * .4, .25, d * .33, rc, 'd'); B.box('roof', 0, H - .3 + d * .33, -d / 2, w * .42, .2, .32, rc); } else { B.taper('roof', 0, H - .3, -d / 2, w + 1.8, d + 1.8, w * .55, d * .55, 1.0, rc, 'd'); B.taper('roof', 0, H + .7, -d / 2, w * .58, d * .58, w * .26, .25, 2.2, rc, 'd'); }
    D.quad('roof', [-w * .4, H - 1.0, 1.7], [w * .5, H - 1.0, 1.7], [w * .5, H - .35, 0], [-w * .4, H - .35, 0], rc); for (const x of [-w * .38, w * .48]) D.box('wood', x, 0, 1.6, .12, H - 1.0, .12, 0xffffff);
    if (R() < .3) water(w * .3, H + 1.4, -d * .85, '#d8662a'); if (R() < .35) { const x0 = -w * .4; for (let k = 0; k < 5; k++) D.quad('cloth', [x0 + k * .62, 1.0, 2.6], [x0 + k * .62 + .5, 1.0, 2.6], [x0 + k * .62 + .5, 1.9, 2.6], [x0 + k * .62, 1.9, 2.6], R.pick(['#e8e4d8', '#b0413a', '#3e6fa0', '#d6b04a', '#5b8a60'])); }
  }
  const T = (t, x, z, s = 1, y = .18) => { W.trees[t].push([x, y, z, s * R.r(.85, 1.15), R() * TAU]); if (t !== 'shrub') { const r = t === 'beringin' ? 1.6 * s : .3; addCol(x - r, z - r, x + r, z + r, 6); } };
  const lampPost = (x, z, dir, malio) => {
    const b = D; B.at(x, z, dir, .18);
    if (malio) { B.lathe('metal', 0, 0, 0, [[.28, 0], [.28, .25], [.16, .4], [.12, 1], [.06, 1.1], [.055, 3.5]], 8, 0x174a38); B.box('metal', 0, 3.42, 0, 1.5, .07, .07, 0x174a38); for (const s of [-1, 1]) { B.cyl('gold', s * .7, 3.05, 0, .05, .16, .1, 8, 0xe0b04a); B.taper('lamp', s * .7, 3.15, 0, .2, .2, .32, .32, .42, '#ffcf87'); B.taper('gold', s * .7, 3.57, 0, .4, .4, .05, .05, .2, 0xd6a640); } B.cyl('gold', 0, 3.5, 0, .09, .01, .4, 8, 0xe0b04a); }
    else { B.cyl('metal', 0, 0, 0, .11, .07, 7.6, 7, 0x8a9290); B.box('metal', 0, 7.55, 1.1, .08, .08, 2.3, 0x8a9290); B.box('metal', 0, 7.5, 2.2, .3, .12, .8, 0x55595a); B.box('lamp', 0, 7.45, 2.2, .24, .05, .66, '#ffc98a'); }
    const [lx, lz] = B.w(0, malio ? 0 : 2.2); W.lamps.push({ x: lx, z: lz, y: malio ? 3.4 : 7.4, m: malio }); addCol(x - .15, z - .15, x + .15, z + .15, 4);
  };
  W.lampPost = lampPost; W.tree = T; W.R = R;

  /** Deretkan ruko di keliling blok, lalu isi dalamnya dengan kampung. */
  function fill(r, sw, o = {}) {
    const [x0, z0, x1, z1] = [r[0] + sw[3], r[1] + sw[0], r[2] - sw[1], r[3] - sw[2]], av = o.avoid || [], hit = (a, b, c, d) => av.some(v => a < v[2] && c > v[0] && b < v[3] && d > v[1]), D0 = 15;
    const side = (len, fn, malio, tw) => { let p = 0; while (p < len - 5) { let w = Math.min(R.r(6.5, malio ? 10.5 : 12.5), len - p); if (len - p - w < 5) w = len - p; fn(p + w / 2, w, malio); p += w; if (!malio && R() < .12) p += R.r(1.5, 4); } };
    const put = (x, z, ry, w, d, malio) => { const c = Math.abs(Math.cos(ry)) > .5, fx = Math.sin(ry), fz = Math.cos(ry), cx = x - fx * d / 2, cz = z - fz * d / 2, a = c ? w / 2 : d / 2, b = c ? d / 2 : w / 2; if (hit(cx - a, cz - b, cx + a, cz + b)) return; both(x, z, ry); if (o.tall && w > 9 && R() < o.tall) tower(w, d, R.i(5, 9)); else ruko(w - .06, d, malio ? R.i(2, 3) : R.i(1, 4), { malio, open: malio ? .92 : .55 }); };
    side(x1 - x0, (p, w) => put(x0 + p, z1, 0, w, R.r(12, D0))); side(x1 - x0, (p, w) => put(x0 + p, z0, PI, w, R.r(12, D0)));
    side(z1 - z0 - D0 * 2 - 2, (p, w, m) => put(x1, z0 + D0 + 1 + p, PI / 2, w, R.r(12, D0), m), o.malio === 'E'); side(z1 - z0 - D0 * 2 - 2, (p, w, m) => put(x0, z0 + D0 + 1 + p, -PI / 2, w, R.r(12, D0), m), o.malio === 'W');
    const ix0 = x0 + D0 + 4, ix1 = x1 - D0 - 4, iz0 = z0 + D0 + 4, iz1 = z1 - D0 - 4, nx = Math.floor((ix1 - ix0) / 13), nz = Math.floor((iz1 - iz0) / 14); if (nx < 1 || nz < 1) return;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cx = ix0 + (i + .5) * (ix1 - ix0) / nx, cz = iz0 + (j + .5) * (iz1 - iz0) / nz; if (hit(cx - 7, cz - 7, cx + 7, cz + 7)) continue;
      if (R() < .13) { T(R() < .5 ? 'broad' : 'palm', cx, cz, 1); T('shrub', cx + 3, cz + 2); continue; } const f = R() < .5 ? 0 : PI, w = R.r(8, 10.5), d = R.r(7, 9.5); both(cx, cz + (f ? -d / 2 : d / 2), f); house(w, d, o); if (R() < .4) T(R() < .4 ? 'palm' : 'shrub', cx + 6, cz + R.r(-3, 3));
    }
  }

  // ---------- jalan ----------
  const RD = new Batch(), flat = (m, x0, z0, x1, z1, y, c, bt = RD) => bt.quad(m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c), LN = 0xd9d8d0;
  const worldUV = g => { const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i), -P.getZ(i)); };
  RD.at(0, 0); HZ.forEach((z, j) => { for (let i = 0; i < 5; i++) flat('asphalt', VX[i] + hwV(i), z - HW, VX[i + 1] - hwV(i + 1), z + HW, 0); });
  VX.forEach((x, i) => { const h = hwV(i); for (let j = 0; j < 8; j++) if (!gapV(i, j)) flat('asphalt', x - h, HZ[j] + HW, x + h, HZ[j + 1] - HW, 0); HZ.forEach(z => flat('asphalt', x - h, z - HW, x + h, z + HW, 0)); });
  const seen = new Set(); for (const e of edges) {
    const k = Math.min(e.a, e.b) + '_' + Math.max(e.a, e.b); if (seen.has(k)) continue; seen.add(k); const A = nodes[e.a], v = e.dz !== 0, e0 = v ? HW : hwV(A.i), e1 = v ? HW : hwV(nodes[e.b].i), P = (s0, s1, o, w, c = LN) => { const a = A.x + e.dx * s0 + e.dz * o, b = A.z + e.dz * s0 + e.dx * o, q = A.x + e.dx * s1 + e.dz * o, r = A.z + e.dz * s1 + e.dx * o; flat('line', Math.min(a, q) - (v ? w / 2 : 0), Math.min(b, r) - (v ? 0 : w / 2), Math.max(a, q) + (v ? w / 2 : 0), Math.max(b, r) + (v ? 0 : w / 2), .012, c); };
    for (let s = e0 + 9; s < e.L - e1 - 9; s += 6) P(s, s + 3, 0, .14); if (!e.oneway) for (const o of [-e.hw + .35, e.hw - .35]) P(e0 + 6, e.L - e1 - 6, o, .1, 0xc9c6b8);
    for (const s of [e0 + 1.5, e.L - e1 - 4.5]) for (let o = -e.hw + .8; o < e.hw - .4; o += .95) P(s, s + 3, o, .5); P(e.L - e1 - 5.6, e.L - e1 - 5.2, e.oneway ? 0 : -e.hw / 2 * (v ? -1 : 1) * -1, e.oneway ? e.hw * 1.8 : e.hw - .5);
  }
  const rg = RD.build({ noCast: true }); rg.children.forEach(m => m.name === 'asphalt' && worldUV(m.geometry)); scene.add(rg);

  // ---------- blok ----------
  const slab = (r, sw, inner) => {
    B.at(0, 0); const y = .18, [a, b, c, d] = r, m = s => s > 5 ? 'malio' : 'pave', bt = B; const F = (mt, x0, z0, x1, z1) => { if (x1 - x0 < .1 || z1 - z0 < .1) return; const k = bt.buf(mt).u.length; flat(mt, x0, z0, x1, z1, y, 0xffffff, bt); bt.buf(mt).u.splice(k, 8, x0, -z1, x1, -z1, x1, -z0, x0, -z0); };
    F(m(sw[0]), a, b, c, b + sw[0]); F(m(sw[2]), a, d - sw[2], c, d); F(m(sw[3]), a, b + sw[0], a + sw[3], d - sw[2]); F(m(sw[1]), c - sw[1], b + sw[0], c, d - sw[2]); if (inner) F(inner, a + sw[3], b + sw[0], c - sw[1], d - sw[2]);
    const K = (p, q) => { const L = hyp(q[0] - p[0], q[1] - p[1]); bt.quad('kerb', [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0xffffff, [0, 0, L, 1]); }; K([a, d], [c, d]); K([c, d], [c, b]); K([c, b], [a, b]); K([a, b], [a, d]);
    W.walks.push([a + sw[3] / 2, b + sw[0] / 2, c - sw[1] / 2, d - sw[2] / 2]); W.blocks.push(r);
  };
  const commit = (r, noFar) => { const m = B.build(), d = D.build({ noCast: q < 2 }); scene.add(m, d); W.detail.push({ g: d, x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, r: hyp(r[2] - r[0], r[3] - r[1]) / 2 }); };
  const furnish = (r, sw) => { // lampu jalan, pohon, tiang
    const L = [[r[0], r[1], r[2], r[1], 0, sw[0]], [r[2], r[1], r[2], r[3], 1, sw[1]], [r[2], r[3], r[0], r[3], 2, sw[2]], [r[0], r[3], r[0], r[1], 3, sw[3]]];
    for (const [ax, az, bx, bz, k, s] of L) { const len = hyp(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, ix = -dz, iz = dx, mal = s > 5, step = mal ? 15 : 30, dir = Math.atan2(-ix, -iz); let n = 0; for (let p = 8; p < len - 6; p += step, n++) { lampPost(ax + dx * p + ix * .7, az + dz * p + iz * .7, dir, mal); const q = p + step / 2; if (q < len - 6) { if (mal || R() < .75) T('broad', ax + dx * q + ix * (mal ? 1.5 : .9), az + dz * q + iz * (mal ? 1.5 : .9), mal ? .62 : .72); } } }
  };
  const api = { scene, W, R, T, addCol, both, commit: r => commit(r), slab, fill, furnish, sign, house, ruko, tower, lampPost, win, get B() { return B; }, get D() { return D; }, pushB, flat };
  const special = buildLandmarks(api);
  for (let c = 0; c < 5; c++) for (let r = 0; r < 8; r++) {
    const rect = [VX[c] + hwV(c), HZ[r] + HW, VX[c + 1] - hwV(c + 1), HZ[r + 1] - HW], key = c + ',' + r, sw = [4, c === 1 && r > 1 && r < 5 ? 8 : 4, 4, c === 2 && r > 1 && r < 5 ? 8 : 4], rail = r === 1 ? [[-999, RAIL - 6, 999, RAIL + 6]] : [];
    if (special[key] === 0) continue; pushB();
    if (special[key]) { special[key](rect, sw); commit(rect); continue; }
    if (c === 3) { // dibelah Kali Code
      for (const q of [[rect[0], rect[1], RIV[0] - 3, rect[3]], [RIV[1] + 3, rect[1], rect[2], rect[3]]]) { const s = [4, 4, 4, 4]; slab(q, s, 'lot'); fill(q, s, { avoid: rail, bold: true, two: .5 }); furnish(q, s); commit(q); pushB(); } continue;
    }
    if (c === 4) { // sawah
      B.at(0, 0); const [a, b, x, d] = rect; slab(rect, [3, 3, 3, 3], null); flat('sawah', a + 3, b + 3, x - 3, d - 3, .1, 0xffffff, B); W.rice.push([a + 4, b + 4, x - 4, d - 4]);
      for (let k = 1; k < 5; k++) { B.box('grass', a + k * (x - a) / 5, .08, (b + d) / 2, .7, .28, d - b - 6); } for (let k = 1; k < 4; k++) B.box('grass', (a + x) / 2, .08, b + k * (d - b) / 4, x - a - 6, .28, .7);
      for (let k = 0; k < 16; k++) T('palm', a + 5 + R() * (x - a - 10), b + R.i(1, 3) * (d - b) / 4, 1.1, .3); both((a + x) / 2 + R.r(-30, 30), (b + d) / 2 + 4, 0); house(4, 4, { two: 0 }); furnish(rect, [3, 3, 3, 3]); commit(rect); continue;
    }
    slab(rect, sw, 'lot'); fill(rect, sw, { avoid: rail, malio: r > 1 && r < 5 ? (c === 1 ? 'E' : c === 2 ? 'W' : 0) : 0, tall: r < 2 ? .22 : .06 }); furnish(rect, sw); if (r > 1 && r < 5 && (c === 1 || c === 2)) api.malioFurnish(rect, c === 1); commit(rect);
  }

  // ---------- sungai & jembatan ----------
  pushB(); B.at(0, 0); const [r0, r1] = RIV; flat('sand', r0 - 1, -640, r1 + 1, 900, -4.45, 0x8a8068, B); flat('water', r0, -640, r1, 900, -3.75, 0xffffff, B); for (let i = 0; i < 70; i++) { const x = R() < .5 ? r0 + R.r(.5, 4) : r1 - R.r(.5, 4), z = R.r(-600, 860), s = R.r(.5, 1.6); B.taper('stone', x, -4.5, z, s * 1.5, s * 1.2, s * .7, s * .6, s, 0xffffff, 'd'); }
  const zs = [-640, ...HZ.flatMap(z => [z - HW, z + HW]), 900]; for (let k = 0; k < zs.length; k += 2) { const a = zs[k], b = zs[k + 1]; for (const [x, s] of [[r0 - 3, 1], [r1 + 3, -1]]) { const p = [x, .18, a], q = [x, .18, b], u = [x + s * 3, -4.5, a], v = [x + s * 3, -4.5, b]; s > 0 ? B.quad('stone', v, u, p, q) : B.quad('stone', u, v, q, p); B.box('concrete', x, 0, (a + b) / 2, .4, 1.0, b - a, 0xd8d2c6); addCol(x - .2, a, x + .2, b, 1.0); } }
  HZ.forEach(z => { for (const s of [-1, 1]) { const Z = z + s * (HW + .2); B.box('concrete', (r0 + r1) / 2, -1.3, Z, r1 - r0 + 6, 1.3, .5, 0xcfc8ba); for (let i = 0; i <= 14; i++) B.box('concrete', r0 - 3 + i * (r1 - r0 + 6) / 14, 0, Z, .3, 1.05, .3, 0xefe8d6); B.box('plain', (r0 + r1) / 2, .85, Z, r1 - r0 + 6, .18, .26, 0x2f6b55); B.box('plain', (r0 + r1) / 2, .4, Z, r1 - r0 + 6, .1, .14, 0x2f6b55); addCol(r0 - 3, Z - .2, r1 + 3, Z + .2, 1.1); } for (const x of [r0 + 12, r1 - 12]) B.box('stone', x, -5, z, 1.6, 4.9, HW * 2); B.box('concrete', (r0 + r1) / 2, -1.1, z, r1 - r0 + 6, 1, HW * 2, 0x9a958a, 'u'); });

  // ---------- jembatan rel ----------
  const cars = VX.slice(0, 6); B.box('concrete', 90, 6.4, RAIL, 1100, .9, 8, 0xc9c2b2); for (const s of [-1, 1]) { B.box('concrete', 90, 7.3, RAIL + s * 3.8, 1100, .9, .3, 0xb8b0a0); B.box('metal', 90, 7.42, RAIL + s * .55, 1100, .12, .08, 0x8d8078); } for (let x = -455; x < 640; x += .9 * 2) B.box('wood', x, 7.3, RAIL, .3, .12, 2.2, 0x8a7a6a);
  for (let x = -450; x < 640; x += 18) if (!cars.some(v => Math.abs(v - x) < 11) && !(x > 246 && x < 294)) { B.taper('stone', x, 0, RAIL, 2.2, 6, 1.7, 5.4, 6.4); addCol(x - 1.1, RAIL - 3, x + 1.1, RAIL + 3, 6); }
  cars.forEach(v => { for (const s of [-1, 1]) { const x = v + s * 10.2; B.taper('stone', x, 0, RAIL, 2.2, 7, 1.8, 7, 6.4); addCol(x - 1.1, RAIL - 3.5, x + 1.1, RAIL + 3.5, 6); } });

  // ---------- luar kota ----------
  for (const [a, b, c, d] of [[-1500, -1500, 2000, -547.5], [-1500, 807.5, 2000, 1800], [-1500, -547.5, -367.5, 807.5], [547.5, -547.5, 2000, 807.5]]) { if (b < -1000 || b > 800) { flat('grass', a, b, r0 - 3, d, -.02, 0xcfd8b8, B); flat('grass', r1 + 3, b, c, d, -.02, 0xcfd8b8, B); } else flat('grass', a, b, c, d, -.02, 0xcfd8b8, B); }
  for (let i = 0; i < 520; i++) { const a = R() * TAU, r = R.r(0, 260), side = R.i(0, 3); const x = side === 0 ? -375 - r : side === 1 ? 556 + r : R.r(-600, 780), z = side === 2 ? -556 - r : side === 3 ? 816 + r : R.r(-700, 950); if (x > r0 - 8 && x < r1 + 8 || Math.abs(z - RAIL) < 7) continue; T(R() < .55 ? 'palm' : 'broad', x, z, R.r(1, 1.7), 0); }
  for (let i = 0; i < 60; i++) { const s = R.i(0, 3), x = s === 0 ? R.r(-520, -385) : s === 1 ? R.r(565, 700) : R.r(-340, 230), z = s === 2 ? R.r(-700, -570) : s === 3 ? R.r(830, 960) : R.r(-520, 780); if (Math.abs(z - RAIL) < 16) continue; both(x, z, R.i(0, 3) * PI / 2); B.oy = D.oy = 0; house(R.r(8, 11), R.r(8, 10)); }
  commit([-400, -600, 600, 860]); W.detail.pop();

  // ---------- lampu lalu lintas, papan jalan, kabel ----------
  pushB(); const heads = [], pts = [];
  for (const n of nodes) { if (n.out.length < 3) continue; if (n.i === 2 && n.j === 1) continue; const h = hwV(n.i); for (const [sx, sz, ry, ns] of [[1, -1, PI, 1], [-1, 1, 0, 1], [-1, -1, -PI / 2, 0], [1, 1, PI / 2, 0]]) { const x = n.x + sx * (h + .7), z = n.z + sz * (HW + .7); B.at(x, z, ry, .18); B.cyl('metal', 0, 0, 0, .09, .08, 4.6, 7, 0x3b4643); B.box('plain', 0, 3.3, .14, .36, 1.05, .22, 0x15181a); for (let k = 0; k < 3; k++) { const [a, b] = B.w(0, .27); heads.push({ x: a, y: .18 + 4.12 - k * .32, z: b, n, ns, k, ry }); } addCol(x - .12, z - .12, x + .12, z + .12, 4); } }
  const names = [...new Set([...VN, ...HN, 'Jl. Margo Utomo', 'Jl. Gading'])], nameMat = {}; for (const n of nodes) for (const [nm, ry] of [[streetAt(n.x, n.z + (n.j < 8 ? 40 : -40)), PI / 2], [HN[n.j], 0]]) { if (!nm) continue; const m = nameMat[nm] || (nameMat[nm] = new THREE.MeshStandardMaterial({ map: plateSign([nm.toUpperCase()], '#0c5a3c', '#ffffff'), roughness: .5, side: 2 })), x = n.x - hwV(n.i) - 1.3, z = n.z + HW + 1.3, p = new THREE.Mesh(new THREE.PlaneGeometry(2, .5), m); p.position.set(x, 3 + (ry ? .55 : 0), z); p.rotation.y = ry; scene.add(p); W.updaters.push; B.at(x, z, 0, .18); if (!ry) { B.cyl('metal', 0, 0, 0, .05, .05, 3.6, 6, 0x9a9a9a); } p.userData.small = 1; p.matrixAutoUpdate = false; p.updateMatrix(); }
  const wires = []; for (const e of edges) if (e.a < e.b && !(e.dz && nodes[e.a].i === 2)) { const A = nodes[e.a], o = -(e.hw + 1.1); let prev = null; for (let s = 16; s < e.L - 12; s += 32) { const x = A.x + e.dx * s + e.dz * o, z = A.z + e.dz * s - e.dx * o; if (x > 244 && x < 296) { prev = null; continue; } B.at(x, z, Math.atan2(e.dx, e.dz), .18); B.cyl('concrete', 0, 0, 0, .16, .1, 9, 7, 0xb8b2a6); B.box('metal', 0, 8.3, 0, 1.6, .1, .1, 0x666666); B.box('metal', 0, 7.2, 0, .9, .08, .08, 0x666666); if (s % 96 < 32) B.cyl('metal', .32, 6, 0, .26, .26, .9, 8, 0x8b9294); addCol(x - .16, z - .16, x + .16, z + .16, 6);
    if (prev) for (const [q, y, sag] of [[-.7, 8.6, .7], [0, 8.6, .8], [.7, 8.6, .75], [-.4, 7.4, .9], [.3, 7.35, 1.2]]) for (let k = 0; k < 6; k++) for (const t of [k / 6, (k + 1) / 6]) wires.push(prev[0] + (x - prev[0]) * t + e.dz * q, y - sag * 4 * t * (1 - t), prev[1] + (z - prev[1]) * t + e.dx * q); prev = [x, z]; } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x14161a, transparent: true, opacity: .8 })));
  scene.add(B.build());
  const HM = new THREE.InstancedMesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), heads.length), mx = new THREE.Matrix4(), cl = new THREE.Color(); heads.forEach((h, i) => { mx.makeRotationY(h.ry).setPosition(h.x, h.y, h.z); HM.setMatrixAt(i, mx); HM.setColorAt(i, cl.set(0x111111)); }); HM.frustumCulled = false; scene.add(HM);
  let phase = -1; W.signal = 0; W.updateSignals = t => { const s = t % 26, p = s < 10 ? 0 : s < 13 ? 1 : s < 23 ? 2 : 3; W.signal = p; if (p === phase) return; phase = p; heads.forEach((h, i) => { const st = h.ns ? (p === 0 ? 2 : p === 1 ? 1 : 0) : (p === 2 ? 2 : p === 3 ? 1 : 0); HM.setColorAt(i, h.k === st ? cl.setRGB(...[[4, .15, .1], [4, 2, .1], [.2, 4, 1.4]][st]) : cl.set(0x0c0c0c)); }); HM.instanceColor.needsUpdate = true; };

  // ---------- genangan cahaya lampu ----------
  const lp = new Batch(); for (const l of W.lamps) { lp.at(l.x, l.z, 0); const r = l.m ? 5 : 9; lp.quad('glow', [-r, .21, r], [r, .21, r], [r, .21, -r], [-r, .21, -r], 0xffffff, [0, 0, 1, 1]); }
  const gm = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,190,110,.55)'], [.4, 'rgba(255,170,90,.2)'], [1, 'rgba(0,0,0,0)']]), color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); W.poolMat = gm; const gg = lp.build({ glow: gm, noCast: true }); gg.children.forEach(m => { m.receiveShadow = false; m.renderOrder = 2; }); scene.add(gg);

  plantTrees(scene, W, q); return W;
}

// ---------- pohon instans ----------
function crown(seed, n, rx, ry, cy, size, trunk, th, branch) {
  const r = rng(seed), bk = new Batch(), lf = new Batch(), m = new THREE.Matrix4(), e = new THREE.Euler(), Q = new THREE.Quaternion(), pl = new THREE.PlaneGeometry(1, 1), one = new THREE.Vector3();
  bk.cyl('bark', 0, 0, 0, trunk, trunk * .6, th, 8); for (let i = 0; i < branch; i++) { const a = i / branch * TAU + r() * .5, L = rx * r.r(.6, .9), g = new THREE.CylinderGeometry(trunk * .16, trunk * .42, L, 5); g.translate(0, L / 2, 0); m.makeRotationFromEuler(e.set(Math.cos(a) * .85, 0, -Math.sin(a) * .85)).setPosition(0, th * r.r(.7, .95), 0); bk.geo('bark', g, m); }
  const cl = []; for (let i = 0; i < 11; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .72, y = r.r(-.5, .75) * Math.sqrt(1 - d * d); cl.push([Math.cos(a) * d * rx, cy + y * ry, Math.sin(a) * d * rx]); }
  for (let i = 0; i < n; i++) { const c = cl[i % cl.length], u = r() * 2 - 1, a = r() * TAU, k = Math.sqrt(1 - u * u), R = rx * .5 * Math.cbrt(r.r(.35, 1)); one.set(c[0] + Math.cos(a) * k * R, c[1] + u * R * .75, c[2] + Math.sin(a) * k * R); Q.setFromEuler(e.set(r() * TAU, r() * TAU, r() * TAU)); const s = size * r.r(.75, 1.25); m.compose(one, Q, new THREE.Vector3(s, s, s)); const sh = .5 + .5 * clamp((one.y - cy) / ry * .6 + .6, 0, 1), cc = new THREE.Color(sh, sh, sh * .95).getHex(THREE.LinearSRGBColorSpace); lf.geo('leaf', pl, m, new THREE.Color().setRGB(sh, sh, sh * .92).getHex()); }
  const g = lf.geometry('leaf'), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { one.set(P.getX(i), (P.getY(i) - cy) * rx / ry + rx * .35, P.getZ(i)).normalize(); N.setXYZ(i, one.x, one.y, one.z); } // normal bola: bayangan tajuk lembut
  return { bk, leaf: g };
}
function plantTrees(scene, W, q) {
  const palm = () => { const bk = new Batch(), lf = new Batch(); let x = 0; for (let i = 0; i < 8; i++) { bk.cyl('bark', x, i * 1.1, 0, .2 - i * .011, .19 - i * .011, 1.12, 7, 0xffffff, false); x += .05 * i * .35; } const top = [x, 8.7, 0]; for (let i = 0; i < 6; i++) bk.geo('bark', new THREE.SphereGeometry(.16, 6, 5), new THREE.Matrix4().makeTranslation(x + Math.cos(i) * .3, 8.4, Math.sin(i) * .3), 0x8a9a40); const r = rng(6);
    for (let i = 0; i < 17; i++) { const a = i * 2.4, up = r.r(-.2, 1.0), L = r.r(3, 3.9), c = Math.cos(a), s = Math.sin(a); let py = top[1], pr = 0, an = up; for (let k = 0; k < 6; k++) { const st = L / 6, nr = pr + Math.cos(an) * st, ny = py + Math.sin(an) * st, w = .62; lf.quad('frond', [top[0] + c * pr - s * w, py, s * pr + c * w], [top[0] + c * pr + s * w, py, s * pr - c * w], [top[0] + c * nr + s * w, ny, s * nr - c * w], [top[0] + c * nr - s * w, ny, s * nr + c * w], 0xffffff, [0, k / 6, 1, (k + 1) / 6]); pr = nr; py = ny; an -= .34; } } return { bk, leaf: lf.geometry('frond') }; };
  const n = q > 1 ? 1 : .6, ber = crown(4, 1500 * n | 0, 8, 4.8, 9, 1.6, 1.1, 6.5, 9); { const r = rng(9); for (let i = 0; i < 46; i++) { const a = r() * TAU, d = r.r(.7, 5.2), y = r.r(4.8, 7.4), l = d < 1.6 ? y : r.r(1.6, 4.6); ber.bk.cyl('bark', Math.cos(a) * d, y - l, Math.sin(a) * d, .035 + (d < 1.6 ? .1 : 0), .05, l, 5); } }
  const def = { broad: [crown(1, 300 * n | 0, 3.6, 2.5, 6, 1.15, .24, 4.6, 6), 'leaf'], beringin: [ber, 'leaf2'], palm: [palm(), 'frond'], shrub: [crown(3, 40, .9, .7, .8, .8, .06, .6, 3), 'leaf'] }, m = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  for (const t in def) { const [d, mt] = def[t], bg = d.bk.geometry('bark'), cells = {}; for (const a of W.trees[t]) (cells[Math.floor(a[0] / 150) + ',' + Math.floor(a[2] / 150)] ||= []).push(a);
    for (const k in cells) for (const [g, ma] of [[bg, M.bark], [d.leaf, M[mt]]]) { const im = new THREE.InstancedMesh(g, ma, cells[k].length); cells[k].forEach(([x, y, z, s, r], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(Y, r), new THREE.Vector3(s, s, s)))); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } }
  // rumpun padi
  const tuft = new Batch(); for (let i = 0; i < 3; i++) { tuft.at(0, 0, i * 1.05); tuft.quad('rice', [-.45, 0, 0], [.45, 0, 0], [.6, .85, .08], [-.6, .85, .08], '#b9d070', [0, .1, 1, .55]); } const tg = tuft.geometry('rice'), r = rng(4); W.riceMeshes = [];
  for (const [a, b, c, d] of W.rice) { const L = []; const st = (q > 1 ? 1.15 : 1.9); for (let x = a; x < c; x += st) for (let z = b; z < d; z += st) L.push([x + r() * .4, z + r() * .4]); const im = new THREE.InstancedMesh(tg, M.rice, L.length); L.forEach(([x, z], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, .08, z), Q.setFromAxisAngle(Y, r() * 6), new THREE.Vector3(1, r.r(.75, 1.2), 1)))); im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); W.riceMeshes.push({ m: im, x: (a + c) / 2, z: (b + d) / 2 }); }
}
