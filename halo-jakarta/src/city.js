// Ground, roads and the ordinary city blocks.
import * as THREE from 'three';
import { G, matrix } from './geo.js';
import {
  X_ROADS, Z_ROADS, ROUNDABOUT, DISTRICTS, blockRect, nodes, edges, hasLight, isRoundabout, roadWidthX, roadWidthZ, HALTES,
} from './mapdata.js';
import * as P from './props.js';

const WALK = 0.14;
const flat = -Math.PI / 2;

// A textured rectangle lying on the ground, UVs in metres.
export function slab(ctx, material, x0, z0, x1, z1, y, tile = 8, color = 0xffffff) {
  const w = x1 - x0, d = z1 - z0;
  const g = new THREE.PlaneGeometry(w, d);
  const uv = g.attributes.uv, pos = g.attributes.position;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + pos.getX(i)) / tile, (cz - pos.getY(i)) / tile);
  ctx.B.add(g, material, matrix(cx, y, cz, 0, 1, 1, 1, flat), { color, shadow: false });
  g.dispose();
}

// Split a long slab so each piece lands in its own chunk and can be culled.
function bigSlab(ctx, material, x0, z0, x1, z1, y, tile, color) {
  for (let x = x0; x < x1; x += 200) for (let z = z0; z < z1; z += 200) slab(ctx, material, x, z, Math.min(x1, x + 200), Math.min(z1, z + 200), y, tile, color);
}

export function roads(ctx) {
  const { M, B } = ctx;
  bigSlab(ctx, M.dirt, -900, -614, 900, 1100, -0.02, 8, 0xb9b0a4);

  const paint = (x0, z0, x1, z1, color = 0xe9e6da, y = 0.035) => slab(ctx, M.mark, x0, z0, x1, z1, y, 4, color);

  // Asphalt: one strip per edge plus a square per junction (offset in y to avoid flicker).
  for (const e of edges) {
    const a = nodes[e.a], b = nodes[e.b];
    const h = e.width / 2;
    if (e.horizontal) slab(ctx, M.asphalt, a.x, a.z - h, b.x, a.z + h, 0.012, 10);
    else slab(ctx, M.asphalt, a.x - h, a.z, a.x + h, b.z, 0.016, 10);
  }
  for (const n of nodes) {
    if (!n.links.length) continue;
    const hx = roadWidthX(n.x) / 2, hz = roadWidthZ(n.z) / 2;
    slab(ctx, M.asphalt, n.x - hx, n.z - hz, n.x + hx, n.z + hz, 0.022, 10);
  }

  // Markings.
  for (const e of edges) {
    const a = nodes[e.a], b = nodes[e.b];
    const trim = (n) => {
      if (isRoundabout(n)) return ROUNDABOUT.r + 12;
      return (e.horizontal ? roadWidthX(n.x) : roadWidthZ(n.z)) / 2 + (hasLight(n) ? 5 : 1);
    };
    const from = (e.horizontal ? a.x : a.z) + trim(a);
    const to = (e.horizontal ? b.x : b.z) - trim(b);
    const fixed = e.horizontal ? a.z : a.x;
    const line = (off, width, dash, color) => {
      for (let s = from; s < to; s += dash ? dash * 2 : 200) {
        const t = Math.min(to, s + (dash || 200));
        if (e.horizontal) paint(s, fixed + off - width / 2, t, fixed + off + width / 2, color);
        else paint(fixed + off - width / 2, s, fixed + off + width / 2, t, color);
      }
    };
    if (!e.horizontal && a.x === 0) {
      // Boulevard: planted median, red bus lanes, three traffic lanes.
      for (const s of [-1, 1]) {
        if (to > from) paint(s < 0 ? -6.6 : 2.6, from, s < 0 ? -2.6 : 6.6, to, 0x8e3b32, 0.03);
        line(s * 6.9, 0.45, 0, 0xf2c230);
        line(s * 11.6, 0.16, 3, 0xe9e6da);
        line(s * 16.3, 0.18, 0, 0xe9e6da);
      }
      for (let z = from; z < to - 1; z += 8) {
        const z2 = Math.min(to, z + 8);
        B.block(M.plaster, 0, 0, (z + z2) / 2, 3.4, 0.24, z2 - z - 0.3, { color: 0xc9c5ba });
        if (!HALTES.some((h) => h.x === 0 && Math.abs(h.z - z) < 26)) {
          P.bush(ctx, 0, z + 2, 0.2, 1.2);
          P.bush(ctx, 0, z + 5, 0.2, 0.9);
          if (Math.floor(z / 8) % 4 === 0) P.palm(ctx, 0, z + 4, 6.5);
        }
      }
    } else {
      line(0, 0.18, 0, 0xf2c230);
      line(e.width / 2 - 0.5, 0.14, 0, 0xcfccc2);
      line(-e.width / 2 + 0.5, 0.14, 0, 0xcfccc2);
    }
    // Zebra crossings at signalised junctions.
    for (const [n, dir] of [[a, 1], [b, -1]]) {
      if (!hasLight(n)) continue;
      const base = (e.horizontal ? n.x : n.z) + dir * ((e.horizontal ? roadWidthX(n.x) : roadWidthZ(n.z)) / 2 + 2.2);
      for (let o = -e.width / 2 + 1; o < e.width / 2 - 1; o += 1.3) {
        if (e.horizontal) paint(base - 1.4, fixed + o, base + 1.4, fixed + o + 0.65);
        else paint(fixed + o, base - 1.4, fixed + o + 0.65, base + 1.4);
      }
    }
  }
}

