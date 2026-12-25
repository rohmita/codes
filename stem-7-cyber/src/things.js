// Benda-benda yang bisa diprogram pemain.
import * as T from 'three';
import { G, S, v3, clamp, lerp, sfx, tween, ease, rnd, WARNA, STOP } from './core.js';
import { Batch, geo, mesh, glowSprite, dynSolid, spark, textTex, MAT, round, solid } from './kit.js';
import { makeBot, animBot, emote } from './actors.js';
import { B, Bug } from './logic.js';
import { LAUT } from './world.js';

export const TH = {};
const TUNGGU = { n: 'tunggu', num: 1, max: 9, unit: 'detik', run: (r, v) => r.wait(v) };
const BUNYI = (f = 'tilulit') => ({ n: 'bunyi', run: r => { if (G.P.pos.distanceTo(r.t.pos) < 45) sfx(f); return r.wait(.55); } });
let badgeT;
function thing(o) {
  badgeT ||= textTex((x, w) => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(6, 6, 116, 116, 34); x.fill(); [['#2f7cf6', 26, 60], ['#ff9124', 52, 74], ['#d63f86', 78, 48]].forEach(([c, y, l]) => { x.fillStyle = c; x.beginPath(); x.roundRect(26, y, l, 20, 7); x.fill(); }); }, 128, 128);
  const t = { vars: [], conds: {}, beku: false, ...o }; t.g.userData.thing = t; G.scene.add(t.g); const s = new T.Sprite(new T.SpriteMaterial({ map: badgeT, transparent: true, depthWrite: false })); s.scale.setScalar(1.15); s.position.copy(t.lencana || t.pos.clone().add(v3(0, 4, 0))); s.userData.thing = t; G.scene.add(s); t.badge = s; G.things.push(t); return TH[t.id] = t;
}

/* ---------- pintu dan gerbang ---------- */
function pintu(id, nama, x, z, w, h, col, { sisi = 0, def, deco, dekat } = {}) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = sisi ? Math.PI / 2 : 0; const st = { o: 0, q: 1 }, fr = new T.Group(); g.add(fr);
  for (const s of [-1, 1]) { mesh(geo.box(1.4, h + 1.2, 1.6, .3), '#ffffff', s * (w / 2 + .7), (h + 1.2) / 2, 0, { p: fr }); mesh(geo.box(1.5, .5, 1.7, .1), col, s * (w / 2 + .7), h * .7, 0, { p: fr }); } mesh(geo.box(w + 4, 1.3, 1.8, .4), col, 0, h + 1.5, 0, { p: fr }); const lam = mesh(geo.sph(.32, 14), '#ff9aa5', 0, h + 2.5, 0, { p: fr, em: '#ef4056', ei: .8 });
  const pn = [-1, 1].map(s => { const p = new T.Group(); mesh(geo.box(w / 2, h, .5, .1), '#ffffff', 0, h / 2, 0, { p }); mesh(geo.box(w / 2 - .7, h * .36, .6, .08), col, 0, h * .7, 0, { p, op: 0 }); for (let i = 0; i < 3; i++) mesh(geo.box(w / 2 - .9, .18, .62, 0), '#ffb14a', 0, .7 + i * .5, 0, { p }); p.position.x = s * w / 4; g.add(p); return p; });
  const pst = [-1, 1].map(s => sisi ? dynSolid(x, z + s * (w / 2 + .7), .8, .7, 0, h + 2) : dynSolid(x + s * (w / 2 + .7), z, .7, .8, 0, h + 2)); const d = sisi ? dynSolid(x, z, .35, w / 2, 0, h) : dynSolid(x, z, w / 2, .35, 0, h); deco?.(fr, w, h);
  const set = k => { st.o = k; pn.forEach((p, i) => { p.position.x = (i ? 1 : -1) * (w / 4 + k * w * .47); p.scale.x = 1 - k * .9; }); d.on = k < .6; lam.material.color.set(k > .6 ? '#8cff9e' : '#ff9aa5'); lam.material.emissive.set(k > .6 ? '#25b36b' : '#ef4056'); };
  const t = thing({ id, nama, g, st, pos: v3(x, 2, z), lencana: v3(x, h + 4, z), dekat: dekat || 9, lihat: { d: 17, y: 4 }, def, set,
    ops: {
      buka: { n: 'buka', run: async r => { if (st.o > .9) { r.note?.('Sudah terbuka, jadi pintunya hanya menguap.'); return r.wait(.3); } sfx('buka'); const a = st.o; await r.tw(.6, k => set(lerp(a, 1, k)), ease.out); } }, tutup: { n: 'tutup', run: async r => { if (st.o < .1) return r.wait(.3); sfx('buka'); const a = st.o; await r.tw(.6, k => set(lerp(a, 0, k)), ease.bounce); } },
      putar: { n: 'putar', run: async r => { sfx('boing'); d.on = false; await r.tw(1, k => g.rotation.y = (sisi ? Math.PI / 2 : 0) + k * Math.PI * 2); set(st.o); if (st.o < .5) r.note('Gerbangnya berputar seperti penari, tetapi tetap tertutup.'); } }, lompat: { n: 'lompat', run: async r => { sfx('boing'); await r.tw(.7, (k, p) => g.position.y = Math.sin(p * Math.PI) * 2.4); g.position.y = 0; if (st.o < .5) r.note('Gerbangnya melompat girang. Jalannya masih tertutup.'); } }, bunyi: BUNYI(), tunggu: TUNGGU,
    }, reset: () => { set(t.selesai ? 1 : 0); g.position.y = 0; g.rotation.y = sisi ? Math.PI / 2 : 0; } });
  set(0); return t;
}

