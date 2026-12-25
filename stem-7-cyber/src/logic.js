// Mesin balok perintah: susunan, penafsir langkah demi langkah, dan jendela penyunting.
import { G, S, $, el, esc, sfx, save, tween, wait, STOP, WARNA, clamp } from './core.js';
import { env } from './world.js';

let uid = 1;
export const B = {
  a: (op, v) => ({ op, v }), u: (n, ...body) => ({ op: 'ulangi', v: n, body }), s: (...body) => ({ op: 'selamanya', body }),
  j: (c, body, lain) => ({ op: 'jika', c: typeof c === 'string' ? { a: c } : c, body, lain: lain || [] }), set: (k, v) => ({ op: 'atur', k, v }), tam: (k, v) => ({ op: 'tambah', k, v }),
};
const JENIS = { ulangi: 'ulang', selamanya: 'ulang', jika: 'jika', atur: 'var', tambah: 'var' };
const KONTROL = { ulangi: 'ulangi', selamanya: 'selamanya', jika: 'jika', atur: 'atur', tambah: 'tambah' };
export const clone = p => p.map(n => { const o = { ...n, id: uid++ }; if (n.c) o.c = { ...n.c }; if (n.body) o.body = clone(n.body); if (n.lain) o.lain = clone(n.lain); return o; });
const bare = p => p.map(({ id, ...n }) => { if (n.body) n.body = bare(n.body); if (n.lain) n.lain = bare(n.lain); return n; });
export const hitung = p => p.reduce((s, n) => s + 1 + hitung(n.body || []) + hitung(n.lain || []), 0);
export const punya = (p, op) => p.some(n => n.op === op || punya(n.body || [], op) || punya(n.lain || [], op));

/* ---------- kondisi ---------- */
export const DUNIA = { dekat: { n: 'kamu dekat', f: t => G.P.pos.distanceTo(t.pos) < (t.dekat || 9) }, malam: { n: 'malam', f: () => env.sky > 1.5 }, siang: { n: 'siang', f: () => env.sky <= 1.5 }, hujan: { n: 'hujan', f: () => env.rain > 0 } };
const kondisi = t => t.misi?.conds || { ...DUNIA, ...t.conds };
const uji = (t, c) => { const K = kondisi(t), f = (k, n) => !!K[k]?.f(t) !== !!n, a = f(c.a, c.na); return !c.op ? a : c.op === 'dan' ? a && f(c.b, c.nb) : a || f(c.b, c.nb); };
const teksKondisi = (t, c) => { const K = kondisi(t), f = (k, n) => (n ? 'bukan ' : '') + (K[k]?.n || k); return f(c.a, c.na) + (c.op ? ` ${c.op === 'dan' ? 'DAN' : 'ATAU'} ` + f(c.b, c.nb) : ''); };

/* ---------- penafsir ---------- */
export class Bug extends Error {}
export class Run {
  constructor(t, prog, o = {}) { this.t = t; this.prog = prog; this.speed = o.speed || 1; this.step = !!o.step; this.ui = o.ui; this.vars = {}; this.n = 0; this.max = o.max || 260; this.dead = false; this.free = !!o.free; this.last = null; }
  stop() { this.dead = true; this.go?.(); }
  val(v) { return typeof v === 'string' && v[0] === '$' ? this.vars[v.slice(1)] ?? 0 : v ?? 1; }
  tw(d, f, e) { return tween(d, f, e, this); }
  wait(s) { return wait(s, this); }
  note(s) { this.ui?.note(s, this.last); }
  async run() { if (this.t.misi?.main && this.ui) await this.t.misi.main(this, this.prog); else await this.block(this.prog); }
  async block(l) { for (const n of l) await this.one(n); }
  async one(n) {
    if (this.dead) throw STOP; this.last = n.id;
    if (!this.free && ++this.n > this.max) throw new Bug('Aku sudah berputar ratusan kali dan mulai pusing. Coba kurangi pengulangannya.');
    if (this.step) { this.ui?.light(n.id, true); await new Promise(r => this.go = r); this.go = null; if (this.dead) throw STOP; }
    this.ui?.light(n.id); const V = this.val(n.v);
    if (n.op === 'ulangi') { const k = clamp(Math.round(V), 0, 99); for (let i = 0; i < k; i++) { this.ui?.count(n.id, i + 1, k); await this.block(n.body); await this.jeda(n, .06); } this.ui?.count(n.id); return; }
    if (n.op === 'selamanya') { for (;;) { await this.block(n.body); await this.jeda(n, n.body.length ? .12 : .5); if (this.ui && !this.free) this.n++; } }
    if (n.op === 'jika') { const y = uji(this.t, n.c); this.ui?.count(n.id, y ? 'ya' : 'tidak'); await this.jeda(n, .3); await this.block(y ? n.body : n.lain); this.ui?.count(n.id); return; }
    if (n.op === 'atur' || n.op === 'tambah') { this.vars[n.k] = clamp(n.op === 'atur' ? V : (this.vars[n.k] || 0) + V, -99, 99); this.ui?.vars(this.vars); return this.jeda(n, .25); }
    const o = this.t.ops[n.op]; if (!o) return; if (o.num || o.warna) await o.run(this, V); else await o.run(this); if (this.dead) throw STOP;
  }
  jeda(n, s) { if (this.dead) throw STOP; return this.wait(this.ui ? s : Math.max(s, .1)); }
}

