// Mesin geometri: semua benda padat dibuat dengan Manifold (CSG), jadi hasilnya selalu kedap (watertight).
import Module from 'manifold-3d';
import fontData from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { unitShape, genders } from './shapes.js';
import { world } from './layout.js';

let M, CS, pool = null;
export async function init(wasmBinary) {
  M = await Module(wasmBinary ? { wasmBinary, locateFile: f => f } : {});
  M.setup(); CS = M.CrossSection;
  // Catat semua objek WASM sementara supaya memorinya bisa dilepas.
  for (const C of [M.Manifold, M.CrossSection]) for (const [o, names] of [[C.prototype, ['add', 'subtract', 'intersect', 'offset', 'translate', 'rotate', 'mirror', 'extrude', 'transform', 'scale', 'simplify']], [C, ['union', 'circle', 'square', 'cylinder', 'cube', 'extrude', 'ofPolygons', 'compose']]])
    for (const k of names) if (typeof o[k] === 'function') { const f = o[k]; o[k] = function (...a) { const r = f.apply(this, a); if (pool && r && r.delete) pool.push(r); return r; }; }
}
const poly = p => { const c = new CS(p.length && typeof p[0][0] === 'number' ? [p] : p); pool?.push(c); return c; };
const scoped = f => { const prev = pool, mine = pool = []; let r; try { r = f(); } finally { pool = prev; const keep = new Set([r].flat().filter(Boolean)); for (const o of mine) if (keep.has(o)) prev?.push(o); else try { o.delete(); } catch { } } return r; };
const uni = a => a.length ? CS.union(a) : poly([]);
// simplify membuang titik berlebih (< 0,012 mm) supaya mesh tetap ringan
const off = (c, d) => c.offset(d, 'Round', 2, 32).simplify(.012);
const mit = (c, d) => c.offset(d, 'Miter', 4).simplify(.012);

// ---------- Ukuran turunan ----------
export const KEYED = ['key'], RAIL = ['dovetail', 'puzzle', 'tslot', 'arrow'];
export function derive(c) {
  const E = c.edge, g = c.hClear, th = c.vertical === 'snap' ? Math.max(3, c.tongueH) : c.tongueH;
  const tongue = c.vertical === 'tongue' || c.vertical === 'snap';
  const tw = Math.min(1.6, Math.max(.8, c.wall * .5)), bead = c.vertical === 'snap' ? c.vClear + .15 : 0;
  const wb = Math.max(1.6, tongue ? tw + c.vClear + .55 : 0);
  const D = c.horizontal === 'hmagnet' ? c.magT + .2 : Math.min(c.jointD, E * .13);
  const m = (D + g + wb) / Math.tan(Math.PI / 6), a = E / 2 - m, n = Math.max(1, c.pairs | 0), s = a / n;
  const want = c.horizontal === 'hmagnet' ? c.magD + .2 : c.jointW, wMax = s - 2 * (g + wb);
  const on = c.horizontal !== 'none' && (c.horizontal === 'hmagnet' ? wMax >= want : wMax >= 2.4);
  const w = Math.min(want, wMax), pos = Array.from({ length: n }, (_, i) => (i + .5) * s);
  const depth = tongue ? th + .3 : c.vertical === 'peg' ? c.pegH + .4 : c.vertical === 'vmagnet' ? c.magT + .2 : 0;
  const pr = c.vertical === 'peg' ? c.pegD / 2 : c.vertical === 'vmagnet' ? c.magD / 2 + .1 : 0;
  const ledge = tongue ? c.floor + depth : c.floor;
  const slotHalf = pos[n - 1] + w / 2 + g + wb;
  return { E, g, th, tongue, tw, bead, wb, D, on, w, wMax, want, pos, depth, pr, ledge, slotHalf, lidT: depth + 1.4 + (c.vertical === 'vmagnet' && c.lidStack ? depth : 0) };
}
// Profil kait jantan; x sejajar sisi, y ke arah luar.
function profile(c, d, type = c.horizontal) {
  const w = d.w, D = d.D, r = 2.5; let p;
  if (type === 'puzzle') {
    const nk = w * .27, ry = D * .42, cy = D - ry;
    const arc = Array.from({ length: 29 }, (_, i) => { const t = -Math.PI / 2 + i / 28 * 2 * Math.PI; return [w / 2 * Math.cos(t), cy + ry * Math.sin(t)]; });
    return poly(arc.slice(0, 28)).add(poly([[-nk, -r], [nk, -r], [nk, cy], [-nk, cy]]));
  }
  if (type === 'tslot') { const nk = w * .24, y = D * .48; p = [[-nk, -r], [nk, -r], [nk, y], [w / 2, y], [w / 2, D], [-w / 2, D], [-w / 2, y], [-nk, y]]; }
  else if (type === 'arrow') { const nk = w * .22, y = D * .4; p = [[-nk, -r], [nk, -r], [nk, y], [w / 2, y], [w * .16, D], [-w * .16, D], [-w / 2, y], [-nk, y]]; }
  else { const nk = Math.max(w * .24, w / 2 - D * Math.tan(c.angle * Math.PI / 180)); p = [[-nk, -r], [nk, -r], [nk, 0], [w / 2, D], [-w / 2, D], [-nk, 0]]; }
  const q = poly(p), f = Math.min(.35, w * .06);
  return off(q.offset(-f, 'Miter', 4), f);
}
const place = (c, e, E, x) => { // lokal -> sisi modul e, digeser x sepanjang sisi
  const o = [e.mid[0] * E + e.u[0] * x, e.mid[1] * E + e.u[1] * x];
  return c.rotate(e.ang + 180).translate(o);
};

