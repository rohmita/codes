// Data semua balok dan benda. Satu balok = 1 m³.
export const B = {
  UDARA: 0, TANAH: 1, PASIR: 2, BATU: 3, KAYU: 4, DAUN: 5, AIR: 6, LIAT: 7, BATA: 8,
  KACA: 9, ARANG: 10, BIJIH: 11, LOGAM: 12, KABEL: 13, LAMPU: 14, BIBIT: 15,
  // peralatan (bukan bahan)
  MEJA: 16, KINCIR: 17, PANEL: 18, POMPA: 19, S_CAHAYA: 20, S_KAPAL: 21,
  DAN: 22, ATAU: 23, TIDAK: 24, PADI: 25, DASAR: 26,
};

// rho: kg/m³, keras: skala kekerasan permainan, gantung: batas gantung (balok)
const def = (id, kunci, nama, o) => ({
  id, kunci, nama, rho: 1000, keras: 1, gantung: 1, panas: 1, listrik: false,
  leleh: '—', tekan: '—', pikul: 3000, padat: true, tembus: false, alat: false, warna: '#999999', ...o,
});

export const BLOK = [
  def(B.UDARA, 'udara', 'Udara', { rho: 1.2, padat: false, tembus: true, keras: 0 }),
  def(B.TANAH, 'tanah', 'Tanah', { rho: 1300, keras: 1.5, gantung: 1, panas: 0.5, leleh: '±1.600 °C', tekan: 'sangat lemah', warna: '#8a5a3b' }),
  def(B.PASIR, 'pasir', 'Pasir', { rho: 1600, keras: 1, gantung: 0, panas: 0.25, leleh: '±1.700 °C', tekan: 'butiran lepas', warna: '#e8cf8e' }),
  def(B.BATU, 'batu', 'Batu', { rho: 2600, keras: 6, gantung: 2, panas: 2.5, leleh: '±1.200 °C', tekan: 'kuat ditekan, lemah dilentur', warna: '#8d949c', pikul: 20000 }),
  def(B.KAYU, 'kayu', 'Kayu', { rho: 600, keras: 2.5, gantung: 5, panas: 0.15, leleh: 'tidak meleleh, terbakar ±300 °C', tekan: 'kuat dan lentur', warna: '#a8743f', pikul: 2000 }),
  def(B.DAUN, 'daun', 'Daun', { rho: 150, keras: 1, gantung: 2, panas: 0.05, leleh: 'tidak meleleh, terbakar ±230 °C', tekan: 'sangat lemah', warna: '#3f9e4d', pikul: 100, tembus: true }),
  def(B.AIR, 'air', 'Air', { rho: 1000, keras: 0, panas: 0.6, leleh: 'membeku 0 °C, mendidih 100 °C', padat: false, tembus: true, warna: '#2a9fc4' }),
  def(B.LIAT, 'liat', 'Tanah liat', { rho: 1750, keras: 2, gantung: 1, panas: 1.1, leleh: '±1.600 °C', tekan: 'lunak', warna: '#b9785a' }),
  def(B.BATA, 'bata', 'Bata', { rho: 1800, keras: 5, gantung: 1, panas: 0.7, leleh: '±1.600 °C', tekan: 'kuat ditekan', warna: '#c4543c', pikul: 10000 }),
  def(B.KACA, 'kaca', 'Kaca', { rho: 2500, keras: 5.5, gantung: 1, panas: 0.9, leleh: 'melunak ±1.000 °C', tekan: 'kuat tetapi getas', warna: '#bfe8ea', tembus: true, pikul: 1000 }),
  def(B.ARANG, 'arang', 'Arang', { rho: 400, keras: 1.5, gantung: 1, panas: 0.1, leleh: 'tidak meleleh, terbakar ±350 °C', tekan: 'rapuh', warna: '#33302e', pikul: 500 }),
  def(B.BIJIH, 'bijih', 'Bijih tembaga', { rho: 3800, keras: 4, gantung: 1, panas: 3, leleh: 'terurai sebelum meleleh', tekan: 'cukup kuat', warna: '#3d8f7a', pikul: 8000 }),
  def(B.LOGAM, 'logam', 'Logam tembaga', { rho: 8900, keras: 3, gantung: 8, panas: 400, listrik: true, leleh: '1.085 °C', tekan: 'kuat dan liat', warna: '#d98a4b', pikul: 20000 }),
  def(B.KABEL, 'kabel', 'Kabel', { rho: 3000, keras: 2, gantung: 6, panas: 200, listrik: true, leleh: 'selubung ±160 °C', tekan: 'lentur', warna: '#c9622f', tembus: true, pikul: 200 }),
  def(B.LAMPU, 'lampu', 'Lampu', { rho: 1200, keras: 3, gantung: 1, panas: 1, leleh: '—', tekan: 'getas', warna: '#f4e7a1' }),
  def(B.BIBIT, 'bibit', 'Bibit', { rho: 300, keras: 0.5, gantung: 0, panas: 0.1, leleh: 'terbakar', tekan: 'lunak', warna: '#7ccf5a', padat: false, tembus: true }),
  def(B.MEJA, 'meja', 'Meja percobaan', { rho: 700, keras: 9, gantung: 5, warna: '#7b5234', alat: true }),
  def(B.KINCIR, 'kincir', 'Kincir air', { rho: 800, keras: 2, gantung: 9, warna: '#9b6b3c', alat: true, tembus: true }),
  def(B.PANEL, 'panel', 'Panel surya', { rho: 900, keras: 2, gantung: 2, warna: '#25406e', alat: true }),
  def(B.POMPA, 'pompa', 'Pompa', { rho: 2000, keras: 2, gantung: 9, listrik: true, warna: '#3c7d8c', alat: true }),
  def(B.S_CAHAYA, 'sensorCahaya', 'Sensor cahaya', { rho: 1500, keras: 2, gantung: 2, warna: '#f1b32b', alat: true }),
  def(B.S_KAPAL, 'sensorKapal', 'Sensor kapal', { rho: 1500, keras: 2, gantung: 2, warna: '#2f7fa8', alat: true }),
  def(B.DAN, 'gerbangDan', 'Gerbang DAN', { rho: 1500, keras: 2, gantung: 2, warna: '#6b4fa0', alat: true }),
  def(B.ATAU, 'gerbangAtau', 'Gerbang ATAU', { rho: 1500, keras: 2, gantung: 2, warna: '#2e8b72', alat: true }),
  def(B.TIDAK, 'gerbangTidak', 'Gerbang TIDAK', { rho: 1500, keras: 2, gantung: 2, warna: '#b5475d', alat: true }),
  def(B.PADI, 'padi', 'Padi', { rho: 300, keras: 0.5, gantung: 0, warna: '#d8c34a', padat: false, tembus: true }),
  def(B.DASAR, 'dasar', 'Batuan dasar', { rho: 3000, keras: 99, gantung: 0, warna: '#3a3f46' }),
];

export const BAHAN_UTAMA = [B.TANAH, B.PASIR, B.BATU, B.KAYU, B.DAUN, B.AIR, B.LIAT, B.BATA, B.KACA, B.ARANG, B.BIJIH, B.LOGAM, B.KABEL, B.LAMPU, B.BIBIT];
export const BERARAH = new Set([B.DAN, B.ATAU, B.TIDAK]);
export const PENGHANTAR = new Set([B.LOGAM, B.KABEL]);

// Benda di tas yang bukan balok.
export const ITEM = {
  abu: { kunci: 'abu', nama: 'Abu', warna: '#b9b4ab' },
  garam: { kunci: 'garam', nama: 'Garam', warna: '#f2f5f7' },
  robot: { kunci: 'robot', nama: 'Robot penambang', warna: '#d98a4b' },
};

const perKunci = Object.fromEntries(BLOK.map((b) => [b.kunci, b]));
export const blokDari = (kunci) => perKunci[kunci];
export const namaItem = (kunci) => (perKunci[kunci] ? perKunci[kunci].nama : ITEM[kunci]?.nama || kunci);
export const warnaItem = (kunci) => (perKunci[kunci] ? perKunci[kunci].warna : ITEM[kunci]?.warna || '#999');
