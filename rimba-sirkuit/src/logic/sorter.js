// Model ban berjalan pemilah buah (misi 7). Murni logika.
import { Circuit } from './sim.js';

export const TICKS_PER_CELL = 3;
export const SENSOR_CELL = 3;
export const ARM_CELL = 6;
export const END_CELL = 12;

export const ITEM_TYPES = {
  ripe: { name: 'buah matang', round: 1, red: 1 },
  green: { name: 'buah mentah', round: 1, red: 0 },
  leaf: { name: 'daun merah', round: 0, red: 1 },
};

export class Belt {
  constructor() {
    this.items = [];
    this.nextId = 1;
  }

  spawn(type) {
    const item = { id: this.nextId++, type, p: 0 };
    this.items.push(item);
    return item;
  }

  cellOf(item) {
    return Math.floor(item.p / TICKS_PER_CELL);
  }

  sensors() {
    let shape = 0;
    let color = 0;
    for (const it of this.items) {
      if (this.cellOf(it) !== SENSOR_CELL) continue;
      shape |= ITEM_TYPES[it.type].round;
      color |= ITEM_TYPES[it.type].red;
    }
    return { shape, color };
  }

  // Majukan satu langkah. Mengembalikan benda yang keluar dari ban.
  advance(beltOn, armOn) {
    const done = [];
    for (const it of this.items) {
      if (beltOn) it.p++;
      // lengan mengenai benda hanya saat benda pas di tengah petaknya
      if (armOn && this.cellOf(it) === ARM_CELL && it.p % TICKS_PER_CELL === 1) done.push({ ...it, dest: 'peti' });
      else if (this.cellOf(it) >= END_CELL) done.push({ ...it, dest: 'ujung' });
    }
    if (done.length) {
      const gone = new Set(done.map((d) => d.id));
      this.items = this.items.filter((it) => !gone.has(it.id));
    }
    return done;
  }
}

// Satu langkah gabungan sirkuit + ban. Dipakai oleh dunia dan oleh uji.
export function sorterTick(sim, belt, ports, start, extra) {
  const s = belt.sensors();
  sim.step((key, c) => {
    if (c.id === 'S') return start;
    if (c.id === 'F') return s.shape;
    if (c.id === 'R') return s.color;
    return extra ? extra(key, c) : undefined;
  });
  const beltOn = ports.B ? sim.value(ports.B) : 0;
  const armOn = ports.P ? sim.value(ports.P) : 0;
  return { beltOn, armOn, done: belt.advance(beltOn, armOn) };
}

// Deretan uji: [jenis, jarak (petak) sebelum benda berikutnya]
export const SCENARIOS = [
  [['ripe', 3], ['green', 3], ['leaf', 3], ['ripe', 3], ['green', 3]],
  [['green', 2], ['ripe', 2], ['ripe', 2], ['leaf', 2], ['green', 2], ['ripe', 2]],
  [['leaf', 4], ['ripe', 2], ['green', 4], ['leaf', 2], ['ripe', 3], ['ripe', 2], ['green', 2]],
];

export const wantDest = (type) => (type === 'ripe' ? 'peti' : 'ujung');

export function runSorter(cells) {
  const ports = {};
  for (const [key, c] of cells) if (c.id) ports[c.id] = key;
  const rows = [];

  // Saklar mati: ban harus diam.
  {
    const sim = new Circuit(cells);
    const belt = new Belt();
    belt.spawn('ripe');
    let ran = false;
    for (let i = 0; i < 40; i++) {
      const r = sorterTick(sim, belt, ports, 0);
      if (i > 8 && r.beltOn) ran = true;
    }
    rows.push({ label: 'Saklar mulai mati', want: ['ban diam'], got: [ran ? 'ban tetap jalan' : 'ban diam'], ok: !ran });
  }

  SCENARIOS.forEach((seq, n) => {
    const sim = new Circuit(cells);
    const belt = new Belt();
    const results = [];
    const queue = [...seq];
    let wait = 0;
    for (let i = 0; i < 400 && results.length < seq.length; i++) {
      if (queue.length && wait <= 0) {
        const [type, gap] = queue.shift();
        belt.spawn(type);
        wait = gap * TICKS_PER_CELL;
      }
      const r = sorterTick(sim, belt, ports, 1);
      if (r.beltOn) wait--;
      for (const d of r.done) results.push({ id: d.id, type: d.type, dest: d.dest, ok: d.dest === wantDest(d.type) });
    }
    const right = results.filter((r) => r.ok).length;
    rows.push({
      label: `Deretan ${n + 1}`,
      want: [`${seq.length} benda tepat`],
      got: [results.length < seq.length ? 'benda tidak sampai' : `${right} benda tepat`],
      items: results.sort((a, b) => a.id - b.id),
      ok: results.length === seq.length && right === seq.length,
    });
  });
  return { rows, pass: rows.every((r) => r.ok) };
}