// Street lamps, poles and trees along the pavements.
export function streetside(ctx) {
  const { R } = ctx;
  for (const e of edges) {
    const a = nodes[e.a], b = nodes[e.b];
    const boulevard = !e.horizontal && a.x === 0;
    const h = e.width / 2 + 1.1;
    const from = (e.horizontal ? a.x : a.z) + 16;
    const to = (e.horizontal ? b.x : b.z) - 14;
    const fixed = e.horizontal ? a.z : a.x;
    let i = 0;
    for (let s = from; s < to; s += 13, i++) {
      const side = i % 2 ? 1 : -1;
      for (const sd of boulevard ? [-1, 1] : [side]) {
        const x = e.horizontal ? s : fixed + sd * h;
        const z = e.horizontal ? fixed + sd * h : s;
        if (isNearSpecial(x, z)) continue;
        const toRoad = e.horizontal ? (sd > 0 ? Math.PI : 0) : sd > 0 ? -Math.PI / 2 : Math.PI / 2;
        if (i % 3 === 0 || (boulevard && i % 2 === 0)) P.lamp(ctx, x, z, toRoad, WALK, boulevard ? 10 : 7.5);
        else if (boulevard || R() < 0.45) P.tree(ctx, x + (e.horizontal ? 0 : sd * 1.2), z + (e.horizontal ? sd * 1.2 : 0), boulevard ? 1.15 : 0.85, WALK);
        else if (!boulevard && R() < 0.5) {
          P.powerPole(ctx, x, z, WALK);
          const nx = e.horizontal ? Math.min(to, x + 26) : x, nz = e.horizontal ? z : Math.min(to, z + 26);
          for (const o of [-0.5, 0, 0.5]) P.wire(ctx, x + o, 7.3, z, nx + o, 7.3, nz, R.range(0.3, 0.9));
        }
      }
    }
  }
}

// Keep doorsteps, bus stops and mission spots clear.
const CLEAR = [[-240, 553, 22], [-168, -320, 9], [172, 22, 9], [172, -130, 9], [-160, 569, 16], [-332, 0, 8], [-325, 105, 14], [12, 92, 16], [312, 180, 12], [0, 240, 44]];
const isNearSpecial = (x, z) => CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r) || HALTES.some((h) => Math.hypot(x - h.x, z - h.z) < 16);

const PASTEL = [0xf4d35e, 0x8ecae6, 0xf7a072, 0xb5e48c, 0xf28482, 0xcdb4db, 0xffffff, 0x84dcc6, 0xffd6a5, 0x9ad1d4];
const ROOFS = [0xc4553a, 0xa8432f, 0xd2693c, 0x8f3b2e, 0x3f6f8f, 0x4f7a52, 0xb0603a];
const SHOPS = [
  'WARTEG BAHARI', 'BAKSO & MIE AYAM', 'TOKO EMAS SINAR', 'FOTOKOPI · PRINT', 'PULSA · KUOTA', 'TAMBAL BAN 24 JAM',
  'SOTO BETAWI H. MAMAT', 'NASI UDUK MPOK ENI', 'APOTEK SEHAT', 'BENGKEL JAYA MOTOR', 'ES DOGER SEGAR', 'SALON ANITA',
  'MATERIAL MAKMUR', 'KOPI DARI HATI', 'LAUNDRY KILOAN',
];

