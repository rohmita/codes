import * as G from './geo.js';
import { shapeKey, mates } from './shapes.js';
import { analyse, world } from './layout.js';

let ready, cache = new Map(), cfgKey = '', latest = 0;
const pack = m => { const g = G.toMesh(m); return { ...g, ...G.shade(g) }; };
const drop = () => { for (const v of cache.values()) for (const k of ['m', 'l']) v[k]?.delete(); cache = new Map(); };
const tick = () => new Promise(r => setTimeout(r));

self.onmessage = async ({ data: q }) => {
  if (q.type === 'init') { ready = G.init(q.wasm).then(() => postMessage({ type: 'ready' })); return; }
  await ready;
  if (q.type === 'coupon') { const m = G.coupon(q.c); postMessage({ type: 'coupon', mesh: m && G.toMesh(m) }); m?.delete(); return; }
  latest = q.id; await tick(); if (latest !== q.id) return; // ada permintaan lebih baru
  try {
    const t0 = performance.now(), { c, tiles } = q, key = JSON.stringify(c);
    if (key !== cfgKey) { drop(); cfgKey = key; }
    const parts = {};
    for (const t of tiles) {
      const k = shapeKey(t.s); if (parts[k]) continue;
      let v = cache.get(k);
      if (!v) {
        const m = G.container(t.s, c, c.lid), l = c.lid ? G.lid(t.s, c) : null;
        v = { m, l, body: pack(m), lid: l && pack(l), out: G.outline(t.s, c), split: m.decompose().length };
        cache.set(k, v);
        await tick(); if (latest !== q.id) return;
      }
      parts[k] = { s: t.s, body: v.body, lid: v.lid, out: v.out, split: v.split };
    }
    const one = m => { if (!m) return null; const r = pack(m); m.delete(); return r; };
    postMessage({ type: 'built', id: q.id, parts, key: one(G.keyPart(c)), base: c.base ? one(G.baseplate(tiles, c)) : null, d: G.derive(c), ms: performance.now() - t0 });
    await tick(); if (latest !== q.id) return;
    // uji sambungan yang unik
    const an = analyse(tiles, c), seen = new Set(), res = { pairs: 0, joints: an.pairs.length, clash: 0, pull: Infinity, side: Infinity, lift: 0, bad: 0, stack: null };
    for (const p of an.pairs) {
      const a = tiles[p.a], b = tiles[p.b];
      if (!mates(an.G[p.a][p.ea], an.G[p.b][p.eb])) { res.bad++; continue; }
      const id = shapeKey(a.s) + p.ea + '|' + shapeKey(b.s) + p.eb; if (seen.has(id) || seen.size >= 6) continue; seen.add(id);
      const r = G.checkPair(cache.get(shapeKey(a.s)).m, cache.get(shapeKey(b.s)).m, a, b, an.W[p.a].edges[p.ea], c);
      res.pairs++; res.clash = Math.max(res.clash, r.clash); res.pull = Math.min(res.pull, r.pull); res.side = Math.min(res.side, r.side); res.lift = Math.max(res.lift, r.lift);
      await tick(); if (latest !== q.id) return;
    }
    res.stack = G.checkStack(cache.get(shapeKey(tiles[0].s)).m, c);
    postMessage({ type: 'checked', id: q.id, res });
  } catch (e) { postMessage({ type: 'error', id: q.id, msg: String(e?.message || e) }); }
};
