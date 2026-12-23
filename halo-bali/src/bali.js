// Arsitektur Bali: tiap fungsi menggambar di kerangka lokal, muka bangunan menghadap +z (kelod/selatan).
import { rng, TAU } from './util.js';
import { signUV } from './textures.js';

const GOLD = '#d9a441', PAR = '#e9e4d8', WARM = ['#ffcf8a', '#ffdca8', '#ffc070', '#000000', '#000000', '#cfe4ff'];
const R = rng(77);

export function sign(B, i, x, y, z, w, h, yaw = 0, post = false) {
  B.push(x, y, z, yaw); const [a, b, c, d] = signUV(i);
  B.box('flat', 0, -0.04, -0.06, w + 0.08, h + 0.08, 0.1, '#3a3a38'); B.quad('sign', [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], '#fff', [a, b, c, d]);
  if (post) { B.quad('sign', [w / 2, 0, -0.12], [-w / 2, 0, -0.12], [-w / 2, h, -0.12], [w / 2, h, -0.12], '#fff', [a, b, c, d]); for (const s of [-1, 1]) B.cyl('flat', s * w * 0.42, -y, -0.06, 0.05, 0.05, y + h, 6, '#6d6f70'); B.collide(0, 0, w, 0.3, -y, h); }
  B.pop();
}
/** kain poleng melilit */
export function poleng(B, x, y, z, w, d, h) { for (const [a, b, c, e] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) { const L = (a === c ? d : w) / 0.4; B.quad('poleng', [x + a * w / 2, y, z + b * d / 2], [x + c * w / 2, y, z + e * d / 2], [x + c * w / 2, y + h, z + e * d / 2], [x + a * w / 2, y + h, z + b * d / 2], '#fff', [0, 0, Math.max(1, Math.round(L)), Math.max(1, Math.round(h / 0.4))]); } }
export function tedung(B, x, z, h = 2.6, col = '#f4f0e2', y = 0) { // payung upacara
  B.push(x, y, z); B.cyl('flat', 0, 0, 0, 0.025, 0.02, h, 5, '#c79a3c'); B.cyl('cloth', 0, h - 0.34, 0, 0.62, 0.05, 0.3, 12, col, false); B.cyl('cloth', 0, h - 0.56, 0, 0.6, 0.62, 0.22, 12, '#d9a441', false); B.cyl('gold', 0, h - 0.05, 0, 0.05, 0.005, 0.2, 5, '#ffd772'); B.pop();
}
export function penjor(B, x, z, yaw, h = 8, y = 0) {
  B.push(x, y, z, yaw); const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12, b = Math.max(0, t - 0.45) / 0.55; p.push([Math.pow(b, 2) * h * 0.34, h * (t - 0.16 * b * b * b), 0]); }
  B.tube('bamboo', p, 0.055, 0.012, 5, '#e8cf8a');
  for (let i = 3; i < 13; i++) { const q = p[i], L = 0.5 + (i % 3) * 0.2; for (const a of [0, 1.57]) { B.push(q[0], q[1], q[2], a + i); B.quad('janur', [-0.2, -L, 0], [0.2, -L, 0], [0.2, 0, 0], [-0.2, 0, 0], '#fff', [0, 0, 1, 1]); B.pop(); } }
  const e = p[12]; for (const a of [0, 1.05, 2.1]) { B.push(e[0], e[1], 0, a); B.quad('janur', [-0.32, -1.9, 0], [0.32, -1.9, 0], [0.32, 0, 0], [-0.32, 0, 0], '#fff8d8', [0, 0, 1, 1]); B.pop(); }
  B.box('bamboo', 0.12, 1.35, 0, 0.36, 0.3, 0.3, '#e8d9a0'); B.quad('cloth', [-0.06, 1.75, 0.07], [0.08, 1.75, 0.07], [0.08, 3.1, 0.07], [-0.06, 3.1, 0.07], '#f3cc3a'); B.pop();
}
export function canang(B, x, y, z, s = 0.2) { B.push(x, y, z, R() * 6); B.box('flat', 0, 0, 0, s, 0.03, s, '#8aa04c'); B.quad('canang', [-s / 2, 0.034, s / 2], [s / 2, 0.034, s / 2], [s / 2, 0.034, -s / 2], [-s / 2, 0.034, -s / 2], '#fff', [0, 0, 1, 1]); B.pop(); }

/** tubuh berundak bata + pelipit paras */
function stack(B, x, z, w, d, h, y = 0, { side = 0, lv, orn = true } = {}) {
  lv ||= [[1, 0.15, 'paras'], [0.82, 0.05, 'brick'], [0.92, 0.035, 'paras'], [0.76, 0.27, 'brick'], [0.88, 0.035, 'paras'], [0.96, 0.03, 'paras'], [0.66, 0.1, 'brick'], [0.76, 0.03, 'paras'], [0.5, 0.08, 'brick'], [0.6, 0.026, 'paras'], [0.34, 0.07, 'brick'], [0.42, 0.024, 'paras'], [0.2, 0.05, 'paras'], [0.1, 0.05, 'paras']];
  for (const [k, hh, m] of lv) {
    const W = w * k, D = d * Math.min(1, k + 0.08), X = side ? x + side * W / 2 : x, H = hh * h;
    B.box(m, X, y, z, W, H, D, m === 'paras' ? PAR : '#fff');
    if (m === 'brick' && H > 0.5) { for (const s of [-1, 1]) { B.box('carve', X + side * W * 0.06, y + H * 0.16, z + s * D / 2, W * 0.52, H * 0.66, 0.1, '#cfc7b4'); } if (side) B.box('carve', X + side * W / 2, y + H * 0.2, z, 0.08, H * 0.6, D * 0.5, '#cfc7b4'); }
    if (orn && m === 'paras' && k < 0.95 && k > 0.3 && hh < 0.034) { const s = Math.min(0.9, w * 0.34) * (0.5 + k * 0.5); if (side) { B.horn(X + side * W / 2, y + H, z + D / 2, s, side > 0 ? -0.6 : -2.54, 'paras', PAR); B.horn(X + side * W / 2, y + H, z - D / 2, s, side > 0 ? 0.6 : 2.54, 'paras', PAR); } else B.corners(X, y + H, z, W, D, s, 'paras', PAR); }
    y += H;
  }
  return y;
}
export function steps(B, x, z, w, n, rise = 0.17, run = 0.32, mat = 'paras', y = 0) { for (let i = 0; i < n; i++) { const D = (n - i) * run; B.box(mat, x, y + i * rise, z - D / 2 + n * run - i * 0, w, rise, D, PAR); B.collide(x, z + n * run - D / 2 - i * 0, w, D, y + i * rise, y + (i + 1) * rise); } }