// One shophouse facing direction ry (the front is local +z).
function shop(ctx, x, z, ry, w, floors, chinese) {
  const { B, M, R, col } = ctx;
  const d = 10, fh = 3.3, h = floors * fh;
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const wall = chinese ? R.pick([0xf6e7c8, 0xe9b8a0, 0xf2d0a4, 0xffffff]) : R.pick(PASTEL);
  B.block(M.ruko, x, WALK + fh, z, w - 0.15, h - fh, d, { ry, color: wall, tile: [w, fh], whole: true });
  B.block(M.plaster, ...at(0, WALK, -1), w - 0.15, fh, d - 2, { ry, color: 0x6d665e });
  // Open shop front with goods.
  B.add(G.box(), M.glossy, matrix(...at(0, WALK + 1.35, d / 2 - 1.95), ry, w - 1, 2.7, 0.1), { color: R.pick([0x23343c, 0x3a3330, 0x52616b]) });
  for (let i = 0; i < 4; i++) {
    B.add(G.box(), M.plain, matrix(...at(R.range(-w / 2 + 0.8, w / 2 - 0.8), WALK + 0.45, d / 2 - 1.4), ry, 0.8, 0.9, 0.6), { color: R.pick(PASTEL) });
  }
  for (const px of [-w / 2 + 0.2, w / 2 - 0.2]) B.block(M.plaster, ...at(px, WALK, d / 2 - 0.3), 0.3, fh, 0.3, { ry, color: wall });
  const awning = R.pick([0xb91c1c, 0x1d4ed8, 0x047857, 0xc2410c, 0x6d28d9]);
  B.add(G.box(), M.plain, matrix(...at(0, WALK + 2.95, d / 2 + 0.6), ry, w - 0.2, 0.09, 1.7, 0.2), { color: awning });
  P.sign(ctx, R.pick(SHOPS), ...at(0, WALK + 3.55, d / 2 + 0.06), ry, w - 0.5, 0.72);
  if (chinese) {
    const g = P.hipGeometry(w + 0.2, 1.6, d + 0.6, 0.8);
    B.add(g, M.tile, matrix(x, WALK + h, z, ry), { color: R.pick([0x1f7a5a, 0xa4302a]) });
    g.dispose();
    for (const lx of [-w / 4, w / 4]) B.add(G.sphere(0.24, 10, 8), M.glow, matrix(...at(lx, WALK + 2.45, d / 2 + 1), 0, 1, 1.25, 1), { color: 0xe11d27, shadow: false });
  } else {
    B.block(M.plaster, x, WALK + h, z, w, 0.45, d + 0.2, { ry, color: 0xd9d4ca });
    if (R() < 0.5) B.add(G.cyl(0.55, 0.55, 1.2, 12), M.glossy, matrix(...at(R.range(-1, 1), WALK + h + 1, -2)), { color: R.pick([0xf97316, 0x2563eb, 0xf97316]) });
    if (R() < 0.4) B.add(G.box(), M.plain, matrix(...at(R.range(-1.5, 1.5), WALK + h + 0.9, 1.5), ry, 1.4, 0.9, 1), { color: 0x9ca3af });
  }
  const ex = Math.abs(c) * w + Math.abs(s) * d, ez = Math.abs(s) * w + Math.abs(c) * d;
  const [ox, , oz] = at(0, 0, -0.5);
  col.rect(ox, oz, Math.abs(c) * w + Math.abs(s) * (d - 1), Math.abs(s) * w + Math.abs(c) * (d - 1), h);
  return [ex, ez];
}

