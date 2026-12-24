// Definisi komponen sirkuit. Arah: 0=utara(-z) 1=timur(+x) 2=selatan(+z) 3=barat(-x).
export const DX = [0, 1, 0, -1];
export const DZ = [-1, 0, 1, 0];
export const DIR_NAMES = ['utara', 'timur', 'selatan', 'barat'];
export const opposite = (d) => (d + 2) % 4;
export const leftOf = (d) => (d + 3) % 4;
export const rightOf = (d) => (d + 1) % 4;

export const DELAY_MAX = 12;
export const CLOCK_MAX = 8;

// kind: source | conductor | gate | sink
export const COMPONENTS = {
  source: { kind: 'source', name: 'Sumber daya', desc: 'Selalu mengeluarkan 1.' },
  lever: { kind: 'source', name: 'Saklar', desc: 'Tekan untuk memilih 0 atau 1. Posisinya bertahan.' },
  plate: { kind: 'source', name: 'Pelat injak', desc: 'Bernilai 1 selama diinjak.' },
  light: { kind: 'source', name: 'Sensor cahaya', desc: '1 saat terang, 0 saat gelap.' },
  water: { kind: 'source', name: 'Sensor air', desc: '1 saat air tinggi.' },
  shape: { kind: 'source', name: 'Sensor bulat', desc: '1 saat benda bulat lewat di ban.' },
  color: { kind: 'source', name: 'Sensor merah', desc: '1 saat benda merah lewat di ban.' },
  wire: { kind: 'conductor', name: 'Kabel', desc: 'Menghantarkan sinyal. Kabel bersebelahan menyatu.' },
  cross: { kind: 'conductor', name: 'Kabel silang', desc: 'Dua jalur menyilang tanpa tersambung.' },
  and: { kind: 'gate', name: 'AND', desc: '1 hanya bila semua masukan 1.' },
  or: { kind: 'gate', name: 'OR', desc: '1 bila minimal satu masukan 1.' },
  not: { kind: 'gate', name: 'NOT', desc: 'Membalik masukan dari sisi belakang.' },
  xor: { kind: 'gate', name: 'XOR', desc: '1 bila jumlah masukan yang 1 ganjil.' },
  nand: { kind: 'gate', name: 'NAND', desc: 'Kebalikan AND.', sma: true },
  nor: { kind: 'gate', name: 'NOR', desc: 'Kebalikan OR.', sma: true },
  delay: { kind: 'gate', name: 'Penunda', desc: 'Meneruskan masukan belakang setelah beberapa langkah.' },
  clock: { kind: 'gate', name: 'Clock', desc: 'Berdenyut 0-1. Sisi belakang opsional sebagai pengaktif.', sma: true },
  memory: { kind: 'gate', name: 'Memori', desc: 'Flip-flop. Mode SR: kiri = set, kanan = reset. Mode D: belakang = data, samping = clock.', sma: true },
  lamp: { kind: 'sink', name: 'Lampu', desc: 'Menyala saat menerima 1.' },
  door: { kind: 'sink', name: 'Pintu', desc: 'Terbuka saat menerima 1.' },
  pump: { kind: 'sink', name: 'Pompa', desc: 'Memompa saat menerima 1.' },
  bridge: { kind: 'sink', name: 'Jembatan', desc: 'Terbentang saat menerima 1.' },
  conveyor: { kind: 'sink', name: 'Ban berjalan', desc: 'Bergerak saat menerima 1.' },
  arm: { kind: 'sink', name: 'Lengan pemilah', desc: 'Mendorong benda di depannya ke peti saat menerima 1.' },
};

export const isConductor = (t) => COMPONENTS[t]?.kind === 'conductor';
export const isGate = (t) => COMPONENTS[t]?.kind === 'gate';
export const isSource = (t) => COMPONENTS[t]?.kind === 'source';
export const isSink = (t) => COMPONENTS[t]?.kind === 'sink';

// Sisi masukan sebuah gerbang, relatif terhadap arah hadapnya.
export function inputSides(comp) {
  const d = comp.d ?? 1;
  switch (comp.t) {
    case 'not':
    case 'delay':
    case 'clock':
      return [opposite(d)];
    case 'memory':
      return comp.m === 'd' ? [opposite(d), leftOf(d), rightOf(d)] : [leftOf(d), rightOf(d)];
    default:
      return [opposite(d), leftOf(d), rightOf(d)];
  }
}
