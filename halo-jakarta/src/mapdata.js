// The city plan. +x = east, +z = south. Traffic keeps left.
export const X_ROADS = [-480, -320, -160, 0, 160, 320, 480];
export const Z_ROADS = [-560, -400, -240, -80, 80, 240, 400, 560, 720];
export const BOULEVARD_X = 0; // Sudirman–Thamrin
export const ROUNDABOUT = { x: 0, z: 240, r: 26 };
export const BOUNDS = { x0: -494, x1: 494, z0: -614, z1: 734 };
export const FLOOD = { x0: 322, x1: 494, z0: 82, z1: 398 };

export const roadWidthX = (x) => (x === BOULEVARD_X ? 34 : 14);
export const roadWidthZ = (z) => (z === 240 || z === -80 ? 18 : 14);

// Road segments swallowed by the big superblocks.
function removed(ax, az, bx, bz) {
  const horizontal = az === bz;
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  if (!horizontal && mx === 0 && mz > -240 && mz < 80) return true; // Monas park
  if (horizontal && mz === -80 && mx > -160 && mx < 160) return true; // Monas park
  if (!horizontal && mx === 0 && mz > -560 && mz < -400) return true; // Fatahillah square
  if (!horizontal && mx === -160 && mz > 560) return true; // stadium
  return false;
}

export const nodes = [];
export const edges = [];
const nodeAt = new Map();
for (const x of X_ROADS) {
  for (const z of Z_ROADS) {
    const n = { id: nodes.length, x, z, links: [] };
    nodes.push(n);
    nodeAt.set(x + ',' + z, n);
  }
}
function addEdge(a, b, width) {
  if (removed(a.x, a.z, b.x, b.z)) return;
  const e = { id: edges.length, a: a.id, b: b.id, width, horizontal: a.z === b.z, len: Math.hypot(b.x - a.x, b.z - a.z) };
  edges.push(e);
  a.links.push({ to: b.id, edge: e.id });
  b.links.push({ to: a.id, edge: e.id });
}
for (const z of Z_ROADS) {
  for (let i = 0; i < X_ROADS.length - 1; i++) addEdge(nodeAt.get(X_ROADS[i] + ',' + z), nodeAt.get(X_ROADS[i + 1] + ',' + z), roadWidthZ(z));
}
for (const x of X_ROADS) {
  for (let j = 0; j < Z_ROADS.length - 1; j++) addEdge(nodeAt.get(x + ',' + Z_ROADS[j]), nodeAt.get(x + ',' + Z_ROADS[j + 1]), roadWidthX(x));
}

export const getNode = (x, z) => nodeAt.get(x + ',' + z);
export const isRoundabout = (n) => n.x === ROUNDABOUT.x && n.z === ROUNDABOUT.z;
// Signalised crossings.
export const hasLight = (n) =>
  n.links.length >= 4 && !isRoundabout(n) && (n.x === 0 || n.z === -80 || n.z === 240) && Math.abs(n.x) <= 320;

// Block cells between roads: column i, row j.
export const DISTRICTS = [
  // c0         c1          c2           c3           c4           c5
  ['ruko', 'oldtown', 'square', 'square', 'oldtown', 'kampung'],
  ['kampung', 'chinatown', 'chinatown', 'ruko', 'ruko', 'kampung'],
  ['ruko', 'ruko', 'monas', 'monas', 'mosque', 'kampung'],
  ['market', 'ruko', 'monas', 'monas', 'cathedral', 'ruko'],
  ['kampung', 'cbd', 'cbd', 'cbd', 'ruko', 'kampung'],
  ['kampung', 'ruko', 'mall', 'hotel', 'cbd', 'kampung'],
  ['kampung', 'home', 'cbd', 'cbd', 'ruko', 'kampung'],
  ['ruko', 'stadium', 'stadium', 'cbd', 'park', 'kampung'],
];

export const blockRect = (i, j) => {
  const x0 = X_ROADS[i], x1 = X_ROADS[i + 1], z0 = Z_ROADS[j], z1 = Z_ROADS[j + 1];
  return {
    x0: x0 + roadWidthX(x0) / 2,
    x1: x1 - roadWidthX(x1) / 2,
    z0: z0 + roadWidthZ(z0) / 2,
    z1: z1 - roadWidthZ(z1) / 2,
  };
};

// Named places, shown on the map and used by missions.
export const PLACES = {
  home: { x: -240, z: 550, name: 'Warung Babe Jali' },
  monas: { x: 0, z: -40, name: 'Monas' },
  roundabout: { x: 24, z: 268, name: 'Bundaran HI' },
  kotatua: { x: 10, z: -470, name: 'Kota Tua' },
  glodok: { x: -168, z: -320, name: 'Gapura Glodok' },
  cathedral: { x: 172, z: 22, name: 'Katedral' },
  mosque: { x: 172, z: -130, name: 'Istiqlal' },
  market: { x: -332, z: 0, name: 'Pasar Tanah Lapang' },
  stadium: { x: -160, z: 569, name: 'Gelora Senayan' },
  harbor: { x: -80, z: -586, name: 'Sunda Kelapa' },
  posko: { x: 312, z: 180, name: 'Posko Banjir' },
  semanggi: { x: 12, z: 548, name: 'Semanggi' },
  angkotBase: { x: -325, z: 105, name: 'Pangkalan Angkot' },
  bajajBase: { x: 12, z: 92, name: 'Start Balap Bajaj' },
};

export const HALTES = [
  { name: 'Halte Harmoni', x: 80, z: -80, horizontal: true },
  { name: 'Halte Bundaran HI', x: 0, z: 160 },
  { name: 'Halte Dukuh Atas', x: 0, z: 480 },
  { name: 'Halte Senayan', x: 0, z: 640 },
  { name: 'Halte Glodok', x: -80, z: -400, horizontal: true },
  { name: 'Halte Tanah Lapang', x: -400, z: -80, horizontal: true },
  { name: 'Halte Kampung Melati', x: 400, z: 400, horizontal: true },
];