export function candiBentar(B, h = 7.5, gap = 2.2) {
  const w = h * 0.36, d = h * 0.24;
  for (const s of [-1, 1]) {
    stack(B, s * gap / 2, 0, w, d, h, 0, { side: s }); stack(B, s * (gap / 2 + w * 0.86), 0, w * 0.62, d * 0.74, h * 0.56, 0, { side: s });
    B.collide(s * (gap / 2 + w * 0.7), 0, w * 1.4, d, 0, h); poleng(B, s * (gap / 2 + w * 0.42), h * 0.17, 0, w * 0.86, d * 0.95, h * 0.09);
    B.box('paras', s * (gap / 2 + 0.35), 0, d * 0.5 + 0.55, 0.7, 0.75, 0.7, PAR);
  }
}
export function koriAgung(B, h = 9, doorOpen = true) {
  const w = h * 0.36, d = h * 0.26, dw = 1.5, dh = 3, base = 0.85;
  B.box('paras', 0, -1.5, 0, w * 1.9, base + 1.5, d * 1.35, PAR); B.collide(0, 0, w * 1.9, d * 1.35, -1.5, base);
  steps(B, 0, d * 0.675, 2.4, 5, base / 5); B.push(0, 0, 0, Math.PI); steps(B, 0, d * 0.675, 2.4, 5, base / 5); B.pop();
  for (const s of [-1, 1]) { const pw = (w - dw) / 2; B.box('brick', s * (dw / 2 + pw / 2), base, 0, pw, dh + 0.3, d); B.collide(s * (dw / 2 + pw / 2), 0, pw, d, base, h); B.box('paras', s * (dw / 2 + pw + 0.04), base, 0, 0.2, dh + 0.5, d + 0.16, PAR); B.box('carve', s * (dw / 2 + pw * 0.5), base + 0.5, 0, pw * 0.7, dh * 0.7, d + 0.12, '#d3cab6'); }
  B.box('gold', 0, base + dh, d / 2 + 0.02, dw + 0.5, 0.36, 0.16, GOLD); B.box('gold', 0, base + dh, -d / 2 - 0.02, dw + 0.5, 0.36, 0.16, GOLD);
  for (const s of [-1, 1]) { B.box('gold', s * (dw / 2 + 0.09), base, d / 2 + 0.03, 0.2, dh, 0.12, GOLD); B.push(s * dw / 2, base, d * 0.3, s * (doorOpen ? 1.45 : 0)); B.box('gold', -s * dw / 4, 0, 0, dw / 2 - 0.02, dh, 0.08, '#b9572a'); B.pop(); }
  // kepala Bhoma di atas pintu
  const y = base + dh + 0.36; for (const f of [1, -1]) { B.push(0, y, f * (d / 2 + 0.05), f > 0 ? 0 : Math.PI, h / 9); boma(B); B.pop(); }
  B.box('brick', 0, base + dh + 0.3, 0, w, 0.4, d);
  stack(B, 0, 0, w * 1.12, d * 1.12, h - base - dh, base + dh + 0.7, { lv: [[1, 0.06, 'paras'], [0.82, 0.13, 'brick'], [0.94, 0.05, 'paras'], [0.66, 0.12, 'brick'], [0.8, 0.045, 'paras'], [0.5, 0.11, 'brick'], [0.64, 0.04, 'paras'], [0.36, 0.09, 'brick'], [0.48, 0.035, 'paras'], [0.2, 0.08, 'paras'], [0.12, 0.09, 'paras']] });
  for (const s of [-1, 1]) { stack(B, s * w * 0.74, 0, w * 0.5, d * 0.8, h * 0.6, 0); B.collide(s * w * 0.74, 0, w * 0.5, d * 0.8, 0, h * 0.6); }
}
function boma(B) {
  B.cyl('paras', 0, 0, 0, 0.95, 0.7, 0.02, 12, PAR); const p = '#d8d0bd'; B.push(0, 0.55, 0);
  B.frust('paras', 0, -0.5, 0.1, 1.5, 0.35, 1.2, 0.3, 0.95, p); for (const s of [-1, 1]) { B.push(s * 0.32, 0.1, 0.3); B.cyl('flat', 0, -0.13, 0, 0.05, 0.17, 0.13, 8, '#f4efe0'); B.cyl('flat', 0, 0, 0, 0.17, 0.05, 0.13, 8, '#f4efe0'); B.cyl('flat', 0, -0.05, 0.13, 0.06, 0.06, 0.1, 6, '#1a1210'); B.pop(); B.tube('flat', [[s * 0.35, -0.42, 0.3], [s * 0.42, -0.2, 0.42], [s * 0.36, -0.02, 0.46]], 0.07, 0.01, 4, '#fbf6e6'); for (let i = 0; i < 5; i++) B.horn(s * (0.6 + i * 0.05), -0.35 + i * 0.22, 0.05, 0.75, s > 0 ? 0 : Math.PI, 'paras', PAR); }
  B.box('flat', 0, -0.45, 0.24, 0.72, 0.2, 0.1, '#7c1f18'); B.box('flat', 0, -0.3, 0.29, 0.66, 0.07, 0.06, '#f6f0dc'); B.tube('paras', [[0, -0.18, 0.28], [0, -0.02, 0.44], [0, 0.18, 0.28]], 0.13, 0.06, 5, p); for (let i = -2; i < 3; i++) B.tube('paras', [[i * 0.22, 0.42, 0.1], [i * 0.27, 0.72, 0.1], [i * 0.2, 0.95 - Math.abs(i) * 0.09, 0.12]], 0.12, 0.01, 4, PAR); B.pop();
}
export function meru(B, n = 11, w = 5, wood = '#8f3f22') {
  let y = 0; for (const [k, h, m] of [[1.35, 0.5, 'paras'], [1.15, 0.7, 'brick'], [1.24, 0.16, 'paras'], [1.02, 0.6, 'brick'], [1.12, 0.16, 'paras']]) { B.box(m, 0, y - (y ? 0 : 1), 0, w * k * 0.72, h + (y ? 0 : 1), w * k * 0.72, m === 'paras' ? PAR : '#fff'); y += h; }
  B.corners(0, y, 0, w * 0.8, w * 0.8, 0.7, 'paras', PAR); B.collide(0, 0, w * 0.97, w * 0.97, -1, y + 2.5);
  B.box('gold', 0, y, 0, w * 0.44, 1.7, w * 0.44, wood); B.box('gold', 0, y + 0.1, w * 0.22, w * 0.2, 1.4, 0.08, GOLD); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('gold', a * w * 0.33, y, b * w * 0.33, 0.14, 1.75, 0.14, '#c23b22'); poleng(B, 0, y - 0.75, 0, w * 0.76, w * 0.76, 0.5); y += 1.65;
  let W = w * 1.12; const k = Math.pow(0.36, 1 / Math.max(1, n - 1));
  for (let i = 0; i < n; i++) { const rh = W * (i === n - 1 ? 0.62 : 0.3), gap = 0.16 + W * 0.055; B.roof('ijuk', 0, y, 0, W, W, rh, { ridge: i === n - 1 ? 0.12 : W * 0.4, rd: i === n - 1 ? 0.12 : W * 0.4, thick: 0.14 + W * 0.035, curve: 0.08, col: '#fff' }); y += rh + 0.14 + W * 0.035; if (i < n - 1) { B.box('gold', 0, y - 0.1, 0, W * 0.36, gap + 0.14, W * 0.36, '#b5402a'); y += gap; } W *= k; }
  B.cyl('gold', 0, y - 0.1, 0, 0.12, 0.09, 0.16, 6, '#ffd772'); B.cyl('gold', 0, y + 0.06, 0, 0.09, 0.005, 0.5, 6, '#ffd772'); return y;
}
export function padmasana(B, h = 6.5) {
  const w = h * 0.52; let y = -0.6; B.box('paras', 0, y, 0, w * 1.5, 1, w * 1.5, PAR); y += 1; B.collide(0, 0, w * 1.5, w * 1.5, -1, 0.4); B.collide(0, 0, w, w, 0, h);
  B.push(0, y, w * 0.42); B.cyl('paras', 0, 0, 0, 0.5, 0.25, 0.5, 8, '#cfc8b8'); B.tube('paras', [[0, 0.25, 0.3], [0, 0.5, 0.75], [0, 0.62, 0.95]], 0.2, 0.12, 5, '#cfc8b8'); B.pop();
  for (const [k, hh, m] of [[1, 0.1, 'paras'], [0.84, 0.09, 'brick'], [0.94, 0.04, 'paras'], [0.7, 0.12, 'carve'], [0.82, 0.04, 'paras'], [0.58, 0.13, 'brick'], [0.72, 0.04, 'paras'], [0.5, 0.09, 'carve'], [0.7, 0.05, 'paras']]) { B.box(m, 0, y, 0, w * k, h * hh, w * k, PAR); if (hh === 0.04) B.corners(0, y + h * hh, 0, w * k, w * k, 0.6, 'paras', PAR); y += h * hh; }
  B.box('paras', 0, y, -w * 0.26, w * 0.62, h * 0.3, 0.22, PAR); B.box('gold', 0, y + h * 0.05, -w * 0.26 + 0.13, w * 0.26, h * 0.2, 0.05, GOLD); for (const s of [-1, 1]) { B.box('paras', s * w * 0.29, y, 0, 0.2, h * 0.1, w * 0.56, PAR); B.horn(s * w * 0.31, y + h * 0.28, -w * 0.26, 0.8, s > 0 ? 0 : Math.PI, 'paras', PAR); } B.quad('cloth', [-w * 0.22, y - 0.5, w * 0.36], [w * 0.22, y - 0.5, w * 0.36], [w * 0.22, y + 0.03, w * 0.34], [-w * 0.22, y + 0.03, w * 0.34], '#f2c62f'); tedung(B, w * 0.6, w * 0.45, 3.4, '#fbf7ea', 0.4); tedung(B, -w * 0.6, w * 0.45, 3.4, '#f2c62f', 0.4);
}
export function bale(B, w = 6, d = 5, { mat = 'thatch', h = 2.5, wall = false, base = 0.6, bed = false, posts = 3, roofH, pc = '#7a4a2a' } = {}) {
  B.box('paras', 0, -0.8, 0, w + 0.3, 0.8 + base * 0.4, d + 0.3, PAR); B.box('brick', 0, base * 0.4, 0, w, base * 0.6 - 0.08, d); B.box('paving', 0, base - 0.08, 0, w + 0.16, 0.08, d + 0.16); B.collide(0, 0, w + 0.2, d + 0.2, -0.8, base);
  steps(B, 0, d / 2, Math.min(2, w * 0.4), Math.max(1, Math.round(base / 0.2)), base / Math.max(1, Math.round(base / 0.2)));
  for (let i = 0; i < posts; i++) for (const s of [-1, 1]) { const x = -w / 2 + 0.3 + (w - 0.6) * i / (posts - 1), z = s * (d / 2 - 0.3); B.box('paras', x, base, z, 0.32, 0.26, 0.32, PAR); B.box('wood', x, base + 0.26, z, 0.15, h - 0.26, 0.15, pc); B.box('gold', x, base + h * 0.5, z, 0.18, 0.22, 0.18, GOLD); if (!wall) B.collide(x, z, 0.3, 0.3, base, base + h); }
  B.box('wood', 0, base + h - 0.12, d / 2 - 0.3, w, 0.16, 0.13, pc); B.box('wood', 0, base + h - 0.12, -d / 2 + 0.3, w, 0.16, 0.13, pc);
  if (bed) { B.box('wood', 0, base + 0.35, -d * 0.12, w * 0.8, 0.12, d * 0.5, '#8a5a34'); B.box('cloth', 0, base + 0.47, -d * 0.12, w * 0.78, 0.06, d * 0.48, R.pick(['#d8a23c', '#a5343a', '#e8dcc0'])); }
  if (wall) { B.box('brick', 0, base, -d / 2 + 0.3, w - 0.4, h, 0.25); for (const s of [-1, 1]) B.box('brick', s * (w / 2 - 0.3), base, -d * 0.1, 0.25, h, d * 0.72); B.collide(0, -d * 0.1, w - 0.4, d * 0.76, base, base + h); B.box('plaster', 0, base, d * 0.24, w - 0.6, h, 0.2, '#efe3c8'); B.box('gold', 0, base, d * 0.24 + 0.12, 1.3, 2.05, 0.1, '#a8512c'); B.box('gold', 0, base + 2.05, d * 0.24 + 0.12, 1.6, 0.25, 0.12, GOLD); for (const s of [-1, 1]) { B.box('wood', s * w * 0.31, base + 0.8, d * 0.24 + 0.1, 1.1, 1.2, 0.08, '#8a5a34'); B.box('glass', s * w * 0.31, base + 0.88, d * 0.24 + 0.13, 0.94, 1.04, 0.04, R.pick(WARM)); } }
  const rh = roofH ?? Math.min(w, d) * 0.44; B.roof(mat, 0, base + h, 0, w + 1.5, d + 1.5, rh, { ridge: Math.max(0, w - d) + 0.3, rd: 0.05, thick: mat === 'thatch' ? 0.3 : 0.12, curve: mat === 'thatch' ? 0.04 : 0.1 });
  if (mat === 'tile') { const y = base + h + rh + 0.1, L = Math.max(0, w - d) / 2 + 0.15; B.box('paras', 0, y - 0.06, 0, L * 2 + 0.2, 0.16, 0.2, '#c7a68d'); for (const s of [-1, 1]) B.horn(s * L, y, 0, 0.85, s > 0 ? 0 : Math.PI, 'paras', '#c7a68d'); B.corners(0, base + h + 0.1, 0, w + 1.5, d + 1.5, 0.6, 'paras', '#c7a68d'); B.cyl('paras', 0, y, 0, 0.18, 0.02, 0.75, 6, '#c7a68d'); }
}
export function wall(B, x0, z0, x1, z1, h = 2, mat = 'brick') {
  const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.4) return; const a = Math.atan2(-(z1 - z0), x1 - x0); B.push((x0 + x1) / 2, 0, (z0 + z1) / 2, a);
  B.box('paras', 0, -1.6, 0, L, 1.95, 0.42, PAR); B.box(mat, 0, 0.35, 0, L, h - 0.5, 0.28, mat === 'plaster' ? '#efe6d2' : '#fff'); B.box('paras', 0, h - 0.17, 0, L, 0.12, 0.44, PAR); B.frust('paras', 0, h - 0.05, 0, L, 0.32, L, 0.08, 0.14, PAR); B.collide(0, 0, L, 0.42, -1.6, h);
  const n = Math.max(1, Math.round(L / 4.5)); for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n; B.box(mat, x, -1, 0, 0.44, h + 1.05, 0.46, mat === 'plaster' ? '#e0d2b4' : '#fff'); B.box('paras', x, h + 0.05, 0, 0.58, 0.12, 0.58, PAR); B.frust('paras', x, h + 0.17, 0, 0.36, 0.36, 0.06, 0.06, 0.34, PAR); } B.pop();
}
export function angkul(B, h = 3.5) { // gerbang rumah
  for (const s of [-1, 1]) { B.box('paras', s * 0.95, -1, 0, 0.8, 1.35, 1, PAR); B.box('brick', s * 0.95, 0.35, 0, 0.66, h - 1.1, 0.84); B.box('carve', s * 0.95, 0.7, 0, 0.4, h - 2, 0.94, '#d3cab6'); B.box('paras', s * 0.95, h - 0.78, 0, 0.86, 0.16, 1.04, PAR); B.collide(s * 0.95, 0, 0.8, 1, 0, h); }
  B.box('wood', 0, h - 0.62, 0, 2.7, 0.14, 0.9, '#7a4a2a'); B.roof(R() < 0.5 ? 'tile' : 'thatch', 0, h - 0.5, 0, 3.4, 2, 0.85, { ridge: 1.3, thick: 0.16 }); B.horn(0.65, h + 0.45, 0, 0.7, 0, 'paras', '#c7a68d'); B.horn(-0.65, h + 0.45, 0, 0.7, Math.PI, 'paras', '#c7a68d'); B.box('paras', 0, 0, 0, 1.5, 0.16, 1.5, PAR); B.collide(0, 0, 1.5, 1.5, -0.5, 0.16); canang(B, 0.4, 0.16, 0.95);
}
export function pelinggih(B, x, z, s = 1, roof = 'ijuk') { // tugu kecil sanggah
  B.push(x, 0, z, 0, s); B.box('paras', 0, -0.6, 0, 1.1, 0.85, 1.1, PAR); B.box('brick', 0, 0.25, 0, 0.8, 0.75, 0.8); B.box('paras', 0, 1, 0, 1, 0.13, 1, PAR); B.corners(0, 1.12, 0, 1, 1, 0.36, 'paras', PAR); B.box('gold', 0, 1.13, 0, 0.62, 0.75, 0.62, '#b5402a'); B.box('gold', 0, 1.22, 0.32, 0.34, 0.55, 0.04, GOLD); B.quad('cloth', [-0.42, 0.62, 0.43], [0.42, 0.62, 0.43], [0.42, 1, 0.42], [-0.42, 1, 0.42], R() < 0.5 ? '#f2c62f' : '#f7f3e6'); B.roof(roof, 0, 1.86, 0, 1.45, 1.45, 0.75, { ridge: 0.1, rd: 0.1, thick: 0.16 }); B.cyl('gold', 0, 2.7, 0, 0.06, 0.005, 0.26, 5, '#ffd772'); B.collide(0, 0, 1, 1, 0, 2.6); B.pop();
}
export function kulkul(B, h = 8) { const e = stack(B, 0, 0, 2.7, 2.7, h * 0.74, 0, { lv: [[1, 0.2, 'paras'], [0.84, 0.3, 'brick'], [0.95, 0.05, 'paras'], [0.76, 0.3, 'brick'], [0.92, 0.06, 'paras'], [1.02, 0.05, 'paras']] }); B.collide(0, 0, 2.6, 2.6, 0, h); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('wood', a * 0.95, e, b * 0.95, 0.14, 1.9, 0.14, '#8f3f22'); for (const s of [-0.35, 0.35]) B.cyl('wood', s, e + 0.35, 0, 0.16, 0.16, 1.2, 7, '#5a3a22'); B.roof('ijuk', 0, e + 1.85, 0, 3.1, 3.1, 1.5, { ridge: 0.1, rd: 0.1, thick: 0.25 }); }

