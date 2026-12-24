// Keadaan permainan: dunia, papan sirkuit, simulasi hidup, dan semua aksi pemain. Tanpa DOM.
import { Circuit, keyOf, parseKey } from '../logic/sim.js';
import { COMPONENTS, DELAY_MAX, CLOCK_MAX, DX, DZ, isSource } from '../logic/components.js';
import { ALL_QUESTS, COMP_Y, questById, initialCells, starsFor, countUsed, paletteFor } from '../logic/missions.js';
import { generateWorld, idx, inside, isSolid, isPlant, B, SPAWN } from '../logic/worldgen.js';
import { evaluate } from '../logic/evaluate.js';
import { Belt, TICKS_PER_CELL } from '../logic/sorter.js';
import { isUnlocked, sandboxUnlocked, completeQuest, recordStats } from '../logic/progress.js';
import { isDaytime } from '../render/daytime.js';

export const TICK_SECONDS = 1 / 6;
export const DAY_SECONDS = 360;
const BELT_SEQUENCE = ['ripe', 'green', 'leaf', 'ripe', 'ripe', 'green', 'leaf', 'green', 'ripe'];

export class Game {
  constructor(progress) {
    this.progress = progress;
    this.listeners = [];
    this.world = generateWorld();
    this.original = this.world.data.slice();
    for (const [i, id] of Object.entries(progress.edits)) this.world.data[Number(i)] = id;
    this.boards = new Map();
    for (const q of ALL_QUESTS) this.boards.set(q.id, this.loadBoard(q));
    this.free = this.makeBoard(new Map(progress.free));
    this.belt = new Belt();
    this.beltClock = 0;
    this.beltIndex = 0;
    this.lastDest = new Map();
    this.water = 0.8;
    this.waterHigh = true;
    this.time = progress.time ?? 0.35;
    this.paused = false;
    this.tickCount = 0;
    this.overrides = new Map(); // `${papan}:${port}` -> 0/1
    this.undoStack = [];
    this.playerKey = null;
    this.changed = new Set();
    this.radio = null;
  }

  on(fn) { this.listeners.push(fn); }
  emit(type, data) { for (const fn of this.listeners) fn(type, data); }

  makeBoard(cells) {
    return { cells, sim: new Circuit(cells) };
  }

  loadBoard(q) {
    const cells = initialCells(q);
    const saved = this.progress.boards[q.id];
    if (saved) {
      for (const [k, c] of cells) if (!c.locked) cells.delete(k);
      for (const [k, c] of saved) {
        const have = cells.get(k);
        if (have) Object.assign(have, { on: c.on });
        else if (!c.locked && COMPONENTS[c.t]) cells.set(k, { ...c });
      }
    }
    return this.makeBoard(cells);
  }

  board(id) {
    return id === 'free' ? this.free : this.boards.get(id);
  }

  questAt(x, z) {
    return ALL_QUESTS.find(({ board: b }) => x >= b.x && x < b.x + b.w && z >= b.z && z < b.z + b.h) || null;
  }

  /** Papan yang memiliki petak (x,y,z) untuk komponen. */
  boardIdAt(x, y, z) {
    const q = this.questAt(x, z);
    return q && y === COMP_Y ? q.id : 'free';
  }

  compAt(x, y, z) {
    const id = this.boardIdAt(x, y, z);
    const key = keyOf(x, y, z);
    const comp = this.board(id).cells.get(key);
    return comp ? { board: id, key, comp } : null;
  }

  block(x, y, z) {
    return inside(x, y, z) ? this.world.data[idx(x, y, z)] : 0;
  }

  // ---------- aksi komponen ----------
  refuse(message) {
    this.emit('refused', message);
    return false;
  }

  canEditBoard(id) {
    if (id === 'free') {
      return sandboxUnlocked(this.progress) || this.refuse('Di luar meja rakit hanya bisa di Mode bebas, yang terbuka setelah misi 3.');
    }
    return isUnlocked(this.progress, id) || this.refuse('Meja ini belum terbuka. Selesaikan misi sebelumnya dulu.');
  }

  paletteAt(id) {
    if (id === 'free') return null;
    const q = questById(id);
    return sandboxUnlocked(this.progress) && this.progress.done[id] ? null : paletteFor(q, this.progress.level);
  }

