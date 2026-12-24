// Soal menyesuaikan kemampuan. Sebagian soal dibuat dari keadaan dunia saat itu ("Soal Hidup").
import { S } from './save.js';
import { W, arahMatahari } from './dunia.js';
import { DAFTAR, KARTU, BIDANG } from './ilmu.js';
import { angka } from './hitung.js';
import { KENDARAAN } from './tokoh.js';
const acak = a => a[Math.floor(Math.random() * a.length)];
export const bid = b => S.bidang[b] ||= { lv: 1, benar: 0, salah: 0, runtun: 0 };
const jamT = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}.${String(Math.round(m % 60)).padStart(2, '0')}`;
const HIDUP = [
  G => { const t = G.tujuan(); if (!t) return; const d = Math.round(Math.hypot(t.x - G.p.x, t.z - G.p.z) / 10) * 10; if (d < 40) return; return { b: 'Matematika', tk: 1, s: `Tujuanmu ${d} m dari sini. Kalau kamu berlari 5 m tiap detik, berapa detik sampai?`, j: [`${d / 5} detik`, `${d * 5} detik`, `${d - 5} detik`], p: `Waktu = jarak : kecepatan. ${d} : 5 = ${d / 5} detik.` }; },
  G => { const g = G.gedungDekat(45); if (!g) return; const l = Math.max(3, Math.round(g.tinggi / g.lantai)), H = l * g.lantai; return { b: 'Matematika', tk: 1, s: `${g.nama} di dekatmu tingginya kira-kira ${H} m dan punya ${g.lantai} lantai. Berapa tinggi satu lantai?`, j: [`${l} m`, `${l + 3} m`, `${H - g.lantai} m`], p: `${H} : ${g.lantai} = ${l} m.` }; },
  G => { const m = arahMatahari(); if (m.y < .3 || m.y > .92 || W.cuaca !== 'cerah') return; const r = Math.round(Math.sqrt(1 - m.y * m.y) / m.y * 5), g = G.gedungDekat(60); if (!g || r < 1) return; const k = Math.max(2, Math.round(g.tinggi / 5)); return { b: 'Matematika', tk: 3, s: `Lihat bayangan. Tiang lampu 5 m sekarang berbayangan ${r} m. ${g.nama} berbayangan ${r * k} m. Berapa tingginya?`, j: [`${5 * k} m`, `${r * k + 5} m`, `${5 * k + 10} m`], p: `Bayangan gedung ${k} kali bayangan tiang, jadi tingginya ${k} × 5 = ${5 * k} m.` }; },
  () => { const m = Math.floor(W.jam) * 60 + Math.floor(W.jam % 1 * 4) * 15, t = acak([95, 130, 165]); return { b: 'Matematika', tk: 2, s: `Jam kota menunjukkan sekitar ${jamT(m)}. Pukul berapa ${Math.floor(t / 60)} jam ${t % 60} menit lagi?`, j: [jamT(m + t), jamT(m + t + 60), jamT(m + t - 30)], p: `Tambah jamnya dulu, lalu menitnya. Hasilnya ${jamT(m + t)}.` }; },
  G => { const r = Math.hypot(G.p.x, G.p.z); if (r < 165 || r > 200) return; return { b: 'Matematika', tk: 2, s: 'Jalan lingkar luar ini berjari-jari 180 m. Kira-kira berapa meter satu putarannya? (π ≈ 3,14)', j: ['1.130 m', '565 m', '360 m'], p: 'Keliling = 2 × 3,14 × 180 ≈ 1.130 m.' }; },
  () => { const n = W.jangkar.filter(j => j.nyala).length; if (n < 2) return; return { b: 'Matematika', tk: 1, s: `Sudah ${n} jangkar menyala. Tiap jangkar menaikkan pulau 14 m. Berapa meter pulau sudah naik?`, j: [`${n * 14} m`, `${n + 14} m`, `${n * 14 + 14} m`], p: `${n} × 14 = ${n * 14} m.` }; },
  () => { if (W.hujanI < .5) return; return { b: 'Bumi & Antariksa', tk: 3, s: 'Hujan ini setinggi 20 mm. Berapa liter air jatuh di atap seluas 50 m²? (1 mm di 1 m² = 1 liter)', j: ['1.000 liter', '70 liter', '2,5 liter'], p: '20 × 50 = 1.000 liter. Cukup untuk mandi belasan kali!' }; },
  G => { if (G.grav === 1) return; const b = Math.round(400 * G.grav); return { b: 'Fisika', tk: 2, s: `Gravitasi sekarang ${angka(G.grav)} kali Bumi. Beratmu di Bumi 400 N. Berapa beratmu sekarang?`, j: [`${b} N`, '400 N', '0 N'], p: `400 × ${angka(G.grav)} = ${b} N. Massamu tetap 40 kg.` }; },
  G => { if (!G.naik || !G.v) return; const v = acak([10, 15, 20]); return { b: 'Fisika', tk: 2, s: `${KENDARAAN[G.v.jenis].nama} melaju ${v} m/detik. Berapa km/jam?`, j: [`${v * 3.6} km/jam`, `${v * 6} km/jam`, `${v} km/jam`], p: `Kalikan 3,6. ${v} × 3,6 = ${v * 3.6} km/jam.` }; },
  () => { if (W.gelap < .6) return; return { b: 'Bumi & Antariksa', tk: 2, s: 'Cahaya bintang malam ini ada yang menempuh 100 tahun cahaya. Artinya cahaya itu berangkat…', j: ['100 tahun yang lalu', 'tadi sore', '100 hari yang lalu'], p: 'Tahun cahaya adalah jarak yang ditempuh cahaya dalam setahun. Melihat bintang berarti melihat masa lalu.' }; },
];
let terakhir = -1, giliran = 0;
const kocok = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function buatSoal(G, bidang) {
  giliran++;
  if (!bidang && S.ulang.length && S.ulang[0].n <= 0) { const u = S.ulang.shift(), k = KARTU[u.id]; if (k) return kemas(k, true); }
  S.ulang.forEach(u => u.n--);
  if (!bidang || bidang === 'Matematika') for (let c = 0; c < 6 && (giliran % 2 || bidang); c++) { const i = Math.floor(Math.random() * HIDUP.length); if (i === terakhir) continue; const q = HIDUP[i](G); if (q && (!bidang || q.b === bidang) && q.tk <= bid(q.b).lv + 1 && new Set(q.j).size === 3) { terakhir = i; return { bidang: q.b, soal: q.s, benar: q.j[0], pilihan: kocok(q.j), jelas: q.p, hidup: true }; } }
  const b = bidang || acak(BIDANG), lv = bid(b).lv; const D = DAFTAR.filter(k => k.bidang === b); const pas = D.filter(k => k.tk === lv); return kemas(acak(pas.length ? pas : D));
}
const kemas = (k, ulang) => ({ bidang: k.bidang, id: k.id, soal: k.soal[0], benar: k.soal[1], pilihan: kocok(k.soal.slice(1)), jelas: k.isi, ulang });
export function catat(q, benar) { const b = bid(q.bidang); if (benar) { b.benar++; if (++b.runtun >= 2 && b.lv < 3) { b.lv++; b.runtun = 0; return 'naik'; } } else { b.salah++; b.runtun = 0; if (b.lv > 1) b.lv--; if (q.id && !S.ulang.some(u => u.id === q.id)) S.ulang.push({ id: q.id, n: 3 }); } }
