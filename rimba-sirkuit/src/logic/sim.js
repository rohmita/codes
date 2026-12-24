// Simulator sirkuit berbasis langkah waktu. Tidak bergantung pada tampilan.
import { DX, DZ, opposite, leftOf, rightOf, isConductor, isGate, isSource, isSink, inputSides, DELAY_MAX } from './components.js';

export const keyOf = (x, y, z) => `${x},${y},${z}`;
export const parseKey = (k) => k.split(',').map(Number);

export class Circuit {
  /** @param {Map<string, object>} cells peta "x,y,z" -> {t, d, ...} */
  constructor(cells) {
    this.cells = cells;
    this.out = new Map(); // keluaran sumber dan gerbang
    this.mem = new Map(); // keadaan internal gerbang
    this.tick = 0;
    this.rebuild();
  }

  neighbor(key, d) {
    const [x, y, z] = parseKey(key);
    return keyOf(x + DX[d], y, z + DZ[d]);
  }

  // Menghitung ulang jalur kabel. Panggil setiap kali susunan berubah.
  rebuild() {
    const parent = new Map();
    const find = (a) => {
      while (parent.get(a) !== a) {
        parent.set(a, parent.get(parent.get(a)));
        a = parent.get(a);
      }
      return a;
    };
    const node = (key, d) => (this.cells.get(key).t === 'cross' ? `${key}|${d % 2 ? 'h' : 'v'}` : `${key}|w`);
    for (const [key, c] of this.cells) {
      if (!isConductor(c.t)) continue;
      for (const id of c.t === 'cross' ? [`${key}|h`, `${key}|v`] : [`${key}|w`]) parent.set(id, id);
    }
    for (const [key, c] of this.cells) {
      if (!isConductor(c.t)) continue;
      for (let d = 0; d < 4; d++) {
        const nk = this.neighbor(key, d);
        const n = this.cells.get(nk);
        if (n && isConductor(n.t)) {
          const a = find(node(key, d));
          const b = find(node(nk, opposite(d)));
          if (a !== b) parent.set(a, b);
        }
      }
    }
    this.nodeNet = new Map();
    this.nets = new Map(); // id -> {drivers:Set}
    for (const id of parent.keys()) {
      const root = find(id);
      this.nodeNet.set(id, root);
      if (!this.nets.has(root)) this.nets.set(root, { drivers: new Set() });
    }
    // penggerak tiap jalur
    for (const [key, c] of this.cells) {
      let dirs = [];
      if (isSource(c.t)) dirs = [0, 1, 2, 3];
      else if (isGate(c.t)) dirs = [c.d ?? 1];
      for (const d of dirs) {
        const nk = this.neighbor(key, d);
        const n = this.cells.get(nk);
        if (n && isConductor(n.t)) this.nets.get(this.nodeNet.get(node(nk, opposite(d)))).drivers.add(key);
      }
    }
    // kaki masukan
    this.pins = new Map();
    for (const [key, c] of this.cells) {
      let sides = null;
      if (isGate(c.t)) sides = inputSides(c);
      else if (isSink(c.t)) sides = [0, 1, 2, 3];
      if (!sides) continue;
      const pins = [];
      for (const s of sides) {
        const nk = this.neighbor(key, s);
        const n = this.cells.get(nk);
        if (!n) continue;
        if (isConductor(n.t)) pins.push({ side: s, net: this.nodeNet.get(node(nk, opposite(s))) });
        else if (isSource(n.t) || (isGate(n.t) && (n.d ?? 1) === opposite(s))) pins.push({ side: s, drv: nk });
      }
      this.pins.set(key, pins);
    }
    for (const k of this.out.keys()) if (!this.cells.has(k)) this.out.delete(k);
    for (const k of this.mem.keys()) if (!this.cells.has(k)) this.mem.delete(k);
  }

  reset() {
    this.out.clear();
    this.mem.clear();
    this.tick = 0;
  }

  netValue(netId) {
    const net = this.nets.get(netId);
    if (!net || net.drivers.size !== 1) return 0;
    const [drv] = net.drivers;
    return this.out.get(drv) || 0;
  }

  pinValue(pin) {
    return pin.net !== undefined ? this.netValue(pin.net) : this.out.get(pin.drv) || 0;
  }

  // Nilai sebuah perangkat keluaran (lampu, pintu, dan lain-lain).
  sinkState(key) {
    const drivers = new Set();
    let netConflict = false;
    for (const p of this.pins.get(key) || []) {
      if (p.net !== undefined) {
        const net = this.nets.get(p.net);
        if (net.drivers.size > 1) netConflict = true;
        for (const d of net.drivers) drivers.add(d);
      } else drivers.add(p.drv);
    }
    if (netConflict || drivers.size > 1) return { value: 0, conflict: true };
    const [drv] = drivers;
    return { value: drv ? this.out.get(drv) || 0 : 0, conflict: false };
  }