  placeComponent(x, y, z, type, dir) {
    if (!inside(x, y, z) || !COMPONENTS[type]) return false;
    const id = this.boardIdAt(x, y, z);
    if (!this.canEditBoard(id)) return false;
    const palette = this.paletteAt(id);
    if (palette && !palette.includes(type)) return this.refuse(`${COMPONENTS[type].name} tidak tersedia untuk meja ini.`);
    const q = id !== 'free' ? questById(id) : null;
    if (q?.reservedRows?.includes(z - q.board.z)) return this.refuse('Itu jalur ban berjalan. Pasang komponen di baris lain.');
    const key = keyOf(x, y, z);
    const board = this.board(id);
    if (board.cells.has(key)) return false;
    const here = this.block(x, y, z);
    if (here !== B.air && !isPlant(here)) return false;
    const below = this.block(x, y - 1, z);
    if (!isSolid(below) && !(type === 'bridge' && below === B.water)) return this.refuse('Komponen harus diletakkan di atas balok padat.');
    if (type === 'door' && this.playerKey === key) return this.refuse('Kamu sedang berdiri di situ.');
    const comp = { t: type, d: dir };
    if (type === 'delay') comp.k = 2;
    if (type === 'clock') comp.k = 4;
    if (type === 'memory') comp.m = 'sr';
    this.apply({ type: 'comp', board: id, key, before: null, after: comp });
    this.emit('sound', 'place');
    return true;
  }

  removeComponent(x, y, z) {
    const hit = this.compAt(x, y, z);
    if (!hit) return false;
    if (hit.comp.locked) return this.refuse('Komponen ini tertanam di meja dan tidak bisa dicabut.');
    if (!this.canEditBoard(hit.board)) return false;
    this.apply({ type: 'comp', board: hit.board, key: hit.key, before: hit.comp, after: null });
    this.emit('sound', 'remove');
    return true;
  }

  rotateComponent(x, y, z) {
    const hit = this.compAt(x, y, z);
    if (!hit) return false;
    if (hit.comp.locked) return this.refuse('Komponen tertanam tidak bisa diputar.');
    if (!this.canEditBoard(hit.board)) return false;
    this.apply({ type: 'comp', board: hit.board, key: hit.key, before: hit.comp, after: { ...hit.comp, d: (hit.comp.d + 1) % 4 } });
    this.emit('sound', 'rotate');
    return true;
  }

  /** "Pakai": saklar, pelat, sensor, penunda, clock, memori. */
  useComponent(x, y, z, step = 1) {
    const hit = this.compAt(x, y, z);
    if (!hit) return false;
    const c = { ...hit.comp };
    const cycle = (v, max) => ((v - 1 + step + max) % max) + 1;
    if (c.t === 'lever' || c.t === 'plate') c.on = c.on ? 0 : 1;
    else if (c.t === 'light' || c.t === 'water' || c.t === 'shape' || c.t === 'color') {
      // putaran: otomatis -> paksa 1 -> paksa 0 -> otomatis
      c.force = c.force === undefined ? 1 : c.force === 1 ? 0 : undefined;
    } else if (c.t === 'delay') c.k = cycle(c.k || 2, DELAY_MAX);
    else if (c.t === 'clock') c.k = cycle(c.k || 4, CLOCK_MAX);
    else if (c.t === 'memory') c.m = c.m === 'd' ? 'sr' : 'd';
    else return false;
    if ((c.t === 'delay' || c.t === 'clock' || c.t === 'memory') && (c.locked || !this.canEditBoard(hit.board))) return false;
    if (hit.board !== 'free' && c.id) this.overrides.delete(`${hit.board}:${c.id}`);
    const isSetting = c.t === 'delay' || c.t === 'clock' || c.t === 'memory';
    this.apply({ type: 'comp', board: hit.board, key: hit.key, before: hit.comp, after: c }, isSetting);
    this.emit('sound', 'switch');
    this.emit('used', { ...hit, comp: c });
    return true;
  }

