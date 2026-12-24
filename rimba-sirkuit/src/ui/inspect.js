// Mode inspeksi: nilai 0/1 di tiap komponen, kaki masukan gerbang, dan perubahan pada langkah terakhir.
import { parseKey } from '../logic/sim.js';
import { DX, DZ, COMPONENTS } from '../logic/components.js';
import { heightOf } from '../render/view.js';

export function drawInspect(canvas, view, game, enabled, hover) {
  const g = canvas.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(view.width * dpr) || canvas.height !== Math.round(view.height * dpr)) {
    canvas.width = Math.round(view.width * dpr);
    canvas.height = Math.round(view.height * dpr);
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, view.width, view.height);
  if (!enabled) return;
  const unit = view.project(view.player.x + 1, view.player.y, view.player.z);
  const base = view.project(view.player.x, view.player.y, view.player.z);
  let size = view.mode === 'build' ? Math.hypot(unit.x - base.x, unit.y - base.y) : 40;
  if (!Number.isFinite(size)) size = 30;
  const r = Math.max(6.5, Math.min(12, size * 0.24));
  g.textAlign = 'center';
  g.textBaseline = 'middle';

  const badge = (x, y, value, conflict, radius) => {
    g.fillStyle = conflict ? '#c23a2e' : value ? '#f2a900' : '#0f2e2a';
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(x, y, radius, 0, 6.29);
    g.fill();
    g.stroke();
    g.fillStyle = value && !conflict ? '#0f2e2a' : '#fff';
    g.font = `700 ${Math.round(radius * 1.35)}px "Chakra Petch", sans-serif`;
    g.fillText(conflict ? '!' : String(value), x, y + 0.5);
  };

  const ids = view.mode === 'build' && view.buildId && view.buildId !== 'free' ? [view.buildId] : [...game.boards.keys(), 'free'];
  for (const id of ids) {
    const board = game.board(id);
    const sim = board.sim;
    for (const [key, c] of board.cells) {
      const [x, y, z] = parseKey(key);
      if (view.mode === 'walk' && Math.hypot(x - view.player.x, z - view.player.z) > 11) continue;
      const p = view.project(x + 0.5, y + heightOf(c.t) * 0.9 + 0.05, z + 0.5);
      if (!p.visible || p.x < -20 || p.y < -20 || p.x > view.width + 20 || p.y > view.height + 20) continue;
      const kind = COMPONENTS[c.t].kind;
      let conflict = false;
      let value = sim.value(key);
      if (c.t === 'wire') conflict = sim.wireState(key).conflict;
      else if (kind === 'sink') conflict = sim.sinkState(key).conflict;
      if (c.t === 'cross') {
        const hs = sim.wireState(key, 'h');
        const vs = sim.wireState(key, 'v');
        badge(p.x - r * 0.8, p.y, hs.value, hs.conflict, r * 0.72);
        badge(p.x + r * 0.8, p.y, vs.value, vs.conflict, r * 0.72);
      } else badge(p.x, p.y, value, conflict, c.t === 'wire' ? r * 0.72 : r);
      // kaki masukan gerbang
      if (kind === 'gate') {
        for (const pin of sim.pins.get(key) || []) {
          const q = view.project(x + 0.5 + DX[pin.side] * 0.44, y + 0.25, z + 0.5 + DZ[pin.side] * 0.44);
          g.fillStyle = sim.pinValue(pin) ? '#f2a900' : '#cfd8d4';
          g.strokeStyle = '#0f2e2a';
          g.lineWidth = 1.5;
          g.fillRect(q.x - r * 0.35, q.y - r * 0.35, r * 0.7, r * 0.7);
          g.strokeRect(q.x - r * 0.35, q.y - r * 0.35, r * 0.7, r * 0.7);
        }
      }
      if (game.paused && game.changed.has(key)) {
        g.strokeStyle = '#7ee2ff';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(p.x, p.y, r + 4, 0, 6.29);
        g.stroke();
      }
    }
  }
}

export function describe(game, hit) {
  if (!hit) return '';
  const board = game.board(hit.board);
  const c = board.cells.get(hit.key);
  if (!c) return '';
  const def = COMPONENTS[c.t];
  const parts = [`${def.name}: keluaran ${board.sim.value(hit.key)}`];
  if (def.kind === 'gate') {
    const vals = (board.sim.pins.get(hit.key) || []).map((p) => board.sim.pinValue(p));
    parts.push(`masukan ${vals.length ? vals.join(', ') : 'belum tersambung'}`);
  }
  if (def.kind === 'sink' && board.sim.sinkState(hit.key).conflict) parts.push('bentrok: ada dua keluaran yang menempel');
  if (c.t === 'delay') parts.push(`menunda ${c.k} langkah`);
  if (c.t === 'clock') parts.push(`berganti tiap ${c.k} langkah`);
  return parts.join('. ');
}
