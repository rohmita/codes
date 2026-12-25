import { bus } from './util.js';
const KEY = 'stemcity4.v1';
const blank = () => ({
  v: 1, tokoh: null, mulai: false, tamat: false, poin: 0,
  misi: {}, aktif: 1, pulih: [], spesies: {}, benih: [], stok: 3, pohon: [], cetakan: [],
  warna: {}, kartu: {}, tanyaGuru: [], jelas: [], kasus: {}, mitos: {}, npc: {}, kemampuan: {},
  mahir: { level: 1, runtun: 0, benar: 0, salah: 0, bidang: {}, ulang: [], sudah: [] },
  rekor: null, pos: null, jam: 7, menit: 0, kunjungan: 0, terakhir: 0, mesin: [],
  opsi: { ai: false, buka: false, suara: 0.7, musik: 0.4, bicara: false, mutu: 'auto', teks: 1, tenang: false },
});
export let S = blank();
export let bisaSimpan = true;
let kotor = false;

function gabung(dasar, isi) {
  for (const k in isi) {
    if (!(k in dasar)) { dasar[k] = isi[k]; continue; }
    const a = dasar[k], b = isi[k];
    if (a && typeof a === 'object' && !Array.isArray(a) && b && typeof b === 'object' && !Array.isArray(b)) gabung(a, b);
    else if (a === null || a === undefined || (typeof a === typeof b && Array.isArray(a) === Array.isArray(b))) dasar[k] = b;
  }
  return dasar;
}
export function muat() {
  try { const t = localStorage.getItem(KEY); if (t) S = gabung(blank(), JSON.parse(t)); }
  catch { bisaSimpan = false; }
  try { localStorage.setItem(KEY + '.uji', '1'); localStorage.removeItem(KEY + '.uji'); } catch { bisaSimpan = false; }
  return S;
}
export function tulis() {
  kotor = false;
  try { S.terakhir = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); bisaSimpan = true; }
  catch { bisaSimpan = false; }
}
export const simpan = () => { kotor = true; };
setInterval(() => { if (kotor) tulis(); }, 1500);
addEventListener('pagehide', () => { if (S.mulai) tulis(); });
export function hapusSemua() { const o = S.opsi; S = blank(); S.opsi = o; tulis(); }
export const ekspor = () => JSON.stringify(S);
export function impor(t) {
  const d = JSON.parse(t);
  if (!d || d.v !== 1 || typeof d.misi !== 'object') throw new Error('Berkas ini bukan cadangan STEM City 4.');
  S = gabung(blank(), d); tulis();
}

export const GELAR = [[0, 'Tamu Rimba'], [60, 'Pembaca Jejak'], [160, 'Peneliti Muda'], [320, 'Sahabat Satwa'], [520, 'Penjaga Sungai'], [780, 'Ahli Kanopi'], [1100, 'Pelindung Gunung'], [1500, 'Nadi Rimba']];
export const gelar = () => GELAR.filter(g => S.poin >= g[0]).pop()[1];
export function poin(n, kenapa) {
  const g = gelar(); S.poin += n; simpan(); bus.emit('poin', n, kenapa);
  if (gelar() !== g) bus.emit('gelar', gelar());
}