  // ---------- aksi balok ----------
  placeBlock(x, y, z, id) {
    if (!inside(x, y, z) || y < 1) return false;
    if (this.questAt(x, z) && y >= COMP_Y) return this.refuse('Meja rakit hanya untuk komponen sirkuit.');
    const here = this.block(x, y, z);
    if (here !== B.air && here !== B.water && !isPlant(here)) return false;
    if (this.free.cells.has(keyOf(x, y, z))) return false;
    this.apply({ type: 'block', x, y, z, before: here, after: id });
    this.emit('sound', 'place');
    return true;
  }

  removeBlock(x, y, z) {
    const id = this.block(x, y, z);
    if (!id || id === B.water || !inside(x, y, z) || y < 1) return false;
    const i = idx(x, y, z);
    const placedByPlayer = this.original[i] !== id;
    const protectedBlock = this.world.locked[i] || y < 4;
    if (!placedByPlayer && protectedBlock && !(sandboxUnlocked(this.progress) && this.progress.sandbox)) {
      return this.refuse('Balok bangunan stasiun tidak bisa dicabut.');
    }
    if (this.free.cells.has(keyOf(x, y + 1, z))) return this.refuse('Cabut dulu komponen di atasnya.');
    this.apply({ type: 'block', x, y, z, before: id, after: B.air });
    this.emit('sound', 'remove');
    return true;
  }

  // ---------- penerapan dan urungkan ----------
  apply(op, undoable = true) {
    this.commit(op, op.after);
    if (undoable) {
      this.undoStack.push(op);
      if (this.undoStack.length > 300) this.undoStack.shift();
    }
  }

  commit(op, value) {
    if (op.type === 'block') {
      const i = idx(op.x, op.y, op.z);
      this.world.data[i] = value;
      if (value === this.original[i]) delete this.progress.edits[i];
      else this.progress.edits[i] = value;
      this.emit('block', op);
      return;
    }
    const board = this.board(op.board);
    if (op.type === 'board') {
      board.cells.clear();
      for (const [k, c] of value) board.cells.set(k, { ...c });
      board.sim.reset();
    } else if (value) board.cells.set(op.key, { ...value });
    else board.cells.delete(op.key);
    board.sim.rebuild();
    this.persistBoard(op.board);
    this.emit('cells', op);
  }

  persistBoard(id) {
    const entries = [...this.board(id).cells].map(([k, c]) => [k, { ...c }]);
    if (id === 'free') this.progress.free = entries;
    else this.progress.boards[id] = entries;
  }

  undo() {
    const op = this.undoStack.pop();
    if (!op) return this.refuse('Belum ada yang bisa diurungkan.');
    this.commit(op, op.before);
    this.emit('sound', 'rotate');
    return true;
  }

  resetBoard(id) {
    const board = this.board(id);
    const before = [...board.cells].map(([k, c]) => [k, { ...c }]);
    const after = id === 'free' ? [] : [...initialCells(questById(id))];
    for (const k of [...this.overrides.keys()]) if (k.startsWith(`${id}:`)) this.overrides.delete(k);
    this.apply({ type: 'board', board: id, before, after });
    if (id === 'm7') { this.belt = new Belt(); this.beltClock = 0; }
    this.emit('sound', 'remove');
  }

  resetWorld() {
    this.world.data.set(this.original);
    this.progress.edits = {};
    this.undoStack = this.undoStack.filter((o) => o.type !== 'block');
    this.emit('world');
  }

  // ---------- simulasi hidup ----------
  portKey(boardId, portId) {
    for (const [k, c] of this.board(boardId).cells) if (c.id === portId) return k;
    return null;
  }

  value(questId, portId) {
    const k = this.portKey(questId, portId);
    return k ? this.board(questId).sim.value(k) : 0;
  }

  nextToWater(key) {
    const [x, y, z] = parseKey(key);
    return [0, 1, 2, 3].some((d) => this.block(x + DX[d], y - 1, z + DZ[d]) === B.water || this.block(x + DX[d], y, z + DZ[d]) === B.water);
  }

