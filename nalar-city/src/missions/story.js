import * as THREE from 'three';
import * as L from '../edu/logic.js';
import { PLACES, roadAt, nearestNode, nodePos, adjacency } from '../world/layout.js';
import { box, cyl, lambert, glow, textSprite, makeCar, makeDrone, makePerson } from '../world/models.js';
import { modal, el, note, padHtml, wireScratch, toast } from '../ui/ui.js';
import { sfx } from '../game/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const svgWrap = (w, h, body, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`;

// ====================================================================== 1. Rute
const COLS = [-180, 0, 180];
const routeWorld = (n) => ({ x: COLS[n % 3], z: COLS[Math.floor(n / 3)] });

function routePlanner(weights, start, targets, stats, best) {
  const P = (n) => [60 + (n % 3) * 150, 40 + Math.floor(n / 3) * 110];
  let path = [start], shown = 0;
  const hints = [
    'Jarak semua ruas di peta sama, tetapi waktunya tidak. Hindari ruas merah yang macet.',
    `Ada ${targets.length} tujuan, jadi ada ${targets.length === 3 ? '3! = 6' : '4! = 24'} urutan kunjungan. Bandingkan beberapa urutan.`,
    `Urutan kunjungan terbaik: ${best.order.map((n) => L.ROUTE_NAMES[n]).join(' → ')}. Cari jalan termurah di antaranya.`,
  ];
  return modal({
    kicker: 'Misi 1 · Graf berbobot', title: 'Rencanakan rute vaksin', wide: true,
    html: `<p>Mulai dari <b>${L.ROUTE_NAMES[start]}</b>, kunjungi semua pos <b>💉</b> dengan total waktu sekecil mungkin. Angka di ruas = menit. Ketuk simpang yang bertetangga untuk menyusun rute.</p>
      <div id="graph"></div><p class="readout" id="rt"></p><div class="row"><button class="btn" id="undo">Hapus langkah</button><button class="btn" id="clr">Ulang dari awal</button><button class="link" id="hintbtn">Minta petunjuk</button></div><div id="hints"></div>${padHtml}`,
    actions: [{ label: 'Nanti saja', value: null }],
    onMount(body, close, card) {
      wireScratch(body);
      const go = el('button', { class: 'btn primary' }, 'Kirim dengan rute ini');
      card.querySelector('footer').append(go);
      const draw = () => {
        const used = new Set(path.slice(1).map((n, i) => L.edgeKey(path[i], n)));
        let s = '<rect x="0" y="178" width="420" height="34" class="river"/><text x="414" y="200" class="rlabel" text-anchor="end">sungai</text>';
        for (const [a, b] of L.ROUTE_EDGES) {
          const [x1, y1] = P(a), [x2, y2] = P(b), w = weights[L.edgeKey(a, b)];
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - (y1 === y2 ? 0 : 6);
          s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="edge ${w >= 8 ? 'jam' : ''} ${used.has(L.edgeKey(a, b)) ? 'used' : ''}"/>`;
          s += `<rect x="${mx - 13}" y="${my - 11}" width="26" height="22" rx="6" class="wbg"/><text x="${mx}" y="${my + 5}" class="wt">${w}</text>`;
        }
        for (let n = 0; n < 9; n++) {
          const [x, y] = P(n), t = targets.includes(n), v = path.includes(n);
          s += `<g class="node ${v ? 'vis' : ''} ${t ? 'tgt' : ''} ${n === path[path.length - 1] ? 'here' : ''}" data-n="${n}" tabindex="0" role="button" aria-label="Simpang ${L.ROUTE_NAMES[n]}"><circle cx="${x}" cy="${y}" r="21"/><text x="${x}" y="${y + 6}">${L.ROUTE_NAMES[n]}</text>${t ? `<text x="${x + 24}" y="${y - 14}" class="syr">💉</text>` : ''}</g>`;
        }
        body.querySelector('#graph').innerHTML = svgWrap(420, 300, s, 'graph');
        const done = targets.every((t) => path.includes(t));
        body.querySelector('#rt').innerHTML = `Rute: <b>${path.map((n) => L.ROUTE_NAMES[n]).join(' → ')}</b><br>Total waktu: <b>${L.pathCost(weights, path)} menit</b> · Pos terlayani: ${targets.filter((t) => path.includes(t)).length}/${targets.length}`;
        go.disabled = !done;
        body.querySelectorAll('.node').forEach((g) => {
          const act = () => {
            const n = Number(g.dataset.n), last = path[path.length - 1];
            if (L.ROUTE_EDGES.some(([a, b]) => L.edgeKey(a, b) === L.edgeKey(n, last)) && n !== last && path.length < 16) { path.push(n); sfx('click'); draw(); }
          };
          g.onclick = act;
          g.onkeydown = (e) => (e.key === 'Enter' || e.key === ' ') && act();
        });
      };
      body.querySelector('#undo').onclick = () => { if (path.length > 1) path.pop(); draw(); };
      body.querySelector('#clr').onclick = () => { path = [start]; draw(); };
      body.querySelector('#hintbtn').onclick = (e) => {
        body.querySelector('#hints').append(el('p', { class: 'hint' }, hints[shown++]));
        stats.hints++;
        if (shown >= hints.length) e.target.remove();
      };
      go.onclick = () => close(path);
      draw();
    },
  });
}

async function runRoute(m) {
  await m.say('Dr. Laras', [
    'Agen, listrik lemari pendingin kami terganggu gara-gara <b>Si Glitch</b>. Vaksin harus segera dipindahkan ke pos kesehatan.',
    'Jalan di Arunika tidak sama lancarnya. Rencanakan dulu rutenya, baru tancap gas.',
  ], '#ff5d73');
  const weights = L.makeWeights();
  const targets = L.shuffle([0, 1, 2, 3, 5, 6, 7, 8]).slice(0, m.level === 'SMP' ? 3 : 4);
  const best = L.bestTour(weights, 4, targets);
  let path;
  for (;;) {
    path = await routePlanner(weights, 4, targets, m.stats, best);
    if (!path) m.abort();
    const cost = L.pathCost(weights, path);
    if (cost <= best.cost) { sfx('ok'); await note('Rute optimal!', `<p>${cost} menit. Tidak ada rute yang lebih cepat.</p>`, { ok: 'Berangkat' }); break; }
    m.stats.mistakes++;
    sfx('no');
    const keep = await modal({
      title: 'Masih bisa lebih cepat',
      html: `<p>Rutemu <b>${cost} menit</b>. Ada rute <b>${best.cost} menit</b>, selisih ${cost - best.cost} menit. Vaksin makin hangat tiap menit.</p>`,
      actions: [{ label: 'Pakai rute ini', value: true }, { label: 'Cari rute lebih baik', value: false, primary: true }],
    });
    if (keep) break;
  }
  // mengemudi
  m.G.boardCarAt(0, -4, Math.PI / 2);
  const posts = targets.map((t) => { const p = routeWorld(t); return { t, mark: m.marker(p.x, p.z, 0xff5d73, 'Pos Vaksin') }; });
  let time = 0;
  for (let k = 1; k < path.length; k++) {
    const p = routeWorld(path[k]);
    m.objective(`Ikuti rute: menuju simpang ${L.ROUTE_NAMES[path[k]]} (${k}/${path.length - 1})`);
    m.waypoint(p);
    const next = m.marker(p.x, p.z, 0x35d0ba);
    await m.until((dt) => { time += dt; m.timer(`${time.toFixed(0)} dtk`); return m.near(p, 9); });
    next.visible = false;
    for (const post of posts) if (post.t === path[k] && post.mark.visible) { post.mark.visible = false; sfx('coin'); toast(`Vaksin tiba di pos ${L.ROUTE_NAMES[post.t]}`, 'ok'); }
  }
  return {
    learned: `<p>Kota bisa digambar sebagai <b>graf</b>: simpang adalah <i>simpul</i>, jalan adalah <i>sisi</i>, dan waktu tempuh adalah <i>bobot</i>. Rute tercepat adalah jalur berbobot terkecil.</p><p>Algoritma <b>Dijkstra</b> mencarinya dengan selalu memperluas simpul yang biayanya paling kecil. Aplikasi peta memakai gagasan ini setiap hari.</p>`,
  };
}

// ====================================================================== 2. Tangga
function makeLadder(length) {
  const g = new THREE.Group();
  for (const s of [-0.5, 0.5]) box(0.18, length, 0.18, 0xffd23f, 0, length / 2, s, g);
  for (let y = 0.6; y < length; y += 0.8) box(0.12, 0.12, 1.1, 0xffd23f, 0, y, 0, g);
  return g;
}
async function runLadder(m) {
  await m.say('Bang Jago', [
    'Kucing kesayangan warga terjebak di atap! Mesin tangga otomatis juga kena Glitch.',
    'Kamu yang harus memasukkan panjangnya. Kalau salah, tangganya tidak akan pas.',
  ], '#ff8a3d');
  const rounds = L.ladderRounds(m.level);
  const wallX = 234, z = -45;
  const stage = m.add(new THREE.Group());
  const label = (text, x, y, lz = z + 2) => { const s = textSprite(text, { scale: 0.8 }); s.position.set(x, y, lz); stage.add(s); };
  const tower = (x, h, color = 0xc56f5c) => {
    box(4, h, 6, color, x + 2, h / 2 + 0.3, z, stage);
    box(4.6, 0.3, 6.6, 0x51566f, x + 2, h + 0.45, z, stage);
  };
  const cat = (x, y) => {
    box(0.8, 0.5, 0.4, 0x2c2f3f, x, y + 0.3, z, stage);
    box(0.4, 0.4, 0.4, 0x2c2f3f, x - 0.4, y + 0.7, z, stage);
    for (const s of [-0.12, 0.12]) box(0.1, 0.18, 0.1, 0x2c2f3f, x - 0.4, y + 0.98, z + s, stage);
  };
  for (let i = 0; i < rounds.length; i++) {
    const q = rounds[i];
    for (;;) {
      stage.clear();
      let title, html, hints, h, base, baseX;
      if (q.kind === 'zip') {
        h = q.h1; base = q.gap; baseX = wallX - q.gap;
        tower(wallX, q.h1); tower(baseX - 4, q.h2, 0x7f8fb8); cat(wallX + 1, q.h1 + 0.4);
        label(`${q.h1} m`, wallX + 1.5, q.h1 + 2.5); label(`${q.h2} m`, baseX - 2, q.h2 + 2); label(`jarak ${q.gap} m`, wallX - q.gap / 2, 1.6);
        title = 'Tali luncur antargedung';
        html = `<p>Tali lurus dipasang dari atap setinggi <b>${q.h2} m</b> ke atap setinggi <b>${q.h1} m</b>. Jarak mendatar kedua gedung <b>${q.gap} m</b>. Berapa panjang talinya?</p>` + triSvg(`${q.gap} m`, `selisih tinggi ?`, 'tali ?');
        hints = ['Gambar segitiga siku-siku. Sisi tegaknya adalah <b>selisih</b> tinggi, bukan tinggi gedung.', `Selisih tinggi = ${q.h1} − ${q.h2}. Lalu c² = a² + b².`];
      } else if (q.kind === 'height') {
        h = q.height; base = q.base; baseX = wallX - base;
        tower(wallX, h); cat(wallX + 1, h + 0.4);
        label(`tinggi ? m`, wallX + 2, h + 2.5); label(`jarak ${base} m`, wallX - base / 2, 1.6); label(`tangga ${q.length} m`, wallX - base / 2 - 2, h / 2 + 2);
        title = 'Seberapa tinggi atapnya?';
        html = `<p>Tangga sepanjang <b>${q.length} m</b> tepat mencapai tepi atap saat kakinya <b>${base} m</b> dari dinding. Petugas perlu tahu tinggi atap.</p>` + triSvg(`${base} m`, 'tinggi ?', `${q.length} m`);
        hints = ['Kali ini sisi miringnya sudah diketahui. Yang dicari salah satu sisi siku.', `h² = ${q.length}² − ${base}²`];
      } else {
        h = q.height; base = q.kind === 'trig' ? q.base : q.base; baseX = wallX - base;
        tower(wallX, h); cat(wallX + 1, h + 0.4);
        label(`${h} m`, wallX + 2, h + 2.5);
        if (q.kind === 'trig') {
          label(`${q.angle}°`, baseX + 2.2, 2);
          title = 'Tangga bersudut tetap';
          html = `<p>Demi keselamatan, tangga harus membentuk sudut <b>${q.angle}°</b> dengan tanah. Atap setinggi <b>${h} m</b>. Berapa panjang tangga? (sin 60° ≈ ${q.sin}, satu desimal)</p>` + triSvg('jarak ?', `${h} m`, 'tangga ?', `${q.angle}°`);
          hints = ['sin θ = sisi depan ÷ sisi miring.', `Panjang tangga = ${h} ÷ ${q.sin}`];
        } else {
          label(`jarak ${base} m`, wallX - base / 2, 1.6);
          title = 'Panjang tangga';
          html = `<p>Atap setinggi <b>${h} m</b>. Kaki tangga hanya bisa diletakkan <b>${base} m</b> dari dinding. Berapa meter tangga harus dipanjangkan?</p>` + triSvg(`${base} m`, `${h} m`, 'tangga ?');
          hints = ['Dinding tegak lurus tanah, jadi terbentuk segitiga siku-siku. Tangga adalah sisi miringnya.', 'c² = a² + b²', `c = √(${base}² + ${h}²) = √${base * base + h * h}`];
        }
      }
      const camDist = Math.max(22, base * 1.25, h * 1.6);
      m.camera(V(wallX - base / 2 - 5, h * 0.55 + 4, z + camDist), V(wallX - base / 2, h * 0.5, z));
      m.objective(`Penyelamatan ${i + 1}/${rounds.length}`);
      const ans = await m.askNumber({ kicker: 'Misi 2 · Pythagoras' + (m.level === 'SMA' ? ' & trigonometri' : ''), title, html, hints, unit: 'm' });
      // tampilkan akibat jawaban di dunia
      const exact = Math.abs(ans - q.answer) <= (Number.isInteger(q.answer) ? 0.05 : 0.15);
      const pivot = new THREE.Group();
      stage.add(pivot);
      let finalLen;
      if (q.kind === 'height') {
        pivot.position.set(baseX, 0.3, z);
        finalLen = q.length;
        pivot.rotation.z = -Math.atan2(base, q.height);
        const by = Math.max(0.5, Math.min(40, ans));
        box(2.4, 0.3, 3, exact ? glow(0x35d0ba, 1) : glow(0xff5d73, 1), wallX - 1.3, by + 0.3, z, stage);
        label(`tebakanmu ${L.fmt(ans)} m`, wallX - 5, by + 1.4, z + 4);
      } else {
        finalLen = Math.max(0.5, Math.min(70, ans));
        const rise = q.kind === 'zip' ? q.h1 - q.h2 : h;
        const run = q.kind === 'zip' ? q.gap : base;
        pivot.position.set(baseX, q.kind === 'zip' ? q.h2 + 0.6 : 0.3, z);
        pivot.rotation.z = -Math.atan2(run, rise);
      }
      const prop = q.kind === 'zip' ? (() => { const g = new THREE.Group(); box(0.25, finalLen, 0.25, glow(0x35d0ba, 1.2), 0, finalLen / 2, 0, g); return g; })() : makeLadder(finalLen);
      pivot.add(prop);
      prop.scale.y = 0.02;
      let t = 0;
      await m.until((dt) => { t += dt; prop.scale.y = Math.min(1, t / 1.6); return t > 2.4; });
      if (exact) { sfx('ok'); await note('Pas sekali!', `<p>Jawabanmu <b>${L.fmt(ans)} m</b> tepat.</p>`, { ok: 'Lanjut' }); break; }
      m.stats.mistakes++;
      sfx('no');
      const why = q.kind === 'height'
        ? (ans > q.answer ? 'Keranjang penyelamatmu di atas ujung tangga. Tinggimu terlalu besar.' : 'Keranjang penyelamatmu di bawah ujung tangga. Tinggimu terlalu kecil.')
        : ans < q.answer ? `${q.kind === 'zip' ? 'Talinya' : 'Tangganya'} tidak sampai. Kurang panjang.` : `${q.kind === 'zip' ? 'Talinya' : 'Tangganya'} melewati atap. Terlalu panjang.`;
      await note('Belum pas', `<p>${why}</p>`, { ok: 'Hitung lagi' });
    }
  }
  return {
    learned: `<p>Pada segitiga siku-siku berlaku <b>a² + b² = c²</b>. Jika sisi miring diketahui, sisi siku dicari dengan pengurangan: a² = c² − b².</p><p>Tukang bangunan, pemadam kebakaran, dan perancang jalur landai memakainya. Aturan aman tangga: kaki tangga sekitar 1 m dari dinding untuk tiap 4 m tinggi.</p>`,
  };
}
function triSvg(base, side, hyp, angle) {
  return svgWrap(300, 150, `<path d="M30 125H250V20Z" class="tri"/><path d="M234 125V109H250" class="tri-r"/><text x="140" y="144">${base}</text><text x="258" y="78" class="start">${side}</text><text x="125" y="62">${hyp}</text>${angle ? `<text x="72" y="118">${angle}</text>` : ''}`, 'diagram');
}

// ====================================================================== 3. Lompatan
async function runJump(m) {
  await m.say('Kak Sinta', [
    'Jembatan di sini diputus Glitch, dan suku cadang server ada di tongkang di tengah sungai.',
    'Mobil stunt-ku bisa melompat, asalkan sudut dan kecepatannya dihitung tepat. Anggap g = 10 m/s² dan hambatan udara diabaikan.',
  ], '#35d0ba');
  const X = 90, lipZ = 8, H0 = 2.5;
  const rounds = L.jumpRounds(m.level);
  const stage = m.add(new THREE.Group());
  const car = makeCar(m.G.state.color, 'sport');
  m.add(car);
  m.hideActors();
  m.G.setTraffic(false);
  m.onCleanup(() => m.G.setTraffic(true));
  const trail = m.add(new THREE.Group());
  for (let i = 0; i < rounds.length; i++) {
    const q = rounds[i];
    for (;;) {
      stage.clear(); trail.clear();
      // landasan luncur
      const angle = q.ask === 'v' ? q.angle : 20;
      const ramp = box(8, 0.4, 11, 0xffb547, X, H0 / 2, lipZ - 5.2, stage);
      ramp.rotation.x = -Math.atan2(H0, 10.5);
      for (const s of [-3, 3]) box(0.6, H0, 0.6, 0x47506e, X + s, H0 / 2, lipZ - 0.4, stage);
      const bz = lipZ + q.dist;
      box(10, H0 + 2, 6, 0x35d0ba, X, (H0 - 2) / 2, bz, stage);
      box(10, 0.1, 0.5, glow(0xffffff, 1), X, H0 + 0.06, bz, stage);
      const tag = textSprite(`${L.fmt(q.dist)} m`, { scale: 1.3 }); tag.position.set(X, H0 + 5, bz); stage.add(tag);
      if (q.cable) {
        for (const s of [-8, 8]) box(0.4, H0 + q.cable + 2, 0.4, 0x30364f, X + s, (H0 + q.cable) / 2 - 1, lipZ + q.dist / 2, stage);
        box(16, 0.15, 0.15, glow(0xff2a4d, 2), X, H0 + q.cable, lipZ + q.dist / 2, stage);
        const c = textSprite(`kabel ${q.cable} m di atas landasan`, { scale: 0.8 }); c.position.set(X, H0 + q.cable + 2.4, lipZ + q.dist / 2); stage.add(c);
      }
      car.position.set(X, 0, -46); car.rotation.set(0, 0, 0);
      const side = V(X - Math.max(42, q.dist * 0.9), 20, lipZ + q.dist / 2 - 4);
      m.camera(side, V(X, 6, lipZ + q.dist / 2 - 4));
      m.objective(`Lompatan ${i + 1}/${rounds.length}`);
      const value = await m.askNumber(q.ask === 'v'
        ? {
            kicker: 'Misi 3 · Gerak parabola', title: `Tongkang berjarak ${L.fmt(q.dist)} m`, unit: 'm/s', label: 'Kecepatan lepas',
            html: `<p>Sudut landasan <b>${q.angle}°</b>. Titik lepas dan dek tongkang sama tinggi. Tongkang menerima pendaratan sampai ±${L.LAND_TOL} m dari tengahnya.</p><p class="formula">R = v² · sin 2θ / g</p>${m.level === 'SMP' ? `<p>Untuk sudut ini sin 2θ = <b>${q.angle === 45 ? '1' : '0,5'}</b>, dan g = 10.</p>` : ''}`,
            hints: ['Masukkan R, θ, dan g ke rumus, lalu cari v.', `v² = R · g ÷ sin 2θ${m.level === 'SMA' ? ` (sin ${2 * q.angle}° ≈ ${L.fmt(Math.sin((2 * q.angle * Math.PI) / 180), 3)})` : ''}`, `v = akar(${L.fmt(q.dist)} × 10 ÷ ${L.fmt(Math.sin((2 * q.angle * Math.PI) / 180), 3)})`],
            submit: 'Luncurkan!',
          }
        : {
            kicker: 'Misi 3 · Gerak parabola', title: 'Lewat di bawah kabel', unit: '°', label: 'Sudut landasan',
            html: `<p>Kecepatan terkunci di <b>${q.v} m/s</b>. Tongkang ${L.fmt(q.dist)} m. Kabel membentang <b>${q.cable} m</b> di atas tinggi landasan, tepat di tengah lintasan. Pilih sudut yang mendarat <i>dan</i> tidak tersangkut.</p><p class="formula">R = v² · sin 2θ / g &nbsp;·&nbsp; H = v² · sin² θ / 2g</p>`,
            hints: ['Hitung sin 2θ yang dibutuhkan dulu.', 'sin 2θ = 0,5 punya dua jawaban: 2θ = 30° atau 150°.', 'Bandingkan tinggi puncak kedua sudut itu.'],
            submit: 'Luncurkan!',
          });
      const clamped = q.ask === 'v' ? Math.max(1, Math.min(34, value)) : Math.max(5, Math.min(80, value));
      const res = L.jumpResult(q, clamped);
      const rad = (res.deg * Math.PI) / 180;
      // ancang-ancang
      let t = 0;
      sfx('jump');
      await m.until((dt) => {
        t += dt;
        const k = Math.min(1, t / 1.7);
        car.position.z = -46 + (lipZ + 46) * k * k;
        car.position.y = car.position.z > lipZ - 10 ? ((car.position.z - lipZ + 10) / 10) * H0 : 0;
        car.rotation.x = car.position.z > lipZ - 10 ? -Math.atan2(H0, 10) : 0;
        m.timer(`${Math.round(res.v * k * 3.6)} km/j`);
        return k >= 1;
      });
      // melayang (gerak lambat)
      t = 0;
      let next = 0, snagged = false, landed = false, water = false;
      const vz = res.v * Math.cos(rad), vy = res.v * Math.sin(rad);
      const flight = (2 * vy) / L.G;
      await m.until((dt) => {
        t += dt * Math.min(1.1, Math.max(0.55, flight / 3.5));
        let z = lipZ + vz * t, y = H0 + vy * t - (L.G / 2) * t * t;
        if (res.snag && z >= lipZ + q.dist / 2 && !snagged) { snagged = true; }
        if (snagged) { z = lipZ + q.dist / 2; y = car.position.y - dt * 14; }
        if (!snagged && t >= flight && res.ok) { landed = true; z = lipZ + res.R; y = H0; }
        car.position.set(X, y, z);
        car.rotation.x = snagged || landed ? 0 : -Math.atan2(vy - L.G * t, vz);
        if (t > next && !landed) { next += 0.18; box(0.45, 0.45, 0.45, glow(0xffb547, 2), X, y + 0.8, z, trail); }
        if (y < -2.2) water = true;
        return landed || water;
      });
      m.timer('');
      sfx(landed ? 'ok' : 'splash');
      if (water) for (let k = 0; k < 40; k++) box(0.6, 0.6, 0.6, 0xbfe9ff, X + (Math.random() - 0.5) * 9, -2 + Math.random() * 3, car.position.z + (Math.random() - 0.5) * 9, trail);
      const stats = `<p class="readout">Kecepatan ${L.fmt(res.v)} m/s · sudut ${L.fmt(res.deg)}°<br>Jarak R = <b>${L.fmt(res.R, 1)} m</b> (target ${L.fmt(q.dist)} m) · puncak H = ${L.fmt(res.H, 1)} m</p>`;
      if (landed) { await note('Mendarat mulus!', stats, { ok: 'Lanjut' }); break; }
      m.stats.mistakes++;
      await note(snagged ? 'Tersangkut kabel' : 'Tercebur!', stats + `<p>${snagged ? 'Lintasanmu terlalu tinggi.' : res.R < q.dist ? 'Lompatanmu kurang jauh.' : 'Lompatanmu kejauhan.'}</p>`, { ok: 'Coba lagi' });
    }
  }
  return {
    learned: `<p>Gerak parabola adalah gabungan <b>gerak lurus beraturan</b> mendatar dan <b>gerak berubah beraturan</b> tegak. Karena R sebanding dengan <b>v²</b>, kecepatan 2× membuat jarak 4×.</p><p>Jarak terjauh tercapai di 45°. Dua sudut yang jumlahnya 90° (misalnya 15° dan 75°) mendarat di jarak sama, tetapi tinggi puncaknya berbeda.</p>`,
  };
}

// ====================================================================== 4. Drone
const OPS = { F: '⬆ Maju', L: '↺ Belok kiri', R: '↻ Belok kanan', loop: '🔁 Ulangi', ifR: '❓ Jika depan tertutup → kanan', ifL: '❓ Jika depan tertutup → kiri' };
function droneMini(level) {
  let s = '';
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) s += `<rect x="${x * 30}" y="${y * 30}" width="28" height="28" rx="4" class="${level.walls.some(([a, b]) => a === x && b === y) ? 'wall' : 'cell'}"/>`;
  for (const [x, y] of level.targets) s += `<text x="${x * 30 + 14}" y="${y * 30 + 21}">📦</text>`;
  const [x, y, d] = level.start;
  s += `<g transform="translate(${x * 30 + 14},${y * 30 + 14}) rotate(${d * 90})"><path d="M0 -11L9 9L0 4L-9 9Z" class="drone"/></g>`;
  return svgWrap(178, 178, s, 'dronemap');
}
function droneEditor(level, program, n, total, sma, message, stats) {
  let target = null, uid = Date.now();
  const find = (list, id) => { for (const b of list) { if (b.id === id) return b; if (b.body) { const f = find(b.body, id); if (f) return f; } } return null; };
  const remove = (list, id) => { const i = list.findIndex((b) => b.id === id); if (i >= 0) list.splice(i, 1); else list.forEach((b) => b.body && remove(b.body, id)); };
  return modal({
    kicker: `Misi 4 · Algoritma · level ${n}/${total}`, title: level.name,
    html: `${message ? `<p class="hint">${message}</p>` : ''}<p>Susun perintah agar drone mengambil semua paket. Panah menunjukkan arah hadap drone. Target bintang tiga: <b>${level.par} blok</b>, maksimal ${level.maxBlocks}.</p>${droneMini(level)}
      <div class="row palette">${['F', 'L', 'R', 'loop', ...(sma ? ['ifR', 'ifL'] : [])].map((o) => `<button class="btn" data-op="${o}">${OPS[o]}</button>`).join('')}</div>
      <div id="prog" class="prog"></div><p class="readout" id="count"></p><div class="row"><button class="link" id="clear">Hapus semua</button><button class="link" id="tip">Minta petunjuk</button></div><p class="hint" id="tiptext" hidden>${level.tip}</p>`,
    actions: [{ label: 'Nanti saja', value: null }],
    onMount(body, close, card) {
      card.closest('.scrim').classList.add('side');
      const run = el('button', { class: 'btn primary' }, '▶ Jalankan');
      card.querySelector('footer').append(run);
      const render = () => {
        const list = (arr) => arr.map((b) => b.op === 'loop'
          ? `<li class="loop ${target === b.id ? 'sel' : ''}"><div class="blk"><button class="pickloop" data-id="${b.id}">🔁 Ulangi ${b.n}×</button><button data-minus="${b.id}" aria-label="Kurangi">−</button><button data-plus="${b.id}" aria-label="Tambah">+</button><button data-del="${b.id}" aria-label="Hapus">✕</button></div><ul>${list(b.body) || '<li class="empty">ketuk Ulangi ini, lalu pilih perintah</li>'}</ul></li>`
          : `<li><div class="blk">${OPS[b.op]}<button data-del="${b.id}" aria-label="Hapus">✕</button></div></li>`).join('');
        body.querySelector('#prog').innerHTML = `<button class="root ${target === null ? 'sel' : ''}" id="root">▶ Program utama</button><ul>${list(program) || '<li class="empty">belum ada perintah</li>'}</ul>`;
        const c = L.countBlocks(program);
        body.querySelector('#count').textContent = `${c} blok terpakai`;
        run.disabled = !c || c > level.maxBlocks;
        body.querySelector('#root').onclick = () => { target = null; render(); };
        body.querySelectorAll('.pickloop').forEach((x) => (x.onclick = () => { const id = Number(x.dataset.id); target = target === id ? null : id; render(); }));
        body.querySelectorAll('[data-del]').forEach((x) => (x.onclick = () => { remove(program, Number(x.dataset.del)); if (target !== null && !find(program, target)) target = null; render(); }));
        body.querySelectorAll('[data-plus],[data-minus]').forEach((x) => (x.onclick = () => {
          const b = find(program, Number(x.dataset.plus ?? x.dataset.minus));
          b.n = Math.max(2, Math.min(20, b.n + (x.dataset.plus ? 1 : -1)));
          render();
        }));
      };
      body.querySelectorAll('[data-op]').forEach((x) => (x.onclick = () => {
        if (L.countBlocks(program) >= level.maxBlocks) { toast('Jumlah blok sudah maksimal. Coba pakai Ulangi.', 'warn'); return; }
        const b = { op: x.dataset.op, id: ++uid };
        if (b.op === 'loop') { b.n = 3; b.body = []; }
        ((target !== null && find(program, target)?.body) || program).push(b);
        if (b.op === 'loop') target = b.id;
        sfx('click'); render();
      }));
      body.querySelector('#clear').onclick = () => { program.length = 0; target = null; render(); };
      body.querySelector('#tip').onclick = (e) => { body.querySelector('#tiptext').hidden = false; stats.hints++; e.target.remove(); };
      run.onclick = () => close(true);
      render();
    },
  });
}

async function runDrone(m) {
  await m.say('Raka', [
    'Drone kurirku kehilangan autopilot. Ia hanya menurut pada <b>blok perintah</b>.',
    'Komputer itu patuh tetapi tidak menebak-nebak. Urutan salah sedikit, drone menabrak. Pakai <b>Ulangi</b> supaya programnya pendek.',
  ], '#35d0ba');
  const levels = L.DRONE_LEVELS.filter((l) => m.level === 'SMA' || !l.smaOnly);
  const cx = 45, cz = -45, cell = 5;
  const at = (x, y) => V(cx - 15 + (x + 0.5) * cell, 0, cz - 15 + (y + 0.5) * cell);
  const stage = m.add(new THREE.Group());
  const drone = m.add(makeDrone());
  m.camera(V(cx, 40, cz + 28), V(cx, 0, cz + 1));
  for (let i = 0; i < levels.length; i++) {
    const level = levels[i], program = [];
    let message = '';
    const build = () => {
      stage.clear();
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const p = at(x, y); box(cell - 0.3, 0.12, cell - 0.3, (x + y) % 2 ? 0xe8e2d4 : 0xd3cbbb, p.x, 0.38, p.z, stage); }
      for (const [x, y] of level.walls) { const p = at(x, y); box(3.6, 3, 3.6, 0x9b6a45, p.x, 1.9, p.z, stage); box(3.8, 0.3, 3.8, 0x6f4a2f, p.x, 3.5, p.z, stage); }
      const packs = level.targets.map(([x, y]) => { const p = at(x, y); return box(1.7, 1.7, 1.7, glow(0xffb547, 0.8), p.x, 1.3, p.z, stage); });
      const [sx, sy, d] = level.start;
      drone.position.copy(at(sx, sy)).setY(2.6);
      drone.rotation.y = Math.PI - (d * Math.PI) / 2;
      return packs;
    };
    for (;;) {
      build();
      m.objective(`Program drone: level ${i + 1}/${levels.length}`);
      if (!(await droneEditor(level, program, i + 1, levels.length, m.level === 'SMA', message, m.stats))) m.abort();
      const packs = build();
      const res = L.runDrone(level, program);
      let k = 0, t = 0;
      await m.until((dt) => {
        drone.userData.rotors.forEach((r) => (r.rotation.y += dt * 30));
        t += dt;
        const step = res.steps[k];
        if (!step) return t > 0.5;
        const goal = at(step.x, step.y);
        const crash = res.status === 'crash' && k === res.steps.length - 1;
        if (crash) { const dir = [[0, -1], [1, 0], [0, 1], [-1, 0]][step.d]; goal.x += dir[0] * 2.2; goal.z += dir[1] * 2.2; }
        const a = Math.min(1, dt * 11);
        drone.position.x += (goal.x - drone.position.x) * a;
        drone.position.z += (goal.z - drone.position.z) * a;
        const rot = Math.PI - (step.d * Math.PI) / 2;
        drone.rotation.y += Math.atan2(Math.sin(rot - drone.rotation.y), Math.cos(rot - drone.rotation.y)) * a;
        if (t > 0.3) {
          t = 0; k++;
          level.targets.forEach(([x, y], n) => { if (x === step.x && y === step.y && packs[n].visible) { packs[n].visible = false; sfx('coin'); } });
          if (crash) sfx('crash');
        }
        return false;
      });
      if (res.status === 'win') {
        sfx('ok');
        const used = L.countBlocks(program);
        if (used > level.par) m.stats.mistakes++;
        await note('Paket diambil!', `<p>${used} blok, ${res.steps.length} langkah. ${used <= level.par ? 'Programmu seefisien target.' : `Bisa dibuat ${level.par} blok dengan pola berulang.`}</p>`, { ok: 'Lanjut' });
        break;
      }
      m.stats.mistakes++;
      sfx('no');
      message = { crash: 'Drone menabrak. Telusuri programmu langkah demi langkah (debugging).', short: `Program selesai tetapi masih ada paket tertinggal (${res.collected}/${level.targets.length} terambil).`, limit: 'Program terlalu panjang atau berputar tanpa hasil.' }[res.status];
    }
  }
  return {
    learned: `<p>Kamu baru memakai empat pilar <b>berpikir komputasional</b>: memecah masalah (dekomposisi), mengenali pola, mengabaikan hal tak penting (abstraksi), dan menyusun algoritma.</p><p><b>Perulangan</b> membuat program pendek, <b>percabangan</b> membuatnya bisa bereaksi pada keadaan, dan <b>debugging</b> adalah bagian normal dari pekerjaan.</p>`,
  };
}

// ====================================================================== 5. Gerbang logika
function circuitSvg(expr, vars, env, lit) {
  const parts = [], leafY = Object.fromEntries(vars.map((v, i) => [v, 34 + i * (150 / Math.max(1, vars.length - 1 || 1))]));
  const depth = (e) => (typeof e === 'string' ? 0 : 1 + Math.max(...e.slice(1).map(depth)));
  const total = depth(expr);
  const cls = (e) => (lit ? (L.evalExpr(e, env) ? 'on' : 'off') : '');
  const walk = (e) => {
    if (typeof e === 'string') return [40, leafY[e]];
    const kids = e.slice(1).map(walk);
    const x = 40 + depth(e) * (250 / total);
    const y = kids.reduce((s, k) => s + k[1], 0) / kids.length + (e[0] === 'NOT' ? 0 : 0);
    kids.forEach(([kx, ky], i) => {
      const midx = x - 34 - i * 7;
      parts.push(`<path d="M${kx + (kx === 40 ? 14 : 24)} ${ky}H${midx}V${y + (kids.length > 1 ? (i ? 9 : -9) : 0)}H${x - 24}" class="wire ${cls(e[i + 1])}"/>`);
    });
    parts.push(`<rect x="${x - 24}" y="${y - 18}" width="48" height="36" rx="10" class="gate"/><text x="${x}" y="${y + 5}" class="gt">${e[0]}</text>`);
    return [x, y];
  };
  const [ox, oy] = walk(expr);
  for (const v of vars) parts.push(`<circle cx="40" cy="${leafY[v]}" r="14" class="pin ${lit ? (env[v] ? 'on' : 'off') : ''}"/><text x="40" y="${leafY[v] + 5}" class="gt">${v}</text>`);
  parts.push(`<path d="M${ox + 24} ${oy}H340" class="wire ${cls(expr)}"/><circle cx="356" cy="${oy}" r="16" class="lamp ${cls(expr)}"/><text x="356" y="${oy + 6}">💡</text>`);
  return svgWrap(380, 220, parts.join(''), 'circuit');
}
const exprText = (e) => (typeof e === 'string' ? e : e[0] === 'NOT' ? `NOT ${exprText(e[1])}` : `(${exprText(e[1])} ${e[0]} ${exprText(e[2])})`);
const gateRef = `<details class="scratch"><summary>Contekan gerbang logika</summary><p><b>AND</b>: 1 bila keduanya 1.<br><b>OR</b>: 1 bila salah satu atau keduanya 1.<br><b>NOT</b>: membalik 0 ↔ 1.<br><b>XOR</b>: 1 bila keduanya berbeda.<br><b>NAND</b>: kebalikan AND. <b>NOR</b>: kebalikan OR.</p></details>`;

function switchPanel(q, env, lit, stats) {
  return modal({
    kicker: 'Misi 5 · Logika · panel 1', title: 'Nyalakan lampu gardu', wide: true,
    html: `<p>Atur saklar (0 = mati, 1 = hidup) supaya keluaran bernilai <b>1</b>. Listrik hanya boleh dialirkan jika kamu yakin.</p><p class="formula">${exprText(q.expr)}</p><div id="c"></div><div class="row" id="sw"></div>${gateRef}<button class="link" id="hintbtn">Minta petunjuk</button><p class="hint" id="h" hidden>Mulai dari ujung kanan: gerbang AND hanya menghasilkan 1 bila kedua masukannya 1. Telusuri mundur.</p>`,
    actions: [{ label: 'Nanti saja', value: null }, { label: '⚡ Alirkan listrik', value: true, primary: true }],
    onMount(body) {
      const draw = () => {
        body.querySelector('#c').innerHTML = circuitSvg(q.expr, q.vars, env, lit);
        const sw = body.querySelector('#sw');
        sw.innerHTML = '';
        for (const v of q.vars) {
          const b = el('button', { class: 'switch' + (env[v] ? ' on' : ''), 'aria-pressed': String(!!env[v]) }, `Saklar ${v}: <b>${env[v]}</b>`);
          b.onclick = () => { env[v] = env[v] ? 0 : 1; lit = false; sfx('click'); draw(); };
          sw.append(b);
        }
      };
      body.querySelector('#hintbtn').onclick = (e) => { body.querySelector('#h').hidden = false; stats.hints++; e.target.remove(); };
      draw();
    },
  });
}
function tablePanel(q, answers, wrong, stats) {
  const rows = L.inputRows(q.vars);
  return modal({
    kicker: 'Misi 5 · Logika · panel 3', title: 'Lengkapi tabel kebenaran', wide: true,
    html: `<p>Pusat kendali hanya menerima tabel yang benar untuk rangkaian ini. Ketuk kolom keluaran untuk mengganti 0/1.</p><p class="formula">${exprText(q.expr)}</p>${circuitSvg(q.expr, q.vars, {}, false)}
      <table class="truth"><thead><tr>${q.vars.map((v) => `<th>${v}</th>`).join('')}<th>Keluaran</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${wrong.has(i) ? 'bad' : ''}">${q.vars.map((v) => `<td>${r[v]}</td>`).join('')}<td><button data-i="${i}" class="bit">${answers[i]}</button></td></tr>`).join('')}</tbody></table>${gateRef}<button class="link" id="hintbtn">Minta petunjuk</button><p class="hint" id="h" hidden>Hitung bertahap: isi dulu nilai tiap kurung, baru gerbang paling luar.</p>`,
    actions: [{ label: 'Nanti saja', value: null }, { label: '⚡ Alirkan listrik', value: true, primary: true }],
    onMount(body) {
      body.querySelectorAll('.bit').forEach((b) => (b.onclick = () => { const i = Number(b.dataset.i); answers[i] = answers[i] ? 0 : 1; b.textContent = answers[i]; sfx('click'); }));
      body.querySelector('#hintbtn').onclick = (e) => { body.querySelector('#h').hidden = false; stats.hints++; e.target.remove(); };
    },
  });
}
async function runPower(m) {
  await m.say('Pak Wira', [
    'Glitch memadamkan seluruh kota! Panel darurat hanya menerima perintah dalam <b>logika</b>.',
    'Setiap panel yang kamu selesaikan menyalakan satu wilayah. Lihat ke jendela gedung.',
  ], '#ffd23f');
  m.G.setHour(20.5);
  const dark = [true, true, true, true];
  m.G.setBlackout(dark);
  m.onCleanup(() => m.G.setBlackout([false, false, false, false]));
  m.camera(V(-60, 150, 190), V(0, 0, -30));
  const [a, b, c] = L.logicLevels(m.level);
  const power = async (districts) => {
    for (const d of districts) dark[d] = false;
    m.G.setBlackout(dark);
    sfx('win');
    await m.wait(2);
  };
  m.objective('Panel 1/3: saklar');
  const env = Object.fromEntries(a.vars.map((v) => [v, 0]));
  let lit = false;
  for (;;) {
    if (!(await switchPanel(a, env, lit, m.stats))) m.abort();
    if (L.evalExpr(a.expr, env)) break;
    m.stats.mistakes++; sfx('no'); lit = true;
    toast('Belum menyala. Kabel berwarna menunjukkan sinyal 1 dan 0.', 'warn');
  }
  await power([0]);
  m.objective('Panel 2/3: pilih gerbang');
  const table = (g) => `<table class="truth"><thead><tr><th>A</th><th>B</th><th>${g}</th></tr></thead><tbody>${L.inputRows(['A', 'B']).map((r) => `<tr><td>${r.A}</td><td>${r.B}</td><td>${L.GATES[g](!!r.A, !!r.B) ? 1 : 0}</td></tr>`).join('')}</tbody></table>`;
  for (;;) {
    const i = await m.askChoice({ kicker: 'Misi 5 · Logika · panel 2', title: 'Gerbang mana yang tepat?', html: `<p>${b.rule}</p>${gateRef}`, options: b.options, hints: ['Buat empat kemungkinan A dan B, lalu tentukan kapan hasilnya harus 1.'] });
    const chosen = b.options[i];
    if (chosen === b.answer) break;
    m.stats.mistakes++; sfx('no');
    await note('Gerbang belum sesuai', `<p>Ini perilaku <b>${chosen}</b>. Bandingkan dengan aturannya: ${b.rule}</p>${table(chosen)}`, { ok: 'Coba lagi' });
  }
  await power([1]);
  m.objective('Panel 3/3: tabel kebenaran');
  const rows = L.inputRows(c.vars), answers = rows.map(() => 0);
  let wrong = new Set();
  for (;;) {
    if (!(await tablePanel(c, answers, wrong, m.stats))) m.abort();
    wrong = new Set(rows.map((r, i) => (answers[i] !== (L.evalExpr(c.expr, r) ? 1 : 0) ? i : -1)).filter((i) => i >= 0));
    if (!wrong.size) break;
    m.stats.mistakes++; sfx('no');
    toast(`${wrong.size} baris masih salah (ditandai merah).`, 'warn');
  }
  await power([2, 3]);
  await m.wait(1);
  return {
    learned: `<p><b>Aljabar Boolean</b> hanya mengenal 0 dan 1. Dengan AND, OR, dan NOT saja, semua perhitungan komputer bisa disusun.</p><p>Tabel kebenaran menguji <i>semua</i> kemungkinan: n masukan punya <b>2ⁿ</b> baris. Tiga saklar = 8 baris, sepuluh saklar = 1.024 baris.</p>`,
  };
}

// ====================================================================== 6. Air
function jugGame(q, stats) {
  let a = 0, b = 0, moves = 0;
  return modal({
    kicker: 'Misi 6 · Pemecahan masalah', title: `Takar tepat ${q.t} liter`,
    html: `<p>Sensor klorin rusak. Dosisnya harus <b>${q.t} L</b>, padahal hanya ada jeriken <b>${q.a} L</b> dan <b>${q.b} L</b> tanpa garis ukur. Solusi terpendek: ${q.par} langkah.</p><div class="jugs" id="jugs"></div>
      <div class="row">${[['fa', `Isi ${q.a} L`], ['fb', `Isi ${q.b} L`], ['ea', `Buang ${q.a} L`], ['eb', `Buang ${q.b} L`], ['ab', `Tuang ${q.a} → ${q.b}`], ['ba', `Tuang ${q.b} → ${q.a}`]].map(([k, t]) => `<button class="btn" data-m="${k}">${t}</button>`).join('')}</div><p class="readout" id="mv"></p><button class="link" id="hintbtn">Minta petunjuk</button><p class="hint" id="h" hidden>Perhatikan sisa yang tertinggal saat kamu menuang jeriken besar ke jeriken kecil sampai penuh. Sisa itu bisa disimpan.</p>`,
    actions: [{ label: 'Nanti saja', value: null }],
    onMount(body, close) {
      const jug = (v, cap) => `<figure><div class="jug" style="height:${cap * 18}px"><div style="height:${(v / cap) * 100}%"></div></div><figcaption><b>${v}</b> / ${cap} L</figcaption></figure>`;
      const draw = () => { body.querySelector('#jugs').innerHTML = jug(a, q.a) + jug(b, q.b); body.querySelector('#mv').textContent = `${moves} langkah`; };
      body.querySelectorAll('[data-m]').forEach((x) => (x.onclick = () => {
        const k = x.dataset.m, before = `${a},${b}`;
        if (k === 'fa') a = q.a; else if (k === 'fb') b = q.b; else if (k === 'ea') a = 0; else if (k === 'eb') b = 0;
        else if (k === 'ab') { const p = Math.min(a, q.b - b); a -= p; b += p; } else { const p = Math.min(b, q.a - a); b -= p; a += p; }
        if (`${a},${b}` !== before) { moves++; sfx('click'); }
        draw();
        if (a === q.t || b === q.t) { body.querySelectorAll('[data-m]').forEach((y) => (y.disabled = true)); sfx('ok'); setTimeout(() => close(moves), 700); }
      }));
      body.querySelector('#hintbtn').onclick = (e) => { body.querySelector('#h').hidden = false; stats.hints++; e.target.remove(); };
      draw();
    },
  });
}
async function runWater(m) {
  await m.say('Bu Nisa', [
    'Instalasi air bersih kacau. Pertama, dosis penjernih harus ditakar manual.',
    'Setelah itu, hitung berapa lama dua pompa harus menyala. Kebanyakan akan meluap, kurang akan kering.',
  ], '#3d8bff');
  const puzzle = L.jugPuzzle(m.level);
  m.objective('Takar dosis penjernih');
  const moves = await jugGame(puzzle, m.stats);
  if (moves === null) m.abort();
  if (moves > puzzle.par + 2) m.stats.mistakes++;
  await note('Takaran pas', `<p>${moves} langkah (terpendek ${puzzle.par}). Setiap isi (air di A, air di B) adalah satu <b>keadaan</b>; kamu baru menelusuri ruang keadaan.</p>`, { ok: 'Lanjut ke pompa' });
  const q = L.pumpQuestion(m.level);
  const px = 208, pz = -208;
  const stage = m.add(new THREE.Group());
  const glass = new THREE.MeshLambertMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.22, depthWrite: false });
  cyl(5, 5, 12, glass, px, 6.3, pz, stage, 24);
  cyl(5.3, 5.3, 0.3, 0xff5d73, px, 12.4, pz, stage, 24);
  const water = cyl(4.8, 4.8, 12, glow(0x2f8fff, 0.5), px, 0.3, pz, stage, 24);
  water.scale.y = 0.001;
  m.camera(V(px - 6, 16, pz + 34), V(px, 7, pz));
  for (;;) {
    water.scale.y = 0.001; water.position.y = 0.3;
    const t = await m.askNumber({
      kicker: 'Misi 6 · Debit', title: 'Berapa lama pompa menyala?', unit: 'jam', label: 'Waktu',
      html: `<p>Pompa A sendirian mengisi penuh tandon dalam <b>${q.a} jam</b>. Pompa B sendirian <b>${q.b} jam</b>.${q.leak ? ` Ada kebocoran yang bisa mengosongkan tandon penuh dalam <b>${q.leak} jam</b>.` : ''} A dan B dinyalakan bersamaan dari tandon kosong. Berapa jam sampai tepat penuh?</p>`,
      hints: ['Jangan menjumlahkan atau merata-ratakan jam. Pikirkan: dalam 1 jam, berapa bagian tandon yang terisi?', `Dalam 1 jam: A mengisi 1/${q.a}, B mengisi 1/${q.b}${q.leak ? `, bocor mengurangi 1/${q.leak}` : ''}.`, `1/t = 1/${q.a} + 1/${q.b}${q.leak ? ` − 1/${q.leak}` : ''}`],
      submit: 'Nyalakan pompa',
    });
    const frac = Math.max(0, Math.min(1.15, t / q.answer));
    let k = 0;
    await m.until((dt) => {
      k = Math.min(1, k + dt / 2.5);
      const f = Math.min(1, frac * k);
      water.scale.y = Math.max(0.001, f); water.position.y = 0.3 + 6 * f;
      m.timer(`${L.fmt(Math.max(0, t) * k, 1)} jam · ${Math.round(frac * k * 100)}%`);
      return k >= 1;
    });
    m.timer('');
    if (Math.abs(t - q.answer) < 0.05) { sfx('ok'); await note('Tandon tepat penuh!', `<p>Gabungan laju: 1/${q.a} + 1/${q.b}${q.leak ? ` − 1/${q.leak}` : ''} = 1/${q.answer} tandon per jam.</p>`, { ok: 'Selesai' }); break; }
    m.stats.mistakes++; sfx('splash');
    await note(t > q.answer ? 'Tandon meluap!' : 'Tandon belum penuh', `<p>Terisi ${Math.round((t / q.answer) * 100)}% dari kapasitas.</p>`, { ok: 'Hitung lagi' });
  }
  return {
    learned: `<p><b>Debit</b> = volume ÷ waktu. Yang boleh dijumlahkan adalah <b>laju</b> (bagian per jam), bukan waktunya. Untuk dua pompa: 1/t = 1/a + 1/b.</p><p>Pada teka-teki jeriken, mencoba dengan teratur dan mencatat keadaan yang sudah dikunjungi adalah strategi pencarian yang juga dipakai komputer.</p>`,
  };
}

// ====================================================================== 7. Data & pencarian biner
function searchPanel(N, limit, secret, setRange) {
  let lo = 1, hi = N, used = 0;
  const log = [];
  return modal({
    kicker: 'Misi 7 · Pencarian', title: `Glitch bersembunyi di 1 dari ${N} server`,
    html: `<p>Sensor hanya menjawab satu jenis pertanyaan: <i>“Apakah nomor server Glitch lebih besar dari X?”</i> Kamu punya <b>${limit} pertanyaan</b> dan <b>satu</b> kali tangkap.</p>
      <p class="readout" id="rng"></p><label class="answer"><span>Lebih besar dari</span><input id="x" inputmode="numeric" autocomplete="off"><button class="btn primary" id="ask">Tanya</button></label><label class="answer"><span>Tangkap server</span><input id="g" inputmode="numeric" autocomplete="off"><button class="btn" id="catch">Tangkap</button></label><ol class="log" id="log"></ol>`,
    actions: [{ label: 'Nanti saja', value: null }],
    onMount(body, close, card) {
      card.closest('.scrim').classList.add('side');
      const draw = () => {
        body.querySelector('#rng').innerHTML = `Tersisa <b>${limit - used}</b> pertanyaan. Kemungkinan: <b>${lo}–${hi}</b> (${hi - lo + 1} server)`;
        body.querySelector('#log').innerHTML = log.map((s) => `<li>${s}</li>`).join('');
        body.querySelector('#ask').disabled = used >= limit;
        setRange(lo, hi);
      };
      const ask = () => {
        const x = Math.floor(L.parseNum(body.querySelector('#x').value));
        if (!(x >= 0 && x <= N) || used >= limit) return;
        used++;
        const yes = secret > x;
        if (yes) lo = Math.max(lo, x + 1); else hi = Math.min(hi, x);
        log.push(`Lebih besar dari ${x}? <b>${yes ? 'YA' : 'TIDAK'}</b>`);
        body.querySelector('#x').value = '';
        sfx('click'); draw();
      };
      const grab = () => { const g = Math.floor(L.parseNum(body.querySelector('#g').value)); if (g >= 1 && g <= N) close(g); };
      body.querySelector('#ask').onclick = ask;
      body.querySelector('#catch').onclick = grab;
      body.querySelector('#x').onkeydown = (e) => e.key === 'Enter' && ask();
      body.querySelector('#g').onkeydown = (e) => e.key === 'Enter' && grab();
      draw();
    },
  });
}
async function runData(m) {
  await m.say('Mbak Dian', [
    'Glitch mencuri daya lewat salah satu server. Datanya bisa membongkar dia.',
    'Baca datanya dengan cermat. Setelah itu kita kepung dia di ruang server.',
  ], '#ff5d73');
  const s = L.serverData();
  const tbl = `<table class="truth"><thead><tr><th>Server</th>${s.data.map((_, i) => `<th>S${i + 1}</th>`).join('')}</tr></thead><tbody><tr><td>Permintaan</td>${s.data.map((v) => `<td>${v}</td>`).join('')}</tr></tbody></table>`;
  const max = Math.max(...s.data);
  const chart = svgWrap(340, 150, s.data.map((v, i) => `<rect x="${12 + i * 46}" y="${125 - (v / max) * 110}" width="30" height="${(v / max) * 110}" rx="4" class="bar"/><text x="${27 + i * 46}" y="143">S${i + 1}</text>`).join(''), 'diagram');
  const asks = [
    ['Median', s.median, 'Urutkan dari kecil ke besar, lalu ambil nilai yang di tengah.'],
    ['Rata-rata', s.mean, `Jumlahkan ketujuh data lalu bagi 7. Jumlahnya ${s.mean * 7}.`],
  ];
  for (const [name, answer, hint] of asks) {
    m.objective(`Analisis data: ${name.toLowerCase()}`);
    for (;;) {
      const v = await m.askNumber({ kicker: 'Misi 7 · Statistika', title: `Berapa ${name.toLowerCase()} permintaan per menit?`, html: `<div class="scroll">${tbl}</div>${chart}`, hints: [hint], submit: 'Periksa' });
      if (Math.abs(v - answer) < 0.05) { sfx('ok'); break; }
      m.stats.mistakes++; sfx('no'); toast(`${name} belum tepat.`, 'warn');
    }
  }
  for (;;) {
    const i = await m.askChoice({
      kicker: 'Misi 7 · Statistika', title: 'Mana gambaran server yang “biasa”?',
      html: `<div class="scroll">${tbl}</div><p>Median = <b>${s.median}</b>, rata-rata = <b>${s.mean}</b>. Satu server melonjak. Ukuran mana yang lebih mewakili kondisi normal, dan mengapa?</p>`,
      options: ['Rata-rata, karena memakai semua data', 'Median, karena tidak mudah tertarik pencilan', 'Nilai tertinggi, karena paling mencolok'],
      hints: ['Bayangkan lonjakannya 10× lebih besar. Ukuran mana yang ikut berubah?'],
    });
    if (i === 1) break;
    m.stats.mistakes++; sfx('no'); toast('Lihat lagi: ukuran itu terpengaruh server yang aneh.', 'warn');
  }
  sfx('ok');
  await note('Pencilan ditemukan', `<p>Server <b>S${s.outlier + 1}</b> adalah <b>pencilan</b>. Di dalam klaster itu Glitch bersembunyi.</p>`, { ok: 'Masuk ruang server' });

  const N = m.level === 'SMP' ? 64 : 128, limit = L.searchLimit(N);
  const stage = m.add(new THREE.Group());
  const cols = 16, racks = [];
  const on = glow(0x3ec9ff, 1.1), off = lambert(0x7a80a8), found = glow(0xff4fd8, 2.5);
  for (let i = 0; i < N; i++) {
    const x = 135 + 15 - (i % cols) * 2, z = 112 + Math.floor(i / cols) * 2.1;
    racks.push(box(1.3, 1.8, 1.1, on, x, 1.2, z, stage));
  }
  for (const [n, x, z] of [[1, 150, 111], [16, 120, 111], [N, 120, 112 + (N / cols - 1) * 2.1]]) { const t = textSprite(String(n), { scale: 0.6 }); t.position.set(x, 3.4, z); stage.add(t); }
  m.camera(V(135, 25, 94), V(135, 0, 119));
  m.objective('Cari server tempat Glitch bersembunyi');
  for (;;) {
    const secret = L.rand(1, N);
    const g = await searchPanel(N, limit, secret, (lo, hi) => racks.forEach((r, i) => (r.material = i + 1 >= lo && i + 1 <= hi ? on : off)));
    if (g === null) m.abort();
    racks[secret - 1].material = found;
    racks[secret - 1].scale.y = 3.2;
    await m.wait(1.2);
    racks[secret - 1].scale.y = 1.8;
    if (g === secret) break;
    m.stats.mistakes++; sfx('no');
    await note('Glitch lolos', `<p>Ia ada di server <b>${secret}</b>, bukan ${g}. Kuncinya: tiap pertanyaan sebaiknya membuang <b>setengah</b> kemungkinan. Ia pindah server, coba lagi.</p>`, { ok: 'Cari lagi' });
  }
  sfx('win');
  await m.say('Mbak Dian', ['Ketemu! Eh… dia kabur naik mobil ungu!', 'Kejar dan <b>tetap dekat</b> (di bawah 18 m) sampai pemindaian 100%.'], '#ff5d73');
  stage.visible = false;
  m.camera(null);
  await chase(m);
  return {
    learned: `<p><b>Median</b> tahan terhadap pencilan, <b>rata-rata</b> tidak. Karena itu penghasilan atau harga rumah sering dilaporkan dengan median.</p><p><b>Pencarian biner</b> membagi dua kemungkinan tiap langkah: ${N} data cukup ${limit} pertanyaan, sejuta data cukup sekitar 20.</p>`,
  };
}
async function chase(m) {
  m.G.boardCarAt(90, 94, Math.PI / 2);
  const glitch = m.add(makeCar(0xb45cff, 'glitch'));
  glitch.position.set(130, 0, 90);
  let from = nearestNode(90, 90), to = nearestNode(180, 90), scan = 0, rot = Math.PI / 2;
  m.G.chasing = true;
  m.onCleanup(() => (m.G.chasing = false));
  await m.until((dt) => {
    const p = m.G.playerPos();
    const goal = nodePos(to);
    const dx = goal.x - glitch.position.x, dz = goal.z - glitch.position.z, d = Math.hypot(dx, dz);
    const gap = Math.hypot(p.x - glitch.position.x, p.z - glitch.position.z);
    const speed = gap > 90 ? 9 : gap < 14 ? 19 : 16;
    if (d < 1.5) {
      const options = adjacency[to].filter((n) => n !== from);
      const far = (n) => Math.hypot(nodePos(n).x - p.x, nodePos(n).z - p.z) + Math.random() * 60;
      const next = (options.length ? options : [from]).slice().sort((a, b) => far(b) - far(a))[0];
      from = to; to = next;
    } else {
      const mv = Math.min(d, speed * dt);
      glitch.position.x += (dx / d) * mv; glitch.position.z += (dz / d) * mv;
      const want = Math.atan2(dx, dz);
      rot += Math.atan2(Math.sin(want - rot), Math.cos(want - rot)) * Math.min(1, dt * 9);
      glitch.rotation.y = rot;
    }
    scan = Math.max(0, Math.min(100, scan + (gap < 18 ? 17 : -3) * dt));
    m.objective(`Kejar mobil ungu · jarak ${Math.round(gap)} m`);
    m.timer(`Pindai ${Math.floor(scan)}%`);
    m.waypoint(glitch.position);
    return scan >= 100;
  });
  m.timer('');
  sfx('win');
}

// ====================================================================== Final
async function runFinal(m) {
  await m.say('Bu Sekar', [
    'Data pindaianmu membuka pintu markas Glitch. Tinggal satu hal: kata sandi pemadamnya.',
    'Ia menulisnya dalam <b>biner</b>, lalu menggesernya dengan <b>sandi Caesar</b>. Bongkar dua lapis itu, Agen.',
  ], '#7c6cff');
  const q = L.finalCipher(m.level);
  const alphabet = `<div class="alpha">${Array.from({ length: 26 }, (_, i) => `<span><b>${String.fromCharCode(65 + i)}</b>${i + 1}</span>`).join('')}</div>`;
  m.camera(V(190, 16, 150), V(225, 28, 235));
  m.objective('Bongkar kata sandi Glitch');
  let shown = 0;
  const hints = [
    'Tiap 5 bit: tambahkan nilai tempat yang berbit 1 (16, 8, 4, 2, 1), lalu ubah angka jadi huruf (A=1).',
    `Huruf sebelum digeser balik: <b>${q.enc}</b>.`,
    `Geser mundur ${q.shift} huruf. Huruf pertama sandinya adalah <b>${q.word[0]}</b>.`,
  ];
  for (;;) {
    const answer = await modal({
      kicker: 'Final · Biner + Caesar', title: 'Kata sandi pemadam', wide: true,
      html: `<p>Setiap huruf pesan asli <b>digeser maju ${q.shift}</b> pada alfabet, lalu ditulis sebagai biner 5 bit.</p><p class="places">nilai tempat: 16 · 8 · 4 · 2 · 1</p><div class="bits">${q.bits.map((b) => `<code>${b}</code>`).join('')}</div>${alphabet}<label class="answer"><span>Kata sandi</span><input id="w" autocomplete="off" autocapitalize="characters" maxlength="12"></label><button class="link" id="hintbtn">Minta petunjuk</button><div id="hints"></div>`,
      actions: [{ label: 'Nanti saja', value: null }],
      onMount(body, close, card) {
        const go = el('button', { class: 'btn primary' }, 'Matikan Glitch');
        card.querySelector('footer').append(go);
        const inp = body.querySelector('#w');
        go.onclick = () => close(inp.value.trim().toUpperCase() || ' ');
        inp.onkeydown = (e) => e.key === 'Enter' && go.click();
        body.querySelector('#hintbtn').onclick = (e) => {
          body.querySelector('#hints').append(el('p', { class: 'hint' }, hints[shown++]));
          m.stats.hints++;
          if (shown >= hints.length) e.target.remove();
        };
      },
    });
    if (answer === null) m.abort();
    if (answer === q.word) break;
    m.stats.mistakes++; sfx('no'); toast('Sandi ditolak.', 'warn');
  }
  sfx('win');
  m.G.fireworks(225, 208);
  await m.wait(3);
  await m.say('Si Glitch', [`${q.word}…?! Baiklah. Kota ini ternyata dijaga orang yang mau <i>berpikir</i>.`], '#ff4fd8');
  await m.say('Bu Sekar', ['Arunika pulih. Selamat, kamu resmi <b>Master Nalar</b>. Lihat Rapor di ponselmu.'], '#7c6cff');
  return {
    learned: `<p>Komputer menyimpan huruf sebagai angka, dan angka sebagai <b>biner</b>. <b>Sandi Caesar</b> menggeser huruf, aritmetika modulo 26.</p><p>Karena hanya ada 25 kemungkinan geseran, sandi ini mudah dibobol dengan mencoba semua (<i>brute force</i>). Sandi modern memakai matematika yang jauh lebih kuat.</p>`,
    final: true,
  };
}

export const STORY = [
  { id: 'rute', n: 1, title: 'Kurir Vaksin', giver: 'Dr. Laras', place: 'rs', color: 0xff5d73, concept: 'Graf & rute terpendek', skill: 'Komputasional', reward: [120000, 150], run: runRoute },
  { id: 'tangga', n: 2, title: 'Tangga Penyelamat', giver: 'Bang Jago', place: 'rescue', color: 0xff8a3d, concept: 'Pythagoras', skill: 'Matematika', reward: [120000, 150], run: runLadder, need: 'rute' },
  { id: 'lompat', n: 3, title: 'Lompatan Presisi', giver: 'Kak Sinta', place: 'stunt', color: 0x35d0ba, concept: 'Gerak parabola', skill: 'Sains', reward: [150000, 180], run: runJump, need: 'rute' },
  { id: 'drone', n: 4, title: 'Program Drone', giver: 'Raka', place: 'park', color: 0x7c6cff, concept: 'Algoritma', skill: 'Komputasional', reward: [140000, 180], run: runDrone, need: 'rute' },
  { id: 'listrik', n: 5, title: 'Pemadaman Kota', giver: 'Pak Wira', place: 'power', color: 0xffd23f, concept: 'Gerbang logika', skill: 'Logika', reward: [150000, 180], run: runPower, need: 'rute' },
  { id: 'air', n: 6, title: 'Krisis Air', giver: 'Bu Nisa', place: 'water', color: 0x3d8bff, concept: 'Takaran & debit', skill: 'Matematika', reward: [130000, 160], run: runWater, need: 'rute' },
  { id: 'data', n: 7, title: 'Buru Si Glitch', giver: 'Mbak Dian', place: 'data', color: 0xff4fd8, concept: 'Statistika & pencarian', skill: 'Data', reward: [200000, 250], run: runData, needCount: 3 },
  { id: 'final', n: 8, title: 'Sandi Terakhir', giver: 'Bu Sekar', place: 'glitch', color: 0xb45cff, concept: 'Biner & sandi', skill: 'Komputasional', reward: [300000, 300], run: runFinal, need: 'data' },
];
export function unlocked(q, state) {
  if (state.unlockAll) return true;
  if (q.need && !state.done[q.need]) return false;
  if (q.needCount && ['tangga', 'lompat', 'drone', 'listrik', 'air'].filter((id) => state.done[id]).length < q.needCount) return false;
  return true;
}
export const lockReason = (q) => (q.needCount ? `Selesaikan ${q.needCount} dari Misi 2–6` : q.need === 'data' ? 'Selesaikan Misi 7' : 'Selesaikan Misi 1');