/** pura lengkap: tiga mandala, dari selatan (nista) ke utara (utama) */
export function pura(B, w, d, { meruN = [11, 7, 3], bentar = 7.5, kori = 9, stat = null } = {}) {
  const z0 = d / 2, z1 = -d * 0.02, zE = -d / 2, W = w / 2, gw = bentar * 0.62 + 1.1;
  B.push(0, 0, z0); candiBentar(B, bentar); B.pop(); wall(B, -W, z0, -gw, z0); wall(B, gw, z0, W, z0); wall(B, W, z0, W, zE); wall(B, W, zE, -W, zE); wall(B, -W, zE, -W, z0);
  B.push(0, 0, z1); koriAgung(B, kori); B.pop(); const kw = kori * 0.36 * 0.99; wall(B, -W, z1, -kw, z1, 2.5); wall(B, kw, z1, W, z1, 2.5);
  B.box('paving', 0, -0.05, (z0 + z1) / 2, 3.2, 0.11, z0 - z1); B.box('paving', 0, -0.05, (z1 + zE) / 2, 3.2, 0.11, z1 - zE);
  B.push(-W + 5.2, 0, (z0 + z1) / 2, Math.PI / 2); bale(B, Math.min(11, (z0 - z1) * 0.6), 5, { posts: 4 }); B.pop(); B.push(W - 5, 0, (z0 + z1) / 2 + 2, -Math.PI / 2); bale(B, 6, 4.6, { mat: 'ijuk' }); B.pop(); B.push(W - 3, 0, z0 - 3); kulkul(B); B.pop();
  const zz = zE + 6; meruN.forEach((n, i) => { const x = (i - (meruN.length - 1) / 2) * Math.min(8.4, (w - 8) / meruN.length); B.push(x, 0, zz); meru(B, n, 4.4 - i * 0.5); B.pop(); });
  B.push(W - 3.4, 0, zz + 7.5, -Math.PI / 2); padmasana(B, 5.6); B.pop(); for (let i = 0; i < 4; i++) pelinggih(B, W - 1.9, z1 - 4.5 - i * 0, 0.01 + (i ? 0 : 1.15)); for (let i = 0; i < 3; i++) pelinggih(B, -W + 2.2, zz + 4 + i * 3.4, 1.15);
  B.push(-W + 6.6, 0, z1 - 5); bale(B, 5, 3.8, { mat: 'ijuk', bed: true }); B.pop();
  for (const s of [-1, 1]) { tedung(B, s * 2.1, z1 + 3.6, 3, s > 0 ? '#fbf7ea' : '#f2c62f'); tedung(B, s * 3.2, zz + 4, 3, s > 0 ? '#f2c62f' : '#fbf7ea'); tedung(B, s * (gw + 0.4), z0 + 1.4, 3, '#fbf7ea'); }
  penjor(B, -gw - 1.2, z0 + 1.6, 0, 9); penjor(B, gw + 1.2, z0 + 1.6, Math.PI, 9);
  if (stat) for (const [x, z] of [[-1.9, z0 + 2.4], [1.9, z0 + 2.4], [-2.6, z1 + kori * 0.13 + 2.6], [2.6, z1 + kori * 0.13 + 2.6]]) stat(B, x, z, 0);
  for (let i = 0; i < 9; i++) canang(B, (i % 3 - 1) * 0.8, 0.06, zz + 5 + Math.floor(i / 3) * 0.7, 0.24);
  sign(B, 31, gw + 4.2, 0.7, z0 + 1.2, 1.8, 0.9, 0, true);
}
/** pekarangan rumah: bale daja utara, bale dangin timur, sanggah di timur laut (kaja-kangin) */
export function rumah(B, w, d, gate = 'S') {
  const W = w / 2, D = d / 2, pl = R() < 0.4 ? 'plaster' : 'brick', seg = (x0, z0, x1, z1, g) => { if (!g) return wall(B, x0, z0, x1, z1, 1.85, pl); const t = 0.36, L = Math.hypot(x1 - x0, z1 - z0), k = 1.35 / L; const mx = x0 + (x1 - x0) * t, mz = z0 + (z1 - z0) * t; wall(B, x0, z0, mx - (x1 - x0) * k, mz - (z1 - z0) * k, 1.85, pl); wall(B, mx + (x1 - x0) * k, mz + (z1 - z0) * k, x1, z1, 1.85, pl); B.push(mx, 0, mz, Math.atan2(-(z1 - z0), x1 - x0)); angkul(B); B.pop(); };
  seg(-W, D, W, D, gate === 'S'); seg(W, D, W, -D, gate === 'E'); seg(W, -D, -W, -D, gate === 'N'); seg(-W, -D, -W, D, gate === 'W');
  const mat = R() < 0.72 ? 'tile' : 'thatch';
  B.push(-w * 0.12, 0, -D + 4.2); bale(B, Math.min(9, w * 0.5), 5, { mat, wall: true, base: 0.7 }); B.pop();
  B.push(W - 3.6, 0, 1.5, -Math.PI / 2); bale(B, 5, 3.8, { mat, bed: true }); B.pop(); B.push(-W + 3.5, 0, 2, Math.PI / 2); bale(B, 5.6, 3.8, { mat, wall: true, base: 0.4 }); B.pop();
  const sx = W - 3.4, sz = -D + 3.4; wall(B, sx - 2.9, -D, sx - 2.9, sz + 2.8, 1.3); wall(B, sx - 2.9, sz + 2.8, sx - 1, sz + 2.8, 1.3); wall(B, sx + 1, sz + 2.8, W, sz + 2.8, 1.3); pelinggih(B, sx - 1.5, sz - 1.6, 0.95); pelinggih(B, sx + 0.2, sz - 1.7, 1.15); pelinggih(B, sx + 1.9, sz - 1.5, 0.95); pelinggih(B, sx + 2, sz + 0.6, 0.8); tedung(B, sx - 0.7, sz - 0.7, 2.5, '#fbf7ea'); tedung(B, sx + 1.1, sz - 0.7, 2.5, '#f2c62f');
  B.box('paving', 0, -0.06, 0.5, w * 0.3, 0.1, d * 0.4);
}

