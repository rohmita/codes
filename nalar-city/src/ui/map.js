// Peta statis, minimap berputar, dan peta besar.
import { EDGE, ROAD, N, RIVER, RIVER_ROW, BRIDGE_COLS, PLACES, roadAt, blockCenter } from '../world/layout.js';

const S = 1.6; // piksel per meter
const P = (v) => (v + EDGE) * S;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function renderBaseMap() {
  const c = document.createElement('canvas');
  c.width = c.height = Math.round(EDGE * 2 * S);
  const g = c.getContext('2d');
  const rect = (x, z, w, d, color) => { g.fillStyle = color; g.fillRect(P(x), P(z), w * S, d * S); };
  rect(-EDGE, -EDGE, EDGE * 2, EDGE * 2, '#2c3559');
  rect(-EDGE, RIVER.z0, EDGE * 2, RIVER.z1 - RIVER.z0, '#2f86ad');
  for (const i of BRIDGE_COLS) rect(roadAt(i) - 8, RIVER.z0, 16, RIVER.z1 - RIVER.z0, '#8e96bd');
  for (let i = 0; i < N; i++) {
    rect(-EDGE + 12, roadAt(i) - ROAD / 2, EDGE * 2 - 24, ROAD, '#8e96bd');
    rect(roadAt(i) - ROAD / 2, -EDGE + 12, ROAD, EDGE + RIVER.z0 - 12, '#8e96bd');
    rect(roadAt(i) - ROAD / 2, RIVER.z1, ROAD, EDGE - RIVER.z1 - 12, '#8e96bd');
  }
  const colors = { park: '#4d9a5c', power: '#8c7a3a', data: '#33548f', glitch: '#5b3a86', hq: '#2f8f83', rs: '#a0485c', market: '#4f8a52', water: '#35739c', rescue: '#a2663c', garage: '#9a6a34', school: '#7a6a9e', police: '#3d5c9e' };
  const special = Object.fromEntries(Object.entries(PLACES).filter(([, p]) => p.block).map(([k, p]) => [p.block.join(), k]));
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) {
    if (j === RIVER_ROW) continue;
    const { x, z } = blockCenter(i, j);
    rect(x - 33, z - 33, 66, 66, colors[special[`${i},${j}`]] ?? '#414b78');
  }
  return c;
}

function dot(g, x, y, r, fill, label) {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill();
  g.lineWidth = r * 0.22; g.strokeStyle = '#0d1230'; g.stroke();
  if (label) {
    g.fillStyle = '#0d1230'; g.font = `700 ${r * 1.25}px "Chakra Petch", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + r * 0.08);
  }
}

export function drawMinimap(canvas, base, { pos, yaw, heading, blips, route, police }) {
  const g = canvas.getContext('2d'), W = canvas.width, zoom = 0.85;
  g.save();
  g.clearRect(0, 0, W, W);
  g.beginPath(); g.arc(W / 2, W / 2, W / 2, 0, 7); g.clip();
  g.fillStyle = '#1d2444'; g.fillRect(0, 0, W, W);
  g.translate(W / 2, W / 2);
  g.rotate(yaw - Math.PI);
  g.scale(zoom, zoom);
  g.translate(-P(pos.x), -P(pos.z));
  g.drawImage(base, 0, 0);
  if (route) {
    g.beginPath();
    route.forEach((p, i) => (i ? g.lineTo(P(p.x), P(p.z)) : g.moveTo(P(p.x), P(p.z))));
    g.strokeStyle = '#ffb547'; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke();
  }
  const reach = (W / 2 - 12) / zoom / S;
  for (const b of blips) {
    let dx = b.x - pos.x, dz = b.z - pos.z;
    const d = Math.hypot(dx, dz);
    if (d > reach) { if (!b.pin) continue; dx *= reach / d; dz *= reach / d; }
    g.save();
    g.translate(P(pos.x + dx), P(pos.z + dz)); g.rotate(Math.PI - yaw);
    dot(g, 0, 0, b.small ? 7 : 12, hex(b.color), b.label);
    g.restore();
  }
  for (const u of police) dot(g, P(u.pos.x), P(u.pos.z), 10, Math.floor(performance.now() / 180) % 2 ? '#ff2d45' : '#3b82ff');
  g.restore();
  g.save();
  g.translate(W / 2, W / 2);
  g.rotate(yaw - heading);
  g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath();
  g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0d1230'; g.stroke();
  g.restore();
  // penunjuk utara
  const a = yaw - Math.PI - Math.PI / 2;
  dot(g, W / 2 + Math.cos(a) * (W / 2 - 13), W / 2 + Math.sin(a) * (W / 2 - 13), 10, '#f6f4ff', 'U');
}

export function drawBigMap(canvas, base, { pos, heading, blips, route }) {
  const g = canvas.getContext('2d'), k = canvas.width / base.width;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(base, 0, 0, canvas.width, canvas.height);
  const X = (v) => P(v) * k;
  if (route) {
    g.beginPath();
    route.forEach((p, i) => (i ? g.lineTo(X(p.x), X(p.z)) : g.moveTo(X(p.x), X(p.z))));
    g.strokeStyle = '#ffb547'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
  }
  for (const b of blips) dot(g, X(b.x), X(b.z), b.small ? 8 : 15, hex(b.color), b.label);
  g.save();
  g.translate(X(pos.x), X(pos.z)); g.rotate(Math.PI - heading);
  g.beginPath(); g.moveTo(0, -18); g.lineTo(12, 14); g.lineTo(0, 7); g.lineTo(-12, 14); g.closePath();
  g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0d1230'; g.stroke();
  g.restore();
}
export const mapToWorld = (fx, fz) => ({ x: fx * EDGE * 2 - EDGE, z: fz * EDGE * 2 - EDGE });
