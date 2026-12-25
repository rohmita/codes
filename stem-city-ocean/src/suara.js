// Semua bunyi dibuat Web Audio, tanpa berkas suara.
import { clamp } from './util.js';
export const NADA = [294, 338, 388, 446, 512, 588]; // ji ro lu ma nem ji', mendekati slendro
export const PANGGILAN = [0, 2, 3, 4, 3, 2, 0];
export function buatSuara(set) {
  let A, master, efek, musik, derau, atas, bawah, dg, dgO, mesinG, mesinO; const S = { set, siap: false };
  const osc = (f, t0, d, { tipe = 'sine', g = .2, ke, ke2, serang = .008 } = {}) => { const o = A.createOscillator(), v = A.createGain(); o.type = tipe; o.frequency.setValueAtTime(f, t0); if (ke) o.frequency.exponentialRampToValueAtTime(ke, t0 + d * (ke2 ? .5 : 1)); if (ke2) o.frequency.exponentialRampToValueAtTime(ke2, t0 + d); v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(g, t0 + serang); v.gain.exponentialRampToValueAtTime(.0006, t0 + d); o.connect(v); o.start(t0); o.stop(t0 + d + .05); return v; };
  const desis = (t0, d, f, g, q = 1, ke) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = derau; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t0); if (ke) b.frequency.exponentialRampToValueAtTime(ke, t0 + d); v.gain.setValueAtTime(g, t0); v.gain.exponentialRampToValueAtTime(.0006, t0 + d); s.connect(b).connect(v); s.start(t0, Math.random()); s.stop(t0 + d); return v; };
  const gong = (f, t, g, ke) => { for (const [k, a, d] of [[1, 1, 1.9], [2.76, .34, .8], [5.4, .14, .35]]) osc(f * k, t, d, { g: g * a }).connect(ke); };
  S.mulai = () => {
    if (S.siap) { A.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = S.A = new C(); S.siap = true;
    master = A.createGain(); master.connect(A.destination); efek = A.createGain(); musik = A.createGain(); efek.connect(master); musik.connect(master); derau = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lapis = (tp, f) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = derau; s.loop = true; b.type = tp; b.frequency.value = f; v.gain.value = 0; s.connect(b).connect(v).connect(efek); s.start(); return v; }; atas = lapis('lowpass', 700); bawah = lapis('lowpass', 190);
    dg = A.createGain(); dg.gain.value = 0; dg.connect(efek); dgO = [58, 58.9, 116.5].map((f, i) => { const o = A.createOscillator(), v = A.createGain(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; v.gain.value = i === 2 ? .5 : .22; const b = A.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 260; o.connect(b).connect(v).connect(dg); o.start(); return o; });
    mesinG = A.createGain(); mesinG.gain.value = 0; mesinG.connect(efek); mesinO = A.createOscillator(); mesinO.type = 'triangle'; mesinO.frequency.value = 70; mesinO.connect(mesinG); mesinO.start(); S.volume();
  };
  S.volume = () => { if (!A) return; efek.gain.value = set.suara ? .9 : 0; musik.gain.value = set.musik ? .5 : 0; };
  const ya = f => (...a) => { if (A && set.suara) f(A.currentTime, ...a); };
  S.klik = ya(t => osc(620, t, .07, { g: .1, ke: 880 }).connect(efek)); S.benar = ya(t => [0, 2, 4].forEach((n, i) => gong(NADA[n] * 1.5, t + i * .09, .16, efek))); S.salah = ya(t => { osc(196, t, .25, { g: .16, tipe: 'triangle', ke: 150 }).connect(efek); });
  S.menang = ya(t => [0, 2, 3, 4, 5, 5].forEach((n, i) => gong(NADA[n], t + i * .13, .2, efek))); S.koin = ya(t => { osc(880, t, .12, { g: .12 }).connect(efek); osc(1320, t + .07, .22, { g: .12 }).connect(efek); });
  S.gelembung = ya((t, n = 3) => { for (let i = 0; i < n; i++) osc(300 + Math.random() * 300, t + i * .07 + Math.random() * .04, .09, { g: .05, ke: 900 + Math.random() * 500 }).connect(efek); });
  S.cebur = ya(t => { desis(t, .7, 900, .5, .6, 220).connect(efek); S.gelembung(8); }); S.ping = ya(t => { osc(1250, t, 1.1, { g: .22 }).connect(efek); osc(1250, t + .75, .9, { g: .06 }).connect(efek); }); S.ajaib = ya(t => { for (let i = 0; i < 7; i++) osc(NADA[i % 5] * (2 + (i > 4)), t + i * .045, .5, { g: .06 }).connect(efek); }); S.perbaiki = ya(t => { for (let i = 0; i < 4; i++) desis(t + i * .13, .08, 2600, .25, 4).connect(efek); osc(220, t + .5, .5, { ke: 660, g: .12 }).connect(efek); });
  S.letup = ya(t => { desis(t, .9, 500, .4, .5, 90).connect(efek); }); S.nada = ya((t, n) => gong(NADA[n], t, .3, efek));
  S.paus = ya((t, induk) => { const k = induk ? .5 : 1; for (const [a, b, c, w] of [[320, 520, 380, 0], [420, 300, 620, 1.1]]) { osc(a * k, t + w, 1.2, { g: .2, ke: b * k, ke2: c * k, serang: .25 }).connect(efek); osc(a * k * 2, t + w, 1.1, { g: .05, ke: b * k * 2, ke2: c * k * 2, serang: .25 }).connect(efek); } });
  S.gemaMeredup = k => { if (dg) S.redam = k; };
  let not = 0, ketuk = 0; S.redam = 1;
  S.perbarui = ({ bawah: b, dengung = 0, mesin = 0, laju = 0, malam = 0, tegang = 0 }) => {
    if (!A) return; const t = A.currentTime, s = (g, v) => g.gain.setTargetAtTime(v, t, .35); s(atas, b ? 0 : .055 + .03 * Math.sin(t * .5)); s(bawah, b ? .3 : 0); s(dg, clamp(dengung) * .3 * S.redam); s(mesinG, mesin ? .035 + laju * .0025 : 0); mesinO.frequency.setTargetAtTime(60 + laju * 5, t, .15);
    if (set.musik && t > not) { const p = [[0, -1, 2, -1, 3, -1, 2, -1, 4, -1, 3, 2, 0, -1, -1, -1], [2, -1, 3, 4, -1, 3, -1, 2, 0, -1, 2, -1, -1, -1, -1, -1]][Math.floor(ketuk / 32) % 2], n = p[ketuk % 16], j = b ? .46 : .38; if (ketuk % 16 === 0) for (const f of [NADA[0] / 2, NADA[3] / 2]) { const v = osc(f / 2, t, 7, { g: .1, serang: 2, tipe: 'triangle' }); v.connect(musik); } if (n >= 0 && Math.random() < .82) gong(NADA[n] * (malam ? .5 : 1), t + .02, b ? .1 : .13, musik); if (ketuk % 8 === 0) osc(NADA[0] / 4, t, 1.6, { g: .18 }).connect(musik); ketuk++; not = t + j; }
  };
  // suara Zetta
  let suaraId; const cari = () => { suaraId = speechSynthesis.getVoices().find(v => /^id/i.test(v.lang)); }; if ('speechSynthesis' in window) { cari(); speechSynthesis.onvoiceschanged = cari; }
  S.ucap = (teks, nada = 1.45) => { if (!set.bicara || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(teks.replace(/[*_"“”()]/g, '')); u.lang = 'id-ID'; if (suaraId) u.voice = suaraId; else return; u.pitch = nada; u.rate = 1.06; speechSynthesis.speak(u); } catch { /* perangkat tanpa suara */ } };
  S.diam = () => { try { speechSynthesis.cancel(); } catch { /* abaikan */ } };
  return S;
}
