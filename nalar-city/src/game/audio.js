// Semua suara dibuat dengan WebAudio: efek, mesin, sirene, dan radio berisi musik orisinal.
let ctx, master, engine, engineGain, siren, sirenGain, radioGain, noiseBuf;
let enabled = true, station = 1, step = 0, nextTime = 0, timer = null;

export const STATIONS = [
  null,
  { name: 'Arunika FM · santai', bpm: 82, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]], lead: [0, 2, 1, 3, 2, 1, 3, 2], wave: 'triangle' },
  { name: 'Gelombang Sintetis', bpm: 108, chords: [[52, 55, 59, 62], [48, 52, 55, 59], [55, 59, 62, 66], [50, 54, 57, 61]], lead: [3, 1, 2, 0, 3, 2, 1, 2], wave: 'sawtooth' },
  { name: 'Radio Pasar · ceria', bpm: 118, chords: [[60, 64, 67, 69], [62, 65, 69, 72], [55, 59, 62, 64], [60, 64, 67, 72]], lead: [0, 1, 2, 3, 1, 2, 0, 3], wave: 'square' },
];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function tone(freq, t, dur, type, vol, dest = master) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(dest);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(t, dur, vol, freq, dest = master) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(dest);
  s.start(t); s.stop(t + dur);
}

function schedule() {
  const s = STATIONS[station];
  if (!s || !enabled) return;
  const eighth = 30 / s.bpm;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + 0.25) {
    const chord = s.chords[Math.floor(step / 16) % s.chords.length], i = step % 8;
    if (step % 16 === 0) chord.forEach((n) => tone(hz(n), nextTime, eighth * 15, 'sine', 0.05, radioGain));
    if (i === 0 || i === 3 || i === 6) tone(hz(chord[0] - 12), nextTime, eighth * 1.6, 'triangle', 0.18, radioGain);
    if (i % 4 === 0) tone(70, nextTime, 0.16, 'sine', 0.35, radioGain);
    if (i % 4 === 2) noise(nextTime, 0.13, 0.12, 1800, radioGain);
    noise(nextTime, 0.04, i % 2 ? 0.05 : 0.025, 8000, radioGain);
    if (Math.floor(step / 32) % 3 !== 0 && i % 2 === 0) {
      tone(hz(chord[s.lead[(step / 2) % 8]] + 12), nextTime, eighth * 1.4, s.wave, s.wave === 'triangle' ? 0.07 : 0.022, radioGain);
    }
    nextTime += eighth; step++;
  }
}

export function initAudio(settings) {
  enabled = settings.sound; station = settings.station;
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain(); master.gain.value = enabled ? 0.7 : 0; master.connect(ctx.destination);
  radioGain = ctx.createGain(); radioGain.gain.value = 0.55; radioGain.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  engine = ctx.createOscillator(); engine.type = 'sawtooth';
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engine.connect(lp).connect(engineGain).connect(master); engine.start();

  siren = ctx.createOscillator(); siren.type = 'square';
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  lfo.frequency.value = 1.6; lfoGain.gain.value = 180; siren.frequency.value = 760;
  lfo.connect(lfoGain).connect(siren.frequency);
  sirenGain = ctx.createGain(); sirenGain.gain.value = 0;
  siren.connect(sirenGain).connect(master); siren.start(); lfo.start();
  timer ??= setInterval(schedule, 80);
}

export function setSound(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.7 : 0;
}
export function setStation(n) { station = n; step = 0; }
export function setEngine(speed, inCar) {
  if (!ctx) return;
  engine.frequency.setTargetAtTime(48 + Math.abs(speed) * 4.2, ctx.currentTime, 0.08);
  engineGain.gain.setTargetAtTime(inCar ? 0.045 + Math.abs(speed) * 0.0016 : 0, ctx.currentTime, 0.1);
}
export function setSiren(vol) { if (ctx) sirenGain.gain.setTargetAtTime(vol * 0.035, ctx.currentTime, 0.2); }

export function sfx(name) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime;
  const seq = (notes, gap, type = 'triangle', vol = 0.22) => notes.forEach((n, i) => tone(hz(n), t + i * gap, gap * 2.2, type, vol));
  if (name === 'ok') seq([72, 76, 79, 84], 0.09);
  else if (name === 'no') seq([55, 51], 0.16, 'sawtooth', 0.12);
  else if (name === 'click') seq([84], 0.04, 'sine', 0.12);
  else if (name === 'coin') seq([88, 93], 0.07, 'square', 0.07);
  else if (name === 'win') seq([67, 72, 76, 79, 76, 84], 0.12);
  else if (name === 'alert') seq([81, 74, 81, 74], 0.11, 'square', 0.09);
  else if (name === 'crash') noise(t, 0.35, 0.5, 300);
  else if (name === 'splash') noise(t, 1.0, 0.6, 900);
  else if (name === 'jump') noise(t, 0.5, 0.25, 600);
}