function shopRows(ctx, r, chinese, sides = [0, 1, 2, 3]) {
  const { R } = ctx;
  const inset = 8.5; // pavement + half depth
  const rows = [
    { ry: Math.PI, z: r.z0 + inset, from: r.x0 + 4, to: r.x1 - 4, alongX: true },
    { ry: 0, z: r.z1 - inset, from: r.x0 + 4, to: r.x1 - 4, alongX: true },
    { ry: -Math.PI / 2, x: r.x0 + inset, from: r.z0 + 17, to: r.z1 - 17, alongX: false },
    { ry: Math.PI / 2, x: r.x1 - inset, from: r.z0 + 17, to: r.z1 - 17, alongX: false },
  ];
  for (const k of sides) {
    const row = rows[k];
    let s = row.from;
    while (s < row.to - 6) {
      const w = Math.min(R.range(6, 9), row.to - s);
      if (R() < 0.08) {
        s += 4.5; // alley
        continue;
      }
      const x = row.alongX ? s + w / 2 : row.x, z = row.alongX ? row.z : s + w / 2;
      if (!isNearSpecial(x, z)) shop(ctx, x, z, row.ry, w, R() < 0.55 ? 2 : R() < 0.85 ? 3 : 4, chinese);
      s += w;
    }
  }
}

export function house(ctx, x, z, ry, w, d) {
  const { B, M, R, col } = ctx;
  const floors = R() < 0.3 ? 2 : 1;
  const h = floors * 3;
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const wall = R.pick(PASTEL);
  B.block(M.house, x, WALK, z, w, h, d, { ry, color: wall, tile: [6.4, 3], whole: true });
  const zinc = R() < 0.35;
  const roof = P.gableGeometry(w + 0.5, R.range(1.2, 1.9), d + 0.9);
  B.add(roof, zinc ? M.zinc : M.tile, matrix(x, WALK + h, z, ry), { color: zinc ? R.pick([0x9fb3c0, 0xa08070, 0xcbd5d8, 0x7fa0b0]) : R.pick(ROOFS) });
  roof.dispose();
  if (R() < 0.22) {
    const [tx, , tz] = at(R.range(-w / 4, w / 4), 0, -d / 4);
    for (const o of [-0.45, 0.45]) B.add(G.box(), M.metal, matrix(tx + o, WALK + h + 1.1, tz, 0, 0.08, 2.2, 0.08), { color: 0x555555 });
    B.add(G.cyl(0.65, 0.65, 1.3, 14), M.glossy, matrix(tx, WALK + h + 2.5, tz), { color: 0xf97316 });
  }
  if (R() < 0.3) {
    // Laundry line by the door.
    const [ax, , az] = at(-w / 2 + 0.5, 0, d / 2 + 0.7);
    const [bx, , bz] = at(w / 2 - 0.5, 0, d / 2 + 0.7);
    P.wire(ctx, ax, 2.1, az, bx, 2.1, bz, 0.1);
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      B.add(G.plane(), M.plain, matrix(ax + (bx - ax) * t, 1.7, az + (bz - az) * t, ry, 0.55, R.range(0.5, 0.85), 1), { color: R.pick(PASTEL), shadow: false });
    }
  }
  if (R() < 0.35) {
    const [px, , pz] = at(R.range(-w / 2, w / 2), 0, d / 2 + 0.35);
    B.add(G.cyl(0.22, 0.16, 0.35, 8), M.plain, matrix(px, WALK + 0.18, pz), { color: 0xb45309 });
    P.bush(ctx, px, pz, WALK + 0.2, 0.55);
  }
  col.rect(x, z, Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d, h);
}

// Dense houses with narrow gang between them; a wider lane runs north-south.
function kampung(ctx, r, keepClear) {
  const { R } = ctx;
  const midx = (r.x0 + r.x1) / 2;
  let row = 0;
  for (let z = r.z0 + 8; z < r.z1 - 8; z += 10.6, row++) {
    let x = r.x0 + 5;
    while (x < r.x1 - 10) {
      const w = R.range(5.5, 8.5);
      const cx = x + w / 2;
      x += w + (R() < 0.12 ? 2.6 : 0.12);
      if (Math.abs(cx - midx) < w / 2 + 2.6 || cx + w / 2 > r.x1 - 4) continue;
      if (keepClear && keepClear(cx, z)) continue;
      if (R() < 0.05) {
        P.banana(ctx, cx, z, WALK);
        P.banana(ctx, cx + 1.5, z + 1, WALK);
        continue;
      }
      house(ctx, cx, z, row % 2 ? Math.PI : 0, w, 7);
    }
    if (row % 2 === 0) {
      for (let px = r.x0 + 12; px < r.x1 - 10; px += 36) {
        const pz = z + 5.3;
        P.powerPole(ctx, px, pz, WALK);
        for (const o of [-0.4, 0.4]) P.wire(ctx, px + o, 7.3, pz, px + 36, 7.3, pz, R.range(0.4, 1.4));
        P.wire(ctx, px, 7.2, pz, px + R.range(-12, 12), 3.5, pz - 5, 0.6);
        P.wire(ctx, px, 7.2, pz, px + R.range(-12, 12), 3.5, pz + 5, 0.6);
      }
    }
  }
}

