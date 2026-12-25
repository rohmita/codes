// Alat dasar: keadaan bersama, simpanan lokal, jam permainan, dan bunyi.
import * as T from 'three';

export const G = {
  t: 0, dt: 0, tasks: [], things: [], npcs: [], solids: [], dyn: [], pow: {},
  dialog: false, modal: false, editor: null, touch: matchMedia('(pointer:coarse)').matches,
};
export const $ = id => document.getElementById(id);
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export const dampAng = (a, b, l, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-l * dt));
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const num = (n, d = 2) => (+n.toFixed(d)).toLocaleString('id-ID', { maximumFractionDigits: d });
export const el = (tag, html = '', cls = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
// Acak berbenih supaya kota selalu sama di setiap perangkat.
export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- simpanan ---------- */
const KEY = 'stemcity7cyber';
const AWAL = {
  v: 1, hero: 'raka', ai: false, main: false, m: 0, s: 0, mem: [], cards: [], xp: 0, bugs: 0, progs: {}, built: [],
  colors: {}, seenQ: [], qLv: 1, streak: 0, refl: [], met: [], pos: null, tamat: false, buka: [], coba: {}, veh: [],
  set: { sound: 1, music: 1, voice: 0, quiz: 1, quality: 'auto' },
};
export let canSave = true;
function load() {
  try {
    localStorage.setItem(KEY + 't', '1'); localStorage.removeItem(KEY + 't');
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d && d.v === 1) return { ...structuredClone(AWAL), ...d, set: { ...AWAL.set, ...d.set } };
  } catch (e) { canSave = e instanceof SyntaxError; }
  return structuredClone(AWAL);
}
export const S = load();
let dirty = 0;
export const save = now => { if (now) { dirty = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { canSave = false; } } else dirty = dirty || 1; };
export const wipe = () => { try { localStorage.removeItem(KEY); } catch {} canSave = false; dirty = 0; };
export const flush = () => { if (dirty && (dirty += G.dt) > 2 && canSave) save(true); };
addEventListener('pagehide', () => canSave && dirty && save(true));

/* ---------- jam permainan: semua gerak memakai waktu dunia, jadi bisa dijeda ---------- */
export const ease = { io: k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, out: k => 1 - (1 - k) ** 3, in: k => k * k, lin: k => k,
  back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, bounce: k => { const n = 7.56, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; } };
export function tween(dur, fn, e = ease.io, tok) {
  return new Promise((res, rej) => G.tasks.push({ t: 0, dur: Math.max(dur, 1e-3), fn, e, tok, res, rej }));
}
export const wait = (s, tok) => tween(s, () => {}, ease.lin, tok);
export const STOP = Symbol('berhenti');
export function tick(dt) {
  const now = G.tasks; G.tasks = [];
  for (const k of now) {
    if (k.tok?.dead) { k.rej(STOP); continue; }
    k.t += dt * (k.tok?.speed || 1);
    const p = Math.min(1, k.t / k.dur);
    k.fn(k.e(p), p);
    if (p >= 1) k.res(); else G.tasks.push(k);
  }
}

