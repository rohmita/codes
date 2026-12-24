// Pembangkit dunia balok 64 x 16 x 64. Deterministik dan bebas tampilan.
import { ALL_QUESTS, FLOOR_Y } from './missions.js';

export const SX = 64;
export const SY = 16;
export const SZ = 64;

export const B = {
  air: 0, grass: 1, dirt: 2, stone: 3, sand: 4, water: 5, trunk: 6, leaf: 7, plank: 8,
  bench: 9, rim: 10, wall: 11, glass: 12, roof: 13, path: 14, bamboo: 15, fern: 16, leaf2: 17, flower: 18, metal: 19,
};

export const BLOCK_NAMES = {
  1: 'Rumput', 2: 'Tanah', 3: 'Batu', 4: 'Pasir', 6: 'Batang', 7: 'Daun', 8: 'Papan', 12: 'Kaca', 15: 'Bambu',
};

export const isSolid = (id) => id !== B.air && id !== B.water && id !== B.fern && id !== B.flower;
export const isPlant = (id) => id === B.fern || id === B.flower;
export const isOpaque = (id) => isSolid(id) && id !== B.glass && id !== B.leaf && id !== B.leaf2 && id !== B.bamboo;

export const idx = (x, y, z) => x + z * SX + y * SX * SZ;
export const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ;

