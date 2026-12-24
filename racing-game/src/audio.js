// Semua suara disintesis (tanpa file audio): mesin, drift, nitro, tabrakan, telolet, dan musik "gamelan synthwave".
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
  }

  // harus dipanggil dari klik/tekan tombol
  unlock() {
    if (this.ctx) { this.ctx.resume?.().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(c.destination);

    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buf;

    // mesin
    this.engGain = c.createGain();
    this.engGain.gain.value = 0;
    this.engFilter = c.createBiquadFilter();
    this.engFilter.type = 'lowpass';
    this.engFilter.connect(this.engGain);
    this.engGain.connect(this.master);
    this.oscs = [['sawtooth', 1], ['square', 0.5], ['sawtooth', 1.51]].map(([type, mult]) => {
      const o = c.createOscillator();
      o.type = type;
      o.connect(this.engFilter);
      o.start();
      return { o, mult };
    });

    const loop = (type, freq, q) => {
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = c.createGain();
      g.gain.value = 0;
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start();
      return { g, f };
    };
    this.skid = loop('bandpass', 1700, 6);
    this.wind = loop('lowpass', 700, 0.7);
    this.jet = loop('highpass', 2200, 0.8);

    this.musicGain = c.createGain();
    this.musicGain.gain.value = this.musicOn ? 0.55 : 0;
    this.musicGain.connect(this.master);
    this.step = 0;
    this.nextT = c.currentTime + 0.1;
    setInterval(() => this.schedule(), 40);
  }

  setMuted(m) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.02);
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.ctx) this.musicGain.gain.setTargetAtTime(this.musicOn ? 0.55 : 0, this.ctx.currentTime, 0.05);
    return this.musicOn;
  }

  drive({ speed = 0, throttle = 0, drift = 0, boost = 0, active = false }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const gears = [0, 0.17, 0.34, 0.52, 0.72, 1.4];
    const u = Math.min(1.35, speed / 70);
    let g = 0;
    while (g < 4 && u > gears[g + 1]) g++;
    const rpm = (u - gears[g]) / (gears[g + 1] - gears[g]);
    const f = 48 + g * 9 + rpm * 85 + boost * 30;
    for (const { o, mult } of this.oscs) o.frequency.setTargetAtTime(f * mult, t, 0.03);
    this.engFilter.frequency.setTargetAtTime(380 + rpm * 900 + throttle * 500 + boost * 900, t, 0.05);
    this.engGain.gain.setTargetAtTime(active ? 0.07 + throttle * 0.04 : 0, t, 0.08);
    this.skid.g.gain.setTargetAtTime(active ? drift * 0.13 : 0, t, 0.05);
    this.wind.g.gain.setTargetAtTime(active ? u * u * 0.16 : 0, t, 0.1);
    this.jet.g.gain.setTargetAtTime(active ? boost * 0.14 : 0, t, 0.06);
  }

  tone(freq, dur, { type = 'square', vol = 0.15, when = 0, slide = 0, out } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out || this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  burst(dur, freq, vol, type = 'lowpass', when = 0, out) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(out || this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  // klakson "om telolet om"
  telolet(vol = 0.11) {
    const notes = [587, 784, 659, 880, 784, 988, 880, 1175];
    notes.forEach((n, i) => {
      this.tone(n, 0.13, { vol, when: i * 0.11, type: 'square' });
      this.tone(n * 1.26, 0.13, { vol: vol * 0.6, when: i * 0.11, type: 'sawtooth' });
    });
  }

  crash(power = 1) { this.burst(0.45, 900, 0.5 * power); this.tone(90, 0.3, { type: 'sine', vol: 0.4 * power, slide: 0.4 }); }
  whoosh() { this.burst(0.35, 1500, 0.3, 'bandpass'); }
  boost(level = 1) { this.burst(0.6, 2600, 0.22, 'highpass'); this.tone(220 * level, 0.45, { type: 'sawtooth', vol: 0.08, slide: 2.4 }); }
  pling(i = 0) { const n = [784, 880, 1047, 1175, 1319, 1568]; this.tone(n[Math.min(i, n.length - 1)], 0.22, { type: 'triangle', vol: 0.18 }); }
  beep(go) { this.tone(go ? 880 : 440, go ? 0.6 : 0.18, { vol: 0.16 }); }
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((n, i) => this.tone(n, 0.3, { type: 'triangle', vol: 0.22, when: i * 0.14 })); }

  // musik: tangga nada mirip pelog, bas synth, dan denting metalofon
  schedule() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.musicOn || this.muted) {
      if (this.ctx) this.nextT = this.ctx.currentTime + 0.1;
      return;
    }
    const c = this.ctx;
    const sp = 60 / 132 / 4;
    const scale = [0, 1, 3, 7, 8];
    const hz = (deg, oct) => 146.83 * 2 ** (oct + Math.floor(deg / 5) + scale[((deg % 5) + 5) % 5] / 12);
    const roots = [0, 0, -2, -1];
    const melody = [4, -1, 2, 3, -1, 4, 5, -1, 7, -1, 5, 4, -1, 2, 3, -1, 2, -1, 0, 2, -1, 3, 4, -1, 3, 2, -1, 0, 1, -1, 2, -1];
    while (this.nextT < c.currentTime + 0.15) {
      const i = this.step % 16;
      const bar = Math.floor(this.step / 16);
      const when = this.nextT - c.currentTime;
      const out = this.musicGain;
      if (i % 4 === 0) this.tone(120, 0.16, { type: 'sine', vol: 0.42, slide: 0.35, when, out });
      if (i === 4 || i === 12) this.burst(0.13, 1800, 0.16, 'highpass', when, out);
      if (i % 2 === 1) this.burst(0.03, 7000, 0.08, 'highpass', when, out);
      if (i % 4 !== 0) this.tone(hz(roots[bar % 4], -1), sp * 0.9, { type: 'sawtooth', vol: 0.07, when, out });
      const m = melody[this.step % 32];
      if (bar % 8 >= 2 && m >= 0) {
        this.tone(hz(m, 1), 0.34, { type: 'sine', vol: 0.11, when, out });
        this.tone(hz(m, 1) * 2.76, 0.12, { type: 'sine', vol: 0.035, when, out });
      }
      if (i === 0 && bar % 4 === 0) this.tone(73.4, 2.2, { type: 'sine', vol: 0.28, when, out });
      this.step++;
      this.nextT += sp;
    }
  }
}