/* ---------- bunyi ---------- */
let ac, master, musicBus, beat = 0, nextBeat = 0;
export function audioOn() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .16; musicBus.connect(master);
  } catch { ac = null; }
}
function note(f, t, d, type = 'sine', g = .3, bus = master, slide = 0) {
  const o = ac.createOscillator(), a = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(a).connect(bus); o.start(t); o.stop(t + d + .03);
}
function noise(t, d, g, f) {
  const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain();
  s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; a.gain.value = g; s.connect(q).connect(a).connect(master); s.start(t);
}
const FX = {
  klik: t => note(720, t, .06, 'triangle', .2), blok: t => { note(420, t, .05, 'square', .08); note(630, t + .04, .06, 'triangle', .15); },
  jalan: t => note(560, t, .07, 'triangle', .16), ya: t => [523, 659, 784].forEach((f, i) => note(f, t + i * .08, .22, 'triangle', .25)),
  salah: t => { note(330, t, .16, 'triangle', .22, master, .8); note(247, t + .14, .26, 'triangle', .22, master, .75); },
  ambil: t => [784, 1047, 1319, 1568].forEach((f, i) => note(f, t + i * .06, .2, 'sine', .2)),
  menang: t => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, t + i * .11, .34, 'triangle', .24)),
  ingat: t => [392, 494, 587, 740, 880, 1175].forEach((f, i) => note(f, t + i * .13, .9, 'sine', .16)),
  lompat: t => note(300, t, .18, 'sine', .22, master, 2.1), boing: t => { note(180, t, .4, 'sine', .3, master, 3); note(520, t + .12, .3, 'sine', .15, master, .4); },
  bonk: t => { noise(t, .12, .5, 900); note(150, t, .2, 'square', .12, master, .5); }, cebur: t => { noise(t, .5, .5, 1400); note(500, t + .1, .3, 'sine', .15, master, .3); },
  kwek: t => { note(620, t, .1, 'sawtooth', .12, master, .7); note(560, t + .16, .14, 'sawtooth', .12, master, .6); },
  mesin: t => { note(90, t, .35, 'sawtooth', .1, master, 2.4); }, tilulit: t => [880, 988, 1175, 988, 1319].forEach((f, i) => note(f, t + i * .1, .12, 'square', .07)),
  zetta: t => { note(880, t, .07, 'triangle', .13); note(1175, t + .07, .1, 'triangle', .13); }, buka: t => { noise(t, .35, .25, 700); note(196, t, .4, 'triangle', .18, master, 1.5); },
  teleport: t => { note(220, t, .8, 'sine', .22, master, 6); note(330, t + .1, .8, 'triangle', .1, master, 5); }, cekrek: t => { noise(t, .05, .4, 5000); noise(t + .09, .06, .4, 3500); },
};
export const sfx = n => { if (ac && S.set.sound) try { FX[n]?.(ac.currentTime); } catch {} };
const CH = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]];
export function musicTick() {
  if (!ac || !S.set.music || ac.state !== 'running') return;
  while (nextBeat < ac.currentTime + .25) {
    if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + .05;
    const fast = G.pow.musik > 0, bar = CH[(beat >> 4) % 4], s = beat % 16, hz = n => 261.63 * 2 ** (n / 12);
    if (s % 8 === 0) note(hz(bar[0] - 24), nextBeat, 1.1, 'triangle', .55, musicBus);
    if ([0, 3, 6, 10, 12, 14].includes(s) && (beat * 7919 >> 3) % 5) note(hz(bar[(beat * 31 >> 1) % 4] + 12), nextBeat, .5, 'sine', .42, musicBus);
    if (fast && s % 4 === 2) note(hz(bar[s % 3]), nextBeat, .12, 'square', .2, musicBus);
    beat++; nextBeat += fast ? .13 : .2;
  }
}
export function say(text) {
  if (!S.set.voice || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, '')); u.lang = 'id-ID'; u.pitch = 1.35; u.rate = 1.02;
  const vo = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('id')); if (vo) u.voice = vo;
  speechSynthesis.speak(u);
}
export const hush = () => window.speechSynthesis?.cancel();

/* ---------- warna ---------- */
export const WARNA = { merah: '#ef4056', jingga: '#ff9124', kuning: '#ffd02e', hijau: '#25b36b', toska: '#14b8b0', biru: '#2f7cf6', ungu: '#8a56ec', pink: '#fb6fa9', putih: '#ffffff', hitam: '#2c3350' };
export const SINONIM = { oranye: 'jingga', orange: 'jingga', 'merah muda': 'pink', 'merah jambu': 'pink', tosca: 'toska', cyan: 'toska', violet: 'ungu', emas: 'kuning' };
