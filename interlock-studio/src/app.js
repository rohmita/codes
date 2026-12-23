import { SHAPES, shapeKey, shapeName, unitShape, genders } from './shapes.js';
import { autoLayout, analyse, attach, fits } from './layout.js';
import { DEFAULTS } from './defaults.js';
import { createView } from './view.js';
import * as X from './export.js';

const $ = i => document.getElementById(i), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const nf = (x, d = 0) => (+x).toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- Data ----------
const PALS = { Permen: ['#ff6b2c', '#fff3e0', '#ffc933', '#ff8fb1', '#5fd3a8'], Pasar: ['#e63329', '#ffd23f', '#ffffff', '#3bceac', '#f58f29'], Pastel: ['#ffd1dc', '#c9f0dd', '#fff1b8', '#d5dcff', '#ffd9b8'], Pantai: ['#ffe8c7', '#49c5c1', '#ff9e7a', '#ffffff', '#f7c948'], Putih: ['#ffffff'], Grafit: ['#5a6072', '#8a90a3', '#c4c8d4'] };
const HOR = { dovetail: ['Ekor burung', 'M4 34H14L10 18H34L30 34H40'], puzzle: ['Puzzle', 'M4 34H18V27A9 9 0 1 1 26 27V34H40'], tslot: ['Rel T', 'M4 34H18V24H10V14H34V24H26V34H40'], arrow: ['Panah', 'M4 34H18V25H10L18 10H26L34 25H26V34H40'], key: ['Kunci lepas', 'M10 6H34L28 20L34 34H10L16 20Z'], hmagnet: ['Magnet', 'M10 8V22A12 12 0 0 0 34 22V8H26V22A4 4 0 0 1 18 22V8ZM10 14H18M26 14H34'], none: ['Tanpa', 'M4 20H40'] };
const HDESC = { dovetail: 'Kait trapesium klasik. Kuat dan paling mudah dicetak.', puzzle: 'Kepala bulat seperti keping puzzle. Tahan tarikan, tampak ramah.', tslot: 'Kepala siku dengan luas kunci terbesar. Cocok untuk beban berat.', arrow: 'Ujung miring memandu kait saat digeser masuk.', key: 'Semua sisi betina, disatukan kunci kupu-kupu yang dicetak terpisah dan dimasukkan dari atas.', hmagnet: 'Lubang magnet cakram di tiap sisi. Pasang kutub utara di kanan dan selatan di kiri (dilihat dari luar) supaya semua sisi saling menarik.', none: 'Sisi polos, modul hanya berjajar.' };
const VER = { tongue: ['Lidah & alur', 'M8 38V22H15V16H19V22H26V38M8 14V4H26V14H21V9H13V14Z'], snap: ['Klik', 'M8 38V24H15V20H12V17H15V14H19V24H26V38M30 30V10M26 14L30 9L34 14'], peg: ['Pasak', 'M6 38V26H38V38M12 26V18H18V26M26 26V18H32V26M6 12H38M12 12V6M18 12V6M26 12V6M32 12V6'], vmagnet: ['Magnet', 'M6 38V26H38V38M6 18V6H38V18ZM16 26V31H28V26M16 18V13H28V18'], none: ['Tanpa', 'M6 38V24H38V38M6 18V6H38V18Z'] };
const VDESC = { tongue: 'Bibir tipis di atas masuk ke alur di dasar modul berikutnya. Tidak bergeser, mudah diangkat.', snap: 'Lidah dengan tonjolan kecil yang mengeklik. Perlu tarikan untuk melepas.', peg: 'Pasak di tiap sudut masuk ke lubang di dasar.', vmagnet: 'Magnet cakram di tiap sudut, atas dan bawah. Samakan arah kutub di semua modul.', none: 'Bagian atas dan dasar rata.' };
const RANGE = { edge: [20, 160, 1], height: [10, 200, 1], wall: [1.2, 6, .1], floor: [.8, 6, .1], corner: [0, 6, .1], jointW: [3, 20, .5], jointD: [2, 10, .1], angle: [8, 35, 1], pairs: [1, 4, 1], hClear: [.05, .6, .05], tongueH: [1.2, 6, .1], vClear: [.05, .6, .05], pegD: [2, 10, .5], pegH: [1.5, 8, .5], magD: [3, 12, .5], magT: [1, 5, .5], divX: [1, 8, 1], divY: [1, 8, 1], divR: [2, 12, 1], divT: [.8, 4, .1], divH: [10, 100, 1], divCore: [0, 60, 1], patSize: [2, 16, .5], patWeb: [.8, 6, .1], floorHoleD: [2, 14, .5], notch: [0, 16, 1], notchW: [8, 120, 1], notchH: [5, 150, 1] };
const ENUM = { horizontal: Object.keys(HOR), vertical: Object.keys(VER), gender: ['uni', 'alt', 'custom'], divMode: ['none', 'grid', 'radial'], pattern: ['none', 'circle', 'hex', 'slot', 'diamond'] };
const PRE = [
  ['Sarang lebah', {}, { count: 7 }],
  ['Laci baut', { shape: { k: 'rect', a: 2, b: 1 }, edge: 50, height: 32, divMode: 'grid', divX: 3, notch: 1, notchW: 26, notchH: 12, corner: 3 }, { count: 6 }],
  ['Pot sukulen', { shape: { k: 'tri' }, edge: 90, height: 65, wall: 2.4, horizontal: 'puzzle', jointW: 9, floorHoles: true, floorHoleD: 5, vertical: 'none', corner: 5 }, { count: 6 }],
  ['Tempat pensil', { shape: { k: 'hex' }, edge: 60, height: 100, pattern: 'slot', patSize: 4, jointW: 6, vertical: 'peg', horizontal: 'tslot', corner: 2 }, { count: 4 }],
  ['Toples bertutup', { shape: { k: 'circ', f: 6 }, edge: 48, height: 60, lid: true, lidKnob: true, vertical: 'snap' }, { count: 3 }],
  ['Segi 8 + persegi', { shape: { k: 'octa' }, edge: 36, height: 40, horizontal: 'arrow', jointW: 6 }, { count: 9, mix: { k: 'sq' } }],
  ['Kotak bintang', { shape: { k: 'star' }, edge: 40, height: 35, lid: true, text: 'UNTUKMU', vertical: 'tongue', corner: 1.5 }, { count: 2 }],
  ['Menara magnet', { shape: { k: 'sq' }, edge: 60, height: 38, horizontal: 'hmagnet', vertical: 'vmagnet', magD: 6, magT: 2, corner: 5 }, { count: 4, stack: 2 }],
  ['Kunci kupu-kupu', { shape: { k: 'penta' }, edge: 52, height: 40, horizontal: 'key', jointW: 8 }, { count: 5 }],
  ['Balok huruf', { shape: { k: 'L' }, edge: 44, height: 36, horizontal: 'puzzle' }, { count: 6, mix: { k: 'T' } }],
];
const fresh = (c = {}, l = {}) => ({ c: { ...clone(DEFAULTS), ...clone(c) }, l: { mode: 'auto', count: 7, pattern: 'compact', stack: 1, mix: null, ...clone(l) }, tiles: [], pal: 'Permen' });
const pref = { bed: [220, 220, 250], dens: 1.24, price: 200000, flow: 9 };

