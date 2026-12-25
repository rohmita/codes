// Semua suara dibuat dari WebAudio. Suara rimba makin ramai saat misi selesai.
import { S } from './store.js';
import { env, malam } from './langit.js';
import { P, riverD, CURUG } from './terrain.js';
import { clamp, dist2, pick } from './util.js';
let A = null, master, musikG, alamG, efekG, nAir, nAngin, nHujan, nRumah;
export const siapBunyi = () => {
  if (A) { if (A.state === 'suspended') A.resume(); return; }
  try {
    A = new (window.AudioContext || window.webkitAudioContext)(); master = A.createGain(); const k = A.createDynamicsCompressor(); master.connect(k); k.connect(A.destination);
    [musikG, alamG, efekG] = [0, 1, 2].map(() => { const g = A.createGain(); g.connect(master); return g; }); volume();
    const b = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * 0.97 + w * 0.03; d[i] = w * 0.25 + l * 2.2; }
    const loop = (type, f, q) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; const fl = A.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = A.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(alamG); s.start(); return { g, fl }; };
    nAir = loop('bandpass', 700, 0.5); nAngin = loop('lowpass', 340, 0.7); nHujan = loop('highpass', 1800, 0.3); nRumah = loop('lowpass', 90, 1);
  } catch { A = null; }
};
export function volume() { if (!A) return; const t = A.currentTime; master.gain.setTargetAtTime(S.opsi.suara, t, 0.05); musikG.gain.setTargetAtTime(S.opsi.musik * 0.5, t, 0.1); alamG.gain.setTargetAtTime(0.8, t, 0.1); efekG.gain.setTargetAtTime(0.7, t, 0.1); }
addEventListener('visibilitychange', () => { if (A) document.hidden ? A.suspend() : A.resume(); });
const nada = (f0, f1, dur, v = 0.2, tipe = 'sine', w = 0, out = efekG, pan = 0) => { if (!A) return; const t = A.currentTime + w, o = A.createOscillator(), g = A.createGain(); o.type = tipe; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); o.start(t); o.stop(t + dur + 0.05); };
const FX = {
  klik: () => nada(620, 900, 0.07, 0.12, 'triangle'), benar: () => [523, 659, 784].forEach((f, i) => nada(f, f, 0.22, 0.2, 'triangle', i * 0.08)), salah: () => { nada(300, 240, 0.18, 0.16, 'triangle'); nada(240, 190, 0.22, 0.14, 'triangle', 0.13); },
  poin: () => { nada(880, 1320, 0.12, 0.14); nada(1320, 1760, 0.16, 0.12, 'sine', 0.07); }, benih: () => [988, 1319, 1568].forEach((f, i) => nada(f, f * 1.01, 0.18, 0.13, 'sine', i * 0.06)), menang: () => [392, 523, 659, 784, 1047].forEach((f, i) => { nada(f, f, 0.5, 0.18, 'triangle', i * 0.12); nada(f / 2, f / 2, 0.6, 0.1, 'sine', i * 0.12); }),
  sihir: () => { for (let i = 0; i < 7; i++) nada(500 + i * 190, 900 + i * 210, 0.16, 0.07, 'sine', i * 0.045); }, lompat: () => nada(260, 520, 0.16, 0.12, 'triangle'), cebur: () => { nada(700, 120, 0.3, 0.2, 'sine'); nada(1400, 300, 0.2, 0.08, 'triangle', 0.05); }, foto: () => { nada(1800, 900, 0.05, 0.2, 'square'); nada(900, 1800, 0.05, 0.12, 'square', 0.09); },
  ping: () => { nada(2600, 1500, 0.5, 0.22); nada(1500, 1450, 0.7, 0.07, 'sine', 0.25); }, guntur: () => { nada(90, 32, 1.8, 0.7, 'sawtooth'); nada(60, 26, 2.4, 0.6, 'triangle', 0.2); }, mesin: () => { for (let i = 0; i < 4; i++) nada(120 + i * 60, 180 + i * 80, 0.13, 0.12, 'square', i * 0.1); }, klakson: () => { nada(440, 440, 0.2, 0.15, 'square'); nada(554, 554, 0.2, 0.12, 'square'); }, tidur: () => [660, 523, 392, 262].forEach((f, i) => nada(f, f * 0.98, 0.7, 0.14, 'sine', i * 0.35)), bicara: () => nada(520 + Math.random() * 300, 640 + Math.random() * 300, 0.06, 0.05, 'triangle'),
};
export const efek = n => { if (A && FX[n]) FX[n](); };
/* suara satwa: id zona -> kapan dan bunyinya */
const v = () => Math.random() * 1.4 - 0.7;
const SATWA = {
  jangkrik: { z: 'gerbang', ok: malam, j: 0.8, f: p => { for (let i = 0; i < 4; i++) nada(4300, 4250, 0.035, 0.025, 'sine', i * 0.055, alamG, p); } },
  berang: { z: 'dermaga', j: 5, f: p => { for (let i = 0; i < 3; i++) nada(1500, 2300, 0.08, 0.05, 'sine', i * 0.13, alamG, p); } },
  rangkong: { z: 'induk', ok: () => !malam(), j: 7, f: p => { for (let i = 0; i < 3; i++) { nada(420, 300, 0.22, 0.09, 'sawtooth', i * 0.32, alamG, p); } } },
  burung: { z: 'induk', ok: () => !malam(), j: 1.6, f: p => { const b = 2200 + Math.random() * 1600; for (let i = 0; i < 2 + Math.random() * 4; i++) nada(b * (1 + Math.random() * 0.3), b * (0.8 + Math.random() * 0.5), 0.09, 0.045, 'sine', i * 0.12, alamG, p); } },
  lebah: { z: 'bunga', ok: () => !malam() && env.rain < 0.4, j: 3, f: p => { nada(210, 235, 0.9, 0.03, 'sawtooth', 0, alamG, p); } },
  kelelawar: { z: 'gua', ok: malam, j: 2.4, f: p => { for (let i = 0; i < 5; i++) nada(6200, 4200, 0.03, 0.025, 'sine', i * 0.06, alamG, p); } },
  harimau: { z: 'kampung', ok: malam, j: 22, f: p => { nada(110, 62, 1.1, 0.16, 'sawtooth', 0, alamG, p); } },
  owa: { z: 'kampung', ok: () => env.t > 5 && env.t < 11, j: 11, f: p => { for (let i = 0; i < 5; i++) nada(520 + i * 70, 820 + i * 90, 0.34, 0.06, 'sine', i * 0.38, alamG, p); } },
  katak: { z: 'lereng', ok: () => env.rain > 0.3 || malam(), j: 1.3, f: p => { const b = 180 + Math.random() * 160; for (let i = 0; i < 3; i++) nada(b, b * 1.5, 0.11, 0.09, 'square', i * 0.17, alamG, p); } },
  elang: { z: 'gunung', ok: () => !malam(), j: 14, f: p => { nada(2700, 1700, 0.7, 0.05, 'sine', 0, alamG, p); nada(2500, 1500, 0.6, 0.04, 'sine', 0.9, alamG, p); } },
};
const nanti = {}; let mus = 0, langkah = 0;
const TANGGA = [262, 294, 330, 392, 440, 523, 587, 659];
export function updateBunyi(dt, pos, air) {
  if (!A || A.state !== 'running') return; const t = A.currentTime, g = env.gua;
  const dr = Math.min(Math.max(0, riverD(pos.x, pos.z)), 60), dc = dist2(pos.x, pos.z, CURUG.x, -145); const set = (n, x) => n && n.g.gain.setTargetAtTime(x, t, 0.3);
  set(nAir, g ? 0.02 : 0.2 * Math.exp(-dr / 14) + 0.5 * Math.exp(-dc / 38) + (pos.z > 300 ? 0.12 : 0)); set(nAngin, g ? 0.05 : 0.05 + env.wind * 0.22 + clamp((pos.y - 40) / 120) * 0.2); set(nHujan, g ? 0 : env.rain * 0.16); set(nRumah, g ? 0.5 : 0); void air;
  if (!g) for (const k in SATWA) { const s = SATWA[k]; nanti[k] = (nanti[k] ?? Math.random() * s.j) - dt; if (nanti[k] <= 0) { nanti[k] = s.j * (0.6 + Math.random() * 0.9); const pulih = s.z === 'gerbang' || S.pulih.includes(s.z); if (!pulih || (s.ok && !s.ok())) continue; const d = dist2(pos.x, pos.z, P[s.z].x, P[s.z].z); if (Math.random() < (S.tamat ? 1 : clamp(1.3 - d / 260, 0.12, 1))) s.f(v()); } }
  if (S.opsi.musik > 0.01) { mus -= dt; if (mus <= 0) { mus = malam() ? 0.62 : 0.46; langkah++; const kaya = 1 + S.pulih.length / 3; if (langkah % 16 === 0) langkah = 0; if (Math.random() < 0.34 + kaya * 0.09) { const f = pick(TANGGA) * (malam() ? 0.5 : 1); nada(f, f, 0.9, 0.15, 'triangle', 0, musikG, v() * 0.6); nada(f * 2, f * 2, 0.5, 0.05, 'sine', 0, musikG); } if (langkah % 8 === 0) nada([131, 98, 110, 87][(langkah / 8 + Math.floor(t / 8)) % 4 | 0], 80, 1.6, 0.17, 'sine', 0, musikG); } }
}
/* suara Zetta */
let suaraId = null; const cari = () => { try { suaraId = speechSynthesis.getVoices().find(x => /^id/i.test(x.lang) && x.localService) || null; /* hanya suara di perangkat, supaya mode tanpa AI tidak mengirim apa pun */ } catch { /* tidak ada */ } };
if ('speechSynthesis' in window) { cari(); try { speechSynthesis.addEventListener('voiceschanged', cari); } catch { /* lama */ } }
export const adaSuara = () => !!suaraId;
export function ucap(teks) { if (!S.opsi.bicara || !suaraId) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(teks); u.voice = suaraId; u.lang = 'id-ID'; u.pitch = 1.45; u.rate = 1.04; u.volume = S.opsi.suara; speechSynthesis.speak(u); } catch { /* diam saja */ } }
export const diam = () => { try { speechSynthesis.cancel(); } catch { /* diam */ } };
