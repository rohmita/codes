// Suara prosedural (tanpa berkas): efek, mesin, hujan, musik bergaya gamelan, dan ucapan Zetta.
import { S } from './save.js';
import { G, clamp } from './kit.js';
let ac, induk, mGas, mGain, hGain, tMusik = 0, langkahM = 0, suara = null;
export function nyalakan() {
  if (ac) { ac.resume?.(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  induk = ac.createGain(); induk.gain.value = .55; induk.connect(ac.destination);
  mGas = ac.createOscillator(); mGas.type = 'triangle'; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; mGain = ac.createGain(); mGain.gain.value = 0; mGas.connect(f).connect(mGain).connect(induk); mGas.start();
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(); n.buffer = b; n.loop = true; const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1700; nf.Q.value = .4; hGain = ac.createGain(); hGain.gain.value = 0; n.connect(nf).connect(hGain).connect(induk); n.start();
}
const nada = (f, t, d, v = .16, tipe = 'sine', f2) => { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = tipe; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(g).connect(induk); o.start(s); o.stop(s + d + .05); };
const FX = {
  klik: () => nada(660, 0, .07, .09), benar: () => [523, 659, 784].forEach((f, i) => nada(f, i * .08, .3)), salah: () => { nada(260, 0, .2, .12, 'triangle', 200); }, menang: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nada(f, i * .11, .4, .15)), ambil: () => { nada(880, 0, .12); nada(1320, .07, .25); },
  sihir: () => [440, 587, 740, 988, 1175].forEach((f, i) => nada(f, i * .05, .5, .08, 'triangle')), lompat: () => nada(300, 0, .18, .09, 'sine', 620), langkah: () => nada(130 + Math.random() * 40, 0, .05, .045, 'triangle', 80), benturan: () => { nada(120, 0, .2, .16, 'triangle', 60); nada(420, .02, .08, .05, 'square'); }, zetta: () => { nada(900, 0, .07, .06); nada(1250, .06, .09, .06); }, roket: () => { for (let i = 0; i < 26; i++) nada(60 + Math.random() * 60, i * .22, .5, .16, 'sawtooth', 45); }, dor: () => nada(200, 0, .5, .1, 'triangle', 50),
};
export const bunyi = n => { if (ac && S.set.suara) try { FX[n]?.(); } catch { /* audio ditutup */ } };
// Slendro kira-kira; pola tabuhan pelan
const SL = [261.6, 300.5, 345.2, 396.6, 455.6], POLA = [0, 2, 4, 2, 3, 1, 4, 0, 2, 3, 0, 1, 4, 3, 2, 0];
export function perbarui(dt, pl) {
  if (!ac) return; const t = ac.currentTime, on = S.set.suara; const k = pl.naik;
  mGain.gain.setTargetAtTime(on && k ? .035 + clamp(Math.abs(k.v) / 60, 0, .06) : on && pl.jetNyala ? .06 : 0, t, .1); mGas.frequency.setTargetAtTime(k ? 65 + Math.abs(k.v) * 7 : 150, t, .08);
  hGain.gain.setTargetAtTime(on ? G.langit.hujan * .13 + Math.max(0, G.langit.angin - .3) * .05 : 0, t, .3);
  if (S.set.musik && !document.hidden && (tMusik -= dt) <= 0) { tMusik = G.langit.malam > .5 ? .72 : .52; const n = SL[POLA[langkahM % 16]]; nada(n, 0, 1.8, .03); nada(n * 2.76, 0, .5, .007); if (langkahM % 4 === 0) nada(n / 2, 0, 2.6, .035); if (langkahM % 16 === 0) { nada(98, 0, 4.5, .06); nada(98.8, 0, 4.5, .045); } if (Math.random() < .3) nada(SL[Math.random() * 5 | 0] * 2, tMusik / 2, .9, .016); langkahM++; }
}
const cariSuara = () => { try { const v = speechSynthesis.getVoices(); suara = v.find(x => /^id([-_]|$)/i.test(x.lang)) || null; } catch { suara = null; } };
if ('speechSynthesis' in window) { cariSuara(); try { speechSynthesis.addEventListener('voiceschanged', cariSuara); } catch { /* peramban lama */ } }
export const adaSuara = () => !!suara;
export function ucap(teks, tinggi = 1.45) {
  if (!('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); if (!S.set.ucap || !suara) return; const u = new SpeechSynthesisUtterance(teks.replace(/×/g, ' kali ').replace(/H2O/g, 'H dua O')); u.voice = suara; u.lang = 'id-ID'; u.pitch = tinggi; u.rate = 1.06; u.volume = .9; speechSynthesis.speak(u); } catch { /* diblokir */ }
}
export const diam = () => { try { speechSynthesis.cancel(); } catch { /* tidak ada */ } };
