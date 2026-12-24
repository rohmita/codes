// Penilaian berdasarkan perilaku. Susunan komponen tidak pernah diperiksa.
import { Circuit } from './sim.js';
import { isSource } from './components.js';
import { runSorter } from './sorter.js';

export function findPorts(cells) {
  const ports = {};
  for (const [key, c] of cells) if (c.id) ports[c.id] = key;
  return ports;
}

// Masukan paksa: port diberi nilai uji, sensor lain 0, saklar buatan pemain tetap.
export function forcedInputs(values) {
  return (key, c) => {
    if (c.id && c.id in values) return values[c.id];
    if (isSource(c.t) && ['light', 'water', 'shape', 'color'].includes(c.t)) return 0;
    return undefined;
  };
}

export function combos(names) {
  const n = names.length;
  return Array.from({ length: 1 << n }, (_, i) => names.map((_, b) => (i >> (n - 1 - b)) & 1));
}

const toObj = (names, vals) => Object.fromEntries(names.map((n, i) => [n, vals[i]]));

export function evaluateTruth(cells, spec) {
  const ports = findPorts(cells);
  const list = combos(spec.inputs);
  const read = (sim) => spec.outputs.map((o) => (ports[o] ? sim.value(ports[o]) : 0));
  const rows = list.map((vals) => {
    const sim = new Circuit(cells);
    const ext = forcedInputs(toObj(spec.inputs, vals));
    const { stable } = sim.settle(ext);
    const got = read(sim);
    const want = spec.fn(vals);
    const conflict = sim.hasConflict();
    return { in: vals, want, got, stable, conflict, ok: stable && got.join() === want.join() };
  });
  // Uji berurutan tanpa mengosongkan: sirkuit yang "mengingat" akan ketahuan.
  const sim = new Circuit(cells);
  const order = [...list.keys(), ...[...list.keys()].reverse()];
  for (const i of order) {
    const { stable } = sim.settle(forcedInputs(toObj(spec.inputs, list[i])));
    const got = read(sim);
    if (rows[i].ok && (!stable || got.join() !== rows[i].want.join())) {
      rows[i] = { ...rows[i], got, stable, ok: false, history: true };
    }
  }
  return { rows, pass: rows.every((r) => r.ok) };
}

// Uji berurutan untuk sirkuit ber-memori.
export function evaluateSequence(cells, spec) {
  const ports = findPorts(cells);
  const sim = new Circuit(cells);
  const rows = spec.steps.map((st) => {
    const vals = spec.inputs.map((n) => st.in[n] || 0);
    const { stable } = sim.settle(forcedInputs(st.in));
    const got = spec.outputs.map((o) => (ports[o] ? sim.value(ports[o]) : 0));
    const want = spec.outputs.map((o) => st.want[o]);
    return { in: vals, want, got, stable, label: st.label, ok: stable && got.join() === want.join() };
  });
  return { rows, pass: rows.every((r) => r.ok) };
}

// Uji clock: berdenyut saat aktif, diam saat mati.
export function evaluateBlink(cells, spec) {
  const ports = findPorts(cells);
  const sim = new Circuit(cells);
  const out = ports[spec.outputs[0]];
  const run = (on, ticks) => {
    const trace = [];
    for (let i = 0; i < ticks; i++) {
      sim.step(forcedInputs({ [spec.inputs[0]]: on }));
      trace.push(out ? sim.value(out) : 0);
    }
    return trace;
  };
  const changes = (t) => t.reduce((n, v, i) => n + (i && v !== t[i - 1] ? 1 : 0), 0);
  const off1 = run(0, 40).slice(16);
  const on = run(1, 100).slice(8);
  const off2 = run(0, 60).slice(30);
  const quiet = (t) => t.every((v) => v === 0);
  const rows = [
    { label: 'Saklar mati', in: [0], want: ['diam 0'], got: [quiet(off1) ? 'diam 0' : 'masih menyala'], ok: quiet(off1) },
    { label: 'Saklar hidup', in: [1], want: ['berkedip'], got: [changes(on) >= 6 ? 'berkedip' : 'tidak berkedip'], ok: changes(on) >= 6 },
    { label: 'Dimatikan lagi', in: [0], want: ['diam 0'], got: [quiet(off2) ? 'diam 0' : 'masih menyala'], ok: quiet(off2) },
  ];
  return { rows, pass: rows.every((r) => r.ok) };
}

export function evaluate(cells, spec) {
  switch (spec.kind) {
    case 'truth': return evaluateTruth(cells, spec);
    case 'sequence': return evaluateSequence(cells, spec);
    case 'blink': return evaluateBlink(cells, spec);
    case 'sorter': return runSorter(cells);
    default: throw new Error(`jenis uji tidak dikenal: ${spec.kind}`);
  }
}