  ext(boardId) {
    const sensors = boardId === 'm7' ? this.belt.sensors() : null;
    return (key, c) => {
      if (c.id) {
        const o = this.overrides.get(`${boardId}:${c.id}`);
        if (o !== undefined) return o;
      }
      if (!isSource(c.t)) return undefined;
      if (c.force !== undefined) return c.force;
      switch (c.t) {
        case 'plate': return c.on || this.playerKey === key ? 1 : 0;
        case 'light': return isDaytime(this.time) ? 1 : 0;
        case 'water': return boardId === 'm6' ? (this.waterHigh ? 1 : 0) : this.nextToWater(key) ? 1 : 0;
        case 'shape': return sensors ? sensors.shape : 0;
        case 'color': return sensors ? sensors.color : 0;
        default: return undefined;
      }
    };
  }

  // Satu langkah simulasi untuk semua papan.
  tick() {
    this.tickCount++;
    this.changed.clear();
    const stepBoard = (id, board) => {
      const before = new Map();
      for (const k of board.cells.keys()) before.set(k, board.sim.value(k));
      board.sim.step(this.ext(id));
      for (const [k, v] of before) if (board.sim.value(k) !== v) this.changed.add(k);
    };
    for (const [id, board] of this.boards) stepBoard(id, board);
    if (this.free.cells.size) stepBoard('free', this.free);

    // ban pemilah
    const beltOn = this.value('m7', 'B');
    if (beltOn) {
      if (this.beltClock <= 0) {
        this.belt.spawn(BELT_SEQUENCE[this.beltIndex++ % BELT_SEQUENCE.length]);
        this.beltClock = 3 * TICKS_PER_CELL;
      }
      this.beltClock--;
    }
    for (const d of this.belt.advance(beltOn, this.value('m7', 'P'))) {
      this.lastDest.set(d.id, d.dest);
      this.emit('sorted', d);
    }

    // kolam: hujan mengisi, pompa menguras; pelampung berhisteresis
    this.water = Math.max(0.05, Math.min(1, this.water + 0.004 - (this.value('m6', 'P') ? 0.02 : 0)));
    if (this.water > 0.7) this.waterHigh = true;
    else if (this.water < 0.25) this.waterHigh = false;
    this.emit('tick');
  }

  // Tanpa memajukan waktu: dipakai saat jeda supaya saklar tetap terlihat berubah.
  refresh() {
    for (const [id, board] of this.boards) board.sim.refreshSources(this.ext(id));
    if (this.free.cells.size) this.free.sim.refreshSources(this.ext('free'));
  }

  setOverrides(questId, values) {
    for (const k of [...this.overrides.keys()]) if (k.startsWith(`${questId}:`)) this.overrides.delete(k);
    if (values) for (const [port, v] of Object.entries(values)) this.overrides.set(`${questId}:${port}`, v ? 1 : 0);
  }

  // ---------- penilaian ----------
  check(questId) {
    const q = questById(questId);
    const board = this.board(questId);
    const stats = recordStats(this.progress, questId);
    stats.tests++;
    const result = evaluate(board.cells, q);
    if (result.pass) {
      result.stars = starsFor(q, board.cells);
      result.used = countUsed(board.cells);
    }
    return result;
  }

  award(questId, stars, used) {
    const firstTime = !this.progress.done[questId];
    completeQuest(this.progress, questId, stars, used);
    this.emit('completed', { id: questId, firstTime });
  }

  // ---------- radio (biner) ----------
  radioState() {
    if (!this.radio) this.radio = { round: 0, targets: pickTargets(), solved: false };
    return this.radio;
  }

  radioValue() {
    return ['l8', 'l4', 'l2', 'l1'].reduce((n, p) => n * 2 + this.value('radio', p), 0);
  }

  radioLock() {
    const r = this.radioState();
    const stats = recordStats(this.progress, 'radio');
    stats.tests++;
    const got = this.radioValue();
    const target = r.targets[r.round];
    if (got !== target) return { pass: false, got, target };
    r.round++;
    if (r.round >= r.targets.length) {
      this.radio = null;
      this.award('radio', 3, countUsed(this.board('radio').cells));
      return { pass: true, finished: true, got, target };
    }
    return { pass: true, got, target };
  }

  advanceTime(dt) {
    this.time = (this.time + dt / DAY_SECONDS) % 1;
  }

  respawnPoint() {
    return { ...SPAWN };
  }
}

function pickTargets() {
  const pool = [3, 5, 6, 7, 9, 10, 11, 12, 13, 14];
  const out = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