function footprint(us, c, d) {
  const E = d.E;
  let P = poly(us.pts.map(p => [p[0] * E, p[1] * E]));
  if (us.round) { const f = Math.min(E, 2 * Math.max(d.on ? d.slotHalf : E * .2, 3)), A = us.apo * E; P = P.intersect(CS.circle(Math.hypot(A, f / 2), 120)); us.f = f; us.Rc = Math.hypot(A, f / 2); }
  let b = mit(P, -d.g / 2);
  const r = Math.min(c.corner, (d.D + d.g + d.wb) * .95);
  if (r > .05) b = off(mit(b, -r), r);
  if (r > .05 && us.turns.some(t => t < 0)) b = mit(off(b, r * .6), -r * .6);
  return b;
}
function posts(us, c, d) {
  if (!d.pr) return [];
  const n = us.turns.length, conv = us.turns.map((t, i) => [t, (i + 1) % n]).filter(([t]) => t > 25 || us.round || n > 12);
  const step = conv.length > 6 ? Math.ceil(conv.length / 6) : 1, out = [];
  conv.forEach(([t, v], k) => {
    if (k % step) return;
    const p = us.pts[v], inset = d.g / 2 + d.wb + d.pr;
    if (us.round) { const R = us.Rc - inset, l = Math.hypot(...p); return out.push([p[0] / l * R, p[1] / l * R]); }
    const e = us.edges[v], b = us.edges[(v + n - 1) % n], h = (180 - t) / 2 * Math.PI / 180;
    let x = -(e.n[0] + b.n[0]), y = -(e.n[1] + b.n[1]); const l = Math.hypot(x, y), k2 = inset / Math.sin(h);
    out.push([p[0] * d.E + x / l * k2, p[1] * d.E + y / l * k2]);
  });
  return out;
}

