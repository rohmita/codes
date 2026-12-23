// Rancangan pulau: garis pantai, ketinggian, jaringan jalan, dan pencarian rute.
import { clamp, lerp, dist2, smooth, noise, fbm, sat, rng } from './util.js';
import { smin } from './sdf.js';

export const HALF = 800, N = 1601; // peta tinggi 1 m
export const SEA = 0;
export const coastX = (z) => -478 + 26 * Math.sin(z * 0.011 + 0.6) + 10 * Math.sin(z * 0.031);
const coastZ = (x) => 588 + 22 * Math.sin(x * 0.012) + 8 * Math.sin(x * 0.037);
export const coastD = (x, z) => {
  const e = 706 + 16 * Math.sin(z * 0.013) - x;
  return smin(smin(x - coastX(z), coastZ(x) - z, 60), e, 60) + (noise(x * 0.06, z * 0.06) - 0.5) * 5;
};
export const LAKE = { x: 520, z: -520, r: 92, y: 27 };
export const ULU = { x: -300, z: 520 };          // tebing Uluwatu
export const LOT = { x: -512, z: -470 };         // karang Tanah Lot
export const UMA = { x: -150, z: -425, rx: 150, rz: 118 }; // sawah berundak
export const FOREST = { x: 170, z: -430, r: 88 };  // hutan monyet
export const AGUNG = { x: 420, z: -1750, r: 1150, h: 640 };

export const umaMask = (x, z) => smooth(1.12, 0.78, Math.hypot((x - UMA.x) / UMA.rx, (z - UMA.z) / UMA.rz));
export const ulu = (x, z) => smooth(1.12, 0.72, Math.hypot((x - ULU.x) / 215, (z - (ULU.z + 30)) / 118));

function baseH(x, z) {
  const d = coastD(x, z);
  let inland = 3.2 + smooth(40, 200, d) * 1.6;
  const nor = smooth(-250, -760, z);
  inland += nor * 34 + (fbm(x * 0.006 + 9, z * 0.006, 4) - 0.5) * (2 + 34 * smooth(-255, -420, z)) + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 0.7;
  if (z < -640) inland += Math.pow((-640 - z) / 150, 2) * 13 * (0.6 + fbm(x * 0.01, z * 0.01, 3));
  const p = ulu(x, z);
  if (p > 0) inland = lerp(inland, 34 + (fbm(x * 0.02, z * 0.02, 3) - 0.5) * 5, p);
  const m = umaMask(x, z);
  if (m > 0) {
    // lembah sungai membelah sawah; lerengnya diundakkan
    const u = Math.abs((x - UMA.x) * 0.86 + (z - UMA.z) * 0.36 + Math.sin(z * 0.03) * 16);
    const raw = 2.6 + Math.pow(sat(u / 125), 0.9) * 17 + (noise(x * 0.022, z * 0.022) - 0.5) * 5 + (UMA.z - z) * 0.03;
    const st = 1.3, q = raw / st, f = q - Math.floor(q);
    inland = lerp(inland, u < 7 ? 1.4 + u * 0.18 : (Math.floor(q) + smooth(0.8, 1, f)) * st, smooth(0, 0.5, m));
  }
  const lk = Math.hypot(x - LAKE.x, z - LAKE.z) + (noise(x * 0.03, z * 0.03) - 0.5) * 20;
  inland = lerp(inland, LAKE.y + 1.4 + smooth(LAKE.r, LAKE.r + 100, lk) * 10, smooth(LAKE.r + 110, LAKE.r + 10, lk));
  inland = lerp(inland, LAKE.y - 7, smooth(LAKE.r + 9, LAKE.r - 26, lk));
  // pantai landai, atau tebing curam di Uluwatu
  let h;
  if (d < 0) h = Math.max(-16, d * lerp(0.075, 0.5, p) - 0.2);
  else {
    const beach = d < 46 ? d * 0.062 - 0.2 : 2.65;
    h = lerp(beach, inland, smooth(30, 62, d));
    if (p > 0) h = lerp(h, inland * (0.35 + 0.65 * smooth(5, 11, d + (noise(x * 0.13, z * 0.13) - 0.5) * 7)), p * smooth(0.5, 5, d));
  }
  const lt = Math.hypot(x - LOT.x, (z - LOT.z) * 1.15) + (noise(x * 0.12 + 4, z * 0.12) - 0.5) * 9;
  if (lt < 40) { h = Math.max(h, lerp(h, -0.5 + (noise(x * 0.3, z * 0.3)) * 0.9, smooth(40, 30, lt))); h = lerp(h, 8.6, smooth(20, 15.5, lt)); }
  // jalan setapak karang ke Tanah Lot saat surut
  if (x > LOT.x && x < coastX(z) + 14) { const w = Math.abs(z - LOT.z - Math.sin(x * 0.2) * 2); if (w < 8) h = Math.max(h, 0.42 - Math.pow(w / 8, 2) * 1.6); }
  return h;
}

