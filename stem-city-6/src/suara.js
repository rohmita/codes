// Bunyi dan musik yang dibuat langsung oleh peramban.
import { G, S, pilih } from './core.js';
let A, induk, musik, gema, tMusik = 0, langkah = 0, timer;
export function bangunkan() {
  try {
    if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); induk = A.createGain(); induk.gain.value = .5; induk.connect(A.destination); musik = A.createGain(); musik.gain.value = .3; gema = A.createDelay(1); gema.delayTime.value = .34; const f = A.createGain(); f.gain.value = .36; musik.connect(induk); musik.connect(gema); gema.connect(f); f.connect(gema); f.connect(induk); timer = setInterval(putar, 260); }
    if (A.state === 'suspended') A.resume();
  } catch { A = null; }
}
function nada(f, d, tipe = 'sine', v = .2, t = 0, ke, out) {
  if (!A) return; try { const w = A.currentTime + t, o = A.createOscillator(), g = A.createGain(); o.type = tipe; o.frequency.setValueAtTime(f, w); if (ke) o.frequency.exponentialRampToValueAtTime(ke, w + d); g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(v, w + .012); g.gain.exponentialRampToValueAtTime(.0008, w + d); o.connect(g); g.connect(out || induk); o.start(w); o.stop(w + d + .05); } catch { /* bunyi bukan hal penting */ }
}
const BUNYI = {
  klik: () => nada(640, .07, 'triangle', .14), ambil: () => { nada(880, .1, 'triangle', .18); nada(1320, .16, 'triangle', .16, .07); }, ya: () => [523, 659, 784].forEach((f, i) => nada(f, .2, 'triangle', .18, i * .08)), salah: () => { nada(300, .16, 'sine', .2); nada(240, .24, 'sine', .2, .13); },
  menang: () => [523, 659, 784, 1047, 1319].forEach((f, i) => nada(f, .42, 'triangle', .17, i * .1)), kecil: () => { nada(1400, 1.3, 'sine', .2, 0, 140); nada(700, 1.3, 'triangle', .1, .05, 70); }, besar: () => { nada(140, 1.3, 'sine', .2, 0, 1400); nada(70, 1.3, 'triangle', .1, .05, 700); },
  lompat: () => nada(260, .16, 'sine', .16, 0, 540), tetes: () => nada(900, .13, 'sine', .22, 0, 1700), gabung: () => { nada(500, .22, 'sine', .25, 0, 180); nada(900, .15, 'sine', .15, .12, 1500); }, ikat: () => { nada(392, .3, 'triangle', .2); nada(587, .4, 'triangle', .2, .07); }, tolak: () => nada(160, .14, 'square', .06), belah: () => nada(420 + Math.random() * 300, .12, 'sine', .16, 0, 900),
  celup: () => { nada(420, .3, 'sine', .2, 0, 120); }, pindai: () => nada(520, .5, 'sine', .12, 0, 1560), sihir: () => [784, 988, 1175, 1568].forEach((f, i) => nada(f, .3, 'sine', .12, i * .05)), mesin: () => nada(90, .5, 'sawtooth', .07, 0, 180)
};
export const bunyi = k => { if (S.set.suara && A && !document.hidden) BUNYI[k]?.(); };
const TANGGA = { dapur: [262, 294, 330, 392, 440], kebun: [294, 330, 370, 440, 494], tetes: [233, 277, 311, 349, 415], daun: [349, 392, 440, 523, 587], tanah: [147, 175, 196, 220, 262], molekul: [330, 392, 466, 587, 698] };
function putar() {
  if (!S.set.musik || document.hidden || !G.main || !A) return; const g = TANGGA[G.namaTempat || 'dapur']; langkah++;
  if (langkah % 16 === 1) for (const k of [0, 2, 4]) nada(g[k] / 2, 4.4, 'sine', .07, 0, null, musik);
  if (langkah % 2 === 0 && Math.random() < .52) nada(pilih(g) * (Math.random() < .3 ? 2 : 1), .9, G.namaTempat === 'molekul' ? 'sine' : 'triangle', .085, 0, null, musik);
  if (langkah % 8 === 1) nada(g[(langkah >> 3) % 3] / 2, .8, 'triangle', .1, 0, null, musik);
}
export function lagu() { [523, 587, 659, 784, 659, 587, 523, 659, 784, 1047].forEach((f, i) => { nada(f, .34, 'triangle', .16, i * .22); nada(f / 2, .34, 'sine', .1, i * .22); }); }
let suaraId; export function ucap(t) {
  if (!S.set.bicara || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g, '')); suaraId ||= speechSynthesis.getVoices().find(v => /^id/i.test(v.lang)); u.lang = 'id-ID'; if (suaraId) u.voice = suaraId; u.pitch = 1.25; u.rate = 1.02; speechSynthesis.speak(u); } catch { /* tanpa suara */ }
}
export const diam = () => { try { speechSynthesis.cancel(); } catch { /* tidak ada */ } };
