// Pengklasifikasi sungguhan untuk misi 8: regresi logistik dengan empat ciri.
export const CIRI = ['putih', 'antena', 'layar wajah', 'bulat'];
export function latih(data, langkah = 1500, lr = .4) { // data: [{x:[..], y:0|1}]
  const w = [0, 0, 0, 0, 0], jejak = [];
  for (let i = 0; i <= langkah; i++) {
    const g = [0, 0, 0, 0, 0]; for (const { x, y } of data) { const e = tebak(w, x) - y; x.forEach((v, k) => g[k] += e * v); g[4] += e; }
    g.forEach((v, k) => w[k] -= lr * (v / data.length + (k < 4 ? .002 * w[k] : 0))); if (i % Math.ceil(langkah / 40) === 0) jejak.push([...w]);
  }
  return { w, jejak };
}
export const tebak = (w, x) => 1 / (1 + Math.exp(-(x.reduce((s, v, k) => s + v * w[k], 0) + w[4])));
export const BENDA = { // nama, ciri [putih, antena, layar, bulat], apakah Zetta
  z1: ['Zetta di taman', [1, 1, 1, 1], 1], z2: ['Zetta tersenyum', [1, 1, 1, 1], 1], z3: ['Zetta saat senja', [.3, 1, 1, 1], 1], z5: ['Zetta dari belakang', [1, 1, 0, 1], 1], tv: ['Televisi', [0, 1, 1, 0], 0], siput: ['Siput', [0, 1, 0, 1], 0], radio: ['Radio', [0, 1, 0, 0], 0], rice: ['Penanak nasi', [1, 0, 0, 1], 0], kulkas: ['Kulkas', [1, 0, 0, 0], 0], bola: ['Bola merah', [0, 0, 0, 1], 0],
  u1: ['Zetta dicat ungu', [0, 1, 1, 1], 1], u2: ['Zetta malam hari', [.1, 1, 1, 1], 1], u3: ['Zetta kehujanan', [.9, 1, 1, 1], 1], salju: ['Manusia salju', [1, 0, 0, 1], 0], telur: ['Telur', [1, 0, 0, 1], 0], tablet: ['Tablet', [0, 0, 1, 0], 0], kostum: ['Kostum Zetta', [1, 1, 1, 1], 0],
};
export const TRAY = ['z1', 'z2', 'z3', 'z5', 'tv', 'siput', 'radio', 'rice', 'kulkas', 'bola'], AWAL = { z1: 1, z2: 1, tv: 0, siput: 0, radio: 0 }, UJI = ['u1', 'u2', 'u3', 'salju', 'telur', 'tablet', 'kostum'];
