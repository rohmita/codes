// Uji geometri (dibagi ke beberapa proses paralel): setiap bentuk x jenis kait harus padat, tidak bertabrakan, dan benar-benar terkunci.
import { build } from 'esbuild';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
const [part, of] = (process.env.SHARD || '').split('/').map(Number);
if (!of) {
await build({ stdin: { contents: `export * from './src/geo.js';export * from './src/shapes.js';export * from './src/layout.js';export * from './src/defaults.js'`, resolveDir: '.' }, bundle: true, format: 'esm', platform: 'node', external: ['manifold-3d'], outfile: 'node_modules/.t.mjs', loader: { '.json': 'json' } });
  const N = availableParallelism();
  const codes = await Promise.all(Array.from({ length: N }, (_, i) => new Promise(r => fork('test.mjs', { env: { ...process.env, SHARD: `${i}/${N}` } }).on('exit', r))));
  console.log(codes.every(c => c === 0) ? 'SEMUA LULUS' : 'ADA YANG GAGAL'); process.exit(codes.some(Boolean) ? 1 : 0);
}
let job = 0; const mine = () => job++ % of === part;
const G = await import('./node_modules/.t.mjs'); await G.init();
let bad = 0, n = 0; const fail = (...a) => { bad++; console.log('GAGAL', ...a); };
const cfgs = [];
for (const horizontal of ['dovetail', 'puzzle', 'tslot', 'arrow', 'key', 'hmagnet', 'none']) for (const vertical of ['tongue', 'snap', 'peg', 'vmagnet', 'none']) cfgs.push({ horizontal, vertical });
for (const k of Object.keys(G.SHAPES)) for (const o of cfgs) {
  if (!mine()) continue;
  const c = { ...G.DEFAULTS, edge: 50, ...o, lid: true }, s = { k }, tag = `${k}/${o.horizontal}/${o.vertical}`; n++;
  const t0 = performance.now(), m = G.container(s, c), l = G.lid(s, c), dt = performance.now() - t0;
  if (m.status() !== 'NoError' || m.isEmpty()) { fail(tag, m.status()); continue; }
  const parts = m.decompose().filter(p => p.volume() > .01).length; if (parts !== 1) fail(tag, 'terpecah', parts);
  if (l.decompose().length !== 1) fail(tag, 'tutup terpecah', l.decompose().length);
  if (dt > 600) console.log('lambat', tag, dt | 0);
  const tiles = G.autoLayout({ shape: s, count: 4, pattern: 'compact', stack: 1 }, c), an = G.analyse(tiles, c);
  if (tiles.length < 4) fail(tag, 'susunan', tiles.length);
  for (const p of an.pairs.slice(0, 3)) {
    const r = G.checkPair(m, m, tiles[p.a], tiles[p.b], an.W[p.a].edges[p.ea], c);
    if (r.clash > .02) fail(tag, 'tabrakan', r.clash.toFixed(3));
    if (!['none', 'hmagnet', 'key'].includes(o.horizontal) && (r.pull < .5 || r.side < .5)) fail(tag, 'tidak terkunci', r.pull, r.side);
    if (r.lift > .02) fail(tag, 'tidak bisa diangkat', r.lift);
  }
  const v = G.checkStack(m, c); if (v.clash > .02) fail(tag, 'tumpuk tabrakan', v.clash.toFixed(3));
  if (['tongue', 'snap', 'peg'].includes(o.vertical) && v.side < .2) fail(tag, 'tumpuk geser', v.side);
  if (o.vertical === 'snap' && v.lift < .2) fail(tag, 'tidak klik', v.lift);
  m.delete(); l.delete();
}
for (const [a, b] of [['octa', 'sq'], ['hex', 'tri'], ['L', 'sq'], ['house', 'rhomb'], ['circ', 'hex']]) {
  if (!mine()) continue;
  const c = { ...G.DEFAULTS }, t = G.autoLayout({ shape: { k: a }, mix: { k: b }, count: 9, pattern: 'compact', stack: 1 }, c), an = G.analyse(t, c), ms = t.map(x => G.container(x.s, c)); n++;
  for (const p of an.pairs) { const r = G.checkPair(ms[p.a], ms[p.b], t[p.a], t[p.b], an.W[p.a].edges[p.ea], c); if (r.clash > .02 || r.pull < .5) fail('campur', a, b, r); }
  console.log('campur', a, '+', b, t.length, 'modul,', an.pairs.length, 'sambungan');
}
for (const o of [{ pattern: 'hex' }, { pattern: 'slot' }, { pattern: 'circle' }, { pattern: 'diamond' }, { divMode: 'grid', divY: 2 }, { divMode: 'radial', divCore: 12 }, { floorHoles: true }, { notch: 1 }, { text: 'BAUT M3' }, { gender: 'alt' }, { pairs: 2, edge: 90 }, { base: true, vertical: 'peg' }])
  for (const k of ['tri', 'hex', 'circ', 'L']) { if (!mine()) continue; n++; const c = { ...G.DEFAULTS, edge: 60, ...o }, m = G.container({ k }, c), p = m.decompose().length, v = G.checkStack(m, c); if (p !== 1) fail('fitur', k, JSON.stringify(o), p); if (v.clash > .02) fail('fitur tumpuk', k, JSON.stringify(o), v.clash); }
if (part === 0) for (const k of Object.keys(G.SHAPES)) for (const pattern of ['compact', 'row']) { n++; const t = G.autoLayout({ shape: { k }, count: 14, pattern, stack: 1 }, G.DEFAULTS), a = t.reduce((q, x) => q + G.unitShape(x.s).area, 0), u = G.unionArea(t); if (Math.abs(a - u) > .01) fail('modul saling menimpa', k, pattern, a, u); }
const c = G.DEFAULTS; for (const x of [G.coupon(c), G.keyPart({ ...c, horizontal: 'key' }), G.baseplate([{ s: { k: 'hex' }, x: 0, y: 0, r: 0 }], c)]) if (!x || x.volume() < 1) fail('bagian tambahan');
console.log(n, 'kombinasi,', bad, 'gagal'); process.exit(bad ? 1 : 0);