/* ---------- lift ---------- */
function lift(id, nama, x, z, unit, max, col, { def, w = 1.5, top } = {}) {
  const g = new T.Group(); g.position.set(x, 0, z); const st = { l: 0 }, pl = new T.Group(); g.add(pl); mesh(geo.box(w * 2, .3, w * 2, .1), '#ffffff', 0, -.15, 0, { p: pl }); mesh(geo.box(w * 2 + .1, .14, w * 2 + .1, 0), col, 0, -.24, 0, { p: pl }); for (const s of [-1, 1]) mesh(geo.cyl(.06, .06, .9, 8), col, s * (w - .1), .45, w - .1, { p: pl }); const base = .45; const s = dynSolid(x, z, w, w, -.1, base); s.lift = true;
  const set = l => { st.l = l; pl.position.y = base + l * unit; s.y1 = pl.position.y; s.y0 = s.y1 - .35; };
  const gerak = async (r, n) => {
    const a = st.l, b = clamp(a + n, 0, max), over = a + n > max || a + n < 0; if (G.P.pos.distanceTo(g.position) < 40) sfx('mesin'); if (b !== a) await r.tw(Math.max(.4, Math.abs(b - a) * .3), k => set(lerp(a, b, k)));
    if (over && a + n > max) { sfx('boing'); const q = t.muatan; if (q) { const y = q.position.y; await r.tw(1.3, (k, p) => { q.position.y = y + Math.sin(p * Math.PI) * 6; q.rotation.y = p * 12; }); q.position.y = y; } r.note(`Mentok di lantai ${max}! Penumpangnya memantul seperti popcorn.`); } else if (over) { sfx('bonk'); await r.tw(.3, (k, p) => pl.rotation.z = Math.sin(p * 20) * .06); pl.rotation.z = 0; r.note('Lift mencoba menggali lantai dasar. Tanahnya keras.'); }
  };
  const t = thing({ id, nama, g, st, pl, pos: v3(x, 2, z), lencana: v3(x, 3.6, z + w + .5), dekat: 4, lihat: { d: 20, y: 7 }, vars: ['lantai'], def, set, conds: { atas: { n: 'di lantai atas', f: () => st.l > max / 2 } },
    ops: { naik: { n: 'naik', num: 1, max: 20, unit: 'lantai', run: (r, v) => gerak(r, v) }, turun: { n: 'turun', num: 1, max: 20, unit: 'lantai', run: (r, v) => gerak(r, -v) }, bunyi: BUNYI('zetta'), tunggu: TUNGGU }, reset: keep => { if (!keep || t.misi) set(0); } });
  set(0); return t;
}