const PAINT = ['#f1e4c9', '#e9c9a0', '#dfe6dc', '#f6efe2', '#d9b38c', '#c9d8d6', '#efd9c6', '#e7e2d3'];
export function ruko(B, w, d, fl, si, { trim = true } = {}) {
  const p = R.pick(PAINT), fh = 3.5, H = fl * fh, z = d / 2; B.box('plaster', 0, -1, 0, w, H + 1, d, p); B.collide(0, 0, w, d, -1, H + 3); B.box('paving', 0, -0.5, z + 1.1, w, 0.65, 2.2); B.collide(0, z + 1.1, w, 2.2, -0.5, 0.15);
  if (trim) for (const s of [-1, 1]) { B.box('brick', s * (w / 2 - 0.25), 0, z + 0.06, 0.62, H, 0.3); B.box('paras', s * (w / 2 - 0.25), 0, z + 0.08, 0.74, 0.7, 0.42, PAR); B.box('paras', s * (w / 2 - 0.25), H - 0.5, z + 0.08, 0.74, 0.4, 0.42, PAR); }
  // lantai dasar: kaca toko atau pintu gulung
  const open = R() < 0.66; if (open) { B.box('glass', 0, 0.15, z + 0.03, w - 1.5, 2.5, 0.06, R.pick(['#ffe2b0', '#ffefd0', '#e8f2ff'])); for (let i = 0; i <= 3; i++) B.box('flat', -(w - 1.5) / 2 + (w - 1.5) * i / 3, 0.15, z + 0.06, 0.08, 2.5, 0.1, '#3c332b'); } else { B.box('metal', 0, 0.1, z + 0.03, w - 1.5, 2.6, 0.06, R.pick(['#b9c2c4', '#8fa6b5', '#c4b79c'])); }
  sign(B, si, 0, 2.86, z + 0.32, Math.min(w - 1.2, 5.4), Math.min(1.5, (w - 1.2) * 0.4));
  if (R() < 0.7) { const c = R.pick(['#c8402f', '#2f7a68', '#d98a2b', '#3a6b9e', '#8c5a34']); B.quad('cloth', [-w / 2 + 0.6, 2.35, z + 1.9], [w / 2 - 0.6, 2.35, z + 1.9], [w / 2 - 0.6, 2.8, z + 0.1], [-w / 2 + 0.6, 2.8, z + 0.1], c); B.quad('cloth', [-w / 2 + 0.6, 2.1, z + 1.9], [w / 2 - 0.6, 2.1, z + 1.9], [w / 2 - 0.6, 2.35, z + 1.9], [-w / 2 + 0.6, 2.35, z + 1.9], '#f5efdf'); B.collide(0, z + 1, w - 1.2, 1.8, 2.1, 2.8, 0, 'awn'); }
  for (let f = 1; f < fl; f++) { const y = f * fh + 0.5, n = Math.max(2, Math.round(w / 2.3)); B.box('paras', 0, f * fh + 0.02, z + 0.06, w, 0.18, 0.3, PAR); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.6 + (w - 1.2) * (i + 0.5) / n; B.box('wood', x, y + 0.4, z, 1.24, 1.7, 0.14, '#7a4a2a'); B.box('glass', x, y + 0.48, z + 0.05, 1.06, 1.54, 0.08, R.pick(WARM)); if (R() < 0.35) { B.box('flat', x, y - 0.32, z + 0.28, 0.85, 0.55, 0.36, '#e6e4dc'); B.cyl('flat', x, y - 0.26, z + 0.46, 0.2, 0.2, 0.03, 8, '#777'); } } if (R() < 0.4) { B.box('paras', 0, y - 0.45, z + 0.6, w - 1.3, 0.14, 1.2, PAR); for (let i = 0; i <= 8; i++) B.box('flat', -(w - 1.4) / 2 + (w - 1.4) * i / 8, y - 0.3, z + 1.15, 0.06, 0.85, 0.06, '#4b3a2c'); B.box('wood', 0, y + 0.55, z + 1.15, w - 1.3, 0.08, 0.1, '#6b4328'); } }
  B.box('paras', 0, H - 0.08, 0, w + 0.3, 0.26, d + 0.3, PAR);
  if (R() < 0.75) { const rh = Math.min(w, d) * 0.3; B.roof('tile', 0, H + 0.16, 0, w + 1, d + 1, rh, { ridge: Math.max(0.3, w - d), rd: Math.max(0.05, d - w), thick: 0.12 }); B.corners(0, H + 0.28, 0, w + 1, d + 1, 0.75, 'paras', '#c7a68d'); B.cyl('paras', 0, H + rh + 0.2, 0, 0.2, 0.02, 0.8, 6, '#c7a68d'); } else { for (const [a, b, c, e] of [[0, z, w, 0.2], [0, -z, w, 0.2], [w / 2, 0, 0.2, d], [-w / 2, 0, 0.2, d]]) B.box('plaster', a, H, b, c, 0.9, e, p); B.cyl('flat', w * 0.2, H, -d * 0.2, 0.55, 0.55, 1.3, 10, '#e78b2f'); B.box('metal', w * 0.2, H - 0.01, -d * 0.2, 1.3, 0.06, 1.3); }
  canang(B, w * 0.22, 0.15, z + 1.2);
}
export function warung(B, si, w = 5, d = 4) {
  B.box('paving', 0, -0.6, 0.6, w + 0.6, 0.72, d + 2); B.collide(0, 0.6, w + 0.6, d + 2, -0.6, 0.12); B.box('bamboo', 0, 0.12, -d / 2, w, 2.4, 0.12); for (const s of [-1, 1]) B.box('bamboo', s * w / 2, 0.12, -0.3, 0.12, 2.4, d - 0.6); B.collide(0, -d / 2, w, 0.3, 0, 2.6); B.collide(-w / 2, -0.3, 0.3, d - 0.6, 0, 2.6); B.collide(w / 2, -0.3, 0.3, d - 0.6, 0, 2.6);
  B.box('wood', 0, 0.12, d * 0.2, w * 0.86, 0.95, 0.6, '#a8743f'); B.collide(0, d * 0.2, w * 0.86, 0.6, 0, 1.1); B.box('glass', 0, 1.07, d * 0.2, w * 0.7, 0.5, 0.45, '#ffdca8'); for (let i = 0; i < 7; i++) B.cyl('flat', -w * 0.3 + i * w * 0.1, 1.58, d * 0.2, 0.09, 0.11, 0.09, 7, R.pick(['#c8452c', '#e4b33a', '#6d9b3c', '#8c4a26', '#f0e8d0']));
  B.box('wood', 0, 0.12, d * 0.2 + 0.85, w * 0.8, 0.44, 0.3, '#8a5a34'); for (const s of [-1, 1]) { B.cyl('bamboo', s * w * 0.48, 0.12, d / 2 + 0.7, 0.06, 0.06, 2.5, 6); }
  B.push(0, 2.55, 0.3, 0, 1, 0.14); B.box(R() < 0.5 ? 'metal' : 'thatch', 0, 0, 0, w + 1, 0.1, d + 2, '#e6dccb'); B.pop(); sign(B, si, 0, 2.3, d / 2 + 1.32, Math.min(3.2, w * 0.7), 1); B.box('lamp', 0, 2.3, 0.4, 0.8, 0.05, 0.08, '#fff2d0');
  for (let i = 0; i < 5; i++) B.cyl('flat', -w * 0.35 + i * 0.24, 1.2, -d / 2 + 0.2, 0.05, 0.03, 0.26, 6, R.pick(['#2c8f4a', '#c8302c', '#e0a030', '#3b6fb0'])); B.box('wood', 0, 1.14, -d / 2 + 0.2, w * 0.86, 0.05, 0.3);
}
export function villa(B, w, d) {
  B.box('paving', 0, -0.8, 0, w, 0.95, d); B.collide(0, 0, w, d, -0.8, 0.15); B.push(0, 0.1, -d * 0.24); bale(B, w * 0.56, d * 0.34, { mat: 'thatch', wall: true, base: 0.35, h: 3, posts: 4 }); B.pop();
  const px = w * 0.02, pz = d * 0.2, pw = w * 0.42, pd = d * 0.24; B.box('paras', px, 0.15, pz, pw + 0.9, 0.09, pd + 0.9, '#cfc9ba'); B.box('pool', px, 0.2, pz, pw, 0.07, pd, '#fff');
  for (let i = 0; i < 3; i++) lounger(B, px - pw * 0.34 + i * pw * 0.34, pz + pd / 2 + 1.4, 0, 0.15); for (const s of [-1, 1]) umbrella(B, px + s * pw * 0.18, pz + pd / 2 + 1.5, '#f4eede', 0.15);
}
export function lounger(B, x, z, yaw, y = 0, c = '#f7f2e6') { B.push(x, y, z, yaw); B.box('wood', 0, 0.22, 0, 0.66, 0.07, 1.25, '#a8743f'); B.box('cloth', 0, 0.29, 0, 0.6, 0.08, 1.22, c); B.push(0, 0.3, -0.6, 0, 1, 0.75); B.box('wood', 0, 0, -0.36, 0.66, 0.05, 0.74, '#a8743f'); B.box('cloth', 0, 0.05, -0.36, 0.6, 0.08, 0.72, c); B.pop(); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('wood', a * 0.28, 0, b * 0.52, 0.06, 0.22, 0.06, '#8a5a34'); B.pop(); }
export function umbrella(B, x, z, c, y = 0, fr = false) { B.push(x, y, z); B.cyl('wood', 0, 0, 0, 0.035, 0.03, 2.5, 6, '#caa36a'); B.cyl(fr ? 'thatch' : 'cloth', 0, 2.05, 0, 1.45, 0.05, 0.6, 10, c, false); if (!fr) B.cyl('cloth', 0, 1.9, 0, 1.43, 1.45, 0.15, 10, c, false); B.pop(); }
export function beachClub(B, w, d, si) {
  B.box('wood', 0, -1.6, 0, w, 2.1, d, '#b98a57'); B.collide(0, 0, w, d, -1.6, 0.5); steps(B, 0, d / 2, w * 0.5, 3, 0.17, 0.36, 'wood', 0); B.push(0, 0, 0, Math.PI); steps(B, 0, d / 2, 3, 3, 0.17, 0.36, 'wood', 0); B.pop();
  // atap bambu melengkung
  const n = 14, L = w * 0.62; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, f = (t) => [-L / 2 + L * t, 3.1 + Math.sin(t * Math.PI) * 4.2]; const [x0, y0] = f(a), [x1, y1] = f(b); B.quad('thatch', [x0, y0, 0.5], [x1, y1, 0.5], [x1, y1, -d * 0.48], [x0, y0, -d * 0.48], '#fff'); B.quad('bamboo', [x1, y1 - 0.24, 0.5], [x0, y0 - 0.24, 0.5], [x0, y0 - 0.24, -d * 0.48], [x1, y1 - 0.24, -d * 0.48], '#fff'); B.quad('thatch', [x0, y0 - 0.24, 0.5], [x1, y1 - 0.24, 0.5], [x1, y1, 0.5], [x0, y0, 0.5], '#e6d6ae'); }
  for (let i = 0; i <= 6; i++) { const t = i / 6, x = -L / 2 + L * t, y = 2.9 + Math.sin(t * Math.PI) * 4.2; for (const z of [0.3, -d * 0.45]) { B.tube('bamboo', [[x * 0.86, 0.5, z], [x * 0.93, y * 0.55, z], [x, y, z]], 0.11, 0.08, 6); B.collide(x * 0.88, z, 0.35, 0.35, 0.5, 3); } }
  B.box('wood', 0, 0.5, -d * 0.34, L * 0.62, 1.1, 0.8, '#7a4a2a'); B.collide(0, -d * 0.34, L * 0.62, 0.8, 0.5, 1.6); B.box('paras', 0, 1.6, -d * 0.34, L * 0.66, 0.08, 1, '#eee7d8'); for (let k = 0; k < 3; k++) B.box('wood', 0, 1.75 + k * 0.5, -d * 0.43, L * 0.5, 0.05, 0.3, '#8a5a34'); for (let i = 0; i < 22; i++) B.cyl('flat', -L * 0.28 + i * L * 0.026, 1.68, -d * 0.34 + (i % 3) * 0.14, 0.045, 0.03, 0.3, 6, R.pick(['#2c8f4a', '#8c302c', '#e0a030', '#3b6fb0', '#e8f0f0']));
  B.box('pool', 0, 0.5, d * 0.3, w * 0.7, 0.08, d * 0.22, '#fff'); for (let i = 0; i < 9; i++) { const x = -w * 0.44 + i * w * 0.11; lounger(B, x, d * 0.12, Math.PI, 0.5, i % 2 ? '#f08a5d' : '#f7f2e6'); if (i % 2 === 0) umbrella(B, x + w * 0.05, d * 0.12, '#fff4dc', 0.5); }
  sign(B, si, 0, 4.3, -d * 0.48 - 0.35, 5, 2.4, Math.PI); for (let i = 0; i < 12; i++) B.box('lamp', -w * 0.46 + i * w * 0.083, 3.3 - Math.sin((i % 4) / 3 * Math.PI) * 0.35, d * 0.44, 0.1, 0.12, 0.1, '#ffd9a0'); for (const s of [-1, 0, 1]) B.cyl('bamboo', s * w * 0.47, 0.5, d * 0.44, 0.05, 0.04, 3, 5);
}
export function streetLamp(B, x, y, z, yaw) { B.push(x, y, z, yaw); B.cyl('flat', 0, 0, 0, 0.09, 0.055, 6.4, 6, '#3d4a45'); B.tube('flat', [[0, 6.2, 0], [0, 6.75, 0.5], [0, 6.85, 1.7]], 0.045, 0.035, 5, '#3d4a45'); B.box('flat', 0, 6.8, 1.85, 0.3, 0.09, 0.62, '#3d4a45'); B.box('lamp', 0, 6.76, 1.85, 0.24, 0.05, 0.54, '#ffd49a'); B.cyl('gold', 0, 6.4, 0, 0.08, 0.005, 0.4, 5, '#ffd772'); B.collide(0, 0, 0.24, 0.24, 0, 6); B.pop(); }
export function gazebo(B) { bale(B, 3, 3, { posts: 2, base: 0.5, bed: true, h: 2.2 }); }
export { PAR, GOLD, TAU };