function tower(ctx, x, z, w, d, h, style) {
  const { B, M, R, col } = ctx;
  const glass = R.pick([M.glassBlue, M.glassGreen, M.glassBronze, M.glassBlue]);
  const podium = 9;
  B.block(M.office, x, WALK, z, w + 8, podium, d + 8, { tile: [12, 9], color: 0xd9d2c4, whole: true });
  col.rect(x, z, w + 8, d + 8, h);
  B.block(M.plaster, x, WALK + podium, z, w + 9, 0.6, d + 9, { color: 0xece7db });
  for (let i = -1; i <= 1; i += 2) {
    B.block(M.metal, x + i * w * 0.3, WALK + 3.6, z + d / 2 + 5.4, 0.25, 0.25, 3, { color: 0x999999 });
  }
  B.add(G.box(), M.metal, matrix(x, WALK + 3.9, z + d / 2 + 5.6, 0, w * 0.7, 0.25, 3.2), { color: 0x70757c });
  const tile = [15, 14];
  if (style === 0) {
    B.block(glass, x, podium, z, w, h * 0.72, d, { tile, whole: true });
    B.block(glass, x, podium + h * 0.72, z, w * 0.72, h * 0.28, d * 0.72, { tile, whole: true });
    B.block(M.metal, x, podium + h, z, 1, 14, 1, { color: 0xd1d5db });
  } else if (style === 1) {
    const g = new THREE.CylinderGeometry(w / 2, w / 2, h, 32);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((Math.PI * w) / 15)), uv.getY(i) * Math.round(h / 14));
    B.add(g, glass, matrix(x, podium + h / 2, z, 0, 1, 1, d / w));
    B.add(G.cyl(w * 0.36, w * 0.52, 5, 32), M.metal, matrix(x, podium + h + 2.5, z, 0, 1, 1, d / w), { color: 0xe5e7eb });
    g.dispose();
  } else if (style === 2) {
    B.block(glass, x, podium, z, w, h, d, { tile, whole: true });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.block(M.plaster, x + (sx * w) / 2, podium, z + (sz * d) / 2, 1.4, h + 3, 1.4, { color: 0xf3efe6 });
    for (let y = podium + 28; y < h; y += 28) B.block(M.plaster, x, y, z, w + 0.8, 0.9, d + 0.8, { color: 0xf3efe6 });
    B.block(M.plaster, x, podium + h, z, w * 0.6, 4, d * 0.6, { color: 0xbfc5cc });
  } else {
    B.block(M.office, x, podium, z, w, h, d, { tile: [12, 13], color: R.pick([0xffffff, 0xe8d8bc, 0xcfd8df]), whole: true });
    const g = P.hipGeometry(w, 9, d, 0.15);
    B.add(g, M.zinc, matrix(x, podium + h, z), { color: 0x4f8f8a });
    g.dispose();
  }
  B.add(G.sphere(0.45, 8, 6), M.glow, matrix(x, podium + h + (style === 0 ? 14 : 8), z), { color: 0xff2020, shadow: false });
}

function cbd(ctx, r) {
  const { R } = ctx;
  const nx = r.x1 - r.x0 > 120 ? 2 : 1;
  const cw = (r.x1 - r.x0) / nx, cd = (r.z1 - r.z0) / 2;
  slab(ctx, ctx.M.grass, r.x0 + 4, r.z0 + 4, r.x1 - 4, r.z1 - 4, WALK + 0.012, 6);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < 2; j++) {
      const x = r.x0 + cw * (i + 0.5), z = r.z0 + cd * (j + 0.5);
      const w = R.range(24, Math.min(38, cw - 22)), d = R.range(22, Math.min(34, cd - 24));
      tower(ctx, x, z, w, d, R.range(58, 165), R.int(0, 3));
      slab(ctx, ctx.M.paving, x - w / 2 - 9, z - d / 2 - 9, x + w / 2 + 9, z + d / 2 + 10, WALK + 0.024, 4);
      for (let k = -1; k <= 1; k++) P.palm(ctx, x + k * 11, z + d / 2 + 11, 7, WALK);
    }
  }
}