/* ---------- robot petak ---------- */
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];
function robot(id, nama, kind, c1, x0, z0, C, R, mulai, def, ide) {
  const g = new T.Group(), bot = makeBot(kind, c1); g.add(bot); const st = { c: 0, r: 0, d: 0, y: 0, ambil: 0, k: 0 }, items = new T.Group(), walls = new T.Group(); g.add(items, walls); let ang = 0; bot.scale.setScalar(.95);
  const px = c => x0 + c * 2, pz = r => z0 + r * 2, put = () => { bot.position.set(px(st.c), .12 + st.y, pz(st.r)); bot.rotation.y = ang; }, face = () => ang = Math.PI - st.d * Math.PI / 2;
  const wallAt = (c, r) => t.peta?.tembok?.some(w => w[0] === c && w[1] === r), out = (c, r) => c < 0 || r < 0 || c >= C || r >= R, depan = () => [st.c + DX[st.d], st.r + DZ[st.d]];
  const belok = async (r, s) => { const a = ang; st.d = (st.d + s + 4) % 4; await r.tw(.32, k => { ang = a - s * Math.PI / 2 * k; put(); }); face(); put(); };
  const t = thing({ id, nama, g, bot, st, pos: v3(x0 + C - 1, 1, z0 + R - 1), lencana: v3(x0 + C - 1, 5, z0 - 1.6), dekat: 9, lihat: { d: 21, y: 0, atas: .85 }, def, ide, conds: { tembok: { n: 'tembok di depan', f: () => { const [c, r] = depan(); return out(c, r) || wallAt(c, r); } } },
    ops: {
      maju: { n: 'maju', num: 1, max: 9, unit: 'petak', run: async (r, n) => { for (let i = 0; i < n; i++) { const [c, w] = depan(), a = st.c, b = st.r; bot.userData.v = 3;
        if (out(c, w)) { sfx('bonk'); await r.tw(.8, (k, p) => { bot.position.set(px(a + DX[st.d] * .7 * Math.sin(p * Math.PI)), .12, pz(b + DZ[st.d] * .7 * Math.sin(p * Math.PI))); bot.rotation.z = Math.sin(p * 14) * .3 * (1 - p); }); bot.rotation.z = 0; put(); bot.userData.expr = 'dizzy'; bot.userData.et = 2; r.note(`${nama} sampai di ujung lapangan dan mengerem dengan pantatnya.`); break; }
        if (wallAt(c, w)) { sfx('bonk'); spark(bot.position.clone().add(v3(0, 1.4, 0)), '#ffd02e', 12, 3, .7); await r.tw(.5, (k, p) => bot.position.set(px(a + DX[st.d] * .35 * Math.sin(p * Math.PI)), .12, pz(b + DZ[st.d] * .35 * Math.sin(p * Math.PI)))); put(); bot.userData.expr = 'dizzy'; bot.userData.et = 1.6; st.k++; r.note('Dug! Hidungnya mencium tembok.'); break; }
        await r.tw(.34, k => { st.c = lerp(a, c, k); st.r = lerp(b, w, k); put(); }, ease.lin); st.c = c; st.r = w; put(); } bot.userData.v = 0; } },
      kiri: { n: 'belok kiri', run: r => belok(r, -1) }, kanan: { n: 'belok kanan', run: r => belok(r, 1) }, lompat: { n: 'lompat', run: async r => { G.P.pos.distanceTo(t.pos) < 40 && sfx('lompat'); await r.tw(.5, (k, p) => { st.y = Math.sin(p * Math.PI) * 1.3; put(); }); st.y = 0; put(); } },
      ambil: { n: 'ambil', run: async r => { const i = items.children.find(m => m.visible && m.userData.c === st.c && m.userData.r === st.r); emote(bot, 'cheer', .6); if (i) { sfx('ambil'); const y = i.position.y; await r.tw(.4, k => { i.position.y = y + k * 1.6; i.scale.setScalar(1 - k * .7); }); i.visible = false; st.ambil++; spark(bot.position.clone().add(v3(0, 1.6, 0)), '#ffd02e', 18, 3); } else { await r.wait(.4); if (items.children.length) r.note('Ia mengambil segenggam udara dan menyimpannya baik-baik.'); } } }, bunyi: BUNYI(), tunggu: TUNGGU,
    },
    susun: p => { t.peta = p; items.clear(); walls.clear(); (p?.benda || []).forEach(([c, r]) => { const m = new T.Group(); p.buat(m); m.position.set(px(c), .3, pz(r)); m.userData = { c, r }; items.add(m); }); (p?.tembok || []).forEach(([c, r]) => mesh(geo.box(1.8, 1.3, 1.8, .15), ['#8a56ec', '#6f8bff', '#fb6fa9'][(c + r) % 3], px(c), .75, pz(r), { p: walls })); if (p?.tuju) { const [c, r] = p.tuju; mesh(geo.cyl(.05, .05, 2.6, 8), '#ffffff', px(c) + .6, 1.4, pz(r) - .6, { p: walls }); mesh(geo.box(1, .6, .05, .02), '#ef4056', px(c) + 1.1, 2.4, pz(r) - .6, { p: walls }); mesh(geo.cyl(.8, .8, .05, 20), '#ffd02e', px(c), .13, pz(r), { p: walls }); } t.reset(false); },
    reset: () => { const [c, r, d] = t.peta?.mulai || mulai; Object.assign(st, { c, r, d, y: 0, ambil: 0, k: 0 }); face(); put(); bot.rotation.z = 0; bot.userData.v = 0; items.children.forEach(m => { m.visible = true; m.scale.setScalar(1); m.position.y = .3; }); }, tick: dt => { animBot(bot, dt, bot.userData.v || 0); items.children.forEach(m => m.rotation.y += dt * 1.5); } });
  t.reset(); return t;
}

