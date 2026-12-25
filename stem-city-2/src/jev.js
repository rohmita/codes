// Klien JEV: satu-satunya bagian yang memakai internet.
import { S } from './save.js';
import { terbuka } from './kunci.js';
const URL_JEV = 'https://taraka.id/api/jev.php';
const simpanan = new Map();
let jedaSampai = 0;
export const status = { terakhir: 'siap', ms: 0, panggilan: 0 };

// Data pribadi disaring sebelum dikirim.
export function saring(t) {
  return String(t).slice(0, 400)
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[tautan]')
    .replace(/(?:\+?\d[\s.-]?){8,}/g, '[nomor]');
}
export const siap = () => S.set.ai && (!KODE_AI || terbuka()) && navigator.onLine !== false && Date.now() > jedaSampai;

export async function jev(state, questions, batas = 8000) {
  if (!siap()) return null;
  const body = JSON.stringify({ state: state.slice(0, 7800), questions });
  if (simpanan.has(body)) return simpanan.get(body);
  const mulai = performance.now();
  for (let coba = 0; coba < 2; coba++) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), batas);
    try {
      const r = await fetch(URL_JEV, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: ac.signal });
      if (r.status === 429) { jedaSampai = Date.now() + 60000; status.terakhir = 'penuh'; return null; }
      if (r.status === 502 && !coba) { await new Promise(f => setTimeout(f, 1200)); continue; }
      const d = await r.json();
      status.panggilan++; status.ms = Math.round(performance.now() - mulai);
      if (!d.ok) { status.terakhir = 'galat'; return null; }
      status.terakhir = 'siap'; simpanan.set(body, d.results);
      return d.results;
    } catch { status.terakhir = 'putus'; jedaSampai = Date.now() + 10000; return null; }
    finally { clearTimeout(t); }
  }
  return null;
}
export const pilih = (instructions, criteria) => ({ type: 'choice', instructions, criteria });
export const yaTidak = (instructions, ya, tidak) => ({ type: 'noul', instructions, criteria: { true: ya, false: tidak } });
export const teratas = (r, n = 2) => Object.entries(r?.probabilities || {}).sort((a, b) => b[1] - a[1]).slice(0, n);

export const normal = t => ' ' + String(t).toLowerCase().replace(/[^a-z0-9%.,+\-*/x=() ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const BAHAYA = /(bunuh diri|mau mati|ingin mati|pengen mati|menyakiti diri|dipukul(i)? (ayah|ibu|bapak|mama|papa|kakak|paman|guru|orang)|dilecehkan|disentuh.*(tidak|gak|nggak) (suka|nyaman)|diculik|ada kebakaran|dipaksa buka baju)/;
export const adaBahaya = t => BAHAYA.test(normal(t));
const KASAR = /\b(anjing|anjir|bangsat|babi|goblok|tolol|bego|kontol|memek|ngentot|jancuk|asu|tai|bajingan|kampret|fuck|shit|bitch|idiot|setan|pepek|titit|porno|seks?)\b/;
export const kasar = t => KASAR.test(normal(t));

// Menilai penjelasan anak: gagasan mana yang sudah ada?
export async function nilai(konteks, gagasan, teks, salah) {
  const q = {};
  gagasan.forEach((g, i) => { q['g' + i] = yaTidak(g.tanya, g.ya, 'Tidak disebut atau keliru'); });
  if (salah) q.salah = yaTidak(salah, 'Ya, masih setuju dengan yang keliru', 'Tidak');
  const r = await jev(`${konteks} Seorang anak menjelaskan: "${saring(teks)}"`, q);
  const t = normal(teks);
  if (r) return { ai: true, ada: gagasan.map((g, i) => r['g' + i]?.value === true && r['g' + i].confidence >= 55), salah: r.salah?.value === true && r.salah.confidence >= 70 };
  return { ai: false, ada: gagasan.map(g => g.kata.every(kel => kel.some(k => t.includes(k)))), salah: false };
}