function oldtown(ctx, r) {
  const { B, M, R, col } = ctx;
  const build = (x, z, ry, w) => {
    const d = 15, h = R.range(8, 10);
    const c = Math.cos(ry), s = Math.sin(ry);
    const wall = R.pick([0xffffff, 0xf3e3bd, 0xdfe8e3, 0xf0d3c0]);
    B.block(M.old, x, WALK, z, w, h, d, { ry, color: wall, tile: [12, 9], whole: true });
    B.block(M.plaster, x, WALK + h, z, w + 0.8, 0.5, d + 0.8, { ry, color: 0xe5dcc6 });
    const roof = P.hipGeometry(w + 0.8, 3.8, d + 0.8, 0.7);
    B.add(roof, M.tile, matrix(x, WALK + h + 0.5, z, ry), { color: R.pick([0x9a4a32, 0x7f3b2a, 0xa65a3a]) });
    roof.dispose();
    col.rect(x, z, Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d, h);
  };
  for (let x = r.x0 + 20; x < r.x1 - 15; x += 30) {
    build(x, r.z0 + 13, Math.PI, R.range(22, 28));
    build(x, r.z1 - 13, 0, R.range(22, 28));
  }
  for (let z = r.z0 + 38; z < r.z1 - 30; z += 28) {
    build(r.x0 + 13, z, -Math.PI / 2, 24);
    build(r.x1 - 13, z, Math.PI / 2, 24);
  }
  P.tent(ctx, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, 0, WALK, 'KOPI PELATARAN KOTA');
  for (let i = 0; i < 8; i++) P.palm(ctx, R.range(r.x0 + 35, r.x1 - 35), R.range(r.z0 + 35, r.z1 - 35), R.range(6, 9), WALK);
}

function market(ctx, r) {
  const { B, M, R, col } = ctx;
  slab(ctx, M.paving, r.x0 + 4, r.z0 + 4, r.x1 - 4, r.z1 - 4, WALK + 0.012, 4, 0xc9bfb2);
  // Market hall at the back.
  const hx = r.x0 + 32, hz = (r.z0 + r.z1) / 2;
  B.block(M.ruko, hx, WALK, hz, 36, 9, 90, { color: 0x86efac, tile: [7, 4.5], whole: true });
  const roof = P.gableGeometry(92, 8, 38);
  B.add(roof, M.zinc, matrix(hx, WALK + 9, hz, Math.PI / 2), { color: 0x8fb4a8 });
  roof.dispose();
  col.rect(hx, hz, 36, 90, 17);
  P.sign(ctx, 'PASAR TANAH LAPANG', hx + 18.1, 7, hz, Math.PI / 2, 26, 3.4);
  const goods = [0xf97316, 0xdc2626, 0x84cc16, 0xfacc15, 0x7c3aed, 0x22c55e];
  for (let x = r.x0 + 62; x < r.x1 - 16; x += 13) {
    for (let z = r.z0 + 10; z < r.z1 - 8; z += 7.5) {
      if (R() < 0.12) continue;
      const tarp = R.pick([0x2563eb, 0xea580c, 0x16a34a, 0xdc2626, 0xeab308]);
      for (const px of [-2.4, 2.4]) B.add(G.cyl(0.04, 0.04, 2.3, 5), M.metal, matrix(x + px, WALK + 1.15, z), { color: 0x888888 });
      B.add(G.box(), M.plain, matrix(x, WALK + 2.35, z, 0, 5.4, 0.07, 3.2, R.range(-0.12, 0.12)), { color: tarp });
      B.add(G.box(), M.plain, matrix(x, WALK + 0.45, z, 0, 4.2, 0.9, 1.3), { color: 0x8b6b4a });
      for (let k = 0; k < 16; k++) {
        B.add(G.sphere(0.17, 7, 5), M.glossy, matrix(x - 1.8 + (k % 8) * 0.5, WALK + 1.02 + (k % 3) * 0.04, z - 0.25 + Math.floor(k / 8) * 0.45), { color: goods[(Math.floor(k / 3) + Math.floor(x + z)) % 6 & 7] ?? goods[0] });
      }
      col.rect(x, z, 4.4, 1.5, 1.1);
    }
  }
}