/* ---------- jembatan ---------- */
function jembatan() {
  const g = new T.Group(), bot = makeBot('kubus', '#ff9124', '#ffd02e'); g.add(bot); const X0 = 74, st = { k: 0, p: 0 }, planks = []; mesh(geo.box(1.2, .3, 1, .06), '#c97b48', 0, 2.05, 0, { p: bot });
  for (let i = 0; i < 6; i++) { const x = X0 + 1 + i * 2, m = mesh(geo.box(1.92, .3, 9.6, .08), i % 2 ? '#ffd08f' : '#f0b060', x, -.15, 0, { p: g }); mesh(geo.box(1.94, .32, .4, 0), '#ef6f5a', 0, .02, 4.4, { p: m }); mesh(geo.box(1.94, .32, .4, 0), '#ef6f5a', 0, .02, -4.4, { p: m }); planks.push({ m, s: dynSolid(x, 0, 1, 5, -.4, 0), on: false }); }
  const show = (i, on) => { planks[i].on = on; planks[i].m.visible = on; planks[i].s.on = on; }, pos = () => bot.position.set(X0 - 1 + st.k * 2, 0, 0); bot.rotation.y = Math.PI / 2;
  const t = thing({ id: 'jembatan', nama: 'Tukang Jembatan', g, st, planks, pos: v3(76, 1, 0), lencana: v3(72, 4.4, -4), lihat: { d: 21, y: 0, atas: .55, yaw: 0 }, def: [B.s(B.a('bunyi'), B.a('tunggu', 6))],
    ops: {
      pasang: { n: 'pasang papan', run: async r => { const p = planks[st.k]; if (!p || p.on) { sfx('bonk'); await r.wait(.5); r.note(p ? 'Papannya menumpuk di tempat yang sama. Ia bangga dengan menaranya.' : 'Jembatannya sudah selesai, papan ini jadi topi.'); return; } show(st.k, true); await r.tw(.4, k => { p.m.position.y = lerp(3, -.15, k); p.m.rotation.x = (1 - k) * .5; }, ease.bounce); sfx('blok'); st.p++; } },
      maju: { n: 'maju', run: async r => { const a = bot.position.x; if (st.k >= 6) return r.wait(.3); if (!planks[st.k].on) { await r.tw(.4, k => bot.position.x = a + k * 1.7); await r.tw(.4, k => bot.position.y = LAUT * k - .4 * k, ease.in); sfx('cebur'); spark(v3(bot.position.x, LAUT, 0), ['#8fe4f7', '#ffffff'], 40, 6); r.note('Byur! Belum ada papan di depannya. Untung ia bisa mengapung.'); bot.userData.expr = 'wow'; bot.userData.et = 2.5; await r.wait(.5); const y = bot.position.y; await r.tw(.7, (k, p) => { bot.position.x = lerp(a + 1.7, a, k); bot.position.y = lerp(y, 0, k) + Math.sin(p * Math.PI) * 2.2; }); pos(); return; } bot.userData.v = 3; await r.tw(.4, k => bot.position.x = a + 2 * k, ease.lin); st.k++; pos(); bot.userData.v = 0; } }, bunyi: BUNYI(), tunggu: TUNGGU,
    }, reset: () => { st.k = t.selesai ? 0 : 0; st.p = 0; planks.forEach((p, i) => { show(i, !!t.selesai); p.m.position.y = -.15; p.m.rotation.x = 0; }); pos(); if (t.selesai) bot.position.set(71, 0, -6.4); bot.position.y = 0; }, tick: dt => animBot(bot, dt, bot.userData.v || 0) });
  if (1) solid(71, -6.6, 2, 1.6, -2, 0); t.reset(); return t;
}