// Semua penampang 2D satu bentuk
function sections(s, c, d) {
  const us = unitShape(s), gen = genders(s, c), E = d.E, body = footprint(us, c, d);
  let males = [], slots = [], bosses = [];
  if (d.on && c.horizontal !== 'hmagnet') {
    const key = c.horizontal === 'key', pr = profile(c, d, key ? 'dovetail' : undefined), sl = mit(pr.mirror([0, 1]), d.g), bs = off(sl, d.wb);
    us.edges.forEach((e, i) => {
      if (gen[i] === 'X') return;
      for (const x of d.pos) for (const sg of [1, -1]) {
        const g = key ? 'F' : gen[i] === 'U' ? (sg > 0 ? 'M' : 'F') : gen[i];
        if (g === 'M') males.push(place(pr, e, E, sg * x));
        else { slots.push(place(sl, e, E, sg * x)); bosses.push(place(bs, e, E, sg * x)); }
      }
    });
  } else if (d.on) us.edges.forEach((e, i) => {
    if (gen[i] === 'X') return;
    const h = d.w / 2 + d.wb, y = d.D + d.wb + d.g / 2, bx = poly([[-h, 2], [-h, -y], [h, -y], [h, 2]]);
    for (const x of d.pos) for (const sg of [1, -1]) bosses.push(place(bx, e, E, sg * x));
  });
  const pp = posts(us, c, d);
  for (const p of pp) bosses.push(CS.circle(d.pr + d.wb, 40).translate(p));
  males = uni(males); slots = uni(slots); bosses = uni(bosses);
  let cav = mit(body, -c.wall).subtract(bosses);
  cav = off(mit(cav, -.8), .8); // buang celah sempit, haluskan sudut
  return { us, gen, body, males, slots, bosses, cav, pp, full: body.subtract(slots).add(males) };
}

// Titik terdalam rongga: tempat aman untuk teks / gagang
function pole(cs) {
  const ps = cs.toPolygons(), bb = cs.bounds(), x0 = bb.min[0], y0 = bb.min[1], W = bb.max[0] - x0, H = bb.max[1] - y0;
  let best = [0, 0, -1];
  const dist = (x, y) => {
    let d = 1e9, ins = false;
    for (const p of ps) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], b = p[j], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
      if ((a[1] > y) !== (b[1] > y) && x < dx * (y - a[1]) / dy + a[0]) ins = !ins;
    }
    return ins ? d : -d;
  };
  for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
    const x = x0 + W * i / 24, y = y0 + H * j / 24, v = dist(x, y) - 1e-3 * Math.hypot(x - (x0 + W / 2), y - (y0 + H / 2));
    if (v > best[2]) best = [x, y, v];
  }
  return best;
}
function textCS(str, area) {
  str = [...str].filter(ch => fontData.glyphs[ch]).join('').slice(0, 24);
  if (!str.trim()) return null;
  const parts = []; let pen = 0;
  for (const ch of str) { // garis huruf -> poligon (kurva kuadratik dibagi 6 ruas)
    const g = fontData.glyphs[ch], o = (g.o || '').split(' '), loops = []; let cur = null, i = 0, last;
    const pt = () => { const x = +o[i++], y = +o[i++]; return [(x + pen) / 100, y / 100]; };
    while (i < o.length) {
      const k = o[i++];
      if (k === 'm') { cur = [last = pt()]; loops.push(cur); }
      else if (k === 'l') cur.push(last = pt());
      else if (k === 'q') { const e = pt(), q = pt(); for (let t = 1; t <= 6; t++) { const u = t / 6, v = 1 - u; cur.push([v * v * last[0] + 2 * u * v * q[0] + u * u * e[0], v * v * last[1] + 2 * u * v * q[1] + u * u * e[1]]); } last = e; }
    }
    if (loops.length) parts.push(poly(loops.map(l => l.reverse())));
    pen += g.ha;
  }
  let t = uni(parts); if (t.isEmpty()) return null;
  const b = t.bounds(), w = b.max[0] - b.min[0], h = b.max[1] - b.min[1], [px, py] = pole(area);
  t = t.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]);
  let k = 40; for (let i = 0; i < 40; i++, k *= .88) {
    const x = w * k / 2 + 1, y = h * k / 2 + 1;
    if (poly([[-x, -y], [x, -y], [x, y], [-x, y]]).translate([px, py]).subtract(area).area() < .01) break;
  }
  return h * k < 2 ? null : t.scale(k).translate([px, py]);
}
const slab = (cs, z0, z1) => M.Manifold.extrude(cs, z1 - z0).translate([0, 0, z0]);
const sum = a => M.Manifold.union(a);

