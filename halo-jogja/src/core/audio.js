// Semua suara disintesis dengan Web Audio: efek, mesin, sirene, hujan, dan tiga "stasiun radio".
export const STATIONS = ['Radio mati', 'Gamelan FM', 'Koplo Pantura', 'Lo-fi Angkringan'];
// Laras slendro (perkiraan lima nada per oktaf)
export const SLENDRO = [261.6, 300.5, 345.2, 396.5, 455.5, 523.2];

export class Audio {
  constructor() {
    this.ctx = null;
    this.station = 0;
    this.muted = false;
    this.step = 0;
    this.next = 0;
  }
  start() {
    if (this.ctx) { this.ctx.resume?.().catch(() => {}); return; }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
    } catch { return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(c.destination);
    this.music = c.createGain();
    this.music.gain.value = 0.55;
    this.music.connect(this.master);

    const buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;

    const loop = (type, freq, filterType, filterFreq) => {
      const g = c.createGain();
      g.gain.value = 0;
      const f = c.createBiquadFilter();
      f.type = filterType;
      f.frequency.value = filterFreq;
      let src;
      if (type === 'noise') {
        src = c.createBufferSource();
        src.buffer = buf;
        src.loop = true;
      } else {
        src = c.createOscillator();
        src.type = type;
        src.frequency.value = freq;
      }
      src.connect(f).connect(g).connect(this.master);
      src.start();
      return { src, g, f };
    };
    this.engine = loop('sawtooth', 60, 'lowpass', 500);
    this.sirenV = loop('triangle', 700, 'lowpass', 2500);
    this.rainV = loop('noise', 0, 'highpass', 1800);
    this.seaV = loop('noise', 0, 'lowpass', 420);
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.8;
  }
  set(node, v, t = 0.08) { node?.g.gain.setTargetAtTime(v, this.ctx.currentTime, t); }

  update({ engine, siren, rain, sea }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (engine) {
      this.engine.src.frequency.setTargetAtTime(48 + engine.speed * 7, t, 0.06);
      this.engine.f.frequency.setTargetAtTime(300 + engine.speed * 45, t, 0.1);
      this.set(this.engine, engine.quiet ? 0 : 0.05 + Math.min(0.05, engine.speed * 0.003));
    } else this.set(this.engine, 0);
    this.set(this.sirenV, siren ? 0.06 : 0);
    if (siren) this.sirenV.src.frequency.setTargetAtTime(Math.floor(t * 2) % 2 ? 960 : 680, t, 0.03);
    this.set(this.rainV, rain ? 0.09 : 0, 0.8);
    this.set(this.seaV, sea ? sea * (0.5 + 0.4 * Math.sin(t * 0.7)) : 0, 0.4);
    this.sequence();
  }