/* ---------- palang tiket ---------- */
function palang() {
  const x = 140, z = -50, g = new T.Group(); g.position.set(x, 0, z); const st = { o: 0 }; mesh(geo.box(1.6, 2, 1.6, .2), '#ffffff', -7.4, 1, 0, { p: g }); mesh(geo.box(1.7, .4, 1.7, .05), '#d63f86', -7.4, 1.5, 0, { p: g }); const arm = new T.Group(); arm.position.set(-7.2, 1.7, 0); g.add(arm); for (let i = 0; i < 9; i++) mesh(geo.box(1.5, .4, .3, 0), i % 2 ? '#ffffff' : '#ef4056', .9 + i * 1.5, 0, 0, { p: arm }); const lam = mesh(geo.sph(.3, 12), '#ef4056', -7.4, 2.4, 0, { p: g, em: '#ef4056' }), d = dynSolid(x, z, 7, .4, 0, 2.4), tamu = new T.Group(); g.add(tamu);
  const set = k => { st.o = k; arm.rotation.z = k * 1.25; d.on = k < .5; lam.material.color.set(k > .5 ? '#25b36b' : '#ef4056'); lam.material.emissive.copy(lam.material.color); };
  const t = thing({ id: 'palang', nama: 'Palang Logika', g, st, tamu, pos: v3(x, 2, z), lencana: v3(x - 7.4, 4.6, z), lihat: { d: 14, y: 2, atas: .6, yaw: Math.PI * .86 }, def: [B.s(B.j('dekat', [B.a('buka')], [B.a('tutup')]))], set, dekat: 12,
    ops: { buka: { n: 'buka', run: async r => { const a = st.o; if (a > .95) return r.wait(.2); G.P.pos.distanceTo(t.pos) < 40 && sfx('buka'); await r.tw(.4, k => set(lerp(a, 1, k))); } }, tutup: { n: 'tutup', run: async r => { const a = st.o; if (a < .05) return r.wait(.2); await r.tw(.4, k => set(lerp(a, 0, k)), ease.bounce); } }, bunyi: BUNYI(), tunggu: TUNGGU },
    reset: () => { set(0); tamu.children.forEach((b, i) => { b.position.set(i * 1.1 - 2, 0, 5 + i * 2.1); b.rotation.y = Math.PI; b.userData.lewat = null; }); }, tick: dt => tamu.children.forEach(b => animBot(b, dt, b.userData.v || 0)) });
  t.isi = list => { tamu.clear(); list.forEach(([kind, c, tiket, helm]) => { const b = makeBot(kind, c); if (tiket) { const m = mesh(geo.box(.5, .32, .05, .03), '#ffd02e', .55, 1.15, .25, { p: b }); mesh(geo.box(.3, .06, .06, 0), '#26356e', 0, 0, .01, { p: m }); } if (helm) { mesh(geo.dome(.44, 20), '#ef4056', 0, kind === 'bebek' ? 1.05 : 1.52, kind === 'bebek' ? .2 : 0, { p: b, s: kind === 'bebek' ? [.7, .7, .7] : [1, 1, 1] }); } b.userData.d = { tiket, helm }; tamu.add(b); }); t.reset(); };
  t.kini = null; t.tamuConds = { tiket: { n: 'punya tiket', f: () => !!t.kini?.tiket }, helm: { n: 'pakai helm', f: () => !!t.kini?.helm } };
  t.main = async (r, prog) => { t.salah = []; for (const b of [...tamu.children]) { t.kini = b.userData.d; b.userData.v = 3; const z0 = b.position.z, x0 = b.position.x; await r.tw(.7, k => { b.position.z = lerp(z0, 2, k); b.position.x = lerp(x0, 0, k); }); b.userData.v = 0; await r.block(prog); const boleh = t.kini.tiket && t.kini.helm, buka = st.o > .5; b.userData.v = 3; if (buka) { await r.tw(.8, k => { b.position.z = lerp(2, -7, k); b.position.x = k * 3; }); if (boleh) sfx('ya'); else { sfx('kwek'); b.userData.duck || emote(b, 'dance', 2); t.salah.push('lolos'); r.note(b.userData.duck ? 'Seekor bebek tanpa tiket lewat sambil berjoget!' : 'Eh, ada yang lolos padahal syaratnya kurang.'); } } else { b.rotation.y = 0; await r.tw(.8, k => { b.position.z = lerp(2, 9, k); b.position.x = -k * 6; }); if (boleh) { t.salah.push('ditolak'); sfx('salah'); r.note('Kasihan, syaratnya lengkap tetapi ia disuruh pulang.'); b.userData.expr = 'sad'; b.userData.et = 9; } } b.userData.v = 0; } t.kini = null; };
  set(0); return t;
}

