// Tata kota: grid jalan 7x7, sungai, tabrakan, dan graf jalan untuk GPS/lalu lintas/polisi.
export const N = 7;
export const SPACING = 90;
export const ROAD = 16;               // lebar jalan (m)
export const EDGE = 290;              // batas kota
export const roadAt = (i) => -270 + SPACING * i;
export const blockCenter = (i, j) => ({ x: roadAt(i) + 45, z: roadAt(j) + 45 });
export const RIVER_ROW = 3;
export const RIVER = { z0: 8, z1: 82 };
export const BRIDGE_COLS = [1, 3, 5];

export const colliders = [];          // {x0,x1,z0,z1,h}
export function addCollider(x, z, w, d, h = 10) {
  const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h };
  colliders.push(c);
  return c;
}
// Sungai menjadi penghalang kecuali di jembatan.
{
  let from = -EDGE - 20;
  for (const i of [...BRIDGE_COLS, null]) {
    const to = i === null ? EDGE + 20 : roadAt(i) - 8;
    colliders.push({ x0: from, x1: to, z0: RIVER.z0 + 1, z1: RIVER.z1 - 1, h: 0.5, water: true });
    if (i !== null) from = roadAt(i) + 8;
  }
}

/** Mendorong lingkaran keluar dari semua kotak. */
export function resolveCircle(pos, r) {
  let hit = false;
  for (const c of colliders) {
    if (pos.x + r <= c.x0 || pos.x - r >= c.x1 || pos.z + r <= c.z0 || pos.z - r >= c.z1) continue;
    const nx = Math.max(c.x0, Math.min(pos.x, c.x1));
    const nz = Math.max(c.z0, Math.min(pos.z, c.z1));
    let dx = pos.x - nx, dz = pos.z - nz;
    const d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-4) {
      pos.x = nx + (dx / d) * r;
      pos.z = nz + (dz / d) * r;
    } else {
      const m = [pos.x - c.x0, c.x1 - pos.x, pos.z - c.z0, c.z1 - pos.z];
      const k = m.indexOf(Math.min(...m));
      if (k === 0) pos.x = c.x0 - r; else if (k === 1) pos.x = c.x1 + r;
      else if (k === 2) pos.z = c.z0 - r; else pos.z = c.z1 + r;
    }
    hit = true;
  }
  const lim = EDGE - r;
  if (Math.abs(pos.x) > lim) { pos.x = Math.sign(pos.x) * lim; hit = true; }
  if (Math.abs(pos.z) > lim) { pos.z = Math.sign(pos.z) * lim; hit = true; }
  return hit;
}

/** Titik potong terdekat (0..1) antara garis pandang dan gedung; dipakai kamera. */
export function sightDistance(ax, az, bx, bz, y) {
  let best = 1;
  const dx = bx - ax, dz = bz - az;
  for (const c of colliders) {
    if (c.water || c.h < y) continue;
    let t0 = 0, t1 = best;
    for (const [p, d, lo, hi] of [[ax, dx, c.x0 - 0.5, c.x1 + 0.5], [az, dz, c.z0 - 0.5, c.z1 + 0.5]]) {
      if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { t0 = 2; break; } continue; }
      const a = (lo - p) / d, b = (hi - p) / d;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
    if (t0 <= t1 && t0 > 0.02) best = Math.min(best, t0);
  }
  return best;
}

export function groundHeight(x, z) {
  if (Math.abs(x) > 278 || Math.abs(z) > 278) return 0;
  const onRoad = (v) => Math.abs(((v + 270 + 45) % SPACING + SPACING) % SPACING - 45) <= ROAD / 2;
  if (onRoad(x) || onRoad(z)) return 0;
  if (z > RIVER.z0 && z < RIVER.z1) return 0;
  return 0.3;
}

// ---------- graf jalan ----------
export const nodeId = (i, j) => j * N + i;
export const nodePos = (id) => ({ x: roadAt(id % N), z: roadAt(Math.floor(id / N)) });
export const adjacency = Array.from({ length: N * N }, (_, id) => {
  const i = id % N, j = Math.floor(id / N), out = [];
  if (i > 0) out.push(id - 1);
  if (i < N - 1) out.push(id + 1);
  if (j > 0 && !(j - 1 === RIVER_ROW && !BRIDGE_COLS.includes(i))) out.push(id - N);
  if (j < N - 1 && !(j === RIVER_ROW && !BRIDGE_COLS.includes(i))) out.push(id + N);
  return out;
});
export function nearestNode(x, z) {
  const clamp = (v) => Math.max(0, Math.min(N - 1, v));
  let i = clamp(Math.round((x + 270) / SPACING)), j = clamp(Math.round((z + 270) / SPACING));
  // Di dalam sungai, jangan memilih simpang di seberang.
  if (z > RIVER.z0 && z < RIVER.z1) j = z < 45 ? RIVER_ROW : RIVER_ROW + 1;
  return nodeId(i, j);
}
export function nodePath(from, to) {
  const prev = new Array(N * N).fill(-1);
  prev[from] = from;
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    for (const v of adjacency[q[h]]) if (prev[v] < 0) { prev[v] = q[h]; q.push(v); }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);
  return path;
}
/** Jalur GPS: posisi → simpang-simpang → tujuan. */
export function gpsPath(from, to) {
  const ids = nodePath(nearestNode(from.x, from.z), nearestNode(to.x, to.z));
  const pts = ids.map(nodePos);
  // Buang simpang awal/akhir yang membuat rute berbalik arah.
  const behind = (p, a, b) => (a.x - p.x) * (b.x - a.x) + (a.z - p.z) * (b.z - a.z) < 0;
  if (pts.length > 1 && behind(from, pts[0], pts[1])) pts.shift();
  if (pts.length > 1 && behind(to, pts[pts.length - 1], pts[pts.length - 2])) pts.pop();
  return [{ x: from.x, z: from.z }, ...pts, { x: to.x, z: to.z }];
}

// ---------- tempat penting ----------
export const PLACES = {
  hq:      { block: [2, 2], name: 'Pusat Nalar', x: -45, z: -22 },
  rs:      { block: [1, 1], name: 'Rumah Sakit', x: -135, z: -108 },
  rescue:  { block: [5, 2], name: 'Rusun Melati', x: 197, z: -45 },
  stunt:   { name: 'Arena Lompat', x: 90, z: -26 },
  park:    { block: [3, 2], name: 'Taman Drone', x: 45, z: -18 },
  power:   { block: [0, 0], name: 'Gardu Listrik', x: -225, z: -198 },
  water:   { block: [5, 0], name: 'Menara Air', x: 225, z: -198 },
  data:    { block: [4, 4], name: 'Pusat Data', x: 135, z: 108 },
  glitch:  { block: [5, 5], name: 'Markas Glitch', x: 225, z: 198 },
  market:  { block: [4, 1], name: 'Pasar Cerdas', x: 135, z: -108 },
  garage:  { block: [1, 2], name: 'Bengkel Bang Jago', x: -135, z: -18 },
  school:  { block: [2, 4], name: 'Sekolah Arunika', x: -45, z: 108 },
  police:  { block: [3, 4], name: 'Kantor Polisi', x: 45, z: 108 },
  taxi:    { name: 'Pangkalan Taksi', x: -105, z: -10 },
  speed:   { name: 'Lintasan Uji', x: -165, z: -180 },
  hanoi:   { name: 'Menara Hanoi', x: 66, z: -66 },
};