// ---------- jalan ----------
export const nodes = [], edges = [];
const node = (name, x, z, o = {}) => { nodes.push({ id: nodes.length, name, x, z, e: [], ...o }); return nodes.length - 1; };
const edge = (a, b, w, name, via = []) => { edges.push({ id: edges.length, a, b, w, name, via }); };
{
  const XS = [null, -200, -80, 40, 160, 290, 420], ZS = [-240, -90, 40, 180, 320], main = { 1: 1, 3: 1, 6: 1 }, mainZ = { 0: 1, 2: 1, 4: 1 };
  const VN = ['Jl. Pantai Kuta', 'Jl. Sunset', 'Jl. Legian', 'Jl. Raya Denpasar', 'Jl. Kamboja', 'Jl. Jepun', 'Jl. Bypass Sanur'], HN = ['Jl. Raya Ubud', 'Jl. Batu Bolong', 'Jl. Gajah Mada', 'Jl. Teuku Umar', 'Jl. Dewi Sri'];
  const g = ZS.map((z, j) => XS.map((x, i) => node(`${i},${j}`, i === 0 ? Math.round(coastX(z) + 96) : x + (i === 5 ? 6 * j - 12 : 0), z + (i === 0 ? 0 : 0))));
  const lit = (i, j) => (main[i] || i === 0) && mainZ[j];
  g.forEach((row, j) => row.forEach((id, i) => { nodes[id].lit = lit(i, j) && !(i === 3 && j === 2) && i > 0; }));
  nodes[g[2][3]].round = 26; // bundaran patung penari
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) {
    if (i < 6) edge(g[j][i], g[j][i + 1], mainZ[j] ? 11 : 8, HN[j]);
    if (j < 4) edge(g[j][i], g[j + 1][i], main[i] ? 11 : i === 0 ? 9 : 8, VN[i], i === 0 ? [[coastX((ZS[j] + ZS[j + 1]) / 2) + 96, (ZS[j] + ZS[j + 1]) / 2]] : i === 6 ? [[432, (ZS[j] + ZS[j + 1]) / 2]] : []);
  }
  const u1 = node('ubud', 40, -405), u2 = node('ubud2', 60, -585), lk = node('danau', 400, -430), l2 = node('danau2', 345, -600);
  edge(g[0][3], u1, 9, 'Jl. Raya Ubud', [[52, -320]]);
  edge(u1, u2, 8, 'Jl. Tegalalang', [[22, -500]]);
  const s1 = node('sawah', -318, -430); edge(g[0][1], s1, 8, 'Jl. Uma', [[-226, -300], [-318, -345]]);
  edge(s1, u2, 8, 'Jl. Uma', [[-310, -545], [-190, -588], [-60, -602]]);
  edge(g[0][6], lk, 9, 'Jl. Bedugul', [[432, -330]]);
  edge(lk, l2, 8, 'Jl. Danau', [[384, -520]]); edge(l2, u2, 8, 'Jl. Danau', [[200, -622]]);
  edge(u1, lk, 8, 'Jl. Monkey Forest', [[90, -330], [250, -326], [330, -372]]);
  const t1 = node('lot', -410, -452); edge(g[0][0], t1, 8, 'Jl. Tanah Lot', [[-392, -345]]); edge(t1, s1, 8, 'Jl. Tanah Lot', [[-362, -470]]);
  const a = node('ulu1', -190, 425), b = node('ulu2', -285, 488), c = node('ulu3', 60, 430), e = node('ulu4', 300, 425);
  edge(g[4][1], a, 10, 'Jl. Uluwatu', [[-206, 372]]); edge(a, b, 8, 'Jl. Uluwatu', [[-222, 476]]);
  edge(g[4][0], b, 8, 'Jl. Labuan Sait', [[-398, 392], [-378, 466]]);
  edge(a, c, 9, 'Jl. Bypass Selatan', [[-70, 448]]); edge(c, g[4][3], 9, 'Jl. Raya Denpasar', [[42, 375]]); edge(c, e, 9, 'Jl. Bypass Selatan', [[180, 446]]); edge(e, g[4][6], 9, 'Jl. Bypass Selatan', [[394, 392]]);
}
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export const H = new Float32Array(N * N);        // tinggi akhir
export const roadD = new Float32Array(N * N);    // jarak ke tepi aspal
export const pads = [];                          // {x,z,r,y?,b} landasan bangunan
const gi = (x, z) => clamp(Math.round(z + HALF), 0, N - 1) * N + clamp(Math.round(x + HALF), 0, N - 1);