/* ---------- mesin cetak piksel ---------- */
function plotter() {
  const C = 6, R = 4, g = new T.Group(); g.position.set(140, 0, -174.6); const cells = [], st = { c: 0, r: 0 }; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const m = mesh(geo.box(2.22, 2.22, .3, .08), '#dfe5f2', (c - 2.5) * 2.36, 10.6 - r * 2.36, .1, { p: g }); cells.push(m); }
  const car = new T.Group(); g.add(car); mesh(geo.box(1.5, 1.1, .8, .2), '#ffffff', 0, 0, 1, { p: car }); mesh(geo.box(1.6, .3, .84, .1), '#fb6fa9', 0, .3, 1, { p: car }); const noz = mesh(geo.cyl(.12, .3, .5, 12), '#3e4c86', 0, 0, .55, { p: car, rx: Math.PI / 2 }), eye = [-1, 1].map(s => mesh(geo.sph(.12, 10), '#26356e', s * .3, -.05, 1.42, { p: car, rough: .1 })); const at = (c, r) => [(c - 2.5) * 2.36, 10.6 - r * 2.36], set = () => car.position.set(...at(st.c, st.r), 0);
  const t = thing({ id: 'plotter', nama: 'Mesin Cetak Piksel', g, st, cells, pos: v3(140, 7, -170), lencana: v3(149.6, 6, -172), lihat: { d: 21, y: 0, atas: .08, yaw: 0 }, def: [B.a('bersih'), B.u(4, B.u(6, B.a('cat', 'merah'), B.a('maju')), B.a('baris')), B.a('tunggu', 9)], ide: 'Coba buat papan catur, wajah, atau bendera lain. Ada 6 kolom dan 4 baris.',
    ops: {
      cat: { n: 'cat', warna: 1, run: async (r, c) => { const i = st.r * C + st.c; noz.material.color.set(WARNA[c]); if (st.c >= C || st.r >= R) { sfx('cebur'); spark(car.getWorldPosition(v3()).add(v3(0, 0, 2)), WARNA[c], 40, 6, 1.1); await r.wait(.35); r.note('Catnya mendarat di udara, lalu di topi Rona.'); return; } const m = cells[i]; m.material.color.set(WARNA[c]); await r.tw(.16, (k, p) => m.scale.setScalar(1 + Math.sin(p * Math.PI) * .16)); m.scale.setScalar(1); } },
      maju: { n: 'geser kanan', run: async r => { const [x, y] = at(st.c, st.r); st.c = Math.min(st.c + 1, C + 1); const q = at(st.c, st.r)[0]; await r.tw(.13, k => car.position.set(lerp(x, q, k), y, 0), ease.lin); } }, baris: { n: 'baris baru', run: async r => { const a = car.position.clone(); st.c = 0; st.r = Math.min(st.r + 1, R); const [x, y] = at(0, st.r); await r.tw(.35, k => car.position.set(lerp(a.x, x, k), lerp(a.y, y, k), 0)); } }, bersih: { n: 'bersihkan', run: async r => { t.reset(false); await r.wait(.2); } }, bunyi: BUNYI('zetta'), tunggu: TUNGGU,
    }, reset: keep => { if (!keep || t.misi) cells.forEach(m => m.material.color.set('#dfe5f2')); st.c = st.r = 0; set(); }, warna: i => '#' + cells[i].material.color.getHexString() });
  set(); return t;
}