  tone(freq, { at = 0, dur = 0.2, type = 'sine', vol = 0.2, to, out, attack = 0.005 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out || this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  noise({ at = 0, dur = 0.1, vol = 0.2, freq = 1000, type = 'bandpass', out } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out || this.master);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }
  // Bilah saron / gong: nada logam dengan parsial tak harmonis.
  metal(freq, at = 0, vol = 0.16, out) {
    this.tone(freq, { at, dur: 1.2, vol, out });
    this.tone(freq * 2.76, { at, dur: 0.45, vol: vol * 0.35, out });
    this.tone(freq * 5.4, { at, dur: 0.18, vol: vol * 0.15, out });
  }

  sfx(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'click': this.tone(660, { dur: 0.06, type: 'square', vol: 0.05 }); break;
      case 'coin': this.tone(988, { dur: 0.09, type: 'square', vol: 0.08 }); this.tone(1319, { at: 0.08, dur: 0.18, type: 'square', vol: 0.08 }); break;
      case 'card': [0, 2, 4, 5].forEach((n, i) => this.metal(SLENDRO[n] * 2, i * 0.09, 0.12)); break;
      case 'win': [0, 2, 3, 5].forEach((n, i) => this.metal(SLENDRO[n], i * 0.16, 0.2)); this.metal(SLENDRO[0] / 4, 0.66, 0.3); break;
      case 'fail': this.tone(300, { dur: 0.25, type: 'sawtooth', vol: 0.1, to: 180 }); this.tone(220, { at: 0.24, dur: 0.4, type: 'sawtooth', vol: 0.1, to: 100 }); break;
      case 'hit': this.noise({ dur: 0.18, vol: 0.5, freq: 260, type: 'lowpass' }); this.tone(90, { dur: 0.16, vol: 0.3, to: 40 }); break;
      case 'punch': this.noise({ dur: 0.09, vol: 0.35, freq: 600, type: 'lowpass' }); break;
      case 'horn': this.tone(420, { dur: 0.35, type: 'square', vol: 0.08 }); this.tone(525, { dur: 0.35, type: 'square', vol: 0.06 }); break;
      case 'door': this.noise({ dur: 0.08, vol: 0.2, freq: 900 }); break;
      case 'warn': this.tone(520, { dur: 0.12, type: 'square', vol: 0.09 }); this.tone(520, { at: 0.18, dur: 0.12, type: 'square', vol: 0.09 }); break;
      case 'shutter': this.noise({ dur: 0.04, vol: 0.4, freq: 4000 }); this.noise({ at: 0.09, dur: 0.05, vol: 0.3, freq: 2500 }); break;
      case 'boom': this.noise({ dur: 2.2, vol: 0.5, freq: 120, type: 'lowpass' }); break;
      case 'firework': this.noise({ dur: 0.7, vol: 0.25, freq: 1800 }); this.tone(500, { dur: 0.4, vol: 0.08, to: 1500 }); break;
      default: break;
    }
  }

  cycleStation() {
    this.station = (this.station + 1) % STATIONS.length;
    this.step = 0;
    this.next = 0;
    return STATIONS[this.station];
  }

  sequence() {
    if (!this.station || !this.ctx) return;
    const c = this.ctx;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    const out = this.music;
    while (this.next < c.currentTime + 0.25) {
      const at = this.next - c.currentTime, s = this.step++;
      if (this.station === 1) {
        const balungan = [2, 1, 2, 0, 2, 1, 0, 3, 5, 4, 3, 2, 3, 1, 2, 0];
        this.metal(SLENDRO[balungan[s % 16]], at, 0.11, out);
        if (s % 2 === 0) this.metal(SLENDRO[balungan[(s + 1) % 16]] * 2, at + 0.22, 0.045, out);
        if (s % 16 === 15) this.metal(SLENDRO[0] / 4, at + 0.05, 0.3, out);
        if (s % 4 === 3) this.noise({ at, dur: 0.12, vol: 0.12, freq: 220, out });
        this.next += 0.46;
      } else if (this.station === 2) {
        const mel = [0, 0, 2, 3, 4, 3, 2, 0, 1, 2, 3, 2, 1, 0, 1, 0];
        if (s % 4 === 0) this.tone(95, { at, dur: 0.16, vol: 0.22, to: 48, out });
        if (s % 4 === 2) this.noise({ at, dur: 0.09, vol: 0.16, freq: 1700, out });
        if (s % 2 === 1 || s % 8 === 6) this.tone(230, { at, dur: 0.08, vol: 0.14, to: 150, out });
        if (s % 2 === 0) this.tone(SLENDRO[mel[(s / 2) % 16]] * 1.5, { at, dur: 0.22, type: 'square', vol: 0.035, out });
        if (s % 4 === 1) this.tone(SLENDRO[mel[(s >> 2) % 16]] / 2, { at, dur: 0.2, type: 'triangle', vol: 0.12, out });
        this.next += 0.15;
      } else {
        const chords = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 349.2], [164.8, 196, 246.9, 293.7]];
        if (s % 8 === 0) for (const f of chords[(s >> 3) % 4]) this.tone(f, { at, dur: 2.6, type: 'triangle', vol: 0.045, attack: 0.08, out });
        if (s % 8 === 0 || s % 8 === 5) this.tone(80, { at, dur: 0.18, vol: 0.18, to: 45, out });
        if (s % 8 === 4) this.noise({ at, dur: 0.14, vol: 0.09, freq: 1400, out });
        this.noise({ at, dur: 0.03, vol: 0.02, freq: 7000, out });
        this.next += 0.36;
      }
    }
  }
}
