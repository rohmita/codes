// Meja percobaan: perubahan zat dan aturan "satu variabel pada satu waktu".

export const SUHU = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200];
export const BAHAN_UJI = ['kayu', 'daun', 'tanah', 'liat', 'pasir', 'batu', 'bijih', 'arang', 'kaca', 'logam', 'bata', 'kabel', 'air'];
export const CAMPURAN = ['arang', 'abu', 'pasir', 'liat', 'daun', 'batu'];
export const VARIABEL = ['bahan', 'campuran', 'suhu', 'tungku'];
export const NAMA_VARIABEL = { bahan: 'Bahan', campuran: 'Campuran', suhu: 'Suhu', tungku: 'Tungku' };
export const SUHU_PERLU_ARANG = 700; // di atas ini perlu arang sebagai bahan bakar

const tetap = (catatan = 'Tidak ada perubahan.') => ({ jenis: 'tetap', produk: null, catatan });
const jadi = (produk, catatan) => ({ jenis: 'berubah', produk, catatan });
const leleh = (catatan) => ({ jenis: 'meleleh', produk: null, catatan });
const bakar = (catatan) => ({ jenis: 'terbakar', produk: null, catatan });

export function percobaan({ bahan, campuran = null, suhu, tungku = 'terbuka' }) {
  const buka = tungku === 'terbuka';
  switch (bahan) {
    case 'kayu':
    case 'daun':
      if (buka) return suhu >= 300 ? jadi('abu', 'Terbakar habis menyisakan abu.') : tetap('Hangat, mulai mengering.');
      if (suhu < 400) return tetap('Hanya mengering.');
      return bahan === 'kayu' ? jadi('arang', 'Tanpa udara, kayu tidak menyala. Ia menghitam menjadi arang.')
        : { jenis: 'hitam', produk: null, catatan: 'Daun gosong dan hancur.' };
    case 'arang':
      return buka && suhu >= 400 ? jadi('abu', 'Arang membara lalu menjadi abu.') : tetap();
    case 'liat':
      if (suhu >= 900) return jadi('bata', 'Tanah liat mengeras menjadi bata merah.');
      return suhu >= 200 ? { jenis: 'kering', produk: null, catatan: 'Kering, tetapi hancur lagi bila kena air.' } : tetap();
    case 'pasir':
      if (campuran === 'abu' && suhu >= 1100) return jadi('kaca', 'Pasir dan abu melebur menjadi cairan bening, lalu membeku sebagai kaca.');
      return tetap('Butiran pasir tetap butiran.');
    case 'bijih':
      if (campuran === 'arang' && suhu >= 1100) return jadi('logam', 'Tetes logam kemerahan mengalir keluar dari bijih!');
      return suhu >= 600 ? { jenis: 'hitam', produk: null, catatan: 'Bijih hijau menghitam, tetapi belum ada logam.' } : tetap();
    case 'air':
      if (suhu < 100) return tetap();
      return buka ? jadi('garam', 'Air laut menguap, tertinggal kristal putih.')
        : { jenis: 'menguap', produk: null, catatan: 'Uap mengembun lagi di tutup tungku: air tawar menetes.' };
    case 'batu':
      return suhu >= 1200 ? leleh('Permukaan batu meleleh.') : tetap();
    case 'kaca':
      return suhu >= 1000 ? leleh('Kaca melunak dan meleleh. Setelah dingin ia kembali menjadi kaca.') : tetap();
    case 'logam':
      return suhu >= 1100 ? leleh('Tembaga mencair. Setelah dingin ia tetap tembaga.') : tetap();
    case 'kabel':
      return suhu >= 200 ? bakar('Selubung kabel terbakar.') : tetap();
    default:
      return tetap();
  }
}

export const HASIL_TEBAKAN = [
  { id: 'tetap', nama: 'Tidak berubah' },
  { id: 'berubah', nama: 'Menjadi zat lain' },
  { id: 'meleleh', nama: 'Meleleh' },
  { id: 'terbakar', nama: 'Rusak atau gosong' },
];
export function cocokTebakan(tebakan, hasil) {
  if (!tebakan) return null;
  const j = hasil.jenis;
  if (tebakan === 'berubah') return j === 'berubah' || j === 'menguap';
  if (tebakan === 'terbakar') return j === 'terbakar' || j === 'hitam';
  if (tebakan === 'tetap') return j === 'tetap' || j === 'kering';
  return j === tebakan;
}

export const bedaVariabel = (a, b) => VARIABEL.filter((v) => (a[v] ?? null) !== (b[v] ?? null));

// Bukti terkontrol: dua catatan beda tepat satu variabel, hanya satu yang menghasilkan produk.
export function buktiResep(catatan, produk) {
  for (const a of catatan) {
    if (a.produk !== produk) continue;
    for (const b of catatan) {
      if (b.produk !== produk && bedaVariabel(a, b).length === 1) {
        return { berhasil: a, pembanding: b, variabel: bedaVariabel(a, b)[0] };
      }
    }
  }
  return null;
}

// Biaya produksi massal setelah resep terbukti.
export const PRODUKSI = {
  arang: { nama: 'Arang', bahan: { kayu: 1 }, hasil: 1 },
  abu: { nama: 'Abu', bahan: { daun: 1 }, hasil: 1 },
  bata: { nama: 'Bata', bahan: { liat: 2, arang: 1 }, hasil: 2 },
  kaca: { nama: 'Kaca', bahan: { pasir: 1, abu: 1, arang: 1 }, hasil: 1 },
  logam: { nama: 'Logam tembaga', bahan: { bijih: 1, arang: 1 }, hasil: 1 },
  garam: { nama: 'Garam', bahan: { air: 1 }, hasil: 1 },
};
