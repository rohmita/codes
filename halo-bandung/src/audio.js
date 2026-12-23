// Semua suara disintesis langsung (tanpa berkas audio).
let ac, master, eng, engG, engF, rainG, windG, nb, radioOn = true, radioT = 0, step = 0, seed = 11, musG;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function start() {
  if (ac) { ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = .55; const cp = ac.createDynamicsCompressor(); master.connect(cp).connect(ac.destination);
  nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  eng = [1, .5, 1.51].map((m, i) => { const o = ac.createOscillator(); o.type = ['sawtooth', 'square', 'triangle'][i]; o.m = m; o.start(); return o; }); engF = ac.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 300; engG = ac.createGain(); engG.gain.value = 0; for (const o of eng) o.connect(engF); engF.connect(engG).connect(master);
  const loop = (f, t) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const q = ac.createBiquadFilter(); q.type = t; q.frequency.value = f; const g = ac.createGain(); g.gain.value = 0; s.connect(q).connect(g).connect(master); s.start(); return g; }; rainG = loop(2600, 'highpass'); windG = loop(260, 'lowpass'); windG.gain.value = .05; musG = ac.createGain(); musG.gain.value = .0; musG.connect(master);
}
const tone = (f, t, d, v, type = 'sine', dst = master) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dst); o.start(t); o.stop(t + d + .05); };
const noise = (t, d, v, f, type = 'bandpass', q = 1) => { if (!ac) return; const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = nb; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + d); };
const now = () => ac ? ac.currentTime : 0;
// angklung: getaran bambu cepat
export function angklung(i, t = now(), v = .16, d = .7, dst) { if (!ac) return; const f = 392 * 2 ** ([0, 1, 5, 7, 8, 12, 13, 17][((i % 8) + 8) % 8] / 12); for (let k = 0; k < d * 13; k++) { const a = v * (1 - k / (d * 13)) * (.6 + rnd() * .4); tone(f, t + k / 13, .11, a, 'triangle', dst || master); tone(f * 2.01, t + k / 13, .07, a * .4, 'sine', dst || master); } }
export const horn = (hi, v = .13) => { const t = now(); for (const f of hi ? [520, 655] : [370, 466]) tone(f, t, .32, v, 'square'); };
export const crash = v => { const t = now(); noise(t, .35, Math.min(.7, v), 420, 'lowpass'); noise(t, .22, Math.min(.4, v * .6), 2300); };
export const whistle = () => { const t = now(); for (let i = 0; i < 9; i++) tone(2300 + (i % 2) * 260, t + i * .035, .06, .09, 'sine'); };
export const coin = () => { const t = now(); tone(988, t, .1, .1, 'triangle'); tone(1319, t + .07, .25, .1, 'triangle'); };
export const foot = v => noise(now(), .07, .05 * v, 700 + Math.random() * 300, 'bandpass', .8);
export const thunder = () => noise(now(), 3.2, .5, 110, 'lowpass');
export const door = () => { const t = now(); noise(t, .12, .3, 300, 'lowpass'); noise(t + .02, .07, .15, 1400); };
export const call = f => { const t = now(), b = f ? 330 : 190; for (const [k, dt, d] of [[1, 0, .13], [1.32, .15, .3]]) { tone(b * k, t + dt, d, .12, 'sawtooth'); tone(b * k * 2.6, t + dt, d, .05, 'sine'); } };
export const fanfare = () => { const t = now();[0, 2, 3, 5].forEach((n, i) => angklung(n, t + i * .17, .15, .45)); };
export function engine(on, rpm, load, bike) { if (!ac) return; const t = now(), f = (bike ? 62 : 38) + rpm * (bike ? 150 : 88); for (const o of eng) o.frequency.setTargetAtTime(f * o.m, t, .05); engF.frequency.setTargetAtTime(220 + rpm * 900 + load * 500, t, .08); engG.gain.setTargetAtTime(on ? .035 + load * .045 + rpm * .02 : 0, t, .12); }
export const rain = v => rainG && rainG.gain.setTargetAtTime(v * .13, now(), .8);
export const toggleRadio = () => radioOn = !radioOn;
// Radio: ansambel angklung generatif bernada pelog, komposisi acak orisinal
export function radio(inCar) {
  if (!ac) return; musG.gain.setTargetAtTime(radioOn && inCar ? .5 : 0, now(), .5); if (!(radioOn && inCar)) { radioT = 0; return; } if (radioT < now()) radioT = now() + .1;
  while (radioT < now() + .5) { const bar = step >> 3, b = step % 8, root = [0, 3, 1, 4][bar % 4]; if (b % 2 === 0) angklung(root + [0, 2, 4, 2][b / 2] + (bar % 8 > 5 ? 1 : 0), radioT, .07, .28, musG); if (rnd() < .4) angklung(root + Math.floor(rnd() * 4) + 2, radioT, .08, b === 6 ? .5 : .24, musG); if (b === 0) tone(98 * 2 ** ([0, 5, 1, 7][bar % 4] / 12), radioT, 1.1, .2, 'sine', musG); if (b === 4) tone(147, radioT, .5, .09, 'sine', musG); radioT += .235; step++; }
}
export const mute = m => master && (master.gain.value = m ? 0 : .55);