const okShape = s => { if (!s || !Object.hasOwn(SHAPES, s.k)) return null; const n = (v, a, b, d) => Number.isFinite(+v) && v != null ? Math.min(b, Math.max(a, Math.round(+v))) : d, o = { k: s.k }; if (s.k === 'rect') { o.a = n(s.a, 1, 5, 2); o.b = n(s.b, 1, 5, 1); } if (s.k === 'ngon') o.n = n(s.n, 5, 16, 7); if (s.k === 'circ') o.f = +s.f === 4 ? 4 : 6; return o; };
function clean(raw) { // berkas / simpanan dari luar: hanya nilai yang dikenal dan masuk batas
  const s = fresh(), c = raw?.c || {}, l = raw?.l || {};
  for (const k in RANGE) if (Number.isFinite(+c[k]) && c[k] != null) s.c[k] = Math.min(RANGE[k][1], Math.max(RANGE[k][0], +c[k]));
  for (const k in ENUM) if (ENUM[k].includes(c[k])) s.c[k] = c[k];
  for (const k of ['floorHoles', 'elephant', 'lid', 'lidStack', 'lidKnob', 'base']) if (typeof c[k] === 'boolean') s.c[k] = c[k];
  s.c.text = String(c.text ?? '').slice(0, 24); s.c.shape = okShape(c.shape) || s.c.shape;
  if (c.custom && typeof c.custom === 'object') for (const [k, v] of Object.entries(c.custom)) if (/^\w{1,12}$/.test(k) && Array.isArray(v)) s.c.custom[k] = v.slice(0, 24).map(g => 'UMFX'.includes(g) && g ? g : 'U');
  s.l.mode = l.mode === 'manual' ? 'manual' : 'auto'; s.l.count = Math.min(24, Math.max(1, l.count | 0 || 7)); s.l.stack = Math.min(8, Math.max(1, l.stack | 0 || 1)); s.l.pattern = l.pattern === 'row' ? 'row' : 'compact'; s.l.mix = okShape(l.mix);
  if (Array.isArray(raw?.tiles)) s.tiles = raw.tiles.slice(0, 60).map(t => ({ s: okShape(t?.s), x: +t?.x, y: +t?.y, r: +t?.r, n: Math.min(8, Math.max(1, t?.n | 0 || 1)), c: Math.max(0, t?.c | 0), ...(/^#[0-9a-f]{6}$/i.test(t?.col) ? { col: t.col } : {}) })).filter(t => t.s && [t.x, t.y, t.r].every(Number.isFinite));
  if (!s.tiles.length) s.l.mode = 'auto'; if (Object.hasOwn(PALS, raw?.pal)) s.pal = raw.pal; return s;
}

// ---------- Keadaan ----------
let st = fresh(), built = null, checked = null, sel = null, tab = 'shape', brush = { k: 'hex' }, spin = 0, needFit = true, undo = [], redo = [], snap = '', seq = 0;
const view = { mode: 'asm', explode: .6, cut: false, cutAt: .5, axis: 'x', xray: false, dims: false };
const colorOf = t => t.col || PALS[st.pal][t.c % PALS[st.pal].length];
const LS = 'wadah-interlock';
const save = () => { try { localStorage.setItem(LS, JSON.stringify({ st, pref })); } catch { } };
self.claude?.hot?.snapshot?.(() => ({ st, pref }));

const worker = new Worker(URL.createObjectURL(new Blob([__WORKER__], { type: 'text/javascript' })));
worker.onerror = e => { $('load').hidden = false; $('load').textContent = 'Mesin 3D gagal dimuat di peramban ini. Coba Chrome, Edge, Firefox, atau Safari versi terbaru.'; console.error(e.message); };
let couponCb = null;
worker.onmessage = ({ data: m }) => {
  if (m.type === 'ready') return;
  if (m.type === 'coupon') return couponCb?.(m.mesh);
  if (m.id !== seq) return;
  if (m.type === 'built') { built = m; checked = null; $('busy').className = ''; $('load').hidden = true; draw(); refresh(); if (needFit) { needFit = false; V.fit(home()); } }
  if (m.type === 'checked') { checked = m.res; refresh(); }
  if (m.type === 'error') { $('busy').className = ''; toast('Kombinasi ukuran ini tidak bisa dibentuk. Urungkan atau besarkan panjang sisi.'); console.error(m.msg); }
};
const home = () => view.mode === 'bed' ? [.1, -1, 1.5] : [.62, -1, .82];

function layout() { if (st.l.mode === 'auto') { const old = st.tiles; st.tiles = autoLayout({ shape: st.c.shape, mix: st.l.mix, count: st.l.count, pattern: st.l.pattern, stack: st.l.stack }, st.c); if (old.length === st.tiles.length) st.tiles.forEach((t, i) => { if (old[i].col) t.col = old[i].col; }); } if (sel != null && sel >= st.tiles.length) sel = null; }
let ht;
function commit({ geom = true, fit = false, quiet = false } = {}) {
  if (geom) layout(); if (fit) needFit = true;
  clearTimeout(ht); ht = setTimeout(() => { const n = JSON.stringify(st); if (n !== snap) { if (snap && !quiet) { undo.push(snap); if (undo.length > 80) undo.shift(); redo = []; } snap = n; save(); btns(); } }, quiet ? 0 : 350);
  if (geom) { seq++; $('busy').className = 'on'; const { shape, ...c } = st.c; if (c.gender !== 'custom') delete c.custom; worker.postMessage({ type: 'build', id: seq, c, tiles: st.tiles }); } else draw();
  sync();
}
const flush = () => { const n = JSON.stringify(st); if (n !== snap) { undo.push(snap); snap = n; redo = []; } };
function step(from, to) { flush(); if (!from.length) return; to.push(snap); snap = from.pop(); st = JSON.parse(snap); sel = null; needFit = true; clearTimeout(ht); layout2(); save(); btns(); }
function layout2() { seq++; $('busy').className = 'on'; const { shape, ...c } = st.c; if (c.gender !== 'custom') delete c.custom; worker.postMessage({ type: 'build', id: seq, c, tiles: st.tiles }); sync(); }
const btns = () => { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; };

// ---------- Panggung ----------
const V = createView($('cv'), {
  pick(i) { if (view.mode === 'bed') return; sel = i === sel ? null : i ?? null; draw(); },
  mark(o) { const t = candidate(o); if (!t) return toast('Bentuk ini tidak muat di sisi tersebut. Tekan R atau tombol Putar untuk mencoba arah lain.'); st.l.mode = 'manual'; st.tiles.push({ ...t, c: st.tiles.length }); sel = null; commit(); },
  hover(o) { if (!o) return V.unghost(); const t = candidate(o); lastHover = o; if (!t) return V.unghost(); const p = built?.parts[shapeKey(t.s)], E = st.c.edge; if (p) V.setGhost(p.body, { x: t.x * E, y: t.y * E, z: zoff(), r: t.r }, '#ffffff'); },
  animEnd() { pressed(); },
});
let lastHover = null;
function candidate(o) { const n = unitShape(brush).edges.length; for (let k = 0; k < n; k++) { const t = attach(brush, (k + spin) % n, o.e); if (fits(t, st.tiles, st.c) != null) return t; } return null; }
const zoff = () => st.c.base && built?.base ? -built.base.min[2] + (st.c.vertical === 'vmagnet' ? built.d.depth + 1 : 2.4) : 0;
function scene3() { // daftar benda untuk tampilan rakitan
  const out = [], E = st.c.edge, H = st.c.height, z0 = zoff(), c = st.c; let ord = 0;
  if (c.base && built.base) out.push({ mesh: built.base, name: 'pelat_dasar', color: '#e9ecff', x: 0, y: 0, z: 0, r: 0, lvl: -.6, ord: ord++ });
  const top = Math.max(...st.tiles.map(t => t.n));
  for (let l = 0; l < top; l++) st.tiles.forEach((t, i) => { const p = built.parts[shapeKey(t.s)]; if (p && l < t.n) out.push({ mesh: p.body, name: shapeName(t.s), color: colorOf(t), x: t.x * E, y: t.y * E, z: z0 + l * H, r: t.r, lvl: l, ord: ord++, tile: i }); });
  if (built.key) { const an = analyse(st.tiles, c); for (const p of an.pairs) { const e = an.W[p.a].edges[p.ea], L = Math.min(st.tiles[p.a].n, st.tiles[p.b].n), u = [-e.n[1], e.n[0]]; for (let l = 0; l < L; l++) for (const x of built.d.pos) for (const s of [1, -1]) out.push({ mesh: built.key, name: 'kunci', color: '#0e1238', x: e.mid[0] * E + u[0] * x * s, y: e.mid[1] * E + u[1] * x * s, z: z0 + l * H + 1.3, r: e.ang + 180, lvl: l + 1.1, ord: ord + .1 }); } ord++; }
  if (c.lid) st.tiles.forEach((t, i) => { const p = built.parts[shapeKey(t.s)]; if (p?.lid) out.push({ mesh: p.lid, name: 'tutup', color: PALS[st.pal][(PALS[st.pal].indexOf(colorOf(t)) + 1) % PALS[st.pal].length], x: t.x * E, y: t.y * E, z: z0 + t.n * H, r: t.r, lvl: t.n, ord: ord++, tile: i }); });
  return out;
}
let PL = null;
function parts() { // daftar cetak + jumlah
  if (!built) return []; const by = new Map(); st.tiles.forEach(t => { const k = shapeKey(t.s), o = by.get(k) || { s: t.s, n: 0, lids: 0, c: colorOf(t) }; o.n += t.n; o.lids++; by.set(k, o); });
  const out = [], file = s => s.toLowerCase().replace(/×/g, 'x').replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  for (const [k, o] of by) { const p = built.parts[k]; if (!p) continue; out.push({ name: 'Wadah ' + shapeName(o.s).toLowerCase(), file: 'wadah-' + file(shapeName(o.s)), qty: o.n, color: o.c, mesh: X.orient(p.body), shade: p.body, how: '' }); if (p.lid) { const how = st.c.vertical === 'none' ? 'flip' : ''; out.push({ name: 'Tutup ' + shapeName(o.s).toLowerCase(), file: 'tutup-' + file(shapeName(o.s)), qty: o.lids, color: '#ffc933', mesh: X.orient(p.lid, how), how }); } }
  if (built.key) { const n = scene3().filter(i => i.name === 'kunci').length; if (n) out.push({ name: 'Kunci kupu-kupu', file: 'kunci-kupu-kupu', qty: n, color: '#fff3e0', mesh: X.orient(built.key, 'lay'), how: 'lay' }); }
  if (built.base) out.push({ name: 'Pelat dasar', file: 'pelat-dasar', qty: 1, color: '#e9ecff', mesh: X.orient(built.base), how: '' });
  return out;
}
function draw() {
  if (!built) return; const v = { ...view, H: st.c.height, explode: view.mode === 'ex' ? view.explode : 0, bed: pref.bed };
  if (view.mode === 'bed') {
    PL = parts(); const pk = X.packBeds(PL, pref.bed), list = [];
    PL.forEach((p, i) => { const m = reshade(p); pk.items[i].forEach(([b, x, y]) => list.push({ mesh: m, color: p.color, x: b * (pref.bed[0] + 25) + x, y, z: 0, r: 0, lvl: 0, ord: 0 })); });
    V.show(list, { ...v, beds: pk.beds, cut: false }); V.markers([]); sel = null;
  } else {
    V.show(scene3(), v); V.select(sel);
    if (tab === 'arr' && view.mode === 'asm') { const E = st.c.edge, r = Math.max(4, Math.min(8, E * .13)); V.markers(analyse(st.tiles, st.c).open.filter(o => o.g !== 'X' || genders(brush, st.c).includes('X')).map(o => ({ ...o, x: (o.e.mid[0] + o.e.n[0] * .24) * E, y: (o.e.mid[1] + o.e.n[1] * .24) * E, z: r + 1 })), r); } else V.markers([]);
  }
  pressed(); selbar(); info();
}
const rs = new Map(); // normal & garis tepi hasil putar posisi cetak (dihitung sekali per mesh)
function reshade(p) {
  const src = p.how === 'lay' ? built.key : p.how === '' && p.shade ? p.shade : null, base = src || Object.values(built.parts).find(q => q.lid && q.lid.idx === p.mesh.idx)?.lid || built.base; const hit = rs.get(base); if (hit && hit.how === p.how) return hit.m;
  const o = p.mesh.o, f = p.how === 'flip' ? (x, y, z) => [x, -y, -z] : p.how === 'lay' ? (x, y, z) => [x, z, -y] : (x, y, z) => [x, y, z], mv = (a, t) => { const r = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { const q = f(a[i], a[i + 1], a[i + 2]); for (let k = 0; k < 3; k++) r[i + k] = q[k] - (t ? o[k] : 0); } return r; };
  const m = { P: mv(base.P, 1), N: mv(base.N, 0), L: mv(base.L, 1), pos: p.mesh.pos }; if (rs.size > 12) rs.clear(); rs.set(base, { how: p.how, m }); return m;
}
function info() {
  const p = built.parts[shapeKey(st.c.shape)] || Object.values(built.parts)[0], s = p.body.max.map((v, i) => v - p.body.min[i]);
  $('info').firstChild.textContent = view.mode === 'bed' ? `${PL.reduce((a, q) => a + q.qty, 0)} keping di ${X.packBeds(PL, pref.bed).beds} meja cetak` : `${shapeName(p.s)} ${s.map(v => nf(v, 1)).join(' × ')} mm`;
  $('info').lastChild.textContent = view.mode === 'bed' ? `Meja ${pref.bed[0]} × ${pref.bed[1]} mm` : `Isi ±${nf(p.out.cap / 1000)} ml, ±${nf(gram(p.body.vol), 0)} g per wadah`;
}
const gram = v => v / 1000 * pref.dens;

// ---------- Komponen panel ----------
const binds = [], shown = [];
function slider(par, key, label, unit = 'mm', { get, set, range, geom = true, id = key, fit = false } = {}) {
  const [a, b, s] = range || RANGE[key], r = el(`<div class="r"><label for="${id}">${label}</label><div class="num"><input id="${id}-n" type="number" min="${a}" max="${b}" step="${s}" aria-label="${label}"><span>${unit}</span></div><input type="range" id="${id}" min="${a}" max="${b}" step="${s}"></div>`), [n, x] = r.querySelectorAll('input');
  get ||= () => st.c[key]; set ||= v => { st.c[key] = v; };
  const go = (v, done) => { v = Math.min(b, Math.max(a, +v)); if (!Number.isFinite(v)) return sync(); set(+v.toFixed(2)); if (geom) commit({ fit: fit && done }); else { save(); draw(); sync(); refresh(); } };
  x.oninput = () => go(x.value); x.onchange = () => { if (fit) V.fit(); }; n.onchange = () => go(n.value, true);
  binds.push(() => { const v = get(); if (document.activeElement !== n) n.value = v; x.value = v; }); par.append(r); return r;
}
function toggle(par, key, label, o = {}) { const r = el(`<label class="sw"><input type="checkbox" id="${key}">${label}</label>`), i = r.firstChild; i.onchange = () => { st.c[key] = i.checked; commit(o); }; binds.push(() => { i.checked = st.c[key]; }); par.append(r); return r; }
function seg(par, opts, get, set, label) { const r = el(`<div class="seg" role="group" aria-label="${label}">${opts.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('')}</div>`); r.onclick = e => { const k = e.target.dataset.k; if (k) set(k); }; binds.push(() => { for (const b of r.children) b.setAttribute('aria-pressed', b.dataset.k === String(get())); }); par.append(r); return r; }
function tiles(par, list, get, set, wide) { const r = el(`<div class="g${wide ? ' w' : ''}">${list.map(([k, n, s]) => `<button class="t" data-k="${k}">${s}${n}</button>`).join('')}</div>`); r.onclick = e => { const b = e.target.closest('button'); if (b) set(b.dataset.k); }; binds.push(() => { for (const b of r.children) b.setAttribute('aria-pressed', b.dataset.k === get()); }); par.append(r); return r; }
const when = (n, f) => { shown.push([n, f]); return n; };
const h2 = (p, t) => p.append(el(`<h2>${t}</h2>`)), hint = (p, t) => { const n = el('<p class="h"></p>'); if (typeof t === 'function') binds.push(() => n.textContent = t()); else n.textContent = t; p.append(n); return n; };
const group = (p, f) => { const d = el('<div></div>'); p.append(d); return when(d, f); };
function shapeIcon(s) {
  const u = unitShape(s), xs = u.pts.map(p => p[0]), ys = u.pts.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), k = Math.min(42 / w, 36 / h), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return u.round ? '<svg viewBox="0 0 44 38"><circle cx="22" cy="19" r="17"/></svg>' : `<svg viewBox="0 0 44 38"><polygon points="${u.pts.map(p => `${(22 + (p[0] - cx) * k).toFixed(1)},${(19 - (p[1] - cy) * k).toFixed(1)}`).join(' ')}"/></svg>`;
}
const li = d => `<svg class="l" viewBox="0 0 44 42"><path d="${d}"/></svg>`;
const SL = Object.entries(SHAPES).map(([k, s]) => [k, s.name, shapeIcon({ k })]);
const pane = {}; const TABS = [['shape', 'Bentuk'], ['lock', 'Kunci'], ['more', 'Detail'], ['arr', 'Susun'], ['out', 'Unduh']];
for (const [k, n] of TABS) { const b = el(`<button role="tab" id="tab-${k}" aria-controls="p-${k}">${n}</button>`); b.onclick = () => { tab = k; sel = null; sync(); draw(); $('panes').scrollTop = 0; }; $('tabs').append(b); $('panes').append(pane[k] = el(`<section class="pane" role="tabpanel" id="p-${k}" aria-labelledby="tab-${k}"></section>`)); }
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = TABS.findIndex(t => t[0] === tab); const b = $('tab-' + TABS[(i + d + 5) % 5][0]); b.click(); b.focus(); };
const extras = (p, get, set, id) => { // parameter tambahan untuk bentuk tertentu
  const a = group(p, () => get().k === 'rect'); slider(a, '', 'Panjang', 'modul', { id: id + 'a', range: [1, 5, 1], get: () => get().a || 2, set: v => set({ ...get(), a: v }) }); slider(a, '', 'Lebar', 'modul', { id: id + 'b', range: [1, 5, 1], get: () => get().b || 1, set: v => set({ ...get(), b: v }) });
  const n = group(p, () => get().k === 'ngon'); slider(n, '', 'Jumlah sisi', '', { id: id + 'n', range: [5, 16, 1], get: () => get().n || 7, set: v => set({ ...get(), n: v }) });
  const f = group(p, () => get().k === 'circ'); hint(f, 'Lingkaran diberi bidang datar tempat kait menempel.'); seg(f, [[4, '4 arah'], [6, '6 arah']], () => get().f || 6, v => { set({ ...get(), f: +v }); commit({ fit: true }); }, 'Arah sambungan lingkaran');
};

{ // Bentuk
  const p = pane.shape; h2(p, 'Mulai dari contoh'); const pr = el(`<div class="presets">${PRE.map((q, i) => `<button data-i="${i}">${q[0]}</button>`).join('')}</div>`); pr.onclick = e => { const q = PRE[e.target.dataset.i]; if (!q) return; flush(); const pal = st.pal; st = fresh(q[1], q[2]); st.pal = pal; brush = { ...st.c.shape }; sel = null; commit({ fit: true }); }; p.append(pr);
  h2(p, 'Bentuk alas'); tiles(p, SL, () => st.c.shape.k, k => { st.c.shape = okShape({ k }); brush = { ...st.c.shape }; st.l.mode = 'auto'; st.l.mix = null; commit({ fit: true }); });
  extras(p, () => st.c.shape, s => { st.c.shape = s; brush = { ...s }; st.l.mode = 'auto'; }, 'sh-');
  h2(p, 'Ukuran'); slider(p, 'edge', 'Panjang sisi modul', 'mm', { fit: true }); slider(p, 'height', 'Tinggi', 'mm', { fit: true }); slider(p, 'wall', 'Tebal dinding'); slider(p, 'floor', 'Tebal dasar'); slider(p, 'corner', 'Lengkung sudut');
  h2(p, 'Warna'); seg(p, Object.keys(PALS).map(k => [k, k]), () => st.pal, k => { st.pal = k; for (const t of st.tiles) delete t.col; commit({ geom: false }); }, 'Palet warna');
}
{ // Kunci
  const p = pane.lock; h2(p, 'Kait horizontal'); tiles(p, Object.entries(HOR).map(([k, v]) => [k, v[0], li(v[1])]), () => st.c.horizontal, k => { st.c.horizontal = k; commit(); }); hint(p, () => HDESC[st.c.horizontal]).style.marginTop = '10px';
  const j = group(p, () => !['none', 'hmagnet'].includes(st.c.horizontal)); slider(j, 'jointW', 'Lebar kait'); slider(j, 'jointD', 'Kedalaman kait'); const an = group(j, () => ['dovetail', 'key'].includes(st.c.horizontal)); slider(an, 'angle', 'Sudut ekor burung', '°');
  const q = group(p, () => st.c.horizontal !== 'none'); slider(q, 'pairs', 'Pasang kait per sisi', ''); 
  const m = group(p, () => st.c.horizontal === 'hmagnet' || st.c.vertical === 'vmagnet'); slider(m, 'magD', 'Diameter magnet'); slider(m, 'magT', 'Tebal magnet');
  const g = group(p, () => st.c.horizontal !== 'none'); h2(g, 'Peran tiap sisi');
  const gg = group(g, () => !['key', 'hmagnet'].includes(st.c.horizontal)); seg(gg, [['uni', 'Universal'], ['alt', 'Berseberangan'], ['custom', 'Atur sendiri']], () => st.c.gender, k => { if (k === 'custom' && !st.c.custom[shapeKey(st.c.shape)]) st.c.custom[shapeKey(st.c.shape)] = genders(st.c.shape, st.c); st.c.gender = k; commit({ fit: true }); }, 'Peran sisi');
  hint(gg, () => ({ uni: 'Tiap sisi punya kait dan celah sekaligus, jadi sisi mana pun cocok dengan sisi mana pun.', alt: 'Kait di satu arah, celah di arah seberangnya. Modul harus disusun searah.', custom: 'Ketuk sisi pada gambar untuk mengganti perannya.' })[st.c.gender]).style.marginTop = '8px';
  g.append(el('<svg id="emap" role="group" aria-label="Peta sisi"></svg>')); hint(g, 'J jantan, B betina, JB keduanya, – polos. Ketuk sisi untuk mengganti.').style.marginTop = '6px';
  h2(p, 'Kait vertikal'); tiles(p, Object.entries(VER).map(([k, v]) => [k, v[0], li(v[1])]), () => st.c.vertical, k => { st.c.vertical = k; commit(); }); hint(p, () => VDESC[st.c.vertical]).style.marginTop = '10px';
  const t = group(p, () => ['tongue', 'snap'].includes(st.c.vertical)); slider(t, 'tongueH', 'Tinggi lidah'); const pg = group(p, () => st.c.vertical === 'peg'); slider(pg, 'pegD', 'Diameter pasak'); slider(pg, 'pegH', 'Tinggi pasak');
  h2(p, 'Kelonggaran'); seg(p, [['.1', 'Resin'], ['.15', 'FDM rapat'], ['.2', 'FDM umum'], ['.3', 'FDM longgar']], () => ['.1', '.15', '.2', '.3'].find(v => +v === st.c.hClear && +v === st.c.vClear), k => { st.c.hClear = st.c.vClear = +k; commit(); }, 'Kelonggaran siap pakai'); slider(p, 'hClear', 'Celah horizontal'); slider(p, 'vClear', 'Celah vertikal');
  h2(p, 'Hasil uji sambungan'); p.append(el('<ul class="ck" id="ck"></ul>'));
}
{ // Detail
  const p = pane.more; h2(p, 'Sekat dalam'); seg(p, [['none', 'Tanpa'], ['grid', 'Kotak'], ['radial', 'Jari-jari']], () => st.c.divMode, k => { st.c.divMode = k; commit(); }, 'Sekat');
  const g = group(p, () => st.c.divMode === 'grid'); slider(g, 'divX', 'Kolom', ''); slider(g, 'divY', 'Baris', ''); const r = group(p, () => st.c.divMode === 'radial'); slider(r, 'divR', 'Jumlah ruang', ''); slider(r, 'divCore', 'Diameter ruang tengah'); const a = group(p, () => st.c.divMode !== 'none'); slider(a, 'divH', 'Tinggi sekat', '%'); slider(a, 'divT', 'Tebal sekat');
  h2(p, 'Tutup dan pelat'); toggle(p, 'lid', 'Tutup'); const l = group(p, () => st.c.lid); const kn = group(l, () => !st.c.lidStack && st.c.vertical !== 'none'); toggle(kn, 'lidKnob', 'Gagang di tutup'); const sk = group(l, () => st.c.vertical !== 'none'); toggle(sk, 'lidStack', 'Tutup bisa ditumpuk'); const b = group(p, () => st.c.vertical !== 'none'); toggle(b, 'base', 'Pelat dasar sesuai susunan');
  h2(p, 'Teks'); const i = el('<input class="tx" id="text" maxlength="24" placeholder="Contoh: BAUT M3" aria-label="Teks pada wadah">'); i.oninput = () => { st.c.text = i.value; commit(); }; binds.push(() => { if (document.activeElement !== i) i.value = st.c.text; }); p.append(i); hint(p, () => st.c.lid ? (st.c.lidKnob && !st.c.lidStack && st.c.vertical !== 'none' ? 'Matikan gagang supaya teks bisa diukir di tutup.' : 'Teks diukir di atas tutup.') : 'Teks timbul di dasar bagian dalam.').style.marginTop = '8px';
  h2(p, 'Lubang dinding'); seg(p, [['none', 'Tanpa'], ['circle', 'Bulat'], ['hex', 'Heksagon'], ['slot', 'Celah'], ['diamond', 'Wajik']], () => st.c.pattern, k => { st.c.pattern = k; commit(); }, 'Pola lubang dinding'); const w = group(p, () => st.c.pattern !== 'none'); slider(w, 'patSize', 'Ukuran lubang'); slider(w, 'patWeb', 'Jarak antarlubang'); hint(w, 'Lubang otomatis menghindari area kait. Besarkan panjang sisi kalau lubangnya sedikit.');
  h2(p, 'Lubang dasar'); toggle(p, 'floorHoles', 'Lubang pembuangan air'); slider(group(p, () => st.c.floorHoles), 'floorHoleD', 'Diameter lubang');
  h2(p, 'Bukaan depan'); slider(p, 'notch', 'Sisi yang dibuka (0 = tidak ada)', '', { range: [0, 16, 1], set: v => { st.c.notch = Math.min(v, unitShape(st.c.shape).edges.length); } }); const n = group(p, () => st.c.notch > 0); slider(n, 'notchW', 'Lebar bukaan'); slider(n, 'notchH', 'Dalam bukaan');
  h2(p, 'Lapisan pertama'); toggle(p, 'elephant', 'Kompensasi kaki gajah 0,2 mm'); hint(p, 'Lapisan paling bawah dibuat sedikit lebih kecil supaya kait tidak macet karena plastik melebar.');
}
{ // Susun
  const p = pane.arr; h2(p, 'Susunan otomatis'); slider(p, '', 'Jumlah modul', '', { id: 'count', range: [1, 24, 1], get: () => st.l.mode === 'auto' ? st.l.count : st.tiles.length, set: v => { st.l.count = v; st.l.mode = 'auto'; }, fit: true }); slider(p, '', 'Tumpukan', 'tingkat', { id: 'stack', range: [1, 8, 1], get: () => st.l.stack, set: v => { st.l.stack = v; if (st.l.mode === 'manual') for (const t of st.tiles) t.n = v; }, fit: true });
  seg(p, [['compact', 'Mengelompok'], ['row', 'Berbaris']], () => st.l.mode === 'auto' && st.l.pattern, k => { st.l.pattern = k; st.l.mode = 'auto'; commit({ fit: true }); }, 'Pola susunan');
  const lb = el('<label for="mix" style="display:block;margin:12px 0 4px">Campur dengan bentuk lain</label>'), s = el(`<select id="mix"><option value="">Tidak dicampur</option>${Object.entries(SHAPES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}</select>`); s.onchange = () => { st.l.mix = s.value ? okShape({ k: s.value }) : null; st.l.mode = 'auto'; commit({ fit: true }); }; binds.push(() => { s.value = st.l.mix?.k || ''; }); p.append(lb, s);
  hint(p, () => st.l.mode === 'auto' && st.tiles.length < st.l.count ? `Hanya ${st.tiles.length} modul yang bisa terpasang dengan peran sisi sekarang. Pilih peran Universal di tab Kunci.` : '').style.marginTop = '8px';
  h2(p, 'Pasang sendiri'); hint(p, 'Pilih bentuk, lalu ketuk tanda + di panggung. Ketuk modul untuk menumpuk, mewarnai, atau menghapus.'); tiles(p, SL, () => brush.k, k => { brush = okShape({ k }); spin = 0; sync(); draw(); });
  extras(p, () => brush, v => { brush = v; }, 'br-');
  const r = el('<div class="row"><button id="spin">Putar bentuk (R)</button><button id="clear">Sisakan satu modul</button></div>'); p.append(r); r.firstChild.onclick = rot; r.lastChild.onclick = () => { st.l.mode = 'manual'; st.tiles = [{ s: { ...brush }, x: 0, y: 0, r: 0, n: 1, c: 0 }]; sel = null; commit({ fit: true }); };
}
function rot() { spin++; if (lastHover) { V.unghost(); const t = candidate(lastHover), q = t && built?.parts[shapeKey(t.s)]; if (q) V.setGhost(q.body, { x: t.x * st.c.edge, y: t.y * st.c.edge, z: zoff(), r: t.r }, '#ffffff'); } toast(`Arah pasang ${spin % unitShape(brush).edges.length + 1} dari ${unitShape(brush).edges.length}`); }
{ // Unduh
  const p = pane.out; p.append(el('<div class="big" id="big" style="margin-top:16px"></div>')); hint(p, 'Berat dan waktu adalah perkiraan. Slicer memberi angka pastinya.');
  p.append(el('<div class="row"><button class="pri" id="x-3mf">Unduh 3MF siap slicer</button><button class="pri" id="x-zip">Semua STL (ZIP)</button></div>'));
  h2(p, 'Bagian'); p.append(el('<div id="plist"></div>'));
  h2(p, 'Uji dulu, cetak kemudian'); hint(p, 'Kupon kecil berisi tiga celah: lebih rapat (1 titik), sesuai setelan (2 titik), lebih longgar (3 titik).'); p.append(el('<div class="row"><button id="x-cp">Unduh kupon uji</button></div>'));
  h2(p, 'Format lain'); p.append(el('<div class="row"><button id="x-obj">OBJ</button><button id="x-glb">GLB</button><button id="x-svg">SVG penampang</button><button id="x-png">Gambar PNG</button></div>'));
  h2(p, 'Printer dan filamen'); const s = el('<select id="bed" aria-label="Ukuran meja cetak"><option value="180,180,180">Meja 180 × 180 (A1 mini)</option><option value="220,220,250">Meja 220 × 220 (Ender 3)</option><option value="250,210,220">Meja 250 × 210 (Prusa MK4)</option><option value="256,256,256">Meja 256 × 256 (Bambu P1/X1/A1)</option><option value="300,300,300">Meja 300 × 300</option><option value="350,350,350">Meja 350 × 350</option></select>'); s.onchange = () => { pref.bed = s.value.split(',').map(Number); save(); draw(); refresh(); if (view.mode === 'bed') V.fit(home()); }; binds.push(() => { s.value = pref.bed.join(); }); p.append(s);
  const d = el('<select id="dens" aria-label="Bahan" style="margin-top:8px"><option value="1.24">PLA</option><option value="1.27">PETG</option><option value="1.04">ABS / ASA</option><option value="1.21">TPU</option><option value="1.15">Resin</option></select>'); d.onchange = () => { pref.dens = +d.value; save(); draw(); refresh(); }; binds.push(() => { d.value = pref.dens; }); p.append(d);
  slider(p, '', 'Harga filamen per kg', 'Rp', { id: 'price', range: [50000, 1000000, 5000], get: () => pref.price, set: v => pref.price = v, geom: false }); slider(p, '', 'Laju cetak', 'mm³/s', { id: 'flow', range: [2, 30, 1], get: () => pref.flow, set: v => pref.flow = v, geom: false });
  h2(p, 'Simpan desain'); hint(p, 'Desain terakhir tersimpan otomatis di peramban ini.'); p.append(el('<div class="row"><button id="x-json">Unduh berkas desain</button><button id="i-json">Buka berkas desain</button><button id="reset">Mulai baru</button></div>')); const f = el('<input type="file" id="jf" accept=".json,application/json" hidden>'); p.append(f);
  $('i-json').onclick = () => f.click(); f.onchange = async () => { try { const r = clean(JSON.parse(await f.files[0].text())); flush(); st = r; brush = { ...st.c.shape }; sel = null; commit({ fit: true }); toast('Desain dibuka'); } catch { toast('Berkas ini bukan desain dari aplikasi ini.'); } f.value = ''; };
  $('reset').onclick = () => { flush(); st = fresh(); brush = { ...st.c.shape }; sel = null; commit({ fit: true }); };
}

// ---------- Unduhan ----------
const hosted = !!self.claude?.use; let dl = null; if (hosted) self.claude.use('downloads').then(d => { dl = d; });
async function give(name, data, type = 'application/octet-stream') {
  if (hosted) {
    if (!dl) return toast('Unduhan belum tersedia di tampilan ini. Coba lagi sebentar atau buka halaman di claude.ai.');
    if (/\.(obj|glb)$/.test(name)) { data = X.zip({ [name]: data instanceof ArrayBuffer ? new Uint8Array(data) : data }); name += '.zip'; }
    try { await dl.save({ filename: name, data: new Blob([data]) }); toast(`${name} diunduh`); } catch (e) { toast(e?.code === 'declined' ? 'Unduhan dibatalkan' : e?.code === 'rate_limited' ? 'Tunggu sebentar, lalu unduh lagi.' : 'Berkas tidak bisa disimpan di tampilan ini.'); } return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast(`${name} diunduh`);
}
const base = () => 'interlock-' + shapeKey(st.c.shape);
const design = () => JSON.stringify({ app: 'wadah-interlock', v: 1, ...st }, null, 1);
const need = f => () => built && built.id === seq ? f() : toast('Tunggu, model masih dihitung.');
$('x-3mf').onclick = need(() => { const P = parts(), k = X.packBeds(P, pref.bed); give(base() + '.3mf', X.threeMF(P.map((p, i) => ({ name: p.name, mesh: p.mesh, color: p.color, items: k.items[i].map(([b, x, y]) => [b * (pref.bed[0] + 25) + x, y]) })))); });
$('x-zip').onclick = need(() => { const P = parts(), f = {}; for (const p of P) f[`${p.qty}x_${p.file}.stl`] = X.stl(p.mesh); f['desain.json'] = design(); f['BACA-SAYA.txt'] = 'Wadah interlock\r\n\r\nJumlah cetak:\r\n' + P.map(p => `- ${p.qty}x ${p.name} (${p.mesh.size.map(v => v.toFixed(1)).join(' x ')} mm)`).join('\r\n') + `\r\n\r\nCelah horizontal ${st.c.hClear} mm, vertikal ${st.c.vClear} mm.\r\nCetak tanpa support. Pasang dengan menggeser dari atas ke bawah.\r\n`; give(base() + '.zip', X.zip(f)); });
$('x-obj').onclick = need(() => give(base() + '.obj', X.obj(parts().map(p => ({ name: p.file, mesh: p.mesh }))))); $('x-glb').onclick = need(async () => give(base() + '.glb', await V.glb(scene3())));
$('x-svg').onclick = need(() => give(base() + '.svg', X.svg((built.parts[shapeKey(st.c.shape)] || Object.values(built.parts)[0]).out), 'image/svg+xml')); $('x-png').onclick = async () => give(base() + '.png', await V.png(), 'image/png'); $('x-json').onclick = () => give(base() + '.json', design(), 'application/json');
$('x-cp').onclick = () => { couponCb = m => { couponCb = null; m ? give('kupon-uji.stl', X.stl(m)) : toast('Kait yang dipilih tidak memerlukan kupon uji.'); }; const { shape, ...c } = st.c; worker.postMessage({ type: 'coupon', c }); };

// ---------- Bilah panggung ----------
const bar = el('<div style="display:contents"></div>'); $('bar').append(bar);
const BTN = [['asm', 'Rakitan'], ['ex', 'Urai'], ['bed', 'Meja cetak'], null, ['play', 'Peragakan'], ['cut', 'Potong'], ['xray', 'Tembus'], ['dims', 'Ukuran'], null, ['iso', 'Sudut'], ['top', 'Atas'], ['front', 'Depan'], ['fit', 'Pas layar']];
bar.innerHTML = BTN.map(b => b ? `<button data-k="${b[0]}">${b[1]}</button>` : '<hr>').join('');
const act = k => {
  if (['asm', 'ex', 'bed'].includes(k)) { view.mode = k; sel = null; draw(); if (!built) return; setTimeout(() => V.fit(home()), 0); }
  else if (k === 'play') { if (view.mode === 'bed') { view.mode = 'asm'; draw(); V.fit(home()); } if (!V.play()) toast('Animasi dimatikan oleh setelan gerak perangkat Anda. Pakai Urai.'); }
  else if (['cut', 'xray', 'dims'].includes(k)) { view[k] = !view[k]; if (k === 'cut' && view.cut && view.mode === 'bed') { view.mode = 'asm'; } draw(); }
  else V.fit({ iso: [.62, -1, .82], top: [0, -.001, 1], front: [0, -1, .12] }[k]);
};
bar.onclick = e => { if (e.target.dataset.k) act(e.target.dataset.k); };
function pressed() {
  for (const b of bar.children) if (b.dataset?.k) { const k = b.dataset.k; if (['asm', 'ex', 'bed'].includes(k)) b.setAttribute('aria-pressed', view.mode === k); else if (['cut', 'xray', 'dims'].includes(k)) b.setAttribute('aria-pressed', view[k]); }
  const s = $('sub'), want = view.cut && view.mode !== 'bed' ? 'cut' : view.mode === 'ex' ? 'ex' : ''; s.classList.toggle('on', !!want && sel == null);
  if (s.dataset.w !== want) { s.dataset.w = want; s.innerHTML = want === 'cut' ? '<span>Potong</span><input type="range" id="cutr" min="0" max="1" step=".005" aria-label="Posisi potongan"><button data-a="x">X</button><button data-a="y">Y</button><button data-a="z">Z</button>' : want === 'ex' ? '<span>Jarak urai</span><input type="range" id="exr" min="0" max="1.6" step=".01" aria-label="Jarak urai">' : '';
    const r = s.querySelector('input'); if (want === 'cut') { r.value = view.cutAt; r.oninput = () => { view.cutAt = +r.value; V.setCut({ cutAt: view.cutAt }); }; s.onclick = e => { const a = e.target.dataset.a; if (a) { view.axis = a; V.setCut({ axis: a }); pressed(); } }; } if (want === 'ex') { r.value = view.explode; r.oninput = () => { view.explode = +r.value; V.explode(view.explode); }; } }
  for (const b of s.querySelectorAll('[data-a]')) b.setAttribute('aria-pressed', b.dataset.a === view.axis);
}
function selbar() {
  const b = $('sel'), t = st.tiles[sel]; b.classList.toggle('on', !!t); if (!t) return;
  b.innerHTML = `<span>${shapeName(t.s)}, ${t.n} tingkat</span><button data-a="-" aria-label="Kurangi tumpukan" ${t.n < 2 ? 'disabled' : ''}>−</button><button data-a="+" aria-label="Tambah tumpukan" ${t.n > 7 ? 'disabled' : ''}>+ Tumpuk</button>${PALS[st.pal].map(c => `<button class="c" data-c="${c}" style="background:${c}" aria-label="Warna ${c}" aria-pressed="${colorOf(t) === c}"></button>`).join('')}<input type="color" id="pick" aria-label="Warna lain" value="${colorOf(t)}" style="width:36px;height:34px;padding:0;border:0;background:none"><button data-a="x" ${st.tiles.length < 2 ? 'disabled' : ''}>Hapus</button>`;
  b.onclick = e => { const q = e.target.dataset; if (q.c) { t.col = q.c; commit({ geom: false }); } if (q.a === '+' || q.a === '-') { t.n += q.a === '+' ? 1 : -1; st.l.mode = 'manual'; commit(); } if (q.a === 'x') del(); }; $('pick').onchange = e => { t.col = e.target.value; commit({ geom: false }); };
}
function del() { if (sel == null || st.tiles.length < 2) return; st.tiles.splice(sel, 1); st.l.mode = 'manual'; sel = null; commit(); }

// ---------- Penyegaran ----------
function emap() {
  const s = st.c.shape, u = unitShape(s), g = genders(s, st.c), W = 340, H = 230, xs = u.pts.map(p => p[0]), ys = u.pts.map(p => p[1]), k = Math.min(230 / (Math.max(...xs) - Math.min(...xs)), 150 / (Math.max(...ys) - Math.min(...ys))), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, f = p => [W / 2 + (p[0] - cx) * k, H / 2 - (p[1] - cy) * k], keyed = ['key', 'hmagnet'].includes(st.c.horizontal);
  const m = $('emap'); m.setAttribute('viewBox', `0 0 ${W} ${H}`); const N = { U: keyed ? '●' : 'JB', M: keyed ? '●' : 'J', F: keyed ? '●' : 'B', X: '–' }, col = { U: 'var(--pri)', M: '#ff6b2c', F: '#ffc933', X: 'var(--ln)' }, tx = { U: 'var(--on)', M: '#1c0a00', F: '#1c0a00', X: 'var(--ink)' };
  m.innerHTML = `<polygon points="${u.pts.map(p => f(p).map(v => v.toFixed(1)).join()).join(' ')}" fill="var(--pn)" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>` + u.edges.map((e, i) => { const [x, y] = f([e.mid[0] + e.n[0] * 17 / k, e.mid[1] + e.n[1] * 17 / k]); return `<g class="e" data-i="${i}" tabindex="0" role="button" aria-label="Sisi ${i + 1}: ${{ U: 'jantan dan betina', M: 'jantan', F: 'betina', X: 'polos' }[g[i]]}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="${col[g[i]]}"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${tx[g[i]]}">${N[g[i]]}</text></g>`; }).join('');
  const go = e => { const q = e.target.closest?.('.e'); if (!q) return; const i = +q.dataset.i, key = u.key, a = genders(s, st.c), o = keyed ? ['U', 'X'] : ['U', 'M', 'F', 'X']; a[i] = o[(Math.max(0, o.indexOf(a[i])) + 1) % o.length]; st.c.custom[key] = a; st.c.gender = 'custom'; commit({ fit: true }); m.querySelector(`[data-i="${i}"]`)?.focus(); };
  m.onclick = go; m.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } };
}
function verdict() { // hasil uji + peringatan ukuran
  const c = st.c, d = built?.d, out = []; if (!d) return out; const add = (ok, a, t) => out.push([ok, a, t]);
  if (c.horizontal !== 'none' && !d.on) add(false, 'Kait', `Sisi ${c.edge} mm terlalu pendek untuk kait ini. Besarkan panjang sisi atau kecilkan ${c.horizontal === 'hmagnet' ? 'magnet' : 'kait'}.`);
  else if (c.horizontal !== 'none' && d.w < d.want - .05) add(true, 'Kait', `Lebar disesuaikan jadi ${nf(d.w, 1)} mm supaya muat di sisi.`);
  if (d.on && c.horizontal !== 'hmagnet' && c.jointD > d.D + .05) add(true, 'Kait', `Kedalaman disesuaikan jadi ${nf(d.D, 1)} mm.`);
  if (d.tongue && c.wall - d.tw - c.vClear - .01 < .55) add(false, 'Dinding', 'Dinding di luar alur kurang dari 0,55 mm. Tebalkan dinding ke 1,6 mm atau lebih.');
  if (Object.values(built.parts).some(p => p.split > 1)) add(false, 'Bentuk', 'Wadah terpecah jadi beberapa bagian. Kurangi lubang atau bukaan.');
  const big = parts().find(p => { const s = p.mesh.size, b = pref.bed; return !((s[0] <= b[0] && s[1] <= b[1]) || (s[1] <= b[0] && s[0] <= b[1])) || s[2] > b[2]; }); if (big) add(false, 'Meja', `${big.name} lebih besar dari meja cetak ${pref.bed.join(' × ')} mm.`);
  const r = checked; if (!r) return out;
  if (r.bad) add(false, 'Sisi', `${r.bad} sambungan mempertemukan peran yang tidak cocok. Susun ulang atau pilih Universal.`);
  if (r.pairs) { add(r.clash < .05, 'Tabrakan', r.clash < .05 ? `Tidak ada bagian yang bertumpuk di ${r.joints} sambungan.` : `Kait saling menembus ${nf(r.clash, 2)} mm³. Tambah celah.`);
    if (d.on && !['key', 'hmagnet'].includes(c.horizontal)) { const ok = Math.min(r.pull, r.side) > .2; add(ok, 'Tarikan', ok ? 'Terkunci. Modul tertahan saat ditarik dan digeser ke samping.' : 'Kait lolos saat ditarik. Perbesar sudut atau lebar kait.'); add(r.lift < .05, 'Pasang', r.lift < .05 ? 'Modul bisa masuk dan keluar dengan digeser dari atas.' : 'Jalur geser terhalang.'); }
    if (d.on && c.horizontal === 'key') add(true, 'Tarikan', 'Modul terkunci setelah kunci kupu-kupu dimasukkan.'); if (d.on && c.horizontal === 'hmagnet') add(true, 'Tarikan', 'Ditahan gaya magnet, bukan bentuk kait.'); }
  if (c.vertical !== 'none' && r.stack) { const s = r.stack; add(s.clash < .05, 'Tumpuk', s.clash < .05 ? (c.vertical === 'vmagnet' ? 'Tumpukan pas dan ditahan magnet.' : s.side > .1 ? `Tumpukan pas dan tidak bergeser${c.vertical === 'snap' ? (s.lift > .1 ? ', serta mengeklik saat diangkat' : '') : ''}.` : 'Tumpukan pas, tetapi masih bisa bergeser.') : `Tumpukan bertabrakan ${nf(s.clash, 2)} mm³.`); }
  return out;
}
function refresh() {
  const v = verdict(), bad = v.filter(x => !x[0]), ch = $('chip'); ch.className = 'ov ' + (bad.length ? 'no' : checked ? 'ok' : ''); ch.lastChild.textContent = bad.length ? `${bad.length} hal perlu dicek` : checked ? 'Sambungan pas' : 'Memeriksa…'; ch.setAttribute('aria-label', ch.lastChild.textContent + ', buka hasil uji');
  $('ck').innerHTML = v.map(([o, a, t]) => `<li class="${o ? 'ok' : 'no'}"><b>${a}</b><span>${t}</span></li>`).join('') || '<li>Menghitung…</li>';
  if (tab === 'out' && built) {
    const P = parts(), vol = P.reduce((a, p) => a + p.mesh.vol * p.qty, 0), g = gram(vol), min = vol / pref.flow / 60; $('big').innerHTML = `<div><b>±${nf(g)} g</b>filamen</div><div><b>±${min < 60 ? nf(min) + ' mnt' : nf(min / 60, 1) + ' jam'}</b>waktu cetak</div><div><b>Rp${nf(g / 1000 * pref.price / 100) === '0' ? nf(g / 1000 * pref.price) : nf(Math.round(g / 1000 * pref.price / 100) * 100)}</b>bahan</div>`;
    const L = $('plist'); L.replaceChildren(...P.map(p => { const n = el(`<div class="part"><span>${p.qty} × ${p.name}</span><small>${p.mesh.size.map(x => nf(x, 1)).join(' × ')} mm, ±${nf(gram(p.mesh.vol), 1)} g</small><button>STL</button></div>`); n.lastChild.setAttribute('aria-label', 'Unduh STL ' + p.name); n.lastChild.onclick = () => give(p.file + '.stl', X.stl(p.mesh)); return n; }));
    const mg = magnets(); if (mg) L.append(el(`<div class="part"><span>${mg} × magnet Ø${nf(st.c.magD, 1)} × ${nf(st.c.magT, 1)} mm</span><small>Dibeli terpisah, rekatkan dengan lem</small></div>`));
  }
}
function magnets() { const c = st.c; let n = 0; for (const t of st.tiles) { const p = built.parts[shapeKey(t.s)]; if (c.horizontal === 'hmagnet' && built.d.on) n += t.n * genders(t.s, c).filter(g => g !== 'X').length * built.d.pos.length * 2 * (c.height > 44 ? 2 : 1); if (c.vertical === 'vmagnet') n += (t.n * 2 + (c.lid ? (c.lidStack ? 2 : 1) : 0) + (c.base ? 1 : 0)) * p.out.posts; } return n; }
function sync() {
  for (const f of binds) f(); for (const [n, f] of shown) n.hidden = !f(); for (const [k] of TABS) { $('tab-' + k).setAttribute('aria-selected', k === tab); $('tab-' + k).tabIndex = k === tab ? 0 : -1; pane[k].classList.toggle('on', k === tab); }
  if (tab === 'lock' && st.c.horizontal !== 'none') emap(); refresh();
}
let tt; function toast(s) { const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', 3200); }

$('undo').onclick = () => step(undo, redo); $('redo').onclick = () => step(redo, undo); $('chip').onclick = () => { tab = 'lock'; sync(); draw(); $('ck').scrollIntoView({ block: 'end' }); };
$('help').onclick = () => $('dlg').showModal(); $('dlgx').onclick = () => $('dlg').close();
$('rand').onclick = () => { flush(); const R = a => a[Math.random() * a.length | 0], k = R(Object.keys(SHAPES).filter(x => x !== 'U')), pal = R(Object.keys(PALS).slice(0, 4)); st = fresh({ shape: okShape({ k, a: R([2, 3]), n: R([7, 9, 10]) }), edge: R([42, 48, 56, 64]), height: R([28, 40, 55, 75]), horizontal: R(['dovetail', 'puzzle', 'tslot', 'arrow', 'key']), vertical: R(['tongue', 'snap', 'peg']), pattern: R(['none', 'none', 'hex', 'slot', 'circle']), divMode: R(['none', 'none', 'grid', 'radial']), lid: R([false, false, true]), corner: R([0, 2, 4]) }, { count: R([3, 4, 5, 6, 7]), stack: R([1, 1, 2]) }); st.pal = pal; brush = { ...st.c.shape }; sel = null; commit({ fit: true }); };
addEventListener('keydown', e => {
  const z = (e.ctrlKey || e.metaKey) && e.key.toLowerCase(); if (z === 'z') { e.preventDefault(); return e.shiftKey ? step(redo, undo) : step(undo, redo); } if (z === 'y') { e.preventDefault(); return step(redo, undo); }
  if (z || e.altKey || $('dlg').open || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return; const k = { 1: 'asm', 2: 'ex', 3: 'bed', f: 'fit', p: 'play' }[e.key.toLowerCase()]; if (k) act(k); else if (e.key.toLowerCase() === 'r') rot(); else if (e.key === 'Delete' || e.key === 'Backspace') del(); else if (e.key === 'Escape') { sel = null; draw(); }
});
const theme = () => { const n = el('<i style="color:var(--stage)"></i>'); document.body.append(n); V.bg(getComputedStyle(n).color); n.remove(); }; theme(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme); const mo = new MutationObserver(theme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

function boot(d) {
  let s = d?.st ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem(LS)); } catch { }
  if (s?.st) { st = clean(s.st); const p = s.pref || {}; if (Array.isArray(p.bed) && p.bed.length === 3 && p.bed.every(x => x > 50 && x < 1000)) pref.bed = p.bed.map(Number); for (const k of ['dens', 'price', 'flow']) if (p[k] > 0) pref[k] = +p[k]; }
  brush = { ...st.c.shape }; const w = Uint8Array.from(atob(__WASM__), c => c.charCodeAt(0)); worker.postMessage({ type: 'init', wasm: w.buffer }, [w.buffer]); layout(); commit({ quiet: true, fit: true }); btns();
}
const hot = self.claude?.hot; hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (location.hash === '#uji') self.__t = { get st() { return st; }, get built() { return built; }, get checked() { return checked; }, parts, X, verdict, V, clean, get seq() { return seq; } };
