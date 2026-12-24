// Minimap berputar, peta penuh, peta DIY, dan perjalanan Bus Wisata.
import { PLACES, FACTS, PLACE_FACTS, PHOTO_SPOTS } from '../data.js';
import { el, rupiah } from '../util.js';

const blip = (g, x, y, color, icon, size = 9) => {
  g.fillStyle = color;
  g.strokeStyle = '#1a120c';
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(x, y, size, 0, 7);
  g.fill();
  g.stroke();
  if (icon && icon !== '●') {
    g.fillStyle = '#1a120c';
    g.font = `900 ${size * 1.35}px "Saira Condensed", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(icon, x, y + 1);
  }
};

export function drawMinimap(game, canvas) {
  const g = canvas.getContext('2d'), R = game.region, p = game.playerPos(), W = canvas.width;
  const scale = game.player.vehicle ? 1.55 : 2.2; // piksel per meter
  const heading = game.camYaw;
  g.save();
  g.clearRect(0, 0, W, W);
  g.beginPath();
  g.arc(W / 2, W / 2, W / 2 - 4, 0, 7);
  g.clip();
  g.fillStyle = R.mapBg || '#2f4a3a';
  g.fillRect(0, 0, W, W);
  g.translate(W / 2, W / 2);
  g.rotate(heading - Math.PI);
  g.scale(scale, scale);
  g.translate(-p.x, -p.z);
  const b = R.bounds;
  g.drawImage(R.mapCanvas, b.minX, b.minZ, b.maxX - b.minX, b.maxZ - b.minZ);
  g.restore();

  const c = Math.cos(heading - Math.PI), s = Math.sin(heading - Math.PI);
  const put = (x, z, color, icon, size, clamp) => {
    let dx = (x - p.x) * scale, dy = (z - p.z) * scale;
    let X = dx * c - dy * s, Y = dx * s + dy * c;
    const d = Math.hypot(X, Y), max = W / 2 - 18;
    if (d > max) {
      if (!clamp) return;
      X *= max / d;
      Y *= max / d;
    }
    blip(g, W / 2 + X, W / 2 + Y, color, icon, size);
  };
  for (const q of R.pois) put(q.x, q.z, q.color, q.icon, 10);
  for (const card of R.cards) if (!game.save.cards.includes(card.id)) put(card.x, card.z, '#ffd75e', '', 5);
  for (const u of game.police.units) put(u.x, u.z, Math.floor(performance.now() / 250) % 2 ? '#ff4a3c' : '#4a7bff', '', 9, true);
  for (const e of game.blips) put(e.x, e.z, e.color || '#ff4a3c', e.icon || '', 9, true);
  const m = game.markerHere();
  if (m) put(m.x, m.z, '#ffd21f', '!', 13, true);
  // pemain
  g.save();
  g.translate(W / 2, W / 2);
  g.rotate(heading - (game.player.vehicle ? game.player.vehicle.yaw : game.player.yaw));
  g.fillStyle = '#fff';
  g.strokeStyle = '#111';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -15); g.lineTo(11, 11); g.lineTo(0, 5); g.lineTo(-11, 11);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  // penunjuk utara
  const nx = W / 2 + Math.sin(heading - Math.PI) * (W / 2 - 17), ny = W / 2 - Math.cos(heading - Math.PI) * (W / 2 - 17);
  blip(g, nx, ny, '#f5e6c4', 'U', 13);
}

// Peta skematis DIY & sekitarnya (bukan skala tepat).
export function drawRegionMap(g, W, H, { current, visited, to, t = 0 } = {}) {
  g.fillStyle = '#244a3c';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#2e6a86';
  g.beginPath();
  g.moveTo(0, H * 0.82);
  g.bezierCurveTo(W * 0.3, H * 0.93, W * 0.6, H * 0.99, W, H * 0.9);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  g.fillStyle = '#d9b97a';
  g.globalAlpha = 0.16;
  g.beginPath();
  [[0.34, 0.2], [0.6, 0.08], [0.78, 0.4], [0.82, 0.62], [0.9, 0.86], [0.45, 0.92], [0.24, 0.72], [0.3, 0.45]].forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)));
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = '#4a6355';
  g.beginPath();
  g.moveTo(W * 0.46, H * 0.19); g.lineTo(W * 0.56, H * 0.03); g.lineTo(W * 0.66, H * 0.19);
  g.fill();
  const pos = (k) => [PLACES[k].map[0] * W, PLACES[k].map[1] * H];
  const [cx, cy] = pos('city');
  g.strokeStyle = 'rgba(245,230,196,.45)';
  g.lineWidth = 2;
  g.setLineDash([6, 6]);
  for (const k of Object.keys(PLACES)) {
    if (k === 'city') continue;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(...pos(k)); g.stroke();
  }
  g.setLineDash([]);
  if (to && current) {
    const a = pos(current), b = pos(to);
    g.strokeStyle = '#ffd21f';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); g.stroke();
    blip(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, '#fff', '', 7);
  }
  const fs = Math.max(11, Math.round(W / 34));
  for (const [k, v] of Object.entries(PLACES)) {
    const [x, y] = pos(k);
    blip(g, x, y, k === current ? '#ff6b4a' : visited?.includes(k) ? '#35c28f' : '#f5e6c4', '', 7);
    g.font = `800 ${fs}px "Saira Condensed", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineWidth = 4;
    g.strokeStyle = '#132a22';
    const label = v.short + (v.km ? ` · ${v.km} km` : '');
    g.strokeText(label, x, y - 12);
    g.fillStyle = '#f5e6c4';
    g.fillText(label, x, y - 12);
  }
  g.fillStyle = 'rgba(245,230,196,.7)';
  g.font = `600 ${fs * 0.85}px "Saira Condensed", sans-serif`;
  g.textAlign = 'left';
  g.fillText('U ▲   skema, bukan skala tepat', 10, fs + 4);
}

