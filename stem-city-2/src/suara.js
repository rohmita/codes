// Semua suara dibuat dengan Web Audio: nada bilah bertangga slendro, angin, hujan.
import { S } from './save.js';
let ac, master, angin, hujan, waktuNada = 0, langkahNada = 0;
const SL = [0, 2.4, 4.8, 7.2, 9.6].map(n => 220 * 2 ** (n / 12));
const nada = i => SL[((i % 5) + 5) % 5] * 2 ** Math.floor(i / 5);
export function mulaiSuara() {
  if (ac) { ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = S.set.suara ? .5 : 0; master.connect(ac.destination);
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const deru = (f, t) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const q = ac.createBiquadFilter(); q.type = t; q.frequency.value = f; const g = ac.createGain(); g.gain.value = 0; s.connect(q).connect(g).connect(master); s.start(); return { g, q }; }; angin = deru(420, 'lowpass'); hujan = deru(2600, 'highpass');
}
export function setSuara() { if (master) master.gain.setTargetAtTime(S.set.suara ? .5 : 0, ac.currentTime, .1); if (!S.set.bicara) window.speechSynthesis?.cancel(); }
function bilah(f, v = .2, pjg = 1.2, t = 0) { if (!ac) return; const n = ac.currentTime + t; for (const [k, a] of [[1, 1], [2.76, .32], [5.4, .12]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v * a, n + .006); g.gain.exponentialRampToValueAtTime(.0001, n + pjg / k ** .6); o.connect(g).connect(master); o.start(n); o.stop(n + pjg + .05); } }
function geser(a, b, d, v = .12, tp = 'sine') { if (!ac) return; const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = tp; o.frequency.setValueAtTime(a, n); o.frequency.exponentialRampToValueAtTime(b, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(master); o.start(n); o.stop(n + d); }
export const bunyi = {
  klik: () => bilah(nada(10), .08, .2), benar: () => [5, 7, 9, 10].forEach((n, i) => bilah(nada(n), .2, .9, i * .09)), salah: () => { bilah(nada(3), .16, .5); bilah(nada(1), .16, .7, .13); },
  menang: () => [5, 7, 8, 10, 12, 10, 12, 15].forEach((n, i) => bilah(nada(n), .22, 1.5, i * .12)), zetta: () => { geser(700, 1150, .09, .06); setTimeout(() => geser(1000, 1500, .08, .05), 90); }, sihir: () => [10, 12, 14, 15, 17].forEach((n, i) => bilah(nada(n), .09, .8, i * .05)),
  lompat: () => geser(280, 520, .16, .07), koin: () => { bilah(nada(14), .13, .5); bilah(nada(17), .13, .7, .07); }, guntur: () => { if (!ac) return; const g = hujan.g; geser(90, 28, 1.6, .5, 'triangle'); }, luncur: () => geser(110, 900, .55, .14, 'triangle'), mendarat: () => geser(190, 60, .2, .2, 'triangle'), gong: () => { bilah(82, .5, 4); bilah(83.5, .3, 4); },
};
export function perbaruiSuara(dt, { laju, hujanI, anginI, gelap, naik }) {
  if (!ac || !S.set.suara) return; const n = ac.currentTime; angin.g.gain.setTargetAtTime(Math.min(.3, laju / 27 * (naik ? .16 : .05) + anginI * .16), n, .2); angin.q.frequency.setTargetAtTime(300 + laju * 22 + anginI * 300, n, .2); hujan.g.gain.setTargetAtTime(hujanI * .07, n, .3);
  waktuNada -= dt; if (waktuNada <= 0) { const pola = gelap > .5 ? [0, null, 3, null, 2, null, 5, null, 4, null, null, 1] : [5, 7, null, 8, 7, null, 5, null, 3, 5, null, null, 7, 8, 10, null]; const p = pola[langkahNada % pola.length]; if (p !== null) bilah(nada(p) * .5, .035, 2.6); if (langkahNada % 8 === 0) bilah(nada(Math.floor(langkahNada / 8) % 3) * .25, .055, 4); langkahNada++; waktuNada = gelap > .5 ? .62 : .46; if (langkahNada % 64 > 47) waktuNada *= 2; }
}
let sv; const cariSuara = () => { const v = window.speechSynthesis?.getVoices() || []; sv = v.find(x => /^id/i.test(x.lang)) || null; };
if (window.speechSynthesis) { cariSuara(); window.speechSynthesis.onvoiceschanged = cariSuara; }
export function ucap(t, nadaS = 1.25) { if (!S.set.bicara || !S.set.suara || !window.speechSynthesis || !sv) return; window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[“”"]/g, '').replace(/ × /g, ' kali ').replace(/ : /g, ' banding ').replace(/m³/g, 'meter kubik').replace(/m²/g, 'meter persegi')); u.voice = sv; u.lang = 'id-ID'; u.pitch = nadaS; u.rate = 1.05; window.speechSynthesis.speak(u); }