function dividers(c, S, d) {
  const b = S.cav.bounds(), t = c.divT / 2, out = [], [x0, y0] = b.min, [x1, y1] = b.max, L = Math.hypot(x1 - x0, y1 - y0);
  if (c.divMode === 'grid') {
    for (let i = 1; i < c.divX; i++) { const x = x0 + (x1 - x0) * i / c.divX; out.push(poly([[x - t, y0], [x + t, y0], [x + t, y1], [x - t, y1]])); }
    for (let i = 1; i < c.divY; i++) { const y = y0 + (y1 - y0) * i / c.divY; out.push(poly([[x0, y - t], [x1, y - t], [x1, y + t], [x0, y + t]])); }
  } else if (c.divMode === 'radial') {
    const [px, py] = S.us.turns.some(t => t < 0) ? pole(S.cav) : [0, 0];
    for (let i = 0; i < c.divR; i++) out.push(poly([[0, -t], [L, -t], [L, t], [0, t]]).rotate(i * 360 / c.divR + 90).translate([px, py]));
    if (c.divCore > 0) { const k = CS.circle(c.divCore / 2 + c.divT, 64).translate([px, py]); return uni(out).subtract(CS.circle(c.divCore / 2, 64).translate([px, py])).add(k.subtract(CS.circle(c.divCore / 2, 64).translate([px, py]))).intersect(off(S.cav, .3)); }
  }
  return out.length ? uni(out).intersect(off(S.cav, .3)) : null;
}
function hole2(type, r) {
  if (type === 'hex') return CS.circle(r, 6).rotate(30);
  if (type === 'diamond') return CS.circle(r, 4);
  return CS.circle(r, 28);
}
function pattern(c, S, d) { // lubang dinding
  const { us } = S, r = c.patSize / 2, web = c.patWeb, z0 = d.ledge + 2.2, z1 = c.height - 3 - (d.tongue ? 0 : 0), out = [];
  if (z1 - z0 < 2 * r) return out;
  const grid = (ok, hw) => {
    const hs = [];
    if (c.pattern === 'slot') { const p = 2 * r + web, n = Math.floor(hw * 2 / p) + 1, h = z1 - z0; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * p; if (ok(x)) hs.push(CS.circle(r, 24).translate([x, z0 + r]).add(CS.circle(r, 24).translate([x, z1 - r])).add(poly([[x - r, z0 + r], [x + r, z0 + r], [x + r, z1 - r], [x - r, z1 - r]]))); } return hs; }
    const px = c.pattern === 'hex' ? r * Math.sqrt(3) + web : 2 * r + web, pz = c.pattern === 'diamond' ? px / 2 : px * .866;
    const rows = Math.floor((z1 - z0 - 2 * r) / pz) + 1, zs = (z0 + z1) / 2 - (rows - 1) * pz / 2, n = Math.ceil(hw / px) + 1;
    for (let k = 0; k < rows; k++) for (let i = -n; i <= n; i++) { const x = (i + (k % 2 ? .5 : 0)) * px; if (Math.abs(x) <= hw && ok(x)) hs.push(hole2(c.pattern, r).translate([x, zs + k * pz])); }
    return hs;
  };
  const cut = (hs, ang, org, dep, over) => { if (hs.length) out.push(M.Manifold.extrude(uni(hs), dep + over).rotate([90, 0, 0]).translate([0, dep, 0]).rotate([0, 0, ang]).translate([org[0], org[1], 0])); };
  if (us.round) {
    const n = us.edges.length, R = us.Rc, flat = Math.asin(us.f / 2 / R) * 180 / Math.PI, seg = 360 / n - 2 * flat;
    if (seg <= 2) return out;
    const hw = R * seg / 2 * Math.PI / 180 - r - 1;
    if (hw < 0) return out;
    us.edges.forEach((e, i) => { // satu kolom per potongan radial
      const mid = e.ang - 90 + 180 / n, px = (c.pattern === 'hex' ? r * Math.sqrt(3) : 2 * r) + web;
      if (S.pp.length && S.pp.some(p => Math.abs(((Math.atan2(p[1], p[0]) * 180 / Math.PI - mid + 540) % 360) - 180) < 2)) return;
      const k = Math.floor(hw / px);
      for (let q = -k; q <= k; q++) { const a = mid + q * px / R * 180 / Math.PI, hs = grid(x => Math.abs(x) < .01, 0); cut(hs, a + 90, [R * Math.cos(a * Math.PI / 180), R * Math.sin(a * Math.PI / 180)], c.wall + 1, 1); }
    });
    return out;
  }
  us.edges.forEach((e, i) => {
    const lim = t => { if (t === 0) return d.E / 2; const h = (180 - Math.abs(t)) / 2 * Math.PI / 180; const q = d.pr && t > 25 ? (d.wb + d.pr) / Math.tan(h) + d.pr + d.wb : c.wall / Math.tan(h); return d.E / 2 - Math.max(q, t < 0 ? c.wall : 0) - 1; };
    const lo = -lim(e.tIn), hi = lim(e.tOut), k = d.on && S.gen[i] !== 'X' ? d.pos.flatMap(x => [x, -x]) : [], kw = d.w / 2 + d.g + d.wb + .4;
    cut(grid(x => x - r >= lo && x + r <= hi && k.every(q => Math.abs(q - x) > kw + r), d.E / 2), e.ang, [e.mid[0] * d.E, e.mid[1] * d.E], c.wall + d.g / 2 + 1, 1);
  });
  return out;
}