export function heightAt(x, z) {
  const fx = clamp(x + HALF, 0, N - 1.001), fz = clamp(z + HALF, 0, N - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + N] * (1 - u) + H[k + N + 1] * u) * v;
}
export const roadDist = (x, z) => roadD[gi(x, z)];
export const farH = (x, z) => { // pemandangan jauh di luar batas main
  const w = (-790 - z) * 0.42; let h = z < -790 ? lerp(-20, 48 + (fbm(x * 0.004 + 3, z * 0.004, 5) - 0.36) * 330 * smooth(-790, -1350, z), smooth(0, 210, Math.min(x + 520 + w, 715 + w - x) + (fbm(x * 0.01, z * 0.01, 3) - 0.5) * 90)) : baseH(x, z);
  const d = Math.hypot(x - AGUNG.x, z - AGUNG.z) / AGUNG.r;
  if (d < 1) { const rid = 1 - Math.abs(fbm(Math.atan2(z - AGUNG.z, x - AGUNG.x) * 6 + 40, d * 3, 4) - 0.5) * 0.55 * smooth(0.02, 0.3, d); h = Math.max(h, Math.pow(1 - d, 1.55) * AGUNG.h * rid - smooth(0.05, 0.0, d) * 34); }
  return h;
};

export function* buildLayout() {
  for (let j = 0, k = 0; j < N; j++) { for (let i = 0; i < N; i++, k++) H[k] = baseH(i - HALF, j - HALF); if (j % 200 === 0) yield; }
  roadD.fill(99);
  for (const n of nodes) { n.y = heightAt(n.x, n.z); if (n.z > -300 && n.z < 340) n.y = Math.max(n.y, 3.6); }
  for (const e of edges) {
    const A = nodes[e.a], B = nodes[e.b], c = [[A.x, A.z], ...e.via, [B.x, B.z]], p = [];
    A.e.push(e.id); B.e.push(e.id);
    for (let s = 0; s < c.length - 1; s++) {
      const p0 = c[s - 1] ?? [2 * c[0][0] - c[1][0], 2 * c[0][1] - c[1][1]], p1 = c[s], p2 = c[s + 1], p3 = c[s + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
      const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, Math.round(L / 4));
      for (let q = s ? 1 : 0; q <= n; q++) p.push([cr(p0[0], p1[0], p2[0], p3[0], q / n), 0, cr(p0[1], p1[1], p2[1], p3[1], q / n)]);
    }
    for (const q of p) q[1] = Math.max(heightAt(q[0], q[2]), 3.3);
    p[0][1] = A.y; p[p.length - 1][1] = B.y;
    for (let it = 0; it < 500; it++) for (let i = 1; i < p.length - 1; i++) p[i][1] = lerp(p[i][1], (p[i - 1][1] + p[i + 1][1]) / 2, 0.6);
    e.pts = p; e.cum = [0];
    for (let i = 1; i < p.length; i++) e.cum.push(e.cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
    e.len = e.cum[e.cum.length - 1];
    for (const [end, nd] of [['ta', A], ['tb', B]]) e[end] = nd.round ? nd.round + 7 : 0;
  }
  // pangkas ujung ruas di simpang
  for (const n of nodes) { let w = 0; for (const id of n.e) w = Math.max(w, edges[id].w); n.w = w; for (const id of n.e) { const e = edges[id], k = e.a === n.id ? 'ta' : 'tb'; if (!e[k]) e[k] = n.e.length > 1 ? w * 0.5 + 5 : 0; } }
  yield;
  const near = new Float32Array(N * N).fill(1e9), ry = new Float32Array(N * N);
  const stamp = (ax, ay, az, bx, by, bz, w) => {
    const R = w / 2 + 18, x0 = clamp(Math.floor(Math.min(ax, bx) - R + HALF), 0, N - 1), x1 = clamp(Math.ceil(Math.max(ax, bx) + R + HALF), 0, N - 1), z0 = clamp(Math.floor(Math.min(az, bz) - R + HALF), 0, N - 1), z1 = clamp(Math.ceil(Math.max(az, bz) + R + HALF), 0, N - 1);
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-6;
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const px = i - HALF - ax, pz = j - HALF - az, t = clamp((px * dx + pz * dz) / l, 0, 1), d = Math.hypot(px - dx * t, pz - dz * t) - w / 2, k = j * N + i; if (d < near[k]) { near[k] = d; ry[k] = ay + (by - ay) * t; } }
  };
  for (const e of edges) for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], b = e.pts[i]; stamp(a[0], a[1], a[2], b[0], b[1], b[2], e.w); }
  for (const n of nodes) if (n.round) stamp(n.x, n.y, n.z, n.x + 0.01, n.y, n.z, n.round * 2 + 13);
  for (let k = 0; k < N * N; k++) if (near[k] < 18) { roadD[k] = near[k]; H[k] = lerp(ry[k] - 0.07, H[k], smooth(3.2, 17, near[k])); }
  yield;
  for (const p of pads) {
    if (p.y === undefined) p.y = heightAt(p.x, p.z);
    const R = Math.max(p.r, p.hx || 0, p.hz || 0) + p.b, c = Math.cos(p.a || 0), s = Math.sin(p.a || 0);
    for (let j = Math.floor(p.z - R * 1.5); j <= p.z + R * 1.5; j++) for (let i = Math.floor(p.x - R * 1.5); i <= p.x + R * 1.5; i++) {
      if (Math.abs(i) > HALF || Math.abs(j) > HALF) continue;
      const X = (i - p.x) * c + (j - p.z) * s, Z = -(i - p.x) * s + (j - p.z) * c;
      const d = p.hx ? Math.hypot(Math.max(Math.abs(X) - p.hx, 0), Math.max(Math.abs(Z) - p.hz, 0)) : Math.hypot(X, Z) - p.r;
      const k = gi(i, j); if (d < p.b) H[k] = lerp(p.y, H[k], Math.max(smooth(0, p.b, d), smooth(4, 1.5, roadD[k])));
    }
  }
}