/* ---------- lampu, air mancur, antena ---------- */
function lampu(id, nama, pts, tinggi, def, pos, o = {}) {
  const g = new T.Group(), st = { on: false, c: 'kuning' }, L = pts.map(([x, z]) => { const p = new T.Group(); p.position.set(x, 0, z); if (!o.besar) { mesh(geo.cyl(.1, .16, tinggi, 10), '#ffffff', 0, tinggi / 2, 0, { p }); round(x, z, .2, 0, tinggi); } const h = mesh(o.besar ? geo.sph(1.5, 22) : geo.sph(.46, 16), '#ffffff', 0, tinggi + .3, 0, { p, em: '#000000', rough: .3 }), s = glowSprite('#ffd02e', o.besar ? 12 : 5.5, 0); s.position.y = tinggi + .3; p.add(s); g.add(p); return { h, s }; });
  const set = () => L.forEach(({ h, s }) => { const c = WARNA[st.c]; h.material.color.set(st.on ? c : '#e8edf7'); h.material.emissive.set(st.on ? c : '#000'); h.material.emissiveIntensity = .9; s.material.color.set(c); s.material.opacity = st.on ? .75 : 0; });
  const t = thing({ id, nama, g, st, pos, lencana: o.lencana, dekat: 10, lihat: { d: o.besar ? 20 : 26, y: 3, atas: .4 }, def, ide: 'Kondisi malam membaca langit sungguhan di dunia ini. Minta aku membuat malam untuk mengujinya.', ops: { nyala: { n: 'nyala', run: r => { st.on = true; set(); return r.wait(.15); } }, mati: { n: 'mati', run: r => { st.on = false; set(); return r.wait(.15); } }, warna: { n: 'warna', warna: 1, run: (r, c) => { st.c = c; st.on = true; set(); return r.wait(.15); } }, bunyi: BUNYI('zetta'), tunggu: TUNGGU }, reset: k => { if (!k) { st.on = false; set(); } } }); set(); return t;
}
function mancur() {
  const g = new T.Group(); g.position.set(-32, 0, 26); const b = new Batch(); b.cyl(0, 0, 0, 4.6, .8, '#ffffff', { n: 36 }); b.cyl(0, .8, 0, 4.2, .02, '#54cbe6', { n: 36, mat: 'g' }); b.cyl(0, .8, 0, .6, 1, '#ffb14a'); b.build(g); round(-32, 26, 4.6, 0, .82); const st = { h: 1, c: 'biru' }, jets = [...Array(9)].map((_, i) => { const m = mesh(geo.cyl(.05, .2, 1, 8), WARNA.biru, i ? Math.cos(i * .785) * 2.4 : 0, 1, i ? Math.sin(i * .785) * 2.4 : 0, { p: g, op: .55 }); return m; });
  let h = 1; const t = thing({ id: 'mancur', nama: 'Air Mancur', g, st, pos: v3(-32, 1, 26), lencana: v3(-32, 6.4, 30), dekat: 9, vars: ['t'], lihat: { d: 20, y: 3, atas: .25 }, ide: 'Variabel t bisa tumbuh sendiri. Pakai balok tambah di dalam ulangi.', def: [B.s(B.set('t', 1), B.u(5, B.a('tinggi', '$t'), B.a('tunggu', 1), B.tam('t', 1)), B.a('warna', 'toska'), B.a('tinggi', 1), B.a('tunggu', 1), B.a('warna', 'biru'))],
    ops: { tinggi: { n: 'tinggi air', num: 1, max: 12, unit: 'meter', run: (r, v) => { st.h = clamp(v, 0, 14); if (v > 12) r.note?.('Airnya sampai menggelitik awan.'); return r.wait(.3); } }, warna: { n: 'warna', warna: 1, run: (r, c) => { st.c = c; jets.forEach(j => j.material.color.set(WARNA[c])); return r.wait(.15); } }, bunyi: BUNYI('cebur'), tunggu: TUNGGU }, reset: () => { st.h = 1; }, tick: dt => { h += (st.h - h) * Math.min(1, dt * 4); jets.forEach((j, i) => { const q = Math.max(.05, h * (i ? .55 : 1) * (1 + Math.sin(G.t * 7 + i) * .05)); j.scale.set(1, q, 1); j.position.y = .9 + q / 2; }); if (h > 1.5 && Math.random() < dt * 9) spark(v3(-32, .9 + h, 26), [WARNA[st.c], '#ffffff'], 3, 2.4, .9); } }); return t;
}
function antena() {
  const x = 154, z = 30, g = new T.Group(); g.position.set(x, 0, z); mesh(geo.cyl(.6, 1.1, 3.4, 18), '#ffffff', 0, 1.7, 0, { p: g }); round(x, z, 1.1, 0, 3.4); const h = new T.Group(); h.position.y = 3.6; g.add(h); const dish = new T.Mesh(new T.SphereGeometry(2.6, 28, 10, 0, 6.3, 0, .95), new T.MeshStandardMaterial({ color: '#ffffff', side: T.DoubleSide, roughness: .4 })); dish.rotation.x = -2.2; dish.position.set(0, .9, 1.8); dish.castShadow = true; h.add(dish); mesh(geo.cyl(.05, .05, 1.8, 6), '#8d9ad0', 0, 1.1, 1, { p: h, rx: .9 }); const tip = mesh(geo.sph(.24, 12), '#ff9124', 0, 1.75, 1.7, { p: h, em: '#ff9124', ei: 0 }), st = { on: false }; const rings = [0, 1, 2].map(() => { const m = mesh(geo.tor(1, .05), '#ff9124', 0, 1.7, 2, { p: h, op: .6 }); m.rotation.x = .6; return m; });
  return thing({ id: 'antena', nama: 'Antena Sinyal', g, st, pos: v3(x, 3, z), lencana: v3(x, 8, z), dekat: 8, lihat: { d: 17, y: 2, atas: .2 }, def: [B.s(B.a('putar', 1), B.a('nyala'), B.a('tunggu', 2), B.a('mati'))], ops: { putar: { n: 'putar', num: 1, max: 8, unit: 'x 45°', run: async (r, v) => { const a = h.rotation.y; await r.tw(.4 * Math.max(1, v), k => h.rotation.y = a + v * Math.PI / 4 * k); } }, nyala: { n: 'kirim sinyal', run: r => { st.on = true; return r.wait(.2); } }, mati: { n: 'diam', run: r => { st.on = false; return r.wait(.2); } }, bunyi: BUNYI(), tunggu: TUNGGU }, reset: () => { st.on = false; }, tick: () => { tip.material.emissiveIntensity = st.on ? 1 : 0; rings.forEach((m, i) => { const k = (G.t * .7 + i / 3) % 1; m.visible = st.on; m.scale.setScalar(.3 + k * 2); m.position.set(0, 1.7 + k * 2.6, 2 + k * 3.4); m.material.opacity = .7 * (1 - k); }); } });
}

