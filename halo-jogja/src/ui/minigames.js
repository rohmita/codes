// Mini-game: irama saron (gamelan) dan canting batik.
import { SLENDRO } from '../core/audio.js';
import { rng } from '../util.js';

export function gamelanGame(game) {
  return new Promise((resolve) => {
    const keys = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    const p = game.hud.open(`<small>Bangsal Gamelan · laras slendro</small><h2>Tabuh saron mengikuti balungan</h2>
      <p>Tekan <b>D F J K</b> (atau sentuh lajurnya) saat bilah tiba di garis emas.</p>
      <canvas width="480" height="420"></canvas><p class="score"></p><button class="btn ghost" data-close>Berhenti</button>`, { cls: 'mini', onClose: () => stop() });
    const c = p.querySelector('canvas'), g = c.getContext('2d');
    const bal = [2, 1, 2, 0, 2, 1, 0, 3, 3, 2, 1, 2, 3, 1, 0, 1, 2, 1, 2, 3, 0, 1, 3, 2, 1, 0, 2, 1, 3, 2, 1, 0];
    const notes = bal.map((lane, i) => ({ lane, at: 2 + i * 0.62, hit: null }));
    const station = game.audio.station;
    game.audio.station = 0;
    let t = 0, last = performance.now(), score = 0, alive = true, flash = [0, 0, 0, 0];
    const tap = (lane) => {
      flash[lane] = 0.15;
      game.audio.metal(SLENDRO[[0, 1, 3, 4][lane]], 0, 0.22);
      const n = notes.find((n) => n.hit === null && n.lane === lane && Math.abs(n.at - t) < 0.24);
      if (n) { n.hit = true; score += Math.abs(n.at - t) < 0.11 ? 1 : 0.7; }
    };
    const onKey = (e) => {
      const i = keys.indexOf(e.code);
      if (i >= 0 && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); tap(i); }
    };
    addEventListener('keydown', onKey, true);
    c.onpointerdown = (e) => {
      const r = c.getBoundingClientRect();
      tap(Math.min(3, Math.floor(((e.clientX - r.left) / r.width) * 4)));
    };
    const stop = () => {
      if (!alive) return;
      alive = false;
      removeEventListener('keydown', onKey, true);
      game.audio.station = station;
      resolve(Math.round((score / notes.length) * 100));
    };
    p.querySelector('[data-close]').onclick = () => game.hud.close();
    const colors = ['#d9432b', '#efb93f', '#35c28f', '#5b9bff'];
    const frame = (now) => {
      if (!alive) return;
      t += Math.min(0.05, (now - last) / 1000);
      last = now;
      g.fillStyle = '#1c130d';
      g.fillRect(0, 0, 480, 420);
      for (let i = 0; i < 4; i++) {
        flash[i] -= 0.016;
        g.fillStyle = flash[i] > 0 ? '#4a3620' : i % 2 ? '#261a11' : '#2c1f14';
        g.fillRect(i * 120 + 2, 0, 116, 420);
        g.fillStyle = '#f5e6c4';
        g.font = '800 26px "Saira Condensed", sans-serif';
        g.textAlign = 'center';
        g.fillText('DFJK'[i], i * 120 + 60, 405);
      }
      g.fillStyle = '#d9a62e';
      g.fillRect(0, 352, 480, 6);
      for (const n of notes) {
        const y = 355 - (n.at - t) * 190;
        if (y < -30 || y > 420 || n.hit) continue;
        g.fillStyle = colors[n.lane];
        g.beginPath();
        g.roundRect(n.lane * 120 + 16, y - 12, 88, 24, 6);
        g.fill();
      }
      p.querySelector('.score').textContent = `Ketepatan ${Math.round((score / notes.length) * 100)}%`;
      if (t > notes[notes.length - 1].at + 1) {
        game.audio.sfx('win');
        return game.hud.close();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

export function batikGame(game) {
  return new Promise((resolve) => {
    const p = game.hud.open(`<small>Kampung Batik</small><h2>Cantingi motif Kawung</h2>
      <p>Tahan dan geser mengikuti garis putus-putus. Pelan dan rapi: tetesan malam di luar garis mengurangi nilai.</p>
      <canvas width="480" height="480"></canvas><p class="score"></p><button class="btn" data-close>Celup kain (selesai)</button>`, { cls: 'mini', onClose: () => done() });
    const c = p.querySelector('canvas'), g = c.getContext('2d');
    const pts = [];
    for (const [cx, cy] of [[160, 160], [320, 160], [160, 320], [320, 320]]) {
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2 + Math.PI / 4;
        for (let t = 0; t < Math.PI * 2; t += 0.22) {
          const ex = 44 + Math.cos(t) * 40, ey = Math.sin(t) * 21;
          pts.push([cx + ex * Math.cos(ang) - ey * Math.sin(ang), cy + ex * Math.sin(ang) + ey * Math.cos(ang), false]);
        }
      }
    }
    g.fillStyle = '#efe2c4';
    g.fillRect(0, 0, 480, 480);
    const r = rng(3);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(120,90,50,${r() * 0.08})`; g.fillRect(r() * 480, r() * 480, 3, 1); }
    g.fillStyle = 'rgba(90,60,30,.55)';
    for (const [x, y] of pts) { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
    let drawing = false, last = null, ink = 0, off = 0, result = 0, over = false;
    const at = (e) => {
      const b = c.getBoundingClientRect();
      return [((e.clientX - b.left) * 480) / b.width, ((e.clientY - b.top) * 480) / b.height];
    };
    const paint = (x, y) => {
      g.strokeStyle = '#4a2a12';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(...(last || [x, y]));
      g.lineTo(x + 0.1, y);
      g.stroke();
      const step = last ? Math.hypot(x - last[0], y - last[1]) : 2;
      last = [x, y];
      let near = false;
      for (const q of pts) {
        const d = Math.hypot(q[0] - x, q[1] - y);
        if (d < 13) q[2] = true;
        if (d < 16) near = true;
      }
      ink += step;
      if (!near) off += step;
      const cover = pts.filter((q) => q[2]).length / pts.length;
      result = Math.round(Math.max(0, Math.min(1, cover * 1.12) - (off / Math.max(ink, 1)) * 0.6) * 100);
      p.querySelector('.score').textContent = `Nilai canting ${result}%`;
    };
    c.onpointerdown = (e) => { drawing = true; last = null; try { c.setPointerCapture(e.pointerId); } catch { /* */ } paint(...at(e)); };
    c.onpointermove = (e) => drawing && paint(...at(e));
    c.onpointerup = c.onpointercancel = () => { drawing = false; };
    const done = () => {
      if (over) return;
      over = true;
      resolve(result);
    };
    p.querySelector('[data-close]').onclick = () => game.hud.close();
  });
}