/* ---------- membaca program sebagai kalimat ---------- */
export function baca(t, p) {
  const v = x => typeof x === 'string' && x[0] === '$' ? `sebanyak ${x.slice(1)}` : x;
  const f = l => l.map(n => {
    if (n.op === 'ulangi') return `ulangi ${v(n.v)} kali: (${f(n.body) || 'tidak ada apa-apa'})`; if (n.op === 'selamanya') return `selamanya: (${f(n.body) || 'tidak ada apa-apa'})`;
    if (n.op === 'jika') return `jika ${teksKondisi(t, n.c)}, maka ${f(n.body) || 'diam'}${n.lain.length ? `, jika tidak, ${f(n.lain)}` : ''}`;
    if (n.op === 'atur') return `isi ${n.k} dengan ${v(n.v)}`; if (n.op === 'tambah') return `tambah ${n.k} dengan ${v(n.v)}`;
    const o = t.ops[n.op]; return o ? o.n + (o.num ? ` ${v(n.v)}${o.unit ? ' ' + o.unit : ''}` : o.warna ? ` ${n.v}` : '') : n.op;
  }).join(', lalu ');
  return f(p);
}

/* ---------- program otomatis benda bebas ---------- */
export const kunci = t => t.misi ? 'm' + t.misi.id : t.id;
export const progOf = t => clone(S.progs[kunci(t)] || t.misi?.awal || t.def || []);
export function autoStart(t) {
  autoStop(t); if (t.misi || t.beku || G.editor?.t === t) return; const p = progOf(t); if (!p.length) return;
  const r = t.auto = new Run(t, p, { free: true }); r.run().then(() => { if (t.auto === r) t.done = true; }).catch(e => { if (e !== STOP) console.warn(t.id, e.message); });
}
export function autoStop(t) { if (t.auto) { t.auto.stop(); t.auto = null; } t.done = false; }
export function thingsTick() { for (const t of G.things) { const d = t.pos.distanceTo(G.P.pos), on = d < (t.jauh || 110); if (on && !t.auto && !t.misi && G.editor?.t !== t && !G.jeda) { t.reset?.(true); autoStart(t); } else if (!on && t.auto && d > (t.jauh || 110) + 12) autoStop(t); } }

