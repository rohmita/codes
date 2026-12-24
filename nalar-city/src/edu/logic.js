// Logika soal murni (tanpa DOM/three.js) agar bisa diuji dengan `npm test`.

export const rand = (a, b, r = Math.random) => Math.floor(r() * (b - a + 1)) + a;
export const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
export function shuffle(arr, r = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const fmt = (n, d = 2) => Number(n.toFixed(d)).toLocaleString('id-ID');
export const rupiah = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
/** Membaca angka gaya Indonesia: "22,5" atau "22.5"; titik ribuan "14.000" juga diterima. */
export function parseNum(s) {
  let t = String(s).trim().replace(/^rp/i, '').replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}
export const starsFor = (mistakes, hints) => {
  const p = mistakes + hints;
  return p === 0 ? 3 : p <= 2 ? 2 : 1;
};

// ---------- Graf: rute terpendek ----------
// Sembilan persimpangan 3x3; indeks = baris*3 + kolom.
export const ROUTE_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
export const ROUTE_EDGES = [
  [0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8],
  [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8],
];
export const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export function makeWeights(r = Math.random) {
  const w = {};
  for (const [a, b] of ROUTE_EDGES) w[edgeKey(a, b)] = r() < 0.28 ? rand(8, 12, r) : rand(2, 6, r);
  return w;
}
export function dijkstra(weights, from, to) {
  const dist = Array(9).fill(Infinity), prev = Array(9).fill(-1), seen = new Set();
  dist[from] = 0;
  while (seen.size < 9) {
    let u = -1;
    for (let i = 0; i < 9; i++) if (!seen.has(i) && (u < 0 || dist[i] < dist[u])) u = i;
    seen.add(u);
    for (const [a, b] of ROUTE_EDGES) {
      const v = a === u ? b : b === u ? a : -1;
      if (v < 0) continue;
      const nd = dist[u] + weights[edgeKey(u, v)];
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);
  return { cost: dist[to], path };
}
function permutations(a) {
  if (a.length < 2) return [a];
  return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}
export function bestTour(weights, start, targets) {
  let best = null;
  for (const order of permutations(targets)) {
    let cost = 0, path = [start], at = start;
    for (const t of order) {
      const leg = dijkstra(weights, at, t);
      cost += leg.cost;
      path = path.concat(leg.path.slice(1));
      at = t;
    }
    if (!best || cost < best.cost) best = { cost, path, order };
  }
  return best;
}
export const pathCost = (weights, path) =>
  path.slice(1).reduce((s, v, i) => s + weights[edgeKey(path[i], v)], 0);

// ---------- Pythagoras / trigonometri ----------
export function ladderRounds(level, r = Math.random) {
  const [a, h, c] = pick([[6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]], r);
  const [b2, h2, c2] = pick([[9, 12, 15], [8, 15, 17], [12, 16, 20], [5, 12, 13]], r);
  if (level === 'SMP') {
    const [d, dh, l] = pick([[24, 7, 25], [12, 5, 13], [15, 8, 17]], r);
    const low = rand(6, 9, r);
    return [
      { kind: 'ladder', base: a, height: h, answer: c, unit: 'm' },
      { kind: 'height', base: b2, length: c2, height: h2, answer: h2, unit: 'm' },
      { kind: 'zip', gap: d, h1: low + dh, h2: low, answer: l, unit: 'm' },
    ];
  }
  const h3 = pick([9, 12, 15], r);
  const s = 0.866;
  const d = pick([20, 24, 30], r), dh = pick([8, 10, 12], r), low = rand(6, 8, r);
  return [
    { kind: 'trig', angle: 60, sin: s, height: h3, base: h3 / Math.sqrt(3), answer: h3 / s, unit: 'm' },
    { kind: 'height', base: b2, length: c2, height: h2, answer: h2, unit: 'm' },
    { kind: 'zip', gap: d, h1: low + dh, h2: low, answer: Math.hypot(d, dh), unit: 'm' },
  ];
}

// ---------- Gerak parabola (g = 10 m/s², tinggi lepas = tinggi darat) ----------
export const G = 10;
export const range = (v, deg) => (v * v * Math.sin((2 * deg * Math.PI) / 180)) / G;
export const apex = (v, deg) => (v * v * Math.sin((deg * Math.PI) / 180) ** 2) / (2 * G);
export function jumpRounds(level) {
  return level === 'SMP'
    ? [
        { ask: 'v', angle: 45, dist: 40, answer: 20 },
        { ask: 'v', angle: 45, dist: 62.5, answer: 25 },
        { ask: 'v', angle: 15, dist: 45, answer: 30 },
      ]
    : [
        { ask: 'v', angle: 30, dist: 34.6, answer: 20 },
        { ask: 'v', angle: 15, dist: 45, answer: 30 },
        { ask: 'angle', v: 25, dist: 31.25, cable: 10, answer: 15 },
      ];
}
export const LAND_TOL = 3;
export function jumpResult(round, value) {
  const v = round.ask === 'v' ? value : round.v;
  const deg = round.ask === 'v' ? round.angle : value;
  const R = range(v, deg), H = apex(v, deg);
  const snag = !!round.cable && H > round.cable - 1;
  return { v, deg, R, H, snag, ok: !snag && Math.abs(R - round.dist) <= LAND_TOL };
}

// ---------- Jarak pengereman ----------
export function brakingQuestion(level, r = Math.random) {
  const kmh = pick([36, 54, 72, 90], r), v = kmh / 3.6, a = 5;
  const brake = (v * v) / (2 * a);
  const answer = level === 'SMP' ? brake : brake + v;
  return { kmh, v: Math.round(v), a, brake, answer: Math.round(answer * 10) / 10 };
}

// ---------- Program drone ----------
// heading: 0 utara, 1 timur, 2 selatan, 3 barat. y = 0 adalah baris paling utara.
export const DRONE_SIZE = 6;
export const DRONE_LEVELS = [
  {
    name: 'Belok di sudut', start: [0, 5, 0], targets: [[3, 2]], par: 5, maxBlocks: 9,
    walls: [[1, 4], [2, 4], [4, 4], [1, 1], [5, 1]],
    tip: 'Langkah yang sama berulang bisa dibungkus dengan blok Ulangi.',
  },
  {
    name: 'Tangga kota', start: [0, 5, 0], targets: [[5, 0]], par: 5, maxBlocks: 8,
    walls: [[0, 2], [3, 5], [2, 4], [4, 2], [1, 1]],
    tip: 'Cari satu pola kecil yang diulang-ulang sampai tujuan.',
  },
  {
    name: 'Keliling tiga paket', start: [1, 4, 0], targets: [[1, 1], [4, 1], [4, 4]], par: 4, maxBlocks: 6,
    walls: [[2, 2], [3, 2], [2, 3], [3, 3], [0, 0], [5, 5]],
    tip: 'Ulangi boleh diletakkan di dalam Ulangi.',
  },
  {
    name: 'Sensor otomatis', start: [0, 5, 0], targets: [[2, 2]], par: 3, maxBlocks: 6, smaOnly: true,
    walls: [[5, 5], [1, 4], [1, 1], [3, 3], [4, 2]],
    tip: 'Jika jalan di depan tertutup, belok kanan; lalu maju. Ulangi terus.',
  },
];
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const countBlocks = (prog) =>
  prog.reduce((s, b) => s + 1 + (b.op === 'loop' ? countBlocks(b.body) : 0), 0);

/** Menjalankan program; mengembalikan jejak langkah untuk dianimasikan. */
export function runDrone(level, program, maxSteps = 200) {
  let [x, y, d] = level.start;
  const got = new Set(), steps = [];
  const wall = (cx, cy) =>
    cx < 0 || cy < 0 || cx >= DRONE_SIZE || cy >= DRONE_SIZE ||
    level.walls.some(([wx, wy]) => wx === cx && wy === cy);
  let status = null, fuel = 600;
  const push = (b) => steps.push({ x, y, d, id: b.id, got: got.size });
  const exec = (list) => {
    for (const b of list) {
      if (status) return;
      if (--fuel < 0 || steps.length >= maxSteps) { status = 'limit'; return; }
      if (b.op === 'loop') { for (let i = 0; i < b.n && !status; i++) exec(b.body); continue; }
      const front = () => wall(x + DIRS[d][0], y + DIRS[d][1]);
      if (b.op === 'L') d = (d + 3) % 4;
      else if (b.op === 'R') d = (d + 1) % 4;
      else if (b.op === 'ifR') { if (front()) d = (d + 1) % 4; }
      else if (b.op === 'ifL') { if (front()) d = (d + 3) % 4; }
      else if (b.op === 'F') {
        if (front()) { status = 'crash'; push(b); return; }
        x += DIRS[d][0]; y += DIRS[d][1];
        level.targets.forEach(([tx, ty], i) => { if (tx === x && ty === y) got.add(i); });
      }
      push(b);
      if (got.size === level.targets.length) status = 'win';
    }
  };
  exec(program);
  return { status: status || 'short', steps, collected: got.size };
}

// ---------- Gerbang logika ----------
export const GATES = {
  AND: (a, b) => a && b, OR: (a, b) => a || b, XOR: (a, b) => a !== b,
  NAND: (a, b) => !(a && b), NOR: (a, b) => !(a || b),
};
export function evalExpr(e, env) {
  if (typeof e === 'string') return !!env[e];
  if (e[0] === 'NOT') return !evalExpr(e[1], env);
  return GATES[e[0]](evalExpr(e[1], env), evalExpr(e[2], env));
}
export const inputRows = (vars) =>
  Array.from({ length: 2 ** vars.length }, (_, i) =>
    Object.fromEntries(vars.map((v, k) => [v, (i >> (vars.length - 1 - k)) & 1])));
export function logicLevels(level, r = Math.random) {
  const smp = level === 'SMP';
  return [
    { type: 'switch', vars: smp ? ['A', 'B'] : ['A', 'B', 'C'],
      expr: smp ? ['AND', 'A', ['NOT', 'B']] : ['AND', ['XOR', 'A', 'B'], ['NOT', 'C']] },
    { type: 'gate', vars: ['A', 'B'], options: ['AND', 'OR', 'XOR', 'NAND', 'NOR'],
      ...pick(smp
        ? [
            { answer: 'OR', rule: 'Pompa darurat harus menyala bila minimal salah satu sensor aktif.' },
            { answer: 'AND', rule: 'Brankas listrik hanya terbuka bila kedua kunci aktif bersamaan.' },
            { answer: 'XOR', rule: 'Lampu koridor menyala bila tepat satu dari dua saklar aktif.' },
          ]
        : [
            { answer: 'NAND', rule: 'Alarm boleh padam hanya bila kedua sensor aktif; selain itu menyala.' },
            { answer: 'NOR', rule: 'Lampu malam menyala hanya bila kedua sensor tidak aktif.' },
            { answer: 'XOR', rule: 'Lampu koridor menyala bila tepat satu dari dua saklar aktif.' },
          ], r) },
    { type: 'table', vars: ['A', 'B', 'C'],
      expr: smp ? ['AND', ['OR', 'A', 'B'], 'C'] : ['OR', ['AND', 'A', 'B'], ['NOT', 'C']] },
  ];
}

// ---------- Jeriken & pompa ----------
export function jugMin(a, b, target) {
  const q = [[0, 0, 0]], seen = new Set(['0,0']);
  while (q.length) {
    const [x, y, n] = q.shift();
    if (x === target || y === target) return n;
    const ab = Math.min(x, b - y), ba = Math.min(y, a - x);
    for (const [nx, ny] of [[a, y], [x, b], [0, y], [x, 0], [x - ab, y + ab], [x + ba, y - ba]]) {
      const k = `${nx},${ny}`;
      if (!seen.has(k)) { seen.add(k); q.push([nx, ny, n + 1]); }
    }
  }
  return -1;
}
export function jugPuzzle(level, r = Math.random) {
  const [a, b, t] = level === 'SMP' ? [5, 3, 4] : pick([[7, 4, 5], [8, 5, 4], [9, 4, 6]], r);
  return { a, b, t, par: jugMin(a, b, t) };
}
export function pumpQuestion(level, r = Math.random) {
  if (level === 'SMP') {
    const [a, b, ans] = pick([[6, 3, 2], [4, 12, 3], [10, 15, 6], [12, 6, 4], [20, 30, 12]], r);
    return { a, b, answer: ans };
  }
  const [a, b, c, ans] = pick([[4, 6, 12, 3], [3, 6, 4, 4], [6, 10, 15, 5]], r);
  return { a, b, leak: c, answer: ans };
}

// ---------- Statistik & pencarian biner ----------
export function serverData(r = Math.random) {
  // 7 server; jumlah dibuat habis dibagi 7 agar rata-rata bulat.
  const normal = Array.from({ length: 6 }, () => rand(38, 62, r));
  let spike = rand(180, 240, r);
  const sum = normal.reduce((s, v) => s + v, 0) + spike;
  spike += (7 - (sum % 7)) % 7;
  const data = shuffle([...normal, spike], r);
  const sorted = data.slice().sort((x, y) => x - y);
  return {
    data, sorted, median: sorted[3],
    mean: data.reduce((s, v) => s + v, 0) / 7,
    outlier: data.indexOf(spike),
  };
}
export const searchLimit = (n) => Math.ceil(Math.log2(n));

// ---------- Biner & Caesar ----------
export const caesar = (word, k) =>
  word.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + k + 26) % 26) + 65));
