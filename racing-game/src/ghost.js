// Mobil hantu: rekaman posisi 10x per detik, dipadatkan menjadi kode yang bisa dikirim ke teman.
export const RATE = 10;

export class Recorder {
  constructor() { this.data = []; }
  sample(time, car) {
    while (this.data.length / 3 <= time * RATE) {
      this.data.push(Math.round(car.s * 10), Math.round(car.d * 10), Math.round((car.psi + car.slide) * 100));
    }
  }
}

export function ghostAt(data, time) {
  const n = data.length / 3;
  const f = Math.min(n - 1, Math.max(0, time * RATE));
  const i = Math.floor(f), j = Math.min(n - 1, i + 1), t = f - i;
  const v = (k) => data[i * 3 + k] + (data[j * 3 + k] - data[i * 3 + k]) * t;
  return { s: v(0) / 10, d: v(1) / 10, psi: v(2) / 100, done: time * RATE > n - 1 };
}

// waktu saat hantu melewati jarak s (untuk selisih waktu di HUD)
export function ghostTimeAt(data, s) {
  const target = s * 10;
  let lo = 0, hi = data.length / 3 - 1;
  if (data[hi * 3] < target) return null;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (data[m * 3] < target) lo = m + 1; else hi = m;
  }
  return lo / RATE;
}

const b64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeGhost(meta, data) {
  // selisih orde dua membuat angka kecil sehingga kompresinya bagus
  const out = new Int16Array(data.length);
  const prev = [0, 0, 0], vel = [0, 0, 0];
  for (let i = 0; i < data.length; i++) {
    const k = i % 3, d = data[i] - prev[k];
    out[i] = k === 0 ? d - vel[k] : d;
    vel[k] = d;
    prev[k] = data[i];
  }
  const head = new TextEncoder().encode(JSON.stringify(meta) + '\n');
  const body = new Uint8Array(out.buffer);
  const all = new Uint8Array(head.length + body.length);
  all.set(head);
  all.set(body, head.length);
  if (typeof CompressionStream === 'function') return 'NK1.' + b64(await pipe(all, new CompressionStream('deflate-raw')));
  return 'NK0.' + b64(all);
}

export async function decodeGhost(code) {
  const m = /NK([01])\.([A-Za-z0-9_-]+)/.exec(code.replace(/\s+/g, ''));
  if (!m) throw new Error('Kode tidak dikenali. Kode tantangan diawali "NK1.".');
  let bytes = unb64(m[2]);
  if (m[1] === '1') {
    if (typeof DecompressionStream !== 'function') throw new Error('Peramban ini belum bisa membuka kode. Coba peramban yang lebih baru.');
    bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  }
  const nl = bytes.indexOf(10);
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, nl)));
  const d = new Int16Array(bytes.slice(nl + 1).buffer);
  if (!d.length || d.length % 3 || d.length > 60000 || !Number.isFinite(meta.time) || !Number.isFinite(meta.seed)) throw new Error('Kode rusak atau terpotong. Salin ulang seluruhnya.');
  const data = new Array(d.length);
  const prev = [0, 0, 0], vel = [0, 0, 0];
  for (let i = 0; i < d.length; i++) {
    const k = i % 3, step = k === 0 ? d[i] + vel[k] : d[i];
    prev[k] += step;
    vel[k] = step;
    data[i] = prev[k];
  }
  return { meta, data };
}