/* ---------- penyunting ---------- */
let ed = null;
const IK = { up: '<path d="M12 19V5M6 11l6-6 6 6"/>', dn: '<path d="M12 5v14M6 13l6 6 6-6"/>', cp: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>', rm: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>' };
const ic = k => `<svg class="i" viewBox="0 0 24 24">${IK[k]}</svg>`;
export function openEditor(t, onDone) {
  if (G.editor) closeEditor(true); autoStop(t); t.reset?.(false);
  const M = t.misi, prog = progOf(t); G.editor = ed = { t, prog, onDone, run: null, sel: null, cur: { list: prog, i: prog.length }, coba: 0 }; document.body.classList.add('ed'); const E = $('ed'); E.hidden = false;
  E.innerHTML = `<header><div><h2>${esc(t.nama)}</h2><p>${M ? esc(M.soal) : 'Benda ini milikmu. Susun baloknya, lalu lihat apa yang terjadi.'}</p></div><button class="x" id="edX" aria-label="Tutup"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <div id="edInfo"><span id="edN"></span><span id="edV"></span></div><div id="edP" role="list" aria-label="Program"></div><p id="edM" role="status"></p>
    <div id="edB"><button class="bt ok" id="edGo">Jalankan</button><button class="bt" id="edSt">Selangkah</button><button class="bt l" id="edRs">Dari awal</button></div>
    <div id="edPal" aria-label="Pilihan balok"></div><div id="edZ"><button class="bt l" id="edH">Tanya Zetta</button><button class="bt l" id="edBaca">Bacakan</button>${M ? '' : '<button class="bt l" id="edDef">Program awal</button>'}</div>`;
  $('edX').onclick = () => closeEditor(); $('edGo').onclick = () => jalan(false); $('edSt').onclick = () => jalan(true); $('edRs').onclick = () => { henti(); t.reset?.(false); pesan(''); sfx('klik'); };
  $('edH').onclick = petunjuk; $('edBaca').onclick = () => { const s = baca(t, ed.prog); pesan(s ? 'Program ini berkata: ' + s + '.' : 'Programnya masih kosong.', 'z'); };
  if (!M) $('edDef').onclick = () => { delete S.progs[t.id]; ed.prog = progOf(t); ed.cur = { list: ed.prog, i: ed.prog.length }; henti(); t.reset?.(false); gambar(); save(); };
  palet(); gambar(); pesan(M ? M.sapa || '' : ''); sfx('buka'); G.onEditor?.(t);
}
export function closeEditor(silent) {
  if (!ed) return; const { t } = ed; henti(); simpan(); $('ed').hidden = true; $('ed').innerHTML = ''; document.body.classList.remove('ed'); G.editor = ed = null; G.onEditor?.(null); t.reset?.(!!t.misi); if (!silent) sfx('klik');
}
const simpan = () => { S.progs[kunci(ed.t)] = bare(ed.prog); save(); };
const pesan = (s, c = '') => { const p = $('edM'); if (!p) return; p.textContent = s; p.className = c; };
function henti() { if (ed?.run) { ed.run.stop(); ed.run = null; } tombol(); lampu(null); }
const tombol = () => { if (!$('edGo')) return; const r = ed?.run; $('edGo').textContent = r && !r.step ? 'Berhenti' : 'Jalankan'; $('ed').classList.toggle('run', !!r); };
const lampu = (id, tunggu) => { document.querySelectorAll('#edP .on').forEach(e => e.classList.remove('on', 'tg')); if (id == null) return; const e = document.querySelector(`#edP [data-id="${id}"]`); if (e) { e.classList.add('on'); tunggu && e.classList.add('tg'); e.firstElementChild.scrollIntoView({ block: 'nearest' }); } };
const UI = {
  light: (id, w) => { lampu(id, w); if (!w) sfx('jalan'); }, note: (s, id) => { pesan(s, 'b'); const e = document.querySelector(`#edP [data-id="${id}"]`); if (e) e.classList.add('bug'); },
  count: (id, a, b) => { const e = document.querySelector(`#edP [data-id="${id}"] .hit`); if (e) e.textContent = a === undefined ? '' : b ? `${a} dari ${b}` : a; },
  vars: v => { const e = $('edV'); if (e) e.innerHTML = Object.entries(v).map(([k, x]) => `<b>${k}</b> berisi ${x}`).join(', '); },
};
async function jalan(step) {
  if (!ed) return; const { t } = ed; let r = ed.run;
  if (r) { if (step) { r.step = true; r.go?.(); } else if (r.step) { r.step = false; r.go?.(); tombol(); } else { henti(); pesan('Dihentikan.'); } return; }
  if (!ed.prog.length) { pesan('Belum ada balok. Ketuk salah satu balok di bawah.', 'b'); sfx('salah'); return; }
  simpan(); document.querySelectorAll('#edP .bug').forEach(e => e.classList.remove('bug')); $('edV').innerHTML = ''; await t.reset?.(false); if (!ed) return; pesan('');
  r = ed.run = new Run(t, ed.prog, { step, ui: UI, speed: G.cepatProg || 1.25 }); tombol(); if (step) queueMicrotask(() => r.go?.());
  let err = null; try { await r.run(); await r.wait(.35); } catch (e) { if (e === STOP) return; if (!(e instanceof Bug)) console.error(e); err = e instanceof Bug ? e.message : 'Ada yang macet. Coba ulang dari awal.'; }
  if (!ed || ed.run !== r) return; const last = r.last; ed.run = null; tombol(); lampu(null); if (!t.misi) { pesan(err || 'Selesai. Program ini tetap berjalan saat jendela ditutup.', err ? 'b' : 'o'); return; }
  const h = err || t.misi.cek(t, r, ed.prog);
  if (h === true) {
    sfx('menang'); const k = 'm' + t.misi.id, bug = S.coba[k] || 0; if (bug) { S.bugs++; delete S.coba[k]; } pesan(bug ? 'Berhasil! Kamu menemukan dan memperbaiki bug-nya.' : t.misi.pas || 'Berhasil!', 'o'); G.onBug?.(!!bug); $('ed').classList.add('done'); const me = ed; const f = ed.onDone; setTimeout(() => { if (ed === me) { closeEditor(true); f?.(); } }, 1700); save();
  } else { sfx('salah'); const k = 'm' + t.misi.id; S.coba[k] = (S.coba[k] || 0) + 1; ed.coba++; save(); pesan(h, 'b'); UI.note(h, last); G.onGagal?.(ed.coba); if (ed.coba >= 2) $('edH').classList.add('hit'); }
}
let tahap = {};
function petunjuk() {
  const m = ed.t.misi; sfx('zetta'); $('edH').classList.remove('hit'); if (!m) return pesan(ed.t.ide || 'Coba balok jika dengan kondisi malam, lalu minta aku membuat malam.', 'z');
  const i = tahap[m.id] = (tahap[m.id] ?? -1) + 1; if (i < m.petunjuk.length) return pesan(m.petunjuk[i], 'z');
  pesan('Mau kutunjukkan satu contoh? Kamu tetap yang menjalankannya.', 'z'); const b = el('button', 'Tunjukkan contoh', 'bt'); b.onclick = () => { ed.prog = clone(m.contoh); ed.cur = { list: ed.prog, i: ed.prog.length }; henti(); gambar(); pesan('Ini salah satu caranya. Jalankan selangkah untuk melihat tugas tiap balok.', 'z'); }; $('edM').append(' ', b);
}