export const letterBits = (c) => (c.charCodeAt(0) - 64).toString(2).padStart(5, '0');
export function finalCipher(level, r = Math.random) {
  const word = pick(['NALAR', 'LOGIKA', 'SAINS', 'DATA', 'KRITIS'], r);
  const shift = level === 'SMP' ? 3 : rand(4, 9, r);
  const enc = caesar(word, shift);
  return { word, shift, enc, bits: [...enc].map(letterBits) };
}

// ---------- Pasar, taksi, Hanoi ----------
export function marketQuestions(level, r = Math.random) {
  const smp = level === 'SMP';
  const q = [];
  {
    const base = pick([2000, 2500, 3000], r);
    const a = { n: 3, price: base * 3 }, b = { n: 5, price: (base - 200) * 5 };
    q.push({
      text: `Apel paket A: ${a.n} buah ${rupiah(a.price)}. Paket B: ${b.n} buah ${rupiah(b.price)}. Mana yang lebih murah per buah?`,
      options: ['Paket A', 'Paket B', 'Sama saja'], answer: 1,
      why: `Harga satuan A = ${rupiah(base)}, B = ${rupiah(base - 200)}. Bandingkan harga per buah, bukan harga paket.`,
    });
  }
  {
    const p = pick([80000, 120000, 200000], r);
    const right = p * 0.5 * 0.8;
    const options = shuffle([right, p * 0.3, p * 0.5 - 20], r);
    q.push({
      text: `Jaket ${rupiah(p)} diberi diskon "50% + 20%". Berapa yang dibayar?`,
      options: options.map(rupiah), answer: options.indexOf(right),
      why: `Diskon kedua dihitung dari harga sisa: ${rupiah(p)} × 0,5 × 0,8 = ${rupiah(right)}. Totalnya 60%, bukan 70%.`,
    });
  }
  {
    const orig = pick([50000, 80000, 150000], r), d = smp ? 20 : 35;
    const now = orig * (1 - d / 100);
    const options = shuffle([orig, now * (1 + d / 100), now + d * 1000], r);
    q.push({
      text: `Setelah diskon ${d}%, sebuah tas dijual ${rupiah(now)}. Berapa harga sebelum diskon?`,
      options: options.map(rupiah), answer: options.indexOf(orig),
      why: `Harga sekarang = ${100 - d}% harga awal, jadi harga awal = ${rupiah(now)} ÷ ${(100 - d) / 100} = ${rupiah(orig)}.`,
    });
  }
  {
    const up = smp ? 10 : 25;
    const options = ['Kembali ke harga awal', 'Lebih murah dari harga awal', 'Lebih mahal dari harga awal'];
    q.push({
      text: `Harga beras naik ${up}%, lalu bulan berikutnya turun ${up}%. Harga akhirnya…`,
      options, answer: 1,
      why: `(1 + ${up / 100}) × (1 − ${up / 100}) = ${fmt(1 - (up / 100) ** 2, 4)}. Kurang dari 1, jadi lebih murah.`,
    });
  }
  return q;
}
export function taxiQuestion(level, km, r = Math.random) {
  const start = pick([5000, 6000, 8000], r), per = pick([3000, 4000], r);
  const fare = start + per * km;
  if (level === 'SMP') {
    return { start, per, km, fare, answer: fare,
      text: `Tarif buka pintu ${rupiah(start)}, lalu ${rupiah(per)} per km. Jaraknya ${km} km. Berapa ongkosnya?`,
      why: `f(x) = ${start} + ${per}x → f(${km}) = ${rupiah(fare)}.` };
  }
  const paid = fare * 0.8;
  return { start, per, km, fare, answer: paid,
    text: `Tarif buka pintu ${rupiah(start)} + ${rupiah(per)} per km, jarak ${km} km. Penumpang punya promo diskon 20%. Berapa yang dibayar?`,
    why: `f(${km}) = ${rupiah(fare)}; setelah diskon 20% dikali 0,8 = ${rupiah(paid)}.` };
}
export const hanoiMin = (n) => 2 ** n - 1;