export function openBigMap(game) {
  const R = game.region;
  const can = !game.police.stars && !game.noTravel;
  const others = Object.keys(PLACES).filter((k) => k !== game.regionId && game.save.visited.includes(k));
  const p = game.hud.open(`<small>Peta</small><h2>${PLACES[game.regionId].name}</h2>
    <div class="maps"><figure><canvas class="local" width="640" height="640"></canvas><figcaption>Wilayah ini · <b style="color:#ffd21f">!</b> tujuan · kuning kecil: Kartu Budaya</figcaption></figure>
    <figure><canvas class="diy" width="640" height="640"></canvas><figcaption>Sekitar Jogja · jarak perkiraan dari kota</figcaption></figure></div>
    <p class="tp">${others.length ? (can ? 'Teleport ke tempat yang sudah dikunjungi:' : 'Teleport terkunci saat dikejar polisi atau di tengah tantangan.') : 'Teleport terbuka setelah kamu naik Bus Wisata ke suatu tempat.'}</p>
    <div class="opts">${can ? others.map((k) => `<button class="btn" data-k="${k}">${PLACES[k].short}</button>`).join('') : ''}
    ${can && game.regionId === 'city' ? '<button class="btn" data-home="1">Warung Bu Lastri</button>' : ''}<button class="btn ghost" data-close>Tutup</button></div>`, { cls: 'wide' });
  const g = p.querySelector('.local').getContext('2d'), b = R.bounds;
  const sc = Math.min(640 / (b.maxX - b.minX), 640 / (b.maxZ - b.minZ));
  const ox = (640 - (b.maxX - b.minX) * sc) / 2, oz = (640 - (b.maxZ - b.minZ) * sc) / 2;
  g.drawImage(R.mapCanvas, ox, oz, (b.maxX - b.minX) * sc, (b.maxZ - b.minZ) * sc);
  const at = (x, z) => [ox + (x - b.minX) * sc, oz + (z - b.minZ) * sc];
  for (const q of R.pois) {
    const [x, y] = at(q.x, q.z);
    blip(g, x, y, q.color, q.icon, 9);
    if (q.id === 'jajan') continue;
    g.font = '700 17px "Saira Condensed", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineWidth = 4;
    g.strokeStyle = '#132a22';
    g.strokeText(q.name, x, y + 26);
    g.fillStyle = '#fff5dc';
    g.fillText(q.name, x, y + 26);
  }
  for (const card of R.cards) if (!game.save.cards.includes(card.id)) blip(g, ...at(card.x, card.z), '#ffd75e', '', 4);
  const m = game.markerHere();
  if (m) blip(g, ...at(m.x, m.z), '#ffd21f', '!', 13);
  blip(g, ...at(game.playerPos().x, game.playerPos().z), '#fff', '▲', 10);
  drawRegionMap(p.querySelector('.diy').getContext('2d'), 640, 640, { current: game.regionId, visited: game.save.visited });
  p.querySelector('.opts').onclick = (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    game.hud.close();
    if (btn.dataset.k) game.travelTo(btn.dataset.k, 'teleport');
    if (btn.dataset.home) game.teleport(12, -52, -Math.PI / 2);
  };
}