export const SPAWN = { x: 15.5, y: 5, z: 55.5, yaw: 0 };
export const riverCenter = (z) => 29 + Math.round(1.6 * Math.sin(z / 8));
export const BASIN = { x0: 44, x1: 45, z0: 35, z1: 39 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HILLS = [
  { x: 4, z: 3, r: 9, h: 4 },
  { x: 62, z: 40, r: 12, h: 5 },
  { x: 2, z: 44, r: 7, h: 3 },
  { x: 60, z: 62, r: 9, h: 4 },
  { x: 24, z: 1, r: 8, h: 3 },
];

export function generateWorld(seed = 2026) {
  const rand = rng(seed);
  const data = new Uint8Array(SX * SY * SZ);
  const locked = new Uint8Array(SX * SY * SZ); // balok bangunan yang tidak boleh dicabut pada mode cerita
  const reserved = new Uint8Array(SX * SZ); // kolom yang tidak boleh ditumbuhi pohon

  const set = (x, y, z, id, lock = false) => {
    if (!inside(x, y, z)) return;
    data[idx(x, y, z)] = id;
    if (lock) locked[idx(x, y, z)] = 1;
  };
  const get = (x, y, z) => (inside(x, y, z) ? data[idx(x, y, z)] : 0);
  const reserve = (x0, z0, x1, z1) => {
    for (let z = Math.max(0, z0); z <= Math.min(SZ - 1, z1); z++)
      for (let x = Math.max(0, x0); x <= Math.min(SX - 1, x1); x++) reserved[x + z * SX] = 1;
  };

  // tanah dan bukit
  const nearBoard = (x, z, m) =>
    ALL_QUESTS.some(({ board: b }) => x >= b.x - m && x < b.x + b.w + m && z >= b.z - m && z < b.z + b.h + m);
  const height = new Int8Array(SX * SZ);
  for (let z = 0; z < SZ; z++) {
    for (let x = 0; x < SX; x++) {
      let h = FLOOR_Y;
      for (const k of HILLS) {
        const d = Math.hypot(x - k.x, z - k.z) / k.r;
        if (d < 1) h += Math.round(k.h * (1 - d * d));
      }
      if (nearBoard(x, z, 3)) h = FLOOR_Y;
      else if (nearBoard(x, z, 5)) h = Math.min(h, FLOOR_Y + 1);
      if (Math.abs(x - riverCenter(z)) <= 3) h = FLOOR_Y;
      height[x + z * SX] = h;
      for (let y = 0; y <= h; y++) set(x, y, z, y === h ? B.grass : y >= h - 2 ? B.dirt : B.stone);
    }
  }

  // sungai
  for (let z = 0; z < SZ; z++) {
    const c = riverCenter(z);
    for (let x = c - 2; x <= c + 2; x++) {
      if (Math.abs(x - c) <= 1) {
        set(x, FLOOR_Y, z, B.water, true);
        set(x, FLOOR_Y - 1, z, B.sand, true);
      } else set(x, FLOOR_Y, z, B.sand);
    }
    reserve(c - 2, z, c + 2, z);
  }

  // jalan setapak
  const path = (x0, z0, x1, z1) => {
    const paint = (x, z) => {
      if (get(x, FLOOR_Y, z) === B.grass) set(x, FLOOR_Y, z, B.path);
      reserve(x - 1, z - 1, x + 1, z + 1);
    };
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) paint(x, z0);
    for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) paint(x1, z);
  };
  path(5, 55, 25, 55);
  path(32, 55, 56, 55);
  path(15, 55, 15, 28);
  path(3, 28, 25, 28);
  path(15, 28, 15, 3);
  path(3, 15, 25, 15);
  path(32, 28, 56, 28);
  path(45, 55, 45, 28);
  path(32, 7, 58, 7);
  path(32, 28, 32, 7);

  // jembatan tetap untuk menyeberang
  for (const z of [55, 28]) {
    const c = riverCenter(z);
    for (let x = c - 3; x <= c + 3; x++) {
      for (const dz of [0, 1]) set(x, FLOOR_Y, z + dz, B.plank, true);
      reserve(x, z - 1, x, z + 2);
    }
  }

  // meja rakit
  for (const { board: b } of ALL_QUESTS) {
    for (let z = b.z - 1; z <= b.z + b.h; z++) {
      for (let x = b.x - 1; x <= b.x + b.w; x++) {
        const edge = x < b.x || x >= b.x + b.w || z < b.z || z >= b.z + b.h;
        set(x, FLOOR_Y, z, edge ? B.rim : B.bench, true);
        set(x, FLOOR_Y - 1, z, B.stone, true);
        for (let y = FLOOR_Y + 1; y < SY; y++) set(x, y, z, B.air);
      }
    }
    reserve(b.x - 3, b.z - 3, b.x + b.w + 2, b.z + b.h + 2);
  }

  // rumah kecil: dinding papan, jendela kaca, atap
  const hut = (x0, z0, x1, z1, wallId = B.plank, doorSide = 'south') => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const edge = x === x0 || x === x1 || z === z0 || z === z1;
        const corner = (x === x0 || x === x1) && (z === z0 || z === z1);
        set(x, FLOOR_Y, z, B.plank, true);
        for (let y = FLOOR_Y + 1; y <= FLOOR_Y + 3; y++) {
          if (!edge) continue;
          const window = !corner && y === FLOOR_Y + 2 && (x + z) % 2 === 0;
          set(x, y, z, corner ? B.trunk : window ? B.glass : wallId, true);
        }
        set(x, FLOOR_Y + 4, z, B.roof, true);
      }
    }
    const dx = Math.floor((x0 + x1) / 2);
    const dz = doorSide === 'south' ? z1 : z0;
    for (let y = FLOOR_Y + 1; y <= FLOOR_Y + 2; y++) {
      set(dx, y, dz, B.air);
      set(dx + 1, y, dz, B.air);
    }
    reserve(x0 - 2, z0 - 2, x1 + 2, z1 + 3);
  };
  hut(6, 41, 12, 45); // pos jaga
  hut(33, 2, 38, 5); // pondok radio
  hut(18, 1, 22, 3); // pondok arsip
  hut(40, 1, 53, 5, B.wall); // gedung stasiun

  // tiang antena
  for (let y = FLOOR_Y + 1; y < SY; y++) set(57, y, 3, B.metal, true);
  for (const [x, z] of [[56, 3], [58, 3], [57, 2], [57, 4]]) set(x, FLOOR_Y + 1, z, B.metal, true);
  reserve(54, 0, 61, 7);

  // kolam penampung (air digambar terpisah agar bisa naik turun)
  for (let z = BASIN.z0 - 1; z <= BASIN.z1 + 1; z++) {
    for (let x = BASIN.x0 - 1; x <= BASIN.x1 + 1; x++) {
      const edge = x < BASIN.x0 || x > BASIN.x1 || z < BASIN.z0 || z > BASIN.z1;
      if (edge) {
        if (get(x, FLOOR_Y, z) !== B.rim) set(x, FLOOR_Y, z, B.stone, true);
      } else {
        set(x, FLOOR_Y, z, B.air, true);
        set(x, FLOOR_Y - 1, z, B.air, true);
        set(x, FLOOR_Y - 2, z, B.sand, true);
      }
    }
  }
  reserve(BASIN.x0 - 2, BASIN.z0 - 2, BASIN.x1 + 2, BASIN.z1 + 2);

  // rumah pohon
  const TX = 22;
  const TZ = 41;
  for (let y = FLOOR_Y + 1; y <= FLOOR_Y + 8; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(TX + dx, y, TZ + dz, B.trunk, true);
  for (let z = TZ - 2; z <= TZ + 2; z++) for (let x = TX - 3; x <= TX + 4; x++) {
    if (get(x, FLOOR_Y + 4, z) !== B.trunk) set(x, FLOOR_Y + 4, z, B.plank, true);
  }
  for (let x = TX - 3; x <= TX + 4; x++) set(x, FLOOR_Y + 5, TZ - 2, B.bamboo, true);
  for (let i = 0; i < 4; i++) {
    for (let y = FLOOR_Y + 1; y <= FLOOR_Y + 1 + i; y++) set(TX - 7 + i, y, TZ, B.plank, true);
  }
  for (let y = FLOOR_Y + 7; y <= FLOOR_Y + 10; y++) for (let z = TZ - 3; z <= TZ + 4; z++) for (let x = TX - 3; x <= TX + 4; x++) {
    const d = Math.hypot(x - TX - 0.5, z - TZ - 0.5, (y - FLOOR_Y - 8.5) * 1.6);
    if (d < 3.9 && get(x, y, z) === B.air) set(x, y, z, rand() < 0.5 ? B.leaf : B.leaf2);
  }
  reserve(TX - 8, TZ - 3, TX + 5, TZ + 3);

  // tangga bukit (misi 5): naik ke timur
  for (let i = 0; i < 4; i++) {
    for (let z = 37; z <= 39; z++) {
      const x = 59 + i;
      for (let y = FLOOR_Y + 1; y < SY; y++) set(x, y, z, y <= FLOOR_Y + 1 + i ? B.stone : B.air, y <= FLOOR_Y + 1 + i);
    }
  }
  reserve(58, 35, 63, 41);

  // pagar kebun (misi 3)
  for (let x = 34; x <= 42; x += 2) set(x, FLOOR_Y + 1, 58, B.bamboo, true);
  for (let x = 35; x <= 41; x++) for (let z = 59; z <= 61; z++) if ((x + z) % 2 === 0) set(x, FLOOR_Y + 1, z, B.flower);
  reserve(33, 57, 43, 62);

  // ruang pohon di sekitar tempat mulai dan akses utama
  reserve(12, 53, 19, 58);

  const plantTree = (x, z, h) => {
    const ground = height[x + z * SX];
    for (let y = ground + 1; y <= ground + h; y++) set(x, y, z, B.trunk);
    const top = ground + h;
    const kind = rand() < 0.5 ? B.leaf : B.leaf2;
    for (let dy = -1; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const d = Math.hypot(dx, dz, dy * 1.4);
      if (d < 2.45 - rand() * 0.6 && get(x + dx, top + dy, z + dz) === B.air && !reservedAt(x + dx, z + dz, top + dy)) set(x + dx, top + dy, z + dz, kind);
    }
  };
  // tajuk boleh menaungi jalan tetapi tidak boleh menutupi meja rakit
  const reservedAt = (x, z) => x < 0 || z < 0 || x >= SX || z >= SZ || nearBoard(x, z, 2);

  const trunks = [];
  for (let tries = 0; tries < 2600 && trunks.length < 190; tries++) {
    const x = Math.floor(rand() * SX);
    const z = Math.floor(rand() * SZ);
    if (reserved[x + z * SX] || get(x, height[x + z * SX], z) !== B.grass) continue;
    if (trunks.some(([a, b]) => Math.abs(a - x) + Math.abs(b - z) < 4)) continue;
    trunks.push([x, z]);
    plantTree(x, z, 3 + Math.floor(rand() * 3));
  }

  // tumbuhan bawah
  for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) {
    const h = height[x + z * SX];
    if (get(x, h, z) === B.grass && get(x, h + 1, z) === B.air && !nearBoard(x, z, 1) && rand() < 0.09) set(x, h + 1, z, rand() < 0.8 ? B.fern : B.flower);
  }

  return { data, locked, height };
}

export function surfaceY(data, x, z) {
  for (let y = SY - 1; y >= 0; y--) if (isSolid(data[idx(x, y, z)])) return y;
  return 0;
}
