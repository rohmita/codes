// Ingatan permainan di localStorage. Semua akses dibungkus try/catch: gim tetap jalan tanpa penyimpanan.
import { ai } from './brain.js';
const KUNCI = 'stemcity-save-v1';
const awal = () => ({
  v: 1, tokoh: null, kerudung: false, selesai: [], misi: 0, langkah: 0, ulang: null, xp: 0, energi: 100, kristal: [], kartu: {}, stats: { lv: {} }, beruntun: {}, pos: null, jam: 8.5, cuaca: 'cerah',
  cat: {}, warna: { zetta: null, baju: null, kendaraan: null, langit: null, pohon: null }, pohon: [], topikAkhir: null, kunjungan: 0, terakhir: 0, detik: 0, perintah: 0, sekali: {}, bintang: {},
  set: { suara: true, musik: true, ucap: true, ai: true, mutu: 'otomatis' },
});
export const S = awal();
export function muat() {
  try { const d = JSON.parse(localStorage.getItem(KUNCI)); if (d?.v === 1) { const a = awal(); Object.assign(S, a, d, { set: { ...a.set, ...d.set }, warna: { ...a.warna, ...d.warna }, stats: { lv: {}, ...d.stats } }); } } catch { /* simpanan rusak atau diblokir: mulai baru */ }
  ai.aktif = S.set.ai; return !!S.tokoh;
}
let tm; const tulis = () => { S.terakhir = Date.now(); try { localStorage.setItem(KUNCI, JSON.stringify(S)); return true; } catch { return false; } };
export const simpan = (segera = false) => { clearTimeout(tm); if (segera) return tulis(); tm = setTimeout(tulis, 500); };
export function hapus() { clearTimeout(tm); const set = S.set; Object.assign(S, awal(), { set }); try { localStorage.removeItem(KUNCI); } catch { /* diblokir */ } }

export const GELAR = ['Penjelajah Baru', 'Pengamat Jeli', 'Detektif Data', 'Perakit Muda', 'Insinyur Cilik', 'Penemu Kota', 'Ilmuwan Muda', 'Arsitek Masa Depan', 'Sahabat Bintang', 'Penjaga STEM City'];
export const level = (xp = S.xp) => Math.floor(Math.sqrt(xp / 45)) + 1;
export const gelar = () => GELAR[Math.min(GELAR.length - 1, level() - 1)];
/** Catat jawaban; tingkat naik setelah 2 benar beruntun, turun setelah salah. */
export function catat(mapel, topik, benar) {
  const st = S.stats[topik] ||= { b: 0, s: 0 }; benar ? st.b++ : st.s++;
  const m = S.stats['#' + mapel] ||= { b: 0, s: 0 }; benar ? m.b++ : m.s++;
  let lv = S.stats.lv[mapel] || 1; if (benar) { S.beruntun[mapel] = (S.beruntun[mapel] || 0) + 1; if (S.beruntun[mapel] >= 2) { lv = Math.min(5, lv + 1); S.beruntun[mapel] = 0; } } else { S.beruntun[mapel] = 0; lv = Math.max(1, lv - 1); }
  S.stats.lv[mapel] = lv; simpan();
}
