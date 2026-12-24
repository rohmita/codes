// All sound is synthesised here. The radio tunes are generated from original patterns.
import { clamp, rng } from './util.js';

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export const STATIONS = [
  { name: 'Radio mati' },
  { name: 'Gambang Senja FM', bpm: 96, scale: [0, 2, 4, 7, 9], root: 62, lead: 'mallet', seed: 11 },
  { name: 'Koplo Kota 101.4', bpm: 138, scale: [0, 2, 3, 7, 8], root: 57, lead: 'flute', seed: 23 },
  { name: 'Lofi Hujan Sore', bpm: 74, scale: [0, 3, 5, 7, 10], root: 55, lead: 'soft', seed: 37 },
];

export class Sound {
  constructor() {
    this.ctx = null;
    this.station = 1;
    this.volume = 0.8;
    this.musicVolume = 0.5;
    this.step = 0;
    this.next = 0;
  }

  start() {
    if (this.ctx) return this.ctx.resume();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = (this.ctx = new Ctx());
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
    this.music = ctx.createGain();
    this.music.gain.value = this.musicVolume;
    this.music.connect(this.master);

    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // Engine: two detuned oscillators through a low-pass.
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 500;
    this.engine = [ctx.createOscillator(), ctx.createOscillator()];
    this.engine[0].type = 'sawtooth';
    this.engine[1].type = 'square';
    for (const o of this.engine) {
      o.connect(this.engineFilter);
      o.start();
    }
    this.engineFilter.connect(this.engineGain).connect(this.master);

    const loop = (type, freq, q) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(this.master);
      src.start();
      return g;
    };
    this.rainGain = loop('highpass', 1500, 0.3);
    this.cityGain = loop('lowpass', 380, 0.4);
  }

  setVolume(v) {
    this.volume = v;
    if (this.ctx) this.master.gain.value = v;
  }
  setMusic(v) {
    this.musicVolume = v;
    if (this.ctx) this.music.gain.value = v;
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, to, attack = 0.005, out, at, slide } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = at ?? ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + (slide ?? dur));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out ?? this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  hiss(dur, freq, gain, { type = 'lowpass', at, out } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = at ?? ctx.currentTime;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.noise;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(Math.max(gain, 0.0002), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out ?? this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  horn(type, dist = 0) {
    const vol = clamp(1 - dist / 70, 0, 1) * 0.16;
    if (!this.ctx || vol <= 0.005) return;
    const t = this.ctx.currentTime;
    if (type === 'bus') {
      // A playful five-note air horn.
      [67, 72, 76, 74, 79].forEach((n, i) => this.tone(midi(n), 0.2, { type: 'sawtooth', gain: vol * 0.8, at: t + i * 0.16 }));
      return;
    }
    const f = type === 'motor' ? 620 : type === 'bajaj' ? 480 : type === 'truck' ? 220 : 400;
    for (const m of [1, 1.26]) this.tone(f * m, type === 'motor' ? 0.22 : 0.4, { type: 'square', gain: vol * 0.55 });
  }

  crash(speed) {
    const v = clamp(speed / 22, 0.1, 1);
    this.hiss(0.35, 1600, v * 0.5);
    this.tone(110, 0.25, { type: 'triangle', gain: v * 0.4, to: 45 });
  }
  door() {
    this.hiss(0.09, 700, 0.18);
  }
  blip() {
    this.tone(660, 0.07, { type: 'triangle', gain: 0.1 });
  }
  coin() {
    this.tone(988, 0.1, { type: 'square', gain: 0.08 });
    this.tone(1319, 0.3, { type: 'square', gain: 0.08, at: this.ctx?.currentTime + 0.09 });
  }
  success() {
    if (!this.ctx) return;
    [62, 66, 69, 74, 78].forEach((n, i) => this.tone(midi(n), 0.45, { type: 'triangle', gain: 0.17, at: this.ctx.currentTime + i * 0.11 }));
  }
  fail() {
    if (!this.ctx) return;
    [57, 53, 50].forEach((n, i) => this.tone(midi(n), 0.4, { type: 'sawtooth', gain: 0.1, at: this.ctx.currentTime + i * 0.2 }));
  }
  boom() {
    this.hiss(1.3, 500, 0.3);
    this.tone(75, 0.8, { gain: 0.25, to: 35 });
  }
  siren(t) {
    this.tone(700, 0.45, { type: 'sawtooth', gain: 0.045, to: 1100, slide: 0.4 });
  }

  // Eight-bar original loop, scheduled slightly ahead of time.
  sequence() {
    const st = STATIONS[this.station];
    if (!st.bpm) return;
    const ctx = this.ctx;
    const sixteenth = 60 / st.bpm / 4;
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.25) {
      const i = this.step % 128;
      const bar = Math.floor(i / 16), beat = i % 16;
      const r = rng(st.seed * 1000 + (bar % 4 === 3 ? i : i % 64));
      const chord = [0, 3, 4, 2, 0, 3, 1, 4][bar];
      const note = (deg, oct = 0) => midi(st.root + st.scale[((deg % 5) + 5) % 5] + (Math.floor(deg / 5) + oct) * 12);
      const at = this.next, out = this.music;
      if (beat % (st.lead === 'soft' ? 8 : 4) === 0) this.tone(note(chord, -2), sixteenth * 3.5, { type: 'triangle', gain: 0.22, at, out });
      if (beat % 2 === 0 && r() < (st.lead === 'soft' ? 0.45 : 0.66)) {
        const deg = chord + [0, 2, 4, 5, 7][Math.floor(r() * 5)];
        if (st.lead === 'mallet') {
          this.tone(note(deg, 0), 0.34, { gain: 0.13, at, out });
          this.tone(note(deg, 0) * 3.9, 0.07, { gain: 0.035, at, out });
        } else if (st.lead === 'flute') this.tone(note(deg, 0) * 0.985, sixteenth * 2.2, { type: 'triangle', gain: 0.12, to: note(deg, 0), slide: 0.06, attack: 0.04, at, out });
        else this.tone(note(deg, -1), sixteenth * 6, { type: 'sine', gain: 0.13, attack: 0.05, at, out });
      }
      if (beat === 0 && st.lead !== 'flute') for (const d of [0, 2, 4]) this.tone(note(chord + d, -1), sixteenth * 15, { gain: 0.035, attack: 0.3, at, out });
      if (st.lead === 'flute') {
        // Hand-drum pattern.
        if ([0, 3, 8, 11, 14].includes(beat)) this.tone(150, 0.14, { gain: 0.3, to: 60, at, out });
        if ([4, 6, 12, 13, 15].includes(beat)) this.tone(330, 0.09, { type: 'triangle', gain: 0.15, to: 190, at, out });
      } else {
        if (beat === 0 || beat === 8) this.tone(120, 0.16, { gain: 0.24, to: 45, at, out });
        if (beat === 4 || beat === 12) this.hiss(0.09, 1800, 0.08, { type: 'highpass', at, out });
      }
      if (beat % 2 === 0) this.hiss(0.03, 6000, st.lead === 'soft' ? 0.025 : 0.045, { type: 'highpass', at, out });
      this.next += sixteenth;
      this.step++;
    }
  }

  cycleStation() {
    this.station = (this.station + 1) % STATIONS.length;
    this.step = 0;
    return STATIONS[this.station].name;
  }

  update(state) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const v = state.vehicle;
    const on = v && v.type !== 'boat' ? 1 : v ? 0.5 : 0;
    const speed = v ? Math.abs(v.forwardSpeed) : 0;
    const base = v?.type === 'motor' ? 70 : v?.type === 'bajaj' ? 55 : v?.type === 'bus' || v?.type === 'truck' ? 30 : 42;
    const gear = (speed % 9) / 9;
    const f = base + speed * 2.2 + gear * 32;
    this.engine[0].frequency.setTargetAtTime(f, t, 0.06);
    this.engine[1].frequency.setTargetAtTime(f * 0.503, t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(260 + speed * 38, t, 0.1);
    this.engineGain.gain.setTargetAtTime(on * (0.045 + Math.min(speed, 30) * 0.0016), t, 0.12);
    this.rainGain.gain.setTargetAtTime(state.rain * 0.17, t, 0.5);
    this.cityGain.gain.setTargetAtTime(state.paused ? 0 : 0.07, t, 0.5);
    this.music.gain.setTargetAtTime(state.paused ? 0 : this.musicVolume * (v ? 1 : 0.45), t, 0.3);
    this.sequence();
  }
}
