// Musik, suasana hutan, dan efek suara — seluruhnya disintesis. Dibuat setelah sentuhan pertama.
export class Audio {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.night = false;
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.sfx = ctx.createGain();
    this.sfx.connect(ctx.destination);
    this.music = ctx.createGain();
    this.music.connect(ctx.destination);
    const echo = ctx.createDelay(1);
    echo.delayTime.value = 0.42;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    echo.connect(fb).connect(echo);
    echo.connect(this.music);
    this.echo = echo;

    // desir hutan: derau yang disaring
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
      d[i] = last * 3;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    const ng = ctx.createGain();
    ng.gain.value = 0.06;
    noise.connect(lp).connect(ng).connect(this.music);
    noise.start();

    this.apply();
    this.step = 0;
    this.timer = setInterval(() => this.schedule(), 420);
  }

  apply() {
    if (!this.ctx) return;
    this.music.gain.value = this.settings.music ? 0.5 : 0;
    this.sfx.gain.value = this.settings.sound ? 0.6 : 0;
  }

  tone(freq, { dur = 0.2, type = 'sine', gain = 0.2, to, delay = 0, out = this.sfx, send } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    if (send) g.connect(send);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // Lagu pendek bergaya bilah logam, tangga lima nada.
  schedule() {
    if (!this.ctx || !this.settings.music || this.ctx.state !== 'running') return;
    const scale = [220, 246.9, 293.7, 329.6, 392, 440, 493.9, 587.3];
    const melody = [0, null, 2, 4, null, 3, 2, null, 5, null, 4, 2, 3, null, 1, null, 0, 2, null, 4, 7, null, 5, 4, null, 2, 3, null, 1, null, null, null];
    const i = this.step++ % melody.length;
    const n = melody[i];
    if (n !== null) {
      const f = scale[n] * (this.night ? 0.5 : 1);
      this.tone(f * 2, { dur: 1.1, gain: 0.07, out: this.music, send: this.echo });
      this.tone(f * 5.4, { dur: 0.16, gain: 0.012, out: this.music });
    }
    if (i % 8 === 0) this.tone(this.night ? 73.4 : 110, { dur: 3, gain: 0.08, type: 'triangle', out: this.music });
    // burung di siang hari, jangkrik di malam hari
    if (Math.random() < 0.16) {
      if (this.night) for (let k = 0; k < 5; k++) this.tone(4200, { dur: 0.04, gain: 0.012, delay: k * 0.07, out: this.music });
      else {
        const f = 1600 + Math.random() * 1200;
        for (let k = 0; k < 3; k++) this.tone(f, { to: f * 1.35, dur: 0.09, gain: 0.02, delay: k * 0.13, out: this.music });
      }
    }
  }

  play(name) {
    if (!this.ctx || !this.settings.sound) return;
    switch (name) {
      case 'place': this.tone(320, { to: 520, dur: 0.09, type: 'triangle' }); break;
      case 'remove': this.tone(260, { to: 120, dur: 0.12, type: 'triangle' }); break;
      case 'rotate': this.tone(600, { dur: 0.06, type: 'square', gain: 0.05 }); break;
      case 'switch': this.tone(180, { dur: 0.05, type: 'square', gain: 0.12 }); this.tone(720, { dur: 0.08, delay: 0.04, gain: 0.08 }); break;
      case 'ok': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, { dur: 0.4, delay: i * 0.11, gain: 0.16, type: 'triangle' })); break;
      case 'no': this.tone(240, { dur: 0.18, type: 'sine' }); this.tone(190, { dur: 0.28, delay: 0.16 }); break;
      case 'row': this.tone(880, { dur: 0.07, gain: 0.07 }); break;
      case 'alarm': this.tone(700, { to: 950, dur: 0.22, type: 'square', gain: 0.04 }); break;
      default: break;
    }
  }
}
