// Kunci AI untuk versi berkode. Yang disimpan hanya sidik kode, bukan kodenya.
// Ganti kode: npm run kode -- KODEBARU
import { SIDIK } from './sidik.js';
let buka = false, K, H0;
export const terbuka = () => buka;
export const kunci = () => { buka = false; };
export const cobaKode = t => (buka = sidik(t) === SIDIK);

// SHA-256 untuk pesan pendek (paling banyak 55 bita), sengaja tanpa crypto.subtle supaya jalan juga di http biasa.
function sha(b) {
  const w = new Int32Array(64), h = H0.slice(), n = b.length;
  for (let i = 0; i < n; i++) w[i >> 2] |= b[i] << 24 - i % 4 * 8;
  w[n >> 2] |= 128 << 24 - n % 4 * 8; w[15] = n * 8;
  const r = (x, k) => x >>> k | x << 32 - k;
  for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = w[i - 16] + (r(a, 7) ^ r(a, 18) ^ a >>> 3) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ c >>> 10); }
  let [A, B, C, D, E, F, G, I] = h;
  for (let i = 0; i < 64; i++) { const t = I + (r(E, 6) ^ r(E, 11) ^ r(E, 25)) + (E & F ^ ~E & G) + K[i] + w[i] | 0, u = (r(A, 2) ^ r(A, 13) ^ r(A, 22)) + (A & B ^ A & C ^ B & C) | 0; I = G; G = F; F = E; E = D + t | 0; D = C; C = B; B = A; A = t + u | 0; }
  const o = new Uint8Array(32); [A, B, C, D, E, F, G, I].forEach((v, i) => { v = v + h[i] | 0; for (let k = 0; k < 4; k++) o[i * 4 + k] = v >>> 24 - k * 8; }); return o;
}
function siapkan() {
  K = []; H0 = [];
  for (let n = 2, i = 0; i < 64; n++) {
    let prima = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { prima = false; break; }
    if (prima) { if (i < 8) H0[i] = Math.sqrt(n) % 1 * 4294967296 | 0; K[i++] = Math.cbrt(n) % 1 * 4294967296 | 0; }
  }
}
export function sidik(t, putaran = 20000) {
  if (!K) siapkan();
  let b = sha([...('stem-city-2:' + String(t).replace(/\s/g, '').toUpperCase())].map(c => c.charCodeAt(0) & 255).slice(0, 55));
  for (let i = 0; i < putaran; i++) b = sha(b);
  return [...b].map(v => v.toString(16).padStart(2, '0')).join('');
}