export function makeThings() {
  pintu('gerbang', 'Gerbang Data', 0, 88, 10, 6, '#2f7cf6', { def: [B.a('buka')], deco: (p, w, h) => { [['#ef4056', -2.4], ['#ffd02e', -.8], ['#25b36b', .8], ['#fb6fa9', 2.4]].forEach(([c, x]) => mesh(geo.box(1.1, .7, .3, .1), c, x, h + 1.5, .9, { p })); } });
  lift('menara', 'Lift Menara', 0, -27.9, 1.65, 14, '#ef4056', { def: [B.s(B.a('tunggu', 3), B.a('naik', 14), B.a('tunggu', 4), B.a('turun', 14))] });
  robot('loopi', 'Loopi', 'loopi', '#ff9124', 28, 20, 7, 7, [3, 3, 0], [B.s(B.u(4, B.a('maju', 2), B.a('kanan')), B.a('lompat'), B.a('bunyi'))], 'Bisakah Loopi menggambar segitiga? Kalau tidak bisa, kenapa?');
  jembatan(); palang();
  robot('kiko', 'Kiko', 'kurir', '#8a56ec', 151, 13, 8, 8, [0, 7, 0], [B.s(B.j('tembok', [B.a('kanan')], [B.a('maju', 1)]))], 'Kondisi tembok di depan membuat Kiko bisa berjalan tanpa hafalan.');
  plotter(); pintu('pintu', 'Pintu Perpustakaan', -113, 0, 9, 5, '#8a56ec', { sisi: 1, dekat: 9, def: [B.s(B.j('dekat', [B.a('buka')], [B.a('tutup')]))] });
  lift('rak', 'Lift Rak Buku', -138.5, -30.4, 1.7, 8, '#25b36b', { def: [B.s(B.a('tunggu', 3), B.a('naik', 8), B.a('tunggu', 4), B.a('turun', 8))] });
  robot('dodo', 'Dodo si Penari', 'nol', '#fb6fa9', -120, -130, 5, 5, [2, 2, 0], [B.s(B.u(4, B.a('lompat'), B.a('kanan')), B.a('maju', 1), B.a('kiri'), B.a('kiri'), B.a('maju', 1), B.a('bunyi'))], 'Susun koreografimu sendiri. Balok ulangi cocok untuk bagian reff.');
  lampu('lampu', 'Lampu Kota', [[-7.4, -6.4], [7.4, -6.4], [-7.4, 17], [7.4, 17], [-7.4, 32], [7.4, 32], [-7.4, 48], [7.4, 48]], 4.4, [B.s(B.j('malam', [B.a('nyala')], [B.a('mati')]))], v3(7.4, 2, 17), { lencana: v3(7.4, 6.4, 17) });
  lampu('rgb', 'Lampu Studio', [[106, -122], [108.5, -124.5]], 3.4, [B.s(B.a('warna', 'merah'), B.a('tunggu', 1), B.a('warna', 'hijau'), B.a('tunggu', 1), B.a('warna', 'biru'), B.a('tunggu', 1))], v3(107, 2, -123), { besar: 1, lencana: v3(107, 7.4, -123) });
  mancur(); antena();
}
