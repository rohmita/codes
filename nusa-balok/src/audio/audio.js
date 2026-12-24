// Musik bernuansa gamelan (tangga nada mirip pelog) dan efek suara, dibuat dengan WebAudio.
const PELOG = [1, 1.07, 1.19, 1.41, 1.5, 1.59, 1.78];
const nada = (i, dasar = 293) => dasar * PELOG[((i % 7) + 7) % 7] * 2 ** Math.floor(i / 7);
// pola balungan asli ciptaan sendiri, delapan ketukan per baris
const POLA = [
  [0, 2, 4, 2, 5, 4, 2, 1], [0, 4, 3, 4, 6, 5, 4, 2], [2, 4, 5, 7, 6, 4, 5, 4], [3, 2, 0, 1, 2, 4, 2, 0],
];

export class Audio {
  constructor() {
    this.musik = true;
    this.efek = true;
    this.ctx = null;
    this.ketuk = 0;
    this.siang = true;
  }
  mulai() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.utama = this.ctx.createGain();
    this.utama.gain.value = 0.7;
    this.utama.connect(this.ctx.destination);
    this.gema = this.ctx.createDelay(1);
    this.gema.delayTime.value = 0.31;
    const balik = this.ctx.createGain();
    balik.gain.value = 0.28;
    this.gema.connect(balik); balik.connect(this.gema); this.gema.connect(this.utama);
    this.berikut = this.ctx.currentTime + 0.3;
    this.jadwal = setInterval(() => this.main(), 120);
  }
  bilah(f, t, kuat, lama, gema = true) {
    const c = this.ctx;
    for (const [kali, v, l] of [[1, 1, 1], [2.76, 0.28, 0.45], [5.4, 0.08, 0.25]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = f * kali;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kuat * v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + lama * l);
      o.connect(g); g.connect(this.utama);
      if (gema) g.connect(this.gema);
      o.start(t); o.stop(t + lama * l + 0.05);
    }
  }
  main() {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const tempo = this.siang ? 0.46 : 0.66;
    while (this.berikut < c.currentTime + 0.4) {
      const k = this.ketuk++;
      const t = this.berikut;
      this.berikut += tempo;
      if (!this.musik) continue;
      const bait = Math.floor(k / 8);
      if (bait % 6 === 5) continue; // jeda agar tidak melelahkan
      const baris = POLA[(bait + Math.floor(bait / 4)) % POLA.length];
      const n = baris[k % 8];
      if (this.siang || k % 2 === 0) this.bilah(nada(n), t, 0.055, 1.6);
      if (this.siang && k % 2 === 1 && bait % 3 === 1) this.bilah(nada(n + 7), t + tempo / 2, 0.022, 0.7);
      if (k % 8 === 0) this.bilah(nada(0, 73), t, 0.12, 3.4, false);
      if (k % 8 === 4) this.bilah(nada(n - 7), t, 0.045, 2.2, false);
    }
  }
  derau(lama, frek, kuat, jenis = 'lowpass') {
    const c = this.ctx;
    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * lama), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = jenis; f.frequency.value = frek; g.gain.value = kuat;
    s.connect(f); f.connect(g); g.connect(this.utama);
    s.start();
  }
  bunyi(jenis) {
    if (!this.ctx || !this.efek) return;
    const t = this.ctx.currentTime;
    if (jenis === 'gali') this.derau(0.14, 900, 0.35);
    else if (jenis === 'pasang') { this.derau(0.07, 500, 0.4); this.bilah(150, t, 0.1, 0.12, false); }
    else if (jenis === 'runtuh') { this.derau(0.8, 260, 0.9); this.derau(0.4, 900, 0.3); }
    else if (jenis === 'cebur') this.derau(0.5, 1500, 0.4, 'bandpass');
    else if (jenis === 'baik') [0, 2, 4, 7].forEach((n, i) => this.bilah(nada(n, 587), t + i * 0.09, 0.09, 0.9));
    else if (jenis === 'gagal') [2, 0].forEach((n, i) => this.bilah(nada(n, 220), t + i * 0.14, 0.1, 0.5));
    else if (jenis === 'kicau') [0, 1, 2].forEach((i) => this.bilah(1700 + i * 260, t + i * 0.07, 0.035, 0.09, false));
    else if (jenis === 'klik') this.bilah(nada(4, 587), t, 0.04, 0.12, false);
  }
}