function park(ctx, r) {
  const { B, M, R } = ctx;
  slab(ctx, M.grass, r.x0 + 3, r.z0 + 3, r.x1 - 3, r.z1 - 3, WALK + 0.012, 6);
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  B.add(G.cyl(24, 24, 0.12, 40), M.glossy, matrix(cx, WALK + 0.07, cz), { color: 0x2f7f93 });
  B.add(G.torus(24.4, 0.6, 8, 48), M.plaster, matrix(cx, WALK + 0.2, cz, 0, 1, 1, 0.6, Math.PI / 2), { color: 0xcfc8b8 });
  slab(ctx, M.paving, cx - 3, r.z0 + 3, cx + 3, cz - 25, WALK + 0.02, 4);
  slab(ctx, M.paving, cx - 3, cz + 25, cx + 3, r.z1 - 3, WALK + 0.02, 4);
  for (let i = 0; i < 75; i++) {
    const x = R.range(r.x0 + 6, r.x1 - 6), z = R.range(r.z0 + 6, r.z1 - 6);
    if (Math.hypot(x - cx, z - cz) < 30 || Math.abs(x - cx) < 6) continue;
    R() < 0.75 ? P.tree(ctx, x, z, R.range(0.9, 1.4), WALK) : P.palm(ctx, x, z, R.range(6, 10), WALK);
  }
}

// Sidewalk slab for a block (or superblock).
export function pavement(ctx, r) {
  const { M, B } = ctx;
  slab(ctx, M.paving, r.x0, r.z0, r.x1, r.z1, WALK, 4);
  const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  for (const [x, z, sx, sz] of [[cx, r.z0, w, 0.3], [cx, r.z1, w, 0.3], [r.x0, cz, 0.3, d], [r.x1, cz, 0.3, d]]) {
    B.add(G.box(), M.plaster, matrix(x, 0.08, z, 0, sx, 0.18, sz), { color: 0xbdb8ac, shadow: false });
  }
  ctx.pavements.push(r);
}

export function blocks(ctx) {
  const { M, R } = ctx;
  for (let j = 0; j < DISTRICTS.length; j++) {
    for (let i = 0; i < DISTRICTS[j].length; i++) {
      const type = DISTRICTS[j][i];
      if (['monas', 'square', 'stadium'].includes(type)) continue;
      const r = blockRect(i, j);
      pavement(ctx, r);
      if (type === 'ruko' || type === 'chinatown') {
        shopRows(ctx, r, type === 'chinatown');
        for (let k = 0; k < 16; k++) {
          const x = R.range(r.x0 + 24, r.x1 - 24), z = R.range(r.z0 + 24, r.z1 - 24);
          if (k < 9) house(ctx, r.x0 + 34 + (k % 3) * ((r.x1 - r.x0 - 68) / 2), r.z0 + 34 + Math.floor(k / 3) * ((r.z1 - r.z0 - 68) / 2), k % 2 ? Math.PI : 0, 9, 8);
          else R() < 0.5 ? P.tree(ctx, x, z, 1, WALK) : P.banana(ctx, x, z, WALK);
        }
        if (type === 'chinatown') {
          for (let x = r.x0 + 12; x < r.x1 - 12; x += 14) {
            for (const z of [r.z0 + 2.2]) {
              P.wire(ctx, x, 6.2, z, x + 14, 6.2, z, 0.5);
              for (let t = 0.2; t < 1; t += 0.2) ctx.B.add(G.sphere(0.22, 8, 6), M.glow, matrix(x + 14 * t, 5.75 - Math.sin(Math.PI * t) * 0.5, z), { color: 0xff2a2a, shadow: false });
            }
          }
        }
      } else if (type === 'kampung') {
        kampung(ctx, r);
      } else if (type === 'home') {
        const home = (x, z) => z > r.z1 - 34 && Math.abs(x - -240) < 30;
        kampung(ctx, r, home);
      } else if (type === 'cbd') cbd(ctx, r);
      else if (type === 'oldtown') oldtown(ctx, r);
      else if (type === 'market') market(ctx, r);
      else if (type === 'park') park(ctx, r);
    }
  }
}

export { WALK, X_ROADS, Z_ROADS };