function matingTop(c, S, d, z, ps) { // bagian atas: lidah / pasak / magnet
  const add = [], sub = [];
  if (d.tongue) {
    const ring = o => off(S.cav, o).subtract(S.cav);
    add.push(slab(ring(d.tw), z - .5, z + d.th - .5), slab(ring(d.tw - .2), z + d.th - .5, z + d.th));
    if (d.bead) add.push(slab(off(S.cav, d.tw).subtract(off(S.cav, -d.bead)), z + d.th * .5, z + d.th * .5 + .6));
  }
  if (c.vertical === 'peg') for (const p of ps) add.push(M.Manifold.cylinder(c.pegH - .6 + .5, d.pr, d.pr, 40).translate([...p, z - .5]), M.Manifold.cylinder(.6, d.pr, d.pr - .5, 40).translate([...p, z + c.pegH - .6]));
  if (c.vertical === 'vmagnet') for (const p of ps) sub.push(M.Manifold.cylinder(d.depth + 1, d.pr, d.pr, 40).translate([...p, z - d.depth]));
  return { add, sub };
}
function matingBottom(c, S, d) { // bagian bawah: alur / lubang
  const sub = [];
  if (d.tongue) {
    const gr = off(S.cav, d.tw + c.vClear).subtract(off(S.cav, -c.vClear));
    sub.push(slab(gr, -1, d.depth));
    if (d.bead) sub.push(slab(off(S.cav, d.tw + c.vClear).subtract(off(S.cav, -c.vClear - d.bead)), d.th * .5 - .15, d.th * .5 + .8));
  }
  if (c.vertical === 'peg') for (const p of S.pp) sub.push(M.Manifold.cylinder(d.depth + 1, d.pr + c.vClear, d.pr + c.vClear, 40).translate([...p, -1]));
  if (c.vertical === 'vmagnet') for (const p of S.pp) sub.push(M.Manifold.cylinder(d.depth + 1, d.pr, d.pr, 40).translate([...p, -1]));
  return sub;
}