  wireState(key, channel = 'w') {
    const id = this.nodeNet.get(`${key}|${channel}`);
    if (id === undefined) return { value: 0, conflict: false };
    return { value: this.netValue(id), conflict: this.nets.get(id).drivers.size > 1 };
  }

  // Nilai yang ditampilkan untuk komponen apa pun.
  value(key) {
    const c = this.cells.get(key);
    if (!c) return 0;
    if (isConductor(c.t)) {
      if (c.t === 'cross') return this.wireState(key, 'h').value | this.wireState(key, 'v').value;
      return this.wireState(key).value;
    }
    if (isSink(c.t)) return this.sinkState(key).value;
    return this.out.get(key) || 0;
  }

  hasConflict() {
    for (const net of this.nets.values()) if (net.drivers.size > 1) return true;
    for (const [key, c] of this.cells) if (isSink(c.t) && this.sinkState(key).conflict) return true;
    return false;
  }

  sourceValue(key, c, ext) {
    const v = ext ? ext(key, c) : undefined;
    if (v !== undefined) return v ? 1 : 0;
    if (c.t === 'source') return 1;
    return c.on ? 1 : 0;
  }

  // Memperbarui sumber tanpa memajukan waktu (untuk tampilan saat jeda).
  refreshSources(ext) {
    for (const [key, c] of this.cells) if (isSource(c.t)) this.out.set(key, this.sourceValue(key, c, ext));
  }

  step(ext) {
    this.refreshSources(ext);
    const next = [];
    for (const [key, c] of this.cells) {
      if (!isGate(c.t)) continue;
      next.push([key, this.gateOutput(key, c)]);
    }
    for (const [key, v] of next) this.out.set(key, v);
    this.tick++;
  }

  gateOutput(key, c) {
    const pins = this.pins.get(key) || [];
    const vals = pins.map((p) => this.pinValue(p));
    const two = vals.slice();
    while (two.length < 2) two.push(0);
    switch (c.t) {
      case 'and': return two.every(Boolean) ? 1 : 0;
      case 'or': return two.some(Boolean) ? 1 : 0;
      case 'xor': return two.reduce((a, b) => a ^ b, 0);
      case 'nand': return two.every(Boolean) ? 0 : 1;
      case 'nor': return two.some(Boolean) ? 0 : 1;
      case 'not': return vals[0] ? 0 : 1;
      case 'delay': {
        const k = Math.max(1, Math.min(DELAY_MAX, c.k || 2));
        let q = this.mem.get(key);
        if (!q || q.length !== k - 1) q = new Array(k - 1).fill(0);
        q = [...q, vals[0] || 0];
        const v = q.shift();
        this.mem.set(key, q);
        return v;
      }
      case 'clock': {
        const enabled = pins.length === 0 || vals[0] === 1;
        if (!enabled) {
          this.mem.set(key, 0);
          return 0;
        }
        const half = c.k || 4;
        let n = (this.mem.get(key) || 0) + 1;
        let v = this.out.get(key) || 0;
        if (n >= half) {
          n = 0;
          v ^= 1;
        }
        this.mem.set(key, n);
        return v;
      }
      case 'memory': {
        const d = c.d ?? 1;
        const at = (side) => {
          const p = pins.find((x) => x.side === side);
          return p ? this.pinValue(p) : 0;
        };
        let st = this.mem.get(key) || { q: 0, clk: 0 };
        if (c.m === 'd') {
          const clk = at(leftOf(d)) | at(rightOf(d));
          const q = clk && !st.clk ? at(opposite(d)) : st.q;
          st = { q, clk };
        } else {
          const set = at(leftOf(d));
          const rst = at(rightOf(d));
          st = { q: rst ? 0 : set ? 1 : st.q, clk: 0 };
        }
        this.mem.set(key, st);
        return st.q;
      }
      default: return 0;
    }
  }

  signature() {
    let s = '';
    for (const [key, c] of this.cells) {
      if (isGate(c.t)) s += `${this.out.get(key) || 0}${JSON.stringify(this.mem.get(key) ?? '')};`;
    }
    return s;
  }

  /** Jalankan sampai keadaan tidak berubah lagi. */
  settle(ext, max = 80) {
    for (let i = 0; i < max; i++) {
      const before = this.signature();
      this.step(ext);
      if (this.signature() === before) return { stable: true, ticks: i };
    }
    return { stable: false, ticks: max };
  }
}