function palet() {
  const { t } = ed, M = t.misi, P = $('edPal'), vars = M ? M.vars : t.vars, add = (op, kls, label) => { const b = el('button', label, 'blk ' + kls); b.dataset.op = op; b.onpointerdown = e => tarik(e, () => baru(op), null, b); b.onclick = e => { if (e.detail === 0) sisip(baru(op)); }; P.append(b); };
  for (const k in t.ops) if (!M?.ops || M.ops.includes(k)) add(k, 'aksi', esc(t.ops[k].n)); if (!M || M.ulang !== 0) add('ulangi', 'ulang', 'ulangi'); if (!M) add('selamanya', 'ulang', 'selamanya'); if (!M || M.conds) add('jika', 'jika', 'jika … maka'); if (vars?.length) { add('atur', 'var', 'atur'); add('tambah', 'var', 'tambah'); }
}
function baru(op) { const { t } = ed, vars = (t.misi ? t.misi.vars : t.vars) || [], n = { op, id: uid++ }, o = t.ops[op]; if (op === 'ulangi') Object.assign(n, { v: 2, body: [] }); else if (op === 'selamanya') n.body = []; else if (op === 'jika') Object.assign(n, { c: { a: Object.keys(kondisi(t))[0] }, body: [], lain: [] }); else if (op === 'atur') Object.assign(n, { k: vars[0], v: 1 }); else if (op === 'tambah') Object.assign(n, { k: vars[0], v: 1 }); else if (o.num) n.v = 1; else if (o.warna) n.v = 'merah'; return n; }
function sisip(n, at = ed.cur) {
  const M = ed.t.misi; if (M?.maks && hitung(ed.prog) + 1 > M.maks) { pesan(`Tempatnya hanya cukup untuk ${M.maks} balok. Adakah bagian yang berulang?`, 'b'); sfx('salah'); return; }
  henti(); at.list.splice(at.i, 0, n); ed.cur = n.body ? { list: n.body, i: 0 } : { list: at.list, i: at.i + 1 }; ed.sel = n.id; sfx('blok'); simpan(); gambar();
}
let slots = [];
function gambar() {
  if (!ed) return; const P = $('edP'), y = P.scrollTop; P.innerHTML = ''; slots = []; daftar(ed.prog, P); P.scrollTop = y; const M = ed.t.misi, k = hitung(ed.prog); $('edN').textContent = M?.maks ? `${k} dari ${M.maks} balok` : `${k} balok`; $('edN').className = M?.maks && k >= M.maks ? 'penuh' : '';
  P.querySelector('.slot.cur')?.scrollIntoView({ block: 'nearest' });
}
function daftar(list, box) {
  const slot = i => { const s = el('button', '', 'slot' + (ed.cur.list === list && ed.cur.i === i ? ' cur' : '') + (!list.length ? ' ksg' : '')); s.setAttribute('aria-label', 'Taruh balok di sini'); if (!list.length) s.textContent = list === ed.prog ? 'Ketuk balok di bawah untuk mulai' : 'taruh balok di sini'; s.onclick = () => { ed.cur = { list, i }; ed.sel = null; gambar(); }; box.append(s); slots.push({ s, list, i }); };
  slot(0); list.forEach((n, i) => { box.append(balok(n, list, i)); slot(i + 1); });
}
function angka(n, o = {}) {
  const w = el('span', '', 'ang'), vars = (ed.t.misi ? ed.t.misi.vars : ed.t.vars) || [], isV = typeof n.v === 'string', set = v => { n.v = v; henti(); simpan(); gambar(); sfx('klik'); }, mx = o.max || 20;
  if (!isV) { const a = el('button', '−'), c = el('button', '+'); a.setAttribute('aria-label', 'Kurangi'); c.setAttribute('aria-label', 'Tambah'); a.onclick = () => set(Math.max(o.min ?? 1, n.v - 1)); c.onclick = () => set(Math.min(mx, n.v + 1)); w.append(a, el('b', n.v), c); } else w.append(el('b', n.v.slice(1), 'vr'));
  const vs = vars.filter(v => !(n.op === 'atur' && v === n.k)); if (vs.length && o.v !== 0) { const b = el('button', isV ? 'angka' : 'variabel', 'gt'); b.onclick = () => set(isV ? 1 : '$' + vs[0]); w.append(b); } return w;
}
const pilih = (opts, val, f, lab) => { const s = el('select'); s.setAttribute('aria-label', lab); for (const [k, n] of opts) { const o = el('option', esc(n)); o.value = k; s.append(o); } s.value = val; s.onchange = () => { f(s.value); henti(); simpan(); gambar(); sfx('klik'); }; return s; };
function balok(n, list, i) {
  const { t } = ed, o = t.ops[n.op], kls = JENIS[n.op] || 'aksi', w = el('div', '', `bk ${kls}${ed.sel === n.id ? ' sel' : ''}`), h = el('div', '', 'hd'); w.dataset.id = n.id; w.setAttribute('role', 'listitem'); w.append(h);
  const lab = el('span', esc(o ? o.n : KONTROL[n.op] || n.op), 'lb'); h.append(lab); if (o?.num) { h.append(angka(n, o)); if (o.unit) h.append(el('span', o.unit, 'sat')); }
  if (o?.warna) { const q = pilih(Object.keys(WARNA).map(k => [k, k]), n.v, v => n.v = v, 'Warna'); q.style.setProperty('--sw', WARNA[n.v]); q.classList.add('sw'); h.append(q); }
  if (n.op === 'ulangi') h.append(angka(n, { max: 20 }), el('span', 'kali', 'sat')); if (n.op === 'atur' || n.op === 'tambah') { const vs = (t.misi ? t.misi.vars : t.vars) || []; h.append(vs.length > 1 ? pilih(vs.map(v => [v, v]), n.k, v => n.k = v, 'Variabel') : el('b', n.k, 'vr'), el('span', n.op === 'atur' ? '=' : 'sebanyak', 'sat'), angka(n, { min: n.op === 'atur' ? 0 : -9, max: 20 })); }
  if (n.op === 'jika') { const K = Object.entries(kondisi(t)).map(([k, c]) => [k, c.n]), c = n.c, neg = k => { const b = el('button', 'bukan', 'neg' + (c[k] ? ' ya' : '')); b.setAttribute('aria-pressed', !!c[k]); b.onclick = () => { c[k] = !c[k]; henti(); simpan(); gambar(); sfx('klik'); }; return b; };
    h.append(neg('na'), pilih(K, c.a, v => c.a = v, 'Kondisi')); if (K.length > 1) { h.append(pilih([['', 'saja'], ['dan', 'DAN'], ['atau', 'ATAU']], c.op || '', v => { c.op = v || null; if (v && !c.b) c.b = K.find(k => k[0] !== c.a)[0]; }, 'Penghubung')); if (c.op) h.append(neg('nb'), pilih(K, c.b, v => c.b = v, 'Kondisi kedua')); } }
  h.append(el('span', '', 'hit'));
  if (ed.sel === n.id) { const q = el('span', '', 'alt'), f = (k, l, g) => { const b = el('button', ic(k)); b.setAttribute('aria-label', l); b.onclick = e => { e.stopPropagation(); henti(); g(); simpan(); gambar(); sfx('klik'); }; q.append(b); }; f('up', 'Naikkan', () => { if (i) { list.splice(i, 1); list.splice(i - 1, 0, n); } }); f('dn', 'Turunkan', () => { if (i < list.length - 1) { list.splice(i, 1); list.splice(i + 1, 0, n); } }); f('cp', 'Gandakan', () => { const M = t.misi; if (M?.maks && hitung(ed.prog) + hitung([n]) > M.maks) return pesan(`Tempatnya hanya cukup untuk ${M.maks} balok.`, 'b'); list.splice(i + 1, 0, clone([n])[0]); }); f('rm', 'Hapus', () => { list.splice(i, 1); ed.cur = { list, i }; }); h.append(q); }
  h.onclick = e => { if (e.target.closest('button,select')) return; ed.sel = ed.sel === n.id ? null : n.id; ed.cur = { list, i: i + 1 }; gambar(); }; h.onpointerdown = e => { if (!e.target.closest('button,select')) tarik(e, () => n, { list, n }, w); };
  if (n.body) { const b = el('div', '', 'isi'); daftar(n.body, b); w.append(b); if (n.op === 'jika') { w.append(el('div', 'jika tidak', 'md')); const c = el('div', '', 'isi'); daftar(n.lain, c); w.append(c); } w.append(el('div', '', 'ft')); } return w;
}
// Seret balok dengan jari atau tetikus; ketuk juga bisa.
function tarik(e, mk, src, vis) {
  if (e.button) return; const x0 = e.clientX, y0 = e.clientY; let gh = null, best = null, pal = !src;
  const mv = q => {
    if (!ed) return up(q);
    if (!gh) { const dx = Math.abs(q.clientX - x0), dy = Math.abs(q.clientY - y0); if (Math.hypot(dx, dy) < 9) return; if (q.pointerType === 'touch' && !pal && dy < 0) return; gh = vis.cloneNode(true); gh.classList.add('gh'); gh.style.width = Math.min(260, vis.offsetWidth) + 'px'; document.body.append(gh); document.body.classList.add('drag'); if (src) vis.classList.add('src'); }
    q.preventDefault(); gh.style.transform = `translate(${q.clientX - 24}px,${q.clientY - 20}px)`; best = null; let bd = 70; const box = $('edP').getBoundingClientRect(); for (const s of slots) { if (src && vis.contains(s.s)) continue; const r = s.s.getBoundingClientRect(), d = Math.hypot(Math.max(0, r.left - q.clientX, q.clientX - r.right) * .5, r.top + r.height / 2 - q.clientY); s.s.classList.remove('tj'); if (d < bd && q.clientX > box.left - 20 && q.clientX < box.right + 20) { bd = d; best = s; } } best?.s.classList.add('tj');
  };
  const up = q => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.body.classList.remove('drag');
    if (!gh) { if (pal && q.type === 'pointerup') sisip(mk()); return; } gh.remove(); const supp = ev => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', supp, { capture: true, once: true }); setTimeout(() => removeEventListener('click', supp, true), 60); if (!ed) return;
    if (q.type === 'pointercancel') return gambar();
    if (!src) { if (best) sisip(mk(), best); else gambar(); return; }
    const j = src.list.indexOf(src.n); if (best) { henti(); src.list.splice(j, 1); best.list.splice(best.list === src.list && best.i > j ? best.i - 1 : best.i, 0, src.n); sfx('blok'); } else { const r = $('edP').getBoundingClientRect(); if (q.clientY > r.bottom || q.clientX < r.left - 30 || q.clientX > r.right + 30) { henti(); src.list.splice(j, 1); sfx('klik'); } } ed.cur = { list: ed.prog, i: ed.prog.length }; simpan(); gambar();
  };
  addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
addEventListener('keydown', e => { if (ed && ed.sel && (e.key === 'Delete' || e.key === 'Backspace') && !e.target.closest('input,select')) { const f = l => { const i = l.findIndex(n => n.id === ed.sel); if (i >= 0) { l.splice(i, 1); ed.cur = { list: l, i }; return true; } return l.some(n => f(n.body || []) || f(n.lain || [])); }; if (f(ed.prog)) { ed.sel = null; henti(); simpan(); gambar(); sfx('klik'); } } });
export const edState = () => ed;
export const setProg = p => { ed.prog = clone(p); ed.cur = { list: ed.prog, i: ed.prog.length }; henti(); simpan(); gambar(); };
export { jalan as jalankan };