export function container(s, c, lidOn) {
  return scoped(() => {
    const d = derive(c), S = sections(s, c, d), H = c.height, add = [], sub = [], ef = c.elephant ? .2 : 0, tip = .6;
    if (c.horizontal === 'key' && d.on) add.push(slab(S.body, ef ? .3 : 0, 1.2));
    if (ef) add.push(slab(mit(c.horizontal === 'key' ? S.body : S.full, -ef), 0, .3));
    add.push(slab(S.full, ef ? .3 : 0, H - tip));
    add.push(slab(S.body.subtract(mit(S.slots, .2)).add(mit(S.males, -.2)), H - tip, H));
    const inner = d.tongue ? mit(S.cav, -(c.vClear + d.bead + 1.1)) : S.cav;
    if (!inner.isEmpty()) sub.push(slab(inner, c.floor, H + 1));
    sub.push(slab(S.cav, d.ledge, H + 1));
    const top = matingTop(c, S, d, H, S.pp);
    add.push(...top.add); sub.push(...top.sub, ...matingBottom(c, S, d));
    if (c.pattern !== 'none') sub.push(...pattern(c, S, d));
    if (c.horizontal === 'hmagnet' && d.on) S.us.edges.forEach((e, i) => {
      if (S.gen[i] === 'X') return;
      for (const z of H > 44 ? [.27, .73] : [.5]) for (const x of d.pos) for (const sg of [1, -1])
        sub.push(M.Manifold.cylinder(d.D + 1, d.w / 2, d.w / 2, 36).rotate([90, 0, 0]).translate([sg * x, d.D + d.g / 2, H * z]).rotate([0, 0, e.ang]).translate([e.mid[0] * d.E, e.mid[1] * d.E, 0]));
    });
    const txt = c.text && !lidOn ? textCS(c.text, mit(inner, -.5)) : null;
    if (c.floorHoles) {
      const r = c.floorHoleD / 2, area = mit(inner, -r - 1), b = area.isEmpty() ? null : area.bounds(), p = 2 * r + Math.max(1.6, r), hs = [];
      if (b) { const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2, nx = Math.ceil((b.max[0] - b.min[0]) / p / 2) + 1, ny = Math.ceil((b.max[1] - b.min[1]) / p / 1.6) + 1;
        const ps = area.toPolygons();
        for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) { const x = cx + (i + (j & 1 ? .5 : 0)) * p, y = cy + j * p * .866; let ins = false; for (const q of ps) for (let a = 0, z = q.length - 1; a < q.length; z = a++) if ((q[a][1] > y) !== (q[z][1] > y) && x < (q[z][0] - q[a][0]) * (y - q[a][1]) / (q[z][1] - q[a][1]) + q[a][0]) ins = !ins; if (ins) hs.push(CS.circle(r, 20).translate([x, y])); } }
      if (hs.length) { let h = uni(hs); if (txt) { const t = txt.bounds(); h = h.subtract(poly([[t.min[0] - 1, t.min[1] - 1], [t.max[0] + 1, t.min[1] - 1], [t.max[0] + 1, t.max[1] + 1], [t.min[0] - 1, t.max[1] + 1]])); } sub.push(slab(h, -1, d.ledge + .01)); }
    }
    let r = sum(add).subtract(sum(sub));
    const dv = dividers(c, S, d);
    if (dv && !dv.isEmpty()) { // di bawah bibir alur, sekat tidak boleh masuk ke alur
      const zt = c.floor + (H - c.floor) * c.divH / 100, low = dv.intersect(inner), zl = Math.min(zt, d.ledge);
      if (!low.isEmpty()) r = r.add(slab(low, c.floor - .4, zl));
      if (zt > d.ledge) r = r.add(slab(dv, d.ledge - .05, zt));
    }
    if (txt) r = r.add(slab(txt, c.floor - .2, c.floor + .8));
    if (c.notch > 0) {
      const e = S.us.edges[(c.notch - 1) % S.us.edges.length], w = Math.min(c.notchW, d.E - 2 * c.wall - 4) / 2, h = Math.min(c.notchH, H - d.ledge - 3), k = Math.min(w * .7, h * .7, 6), z = H - h, T = H + 12, arc = [];
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; arc.push([w - k + k * Math.sin(a), z + k - k * Math.cos(a)]); }
      const pr = poly([...arc.map(([x, y]) => [-x, y]).reverse(), ...arc, [w, T], [-w, T]]), dep = c.wall + d.D + d.g + d.wb + 1.5;
      r = r.subtract(M.Manifold.extrude(pr, dep + d.D + 2).rotate([90, 0, 0]).translate([0, dep, 0]).rotate([0, 0, e.ang]).translate([e.mid[0] * d.E, e.mid[1] * d.E, 0]));
    }
    return r;
  });
}
export function lid(s, c) {
  return scoped(() => {
    const d = derive(c), S = sections(s, c, d), T = d.lidT, base = S.body.subtract(mit(S.slots, .1)), add = [slab(base, 0, T - .4), slab(mit(base, -.3), T - .4, T)], sub = matingBottom(c, S, d);
    if (!d.depth) { const o = mit(S.cav, -c.vClear); add.push(slab(o.subtract(mit(o, -1.4)), -4, .4)); }
        if (c.lidStack && c.vertical !== 'none') { const t = matingTop(c, S, d, T, S.pp); add.push(...t.add); sub.push(...t.sub.map(x => x)); }
    const area = mit(S.cav, -2);
    if (c.lidKnob && !c.lidStack && d.depth) { const [x, y, r] = pole(S.cav), k = Math.min(9, r * .45); add.push(M.Manifold.cylinder(6, k * .65, k * .65, 48).translate([x, y, T - .5]), M.Manifold.cylinder(2, k * .65, k, 48).translate([x, y, T + 4]), M.Manifold.cylinder(2.4, k, k, 48).translate([x, y, T + 6])); }
    else if (c.text) { const t = textCS(c.text, area); if (t) sub.push(slab(t, T - .7, T + 1)); }
    return sum(add).subtract(sum(sub));
  });
}
export function keyPart(c) {
  return scoped(() => { const d = derive(c); if (!d.on || c.horizontal !== 'key') return null;
    const p = profile(c, d, 'dovetail'), k = p.add(p.mirror([0, 1])), h = c.height - 1.4;
    return sum([slab(mit(k, -.2), 0, .5), slab(k, .5, h - .5), slab(mit(k, -.2), h - .5, h)]); });
}
export function baseplate(tiles, c) {
  if (c.vertical === 'none') return null;
  return scoped(() => {
    const d = derive(c), T = c.vertical === 'vmagnet' ? d.depth + 1 : 2.4, by = new Map(), add = [], sub = [], area = [];
    for (const t of tiles) {
      const k = unitShape(t.s).key; if (!by.has(k)) by.set(k, sections(t.s, c, d));
      const S = by.get(k), m = matingTop(c, S, d, T, S.pp), mv = o => o.rotate([0, 0, t.r]).translate([t.x * d.E, t.y * d.E, 0]);
      add.push(...m.add.map(mv)); sub.push(...m.sub.map(mv));
      area.push(mit(poly(world(t).pts.map(p => [p[0] * d.E, p[1] * d.E])), .1));
    }
    const r = sum([slab(mit(uni(area), -.1), 0, T), ...add]);
    return sub.length ? r.subtract(sum(sub)) : r;
  });
}
// Kupon uji: tiga celah dengan kelonggaran berbeda (1, 2, 3 titik) + satu kait
export function coupon(c) {
  return scoped(() => {
    const d = derive(c); if (!d.on || c.horizontal === 'hmagnet') return null;
    const type = c.horizontal === 'key' ? 'dovetail' : undefined, p = profile(c, d, type), h = 10, step = d.w + 2 * d.wb + 5, y = d.D + d.wb + 2.5;
    let block = poly([[-1.5 * step, 0], [1.5 * step, 0], [1.5 * step, y], [-1.5 * step, y]]);
    const dots = [], clr = [Math.max(.05, c.hClear - .1), c.hClear, c.hClear + .1];
    clr.forEach((g, i) => { const x = (i - 1) * step; block = block.subtract(mit(p, g).translate([x, 0])); for (let k = 0; k <= i; k++) dots.push(M.Manifold.cylinder(2, .7, .7, 16).translate([x + (k - i / 2) * 2.2, y - 1.2, h - .8])); });
    const bar = slab(block, 0, h).subtract(sum(dots)), w = d.w / 2 + 3;
    const male = (type ? p.add(p.mirror([0, 1])) : p.add(poly([[-w, -6], [w, -6], [w, -d.g / 2], [-w, -d.g / 2]]))).translate([0, -d.D - 5]);
    return sum([bar, slab(male, 0, h)]);
  });
}

