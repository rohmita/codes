// Sambungan ke gerbang JEV. Hanya dipakai kalau pemain memilih mode AI. Kegagalan apa pun mengembalikan null.
import { S } from './store.js';
import { bus } from './util.js';
const URL_JEV = 'https://taraka.id/api/jev.php';
const cap = t => { let h = 5381; for (const c of t) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return h; };
/** Kode pass hanya pembatas ringan di peramban, bukan pengaman. */
export const kodeBenar = t => { const k = String(t).trim().toUpperCase(); return cap('sc4:' + k) === 118581218 && cap(k + ':rimba') === 360565747; };
export const _cap = cap;

const cache = new Map(); let waktu = [], gagal = 0, jeda = 0;
export const status = { terakhir: null, galat: null };
export const aktif = () => S.opsi.ai && S.opsi.buka && Date.now() > jeda && navigator.onLine !== false;
export const samar = t => String(t).slice(0, 400).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/(https?:\/\/|www\.)\S+/gi, '[tautan]').replace(/\+?\d[\d\s-]{7,}\d/g, '[nomor]');
export const pilih = (instructions, criteria) => ({ type: 'choice', instructions, criteria });
export const ya = (instructions, t, f) => ({ type: 'noul', instructions, criteria: { true: t, false: f } });

export async function tanya(state, questions, paksa = false) {
  if (!paksa && !aktif()) return null;
  const now = Date.now(); waktu = waktu.filter(t => now - t < 60000);
  if (waktu.length >= 40) { status.galat = 'Terlalu banyak pertanyaan dalam satu menit.'; return null; }
  const body = JSON.stringify({ state, questions }); if (cache.has(body)) return cache.get(body);
  waktu.push(now); bus.emit('jev', 'mulai');
  const c = new AbortController(), to = setTimeout(() => c.abort(), 11000);
  try {
    const r = await fetch(URL_JEV, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, signal: c.signal }), d = await r.json();
    if (!d || !d.ok || !d.results) throw new Error((d && d.error) || 'HTTP ' + r.status);
    gagal = 0; status.galat = null; status.terakhir = Date.now(); if (cache.size > 80) cache.clear(); cache.set(body, d.results); return d.results;
  } catch (e) {
    gagal++; status.galat = e.name === 'AbortError' ? 'JEV terlalu lama menjawab.' : 'JEV tidak bisa dihubungi.';
    if (gagal >= 3) { jeda = Date.now() + 60000; gagal = 0; } bus.emit('jev', 'gagal'); return null;
  } finally { clearTimeout(to); bus.emit('jev', 'selesai'); }
}
export const tesJev = async () => { jeda = 0; const r = await tanya('Anak berkata: "turunkan hujan"', { x: pilih('Apa yang diminta?', { hujan: 'Menurunkan hujan', lain: 'Selain itu' }) }, true); return !!r && !!r.x; };
