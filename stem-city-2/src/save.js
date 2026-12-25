// Semua kemajuan disimpan di localStorage perangkat ini saja.
// KODE_AI diisi oleh build.mjs: true untuk versi yang AI-nya butuh kode.
const LAMA = 'stemcity2-v1', KEY = KODE_AI ? 'stemcity2-kode-v1' : LAMA;
const awal = () => ({
  v: 1, tokoh: null, pos: null, jam: 8.6, main: 0,
  misi: {},            // id -> {langkah, selesai, bintang}
  aktif: 'm1', poin: 0,
  kartu: {},           // id topik -> kali dibuka
  bidang: {},          // Fisika.. -> {lv, benar, salah, runtun}
  ulang: [],           // soal salah yang akan muncul lagi
  ajar: {},            // id warga -> 1 | 2 | 3 (lengkap)
  kasus: {},           // id kasus -> [kemampuan yang berhasil]
  npc: {},             // id -> {hati, temu, topik}
  tanya: [],           // pertanyaan yang belum bisa dijawab Zetta
  pakai: {},           // kemampuan yang pernah dipakai
  cetak: [], warna: {}, kristal: [], balap: null,
  jelas: [],           // penjelasan anak yang dinilai lengkap
  set: { ai: !KODE_AI, suara: true, bicara: true, mutu: 'auto', gerak: false, teks: 1 },
});
let mem = null, bisa = true;
export const S = awal();
export function muat() {
  try {
    mem = localStorage.getItem(KEY); if (KODE_AI && !mem) mem = localStorage.getItem(LAMA); // kemajuan versi lama ikut terbawa, berkasnya tidak diubah
    if (mem) { const d = JSON.parse(mem), a = awal(); Object.assign(S, a, d, { set: { ...a.set, ...(d.set || {}) } }); }
  } catch { bisa = false; }
  if (KODE_AI) S.set.ai = false; // setiap kali dibuka, mulai tanpa AI
  return S;
}
export function simpan() { try { localStorage.setItem(KEY, JSON.stringify(S)); bisa = true; } catch { bisa = false; } return bisa; }
export function hapus() { try { localStorage.removeItem(KEY); } catch { /* mode privat */ } const set = S.set; Object.keys(S).forEach(k => delete S[k]); Object.assign(S, awal(), { set }); }
export const ekspor = () => JSON.stringify(S);
export function impor(teks) {
  const d = JSON.parse(teks);
  if (!d || d.v !== 1 || typeof d.misi !== 'object') throw new Error('Berkas ini bukan cadangan STEM City 2.');
  Object.assign(S, awal(), d); return simpan();
}
export const bisaSimpan = () => bisa;