const CREASE = Math.cos(28 * Math.PI / 180);
export function shade({ pos, idx }) { // normal halus + garis tepi untuk tampilan
  const nt = idx.length / 3, fn = new Float32Array(nt * 3), ar = new Float32Array(nt * 3), nv = pos.length / 3, head = new Int32Array(nv).fill(-1), next = new Int32Array(idx.length);
  for (let t = 0; t < nt; t++) {
    const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
    ar.set([x, y, z], t * 3); fn.set([x / l, y / l, z / l], t * 3);
    for (let k = 0; k < 3; k++) { const q = t * 3 + k, v = idx[q]; next[q] = head[v]; head[v] = q; }
  }
  const P = new Float32Array(idx.length * 3), N = new Float32Array(idx.length * 3), L = [], em = new Map();
  for (let q = 0; q < idx.length; q++) {
    const v = idx[q], t = (q / 3 | 0) * 3; let x = 0, y = 0, z = 0;
    for (let r = head[v]; r >= 0; r = next[r]) { const s = (r / 3 | 0) * 3; if (fn[s] * fn[t] + fn[s + 1] * fn[t + 1] + fn[s + 2] * fn[t + 2] > CREASE) { x += ar[s]; y += ar[s + 1]; z += ar[s + 2]; } }
    const l = Math.hypot(x, y, z) || 1; P.set([pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], q * 3); N.set([x / l, y / l, z / l], q * 3);
    const w = idx[q % 3 === 2 ? q - 2 : q + 1], a = Math.min(v, w), b = Math.max(v, w), k = a * nv + b, o = em.get(k);
    if (o === undefined) em.set(k, t); else if (fn[o] * fn[t] + fn[o + 1] * fn[t + 1] + fn[o + 2] * fn[t + 2] < CREASE) L.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
  }
  return { P, N, L: new Float32Array(L) };
}
export function toMesh(m) { // koordinat & indeks untuk tampilan / ekspor
  const g = m.getMesh(), n = g.numProp, v = g.vertProperties, k = v.length / n, pos = new Float32Array(k * 3);
  for (let i = 0; i < k; i++) { pos[i * 3] = v[i * n]; pos[i * 3 + 1] = v[i * n + 1]; pos[i * 3 + 2] = v[i * n + 2]; }
  const b = m.boundingBox();
  return { pos, idx: new Uint32Array(g.triVerts), vol: m.volume(), min: [...b.min], max: [...b.max] };
}
// Uji nyata: apakah dua benda bertabrakan / terkunci
const hit = (a, b, tf) => scoped(() => { const r = a.intersect(b.rotate([0, 0, tf[2]]).translate([tf[0], tf[1], tf[3] || 0])).volume(); return r; });
export function checkPair(a, b, ta, tb, e, c) { // ta,tb: tile; e: sisi dunia milik a
  const E = c.edge, ra = -ta.r * Math.PI / 180, dx = (tb.x - ta.x) * E, dy = (tb.y - ta.y) * E, rot = (x, y) => [x * Math.cos(ra) - y * Math.sin(ra), x * Math.sin(ra) + y * Math.cos(ra)];
  const p = rot(dx, dy), n = rot(...e.n), pull = 2 * c.hClear + .7, slide = pull;
  return { clash: hit(a, b, [...p, tb.r - ta.r]), pull: hit(a, b, [p[0] + n[0] * pull, p[1] + n[1] * pull, tb.r - ta.r]), side: hit(a, b, [p[0] - n[1] * slide, p[1] + n[0] * slide, tb.r - ta.r]), lift: hit(a, b, [...p, tb.r - ta.r, c.height * .5]) };
}
export function checkStack(a, c) {
  const s = 2 * c.vClear + .4;
  return { clash: hit(a, a, [0, 0, 0, c.height]), side: Math.min(hit(a, a, [s, 0, 0, c.height]), hit(a, a, [0, s, 0, c.height])), lift: hit(a, a, [0, 0, 0, c.height + .8]) };
}
export function outline(s, c) { let o; scoped(() => { const d = derive(c), S = sections(s, c, d); o = { full: S.full.toPolygons(), cav: S.cav.toPolygons(), cap: S.cav.area() * (c.height - c.floor), posts: S.pp.length }; return null; }); return o; }

export const unionArea = tiles => { let a; scoped(() => { a = uni(tiles.map(t => poly(world(t).pts))).area(); return null; }); return a; };