/** titik + arah di ruas pada jarak s dari ujung a */
export function edgeAt(e, s, out = {}) {
  s = clamp(s, 0, e.len); let lo = 0, hi = e.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e.cum[m] <= s) lo = m; else hi = m; }
  const a = e.pts[lo], b = e.pts[hi], t = (s - e.cum[lo]) / (e.cum[hi] - e.cum[lo] || 1), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
  out.x = lerp(a[0], b[0], t); out.y = lerp(a[1], b[1], t); out.z = lerp(a[2], b[2], t); out.dx = dx / l; out.dz = dz / l; return out;
}
export function nearestEdge(x, z) {
  let best = null, bd = 1e9, bs = 0;
  for (const e of edges) for (let i = 0; i < e.pts.length; i++) { const d = (e.pts[i][0] - x) ** 2 + (e.pts[i][2] - z) ** 2; if (d < bd) { bd = d; best = e; bs = e.cum[i]; } }
  return { e: best, s: bs, d: Math.sqrt(bd) };
}
/** rute terpendek di jaringan jalan -> daftar titik [x,z] */
export function route(x0, z0, x1, z1) {
  const A = nearestEdge(x0, z0), B = nearestEdge(x1, z1); if (!A.e || !B.e) return [];
  const slice = (e, s0, s1) => { const o = []; const n = Math.max(1, Math.round(Math.abs(s1 - s0) / 6)); for (let i = 0; i <= n; i++) { const p = edgeAt(e, lerp(s0, s1, i / n)); o.push([p.x, p.z]); } return o; };
  if (A.e === B.e) return [...slice(A.e, A.s, B.s), [x1, z1]];
  const D = nodes.map(() => 1e9), prev = nodes.map(() => null), done = new Set();
  D[A.e.a] = A.s; D[A.e.b] = A.e.len - A.s;
  for (;;) {
    let u = -1; for (let i = 0; i < nodes.length; i++) if (!done.has(i) && D[i] < 1e9 && (u < 0 || D[i] < D[u])) u = i;
    if (u < 0) break; done.add(u);
    for (const id of nodes[u].e) { const e = edges[id], v = e.a === u ? e.b : e.a, d = D[u] + e.len; if (d < D[v]) { D[v] = d; prev[v] = { u, e }; } }
  }
  const viaA = D[B.e.a] + B.s < D[B.e.b] + B.e.len - B.s; let u = viaA ? B.e.a : B.e.b; const out = [slice(B.e, viaA ? 0 : B.e.len, B.s)];
  while (prev[u]) { const { u: p, e } = prev[u]; out.unshift(e.a === p ? slice(e, 0, e.len) : slice(e, e.len, 0)); u = p; }
  out.unshift(slice(A.e, A.s, A.e.a === u ? 0 : A.e.len)); return [...detour(out.flat()), [x1, z1]];
}
/** ganti lintasan yang menembus bundaran dengan busur searah jarum jam (lajur kiri) */
function detour(p) {
  for (const n of nodes) { if (!n.round) continue; const r = n.round, inn = (q) => dist2(q[0], q[1], n.x, n.z) < r - 0.5; let i = p.findIndex(inn); if (i < 0) continue; let j = i; while (j + 1 < p.length && inn(p[j + 1])) j++; const A = p[Math.max(0, i - 1)], B = p[Math.min(p.length - 1, j + 1)], a0 = Math.atan2(A[1] - n.z, A[0] - n.x), a1 = Math.atan2(B[1] - n.z, B[0] - n.x); let d = a1 - a0; while (d < 0.1) d += Math.PI * 2; const k = Math.max(2, Math.ceil((d * r) / 5)), arc = []; for (let q = 0; q <= k; q++) arc.push([n.x + Math.cos(a0 + (d * q) / k) * r, n.z + Math.sin(a0 + (d * q) / k) * r]); p = [...p.slice(0, i), ...arc, ...p.slice(j + 1)]; }
  return p;
}

export const ZONES = [
  ['Tanah Lot', LOT.x, LOT.z, 125], ['Uluwatu', ULU.x, ULU.z + 20, 190], ['Danau Beratan', LAKE.x, LAKE.z, 170], ['Hutan Monyet', FOREST.x, FOREST.z, 105],
  ['Tegalalang', UMA.x, UMA.z, 165], ['Bundaran Penari', 40, 40, 62],
];
export function zoneName(x, z) {
  for (const [n, a, b, r] of ZONES) if (Math.hypot(x - a, z - b) < r) return n;
  if (coastD(x, z) < 4) return 'Samudra Hindia';
  if (z < -262) return x > 280 ? 'Bedugul' : 'Ubud';
  if (z > 345) return 'Jimbaran';
  if (x < -205) return coastD(x, z) < 88 ? 'Pantai Kuta' : 'Kuta';
  if (x > 425) return 'Sanur';
  return x < 40 ? 'Seminyak' : 'Denpasar';
}