export function openTravel(game) {
  if (game.police.stars) return game.hud.toast('Bus tidak berhenti untuk buronan. Lolos dulu!', 'bad');
  if (game.noTravel) return game.hud.toast('Selesaikan tantangan ini dulu.', 'bad');
  const list = Object.keys(PLACES).filter((k) => k !== game.regionId);
  const p = game.hud.open(`<small>Halte Bus Wisata</small><h2>Mau ke mana?</h2>
    <canvas class="diy" width="640" height="420"></canvas>
    <div class="dest">${list.map((k) => {
      const v = PLACES[k], seen = game.save.visited.includes(k);
      return `<div><b>${v.name}</b><span>${v.km ? `${v.km} km · ${v.dur} · ${v.dir}` : 'pusat kota'}</span>
        <p><button class="btn" data-k="${k}" data-m="bus">Naik bus</button>${seen ? `<button class="btn ghost" data-k="${k}" data-m="teleport">Langsung</button>` : ''}</p></div>`;
    }).join('')}</div><button class="btn ghost" data-close>Batal</button>`, { cls: 'wide' });
  drawRegionMap(p.querySelector('.diy').getContext('2d'), 640, 420, { current: game.regionId, visited: game.save.visited });
  p.onclick = (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    p.onclick = null;
    game.hud.close();
    if (btn.dataset.k) game.travelTo(btn.dataset.k, btn.dataset.m);
  };
}

// Cuplikan perjalanan bus: pemandangan bergulir, rute, dan fakta.
export function busRide(game, from, to) {
  return new Promise((resolve) => {
    const v = PLACES[to === 'city' ? from : to];
    const facts = PLACE_FACTS[to].map((k) => FACTS[k]);
    for (const k of PLACE_FACTS[to]) game.unlockFact(k);
    const wrap = el('div', 'ride', `<canvas class="scene"></canvas><canvas class="route" width="360" height="300"></canvas>
      <div class="info"><small>Bus Wisata · ${PLACES[from].short} → ${PLACES[to].short}</small><h2>${PLACES[to].name}</h2>
      <p class="meta">± ${v.km} km · waktu asli ${v.dur}</p><h3></h3><p class="fact"></p></div>
      <button class="btn skip">Lewati ▶▶</button>`);
    game.hud.root.append(wrap);
    const scene = wrap.querySelector('.scene'), route = wrap.querySelector('.route').getContext('2d');
    const g = scene.getContext('2d');
    const DUR = 13;
    let t = 0, last = performance.now(), shown = -1, done = false;
    const finish = () => {
      if (done) return;
      done = true;
      wrap.remove();
      resolve();
    };
    wrap.querySelector('.skip').onclick = finish;
    game.rideSkip = finish;
    const frame = (now) => {
      if (done) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      const W = (scene.width = scene.clientWidth), H = (scene.height = scene.clientHeight);
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#2b4a7a'); sky.addColorStop(0.6, '#e9a064'); sky.addColorStop(1, '#f3cf8a');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      const hill = (speed, base, amp, color, step) => {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= W + 10; x += 10) {
          const u = (x + t * speed) / step;
          g.lineTo(x, H * base - (Math.sin(u) * 0.5 + Math.sin(u * 2.3 + 1) * 0.3 + 0.8) * H * amp);
        }
        g.lineTo(W, H);
        g.fill();
      };
      const sea = to === 'paris';
      // Merapi di kejauhan
      const mx = W * 0.72 - t * 6;
      g.fillStyle = '#4d5578';
      g.beginPath(); g.moveTo(mx - H * 0.45, H * 0.68); g.lineTo(mx - 14, H * 0.3); g.lineTo(mx + 14, H * 0.3); g.lineTo(mx + H * 0.45, H * 0.68); g.fill();
      hill(14, 0.7, 0.07, '#3f5b5a', 130);
      hill(45, 0.76, 0.05, sea && t > 7 ? '#c9a86c' : '#4f7a44', 90);
      g.fillStyle = sea && t > 8 ? '#2e7f9c' : '#8fae4a';
      g.fillRect(0, H * 0.74, W, H * 0.12);
      for (let i = 0; i < 14; i++) {
        const x = ((i * 190 - t * 190) % (W + 300) + W + 300) % (W + 300) - 100, y = H * 0.79;
        if (i % 3 === 0) {
          g.fillStyle = '#e8d8b8'; g.fillRect(x, y - 44, 70, 44);
          g.fillStyle = '#9c452a'; g.beginPath(); g.moveTo(x - 12, y - 44); g.lineTo(x + 20, y - 70); g.lineTo(x + 50, y - 70); g.lineTo(x + 82, y - 44); g.fill();
        } else {
          g.fillStyle = '#4a3522'; g.fillRect(x, y - 70, 7, 70);
          g.strokeStyle = '#2f5a2c'; g.lineWidth = 6;
          for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(x + 3, y - 70); g.quadraticCurveTo(x + 3 + Math.cos(a) * 28, y - 92 + Math.sin(a) * 6, x + 3 + Math.cos(a) * 42, y - 66 + Math.sin(a) * 18); g.stroke(); }
        }
      }
      g.fillStyle = '#3b3b40';
      g.fillRect(0, H * 0.86, W, H * 0.14);
      g.fillStyle = '#e9e2cc';
      for (let i = 0; i < 20; i++) g.fillRect(((i * 110 - t * 420) % (W + 220) + W + 220) % (W + 220) - 110, H * 0.93, 55, 5);
      // bus
      const bw = Math.min(300, W * 0.62), bh = bw * 0.4, bx = W * 0.18, by = H * 0.9 - bh + Math.sin(t * 9) * 1.5;
      g.fillStyle = '#1f7a5c'; g.beginPath(); g.roundRect(bx, by, bw, bh, 16); g.fill();
      g.fillStyle = '#f0c23c'; g.fillRect(bx, by + bh * 0.58, bw, bh * 0.09);
      g.fillStyle = '#bfe3ee';
      for (let i = 0; i < 5; i++) g.fillRect(bx + 14 + i * (bw - 28) / 5, by + bh * 0.15, (bw - 28) / 5 - 8, bh * 0.34);
      g.fillStyle = '#f5e6c4'; g.font = `900 ${bh * 0.19}px "Saira Extra Condensed", sans-serif`; g.textAlign = 'center'; g.fillText('BUS WISATA JOGJA', bx + bw / 2, by + bh * 0.89);
      for (const wx of [bx + bw * 0.2, bx + bw * 0.8]) {
        g.fillStyle = '#17171a'; g.beginPath(); g.arc(wx, by + bh, bh * 0.17, 0, 7); g.fill();
        g.strokeStyle = '#999'; g.lineWidth = 3; g.beginPath(); g.moveTo(wx - Math.cos(t * 12) * bh * 0.1, by + bh - Math.sin(t * 12) * bh * 0.1); g.lineTo(wx + Math.cos(t * 12) * bh * 0.1, by + bh + Math.sin(t * 12) * bh * 0.1); g.stroke();
      }
      drawRegionMap(route, 360, 300, { current: from, to, t: Math.min(1, t / DUR), visited: game.save.visited });
      const i = Math.min(facts.length - 1, Math.floor((t / DUR) * facts.length));
      if (i !== shown) {
        shown = i;
        wrap.querySelector('h3').textContent = facts[i][0];
        wrap.querySelector('.fact').textContent = facts[i][1];
      }
      if (t >= DUR + 2) return finish();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

export function openJournal(game, tab = 'misi') {
  const s = game.save;
  const tabs = [['misi', 'Misi'], ['fakta', 'Ensiklopedia'], ['koleksi', 'Koleksi'], ['bantuan', 'Cara main']];
  let body = '';
  if (tab === 'misi') {
    body = '<ol class="missions">' + game.missionDefs.map((m, i) => `<li class="${i < s.mission ? 'done' : i === s.mission ? 'now' : ''}"><b>${i <= s.mission ? m.title : '???'}</b><span>${i <= s.mission ? `${m.brief} · ${rupiah(m.reward)}` : 'Selesaikan misi sebelumnya'}</span></li>`).join('') + '</ol>';
  } else if (tab === 'fakta') {
    const all = Object.keys(FACTS);
    body = `<p>${s.facts.length} dari ${all.length} catatan terbuka. Cari papan informasi, Kartu Budaya, dan jajanan.</p>` + all.filter((k) => s.facts.includes(k)).map((k) => `<details><summary>${FACTS[k][0]}</summary><p>${FACTS[k][1]}</p></details>`).join('');
  } else if (tab === 'koleksi') {
    body = `<p><b>Kartu Budaya:</b> ${s.cards.length}/${game.totalCards} · <b>Foto Jogja:</b> ${s.photos.length}/${PHOTO_SPOTS.length} · <b>Kuis benar:</b> ${s.stats.quiz}</p>
      <p><b>Ojek:</b> ${s.stats.ojek} penumpang · <b>Gamelan terbaik:</b> ${s.stats.gamelan}% · <b>Batik terbaik:</b> ${s.stats.batik}% · <b>Masangin:</b> ${s.stats.masangin ? 'berhasil' : 'belum'} · <b>Bersih Malioboro:</b> ${s.stats.litter ? 'selesai' : 'belum'}</p>
      <h3>Daftar buruan foto</h3><ul class="spots">${PHOTO_SPOTS.map(([r, n]) => `<li class="${s.photos.includes(n) ? 'done' : ''}">${n} <span>${PLACES[r].short}</span></li>`).join('')}</ul>
      <div class="album">${Object.entries(game.album).map(([n, src]) => `<figure><img src="${src}" alt="${n}"><figcaption>${n}</figcaption></figure>`).join('')}</div>`;
  } else body = controlsHelp();
  const p = game.hud.open(`<h2>Buku Jejak</h2><nav>${tabs.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</nav>${body}<button class="btn" data-close>Tutup</button>`, { cls: 'wide' });
  p.querySelector('nav').onclick = (e) => { const t = e.target.dataset.t; if (t) openJournal(game, t); };
  p.querySelector('[data-close]').onclick = () => game.hud.close();
}

export const controlsHelp = () => `<table class="keys">
  <tr><th>Jalan / kemudi</th><td>W A S D atau panah</td></tr>
  <tr><th>Lari / gas tambahan</th><td>Shift</td></tr>
  <tr><th>Lompat / rem</th><td>Spasi</td></tr>
  <tr><th>Naik / turun kendaraan</th><td>F</td></tr>
  <tr><th>Bicara / aksi</th><td>E atau Enter</td></tr>
  <tr><th>Pukul</th><td>K atau klik kiri</td></tr>
  <tr><th>Kamera</th><td>Geser mouse, roda untuk jarak</td></tr>
  <tr><th>Peta · Buku Jejak</th><td>M · J</td></tr>
  <tr><th>Kamera foto · Radio · Klakson</th><td>P · R · H</td></tr>
  <tr><th>Jeda</th><td>Esc</td></tr>
</table><p>Di ponsel: tongkat kiri untuk bergerak, tombol kanan untuk aksi, geser layar untuk memutar kamera. Gamepad juga bisa.</p>`;
