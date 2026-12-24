// Mesin matematika lokal: menjawab dengan langkah, tanpa AI dan tanpa eval.
const f = (n, d = 4) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('id-ID', { maximumFractionDigits: d });
export { f as angka };
// 1.500 = seribu lima ratus; 2,5 = dua setengah
const num = s => parseFloat(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.'));
const N = '(\\d+(?:[.,]\\d+)*)';
export const fpb = (a, b) => b ? fpb(b, a % b) : a;
export const kpk = (a, b) => a / fpb(a, b) * b;
const prima = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const faktorPrima = n => { const o = []; for (let i = 2; i * i <= n; i++) while (n % i === 0) { o.push(i); n /= i; } if (n > 1) o.push(n); return o; };

function hitungEkspresi(s) {
  const tok = s.match(/\d+(?:[.,]\d+)*|[+\-*/^()]/g); if (!tok) return null;
  if (tok.join('') !== s.replace(/\s/g, '')) return null;
  let i = 0;
  const atom = () => {
    if (tok[i] === '(') { i++; const v = jumlah(); if (tok[i++] !== ')') throw 0; return v; }
    if (tok[i] === '-') { i++; return -atom(); }
    const v = num(tok[i++] ?? 'x'); if (Number.isNaN(v)) throw 0; return v;
  };
  const pangkat = () => { const a = atom(); if (tok[i] === '^') { i++; return a ** pangkat(); } return a; };
  const kali = () => { let a = pangkat(); while (tok[i] === '*' || tok[i] === '/') { const o = tok[i++], b = pangkat(); if (o === '/' && b === 0) throw 'nol'; a = o === '*' ? a * b : a / b; } return a; };
  const jumlah = () => { let a = kali(); while (tok[i] === '+' || tok[i] === '-') { const o = tok[i++], b = kali(); a = o === '+' ? a + b : a - b; } return a; };
  try { const v = jumlah(); return i === tok.length && Number.isFinite(v) ? v : null; } catch (e) { return e === 'nol' ? 'nol' : null; }
}
const SATUAN = { km: ['panjang', 1000], hm: ['panjang', 100], dam: ['panjang', 10], m: ['panjang', 1], meter: ['panjang', 1], kilometer: ['panjang', 1000], dm: ['panjang', .1], cm: ['panjang', .01], sentimeter: ['panjang', .01], mm: ['panjang', .001], milimeter: ['panjang', .001],
  ton: ['massa', 1e6], kuintal: ['massa', 1e5], kg: ['massa', 1000], kilogram: ['massa', 1000], ons: ['massa', 100], g: ['massa', 1], gram: ['massa', 1], mg: ['massa', .001],
  hari: ['waktu', 86400], jam: ['waktu', 3600], menit: ['waktu', 60], detik: ['waktu', 1], minggu: ['waktu', 604800],
  liter: ['volume', 1], l: ['volume', 1], ml: ['volume', .001], mililiter: ['volume', .001] };

export function hitung(teks) {
  let t = ' ' + teks.toLowerCase().replace(/[?!"“”]/g, ' ').replace(/×/g, 'x').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\s+/g, ' ').trim() + ' ';
  const ang = (t.match(/\d+(?:[.,]\d+)*/g) || []).map(num);
  if (!ang.length) return null;
  let m;
  if (/\bkpk\b/.test(t) && ang.length > 1) { const h = ang.reduce(kpk); if (h > 1e9 || ang.some(a => !Number.isInteger(a) || a < 1)) return null; return `KPK dari ${ang.join(' dan ')} adalah ${f(h)}. Caranya: cari bilangan terkecil yang bisa dibagi semuanya. ${ang.map(a => `${f(h)} : ${a} = ${f(h / a)}`).join(', ')}.`; }
  if (/\b(fpb|persekutuan terbesar)\b/.test(t) && ang.length > 1) { if (ang.some(a => !Number.isInteger(a) || a < 1)) return null; const h = ang.reduce(fpb); return `FPB dari ${ang.join(' dan ')} adalah ${h}. ${h} adalah bilangan terbesar yang membagi habis semuanya: ${ang.map(a => `${a} : ${h} = ${a / h}`).join(', ')}.`; }
  if (/\bprima\b/.test(t) && ang.length === 1 && ang[0] < 1e9 && Number.isInteger(ang[0])) { const n = ang[0]; return n < 2 ? `${n} bukan bilangan prima. Prima harus punya tepat dua faktor.` : prima(n) ? `Ya, ${n} bilangan prima. Faktornya hanya 1 dan ${n}.` : `${n} bukan prima, karena ${n} = ${faktorPrima(n).join(' × ')}.`; }
  if (/\bfaktor/.test(t) && ang.length === 1 && ang[0] <= 100000 && ang[0] >= 1 && Number.isInteger(ang[0])) { const n = ang[0], a = []; for (let i = 1; i <= n; i++) if (n % i === 0) a.push(i); return `Faktor dari ${n}: ${a.join(', ')}. ${n > 1 ? `Faktorisasi primanya ${faktorPrima(n).join(' × ')}.` : ''}`; }
  if ((m = t.match(new RegExp(N + '\\s*(?:%|persen)\\s*(?:dari|dr|x|\\*)\\s*(?:rp\\.?\\s*)?' + N)))) { const a = num(m[1]), b = num(m[2]); return `${f(a)}% dari ${f(b)} = ${f(a / 100 * b)}. Caranya: ${f(a)} : 100 × ${f(b)}.`; }
  if ((m = t.match(new RegExp('akar(?: kuadrat)?(?: dari)?\\s*' + N)))) { const a = num(m[1]), h = Math.sqrt(a); return Number.isInteger(h) ? `√${f(a)} = ${f(h)}, karena ${f(h)} × ${f(h)} = ${f(a)}.` : `√${f(a)} kira-kira ${f(h, 3)}. Letaknya di antara ${Math.floor(h)} dan ${Math.ceil(h)}, karena ${Math.floor(h)}² = ${Math.floor(h) ** 2} dan ${Math.ceil(h)}² = ${Math.ceil(h) ** 2}.`; }
  if (/rata.?rata|mean/.test(t) && ang.length > 1) { const j = ang.reduce((a, b) => a + b); return `Rata-ratanya ${f(j / ang.length)}. Jumlahkan dulu: ${ang.map(a => f(a)).join(' + ')} = ${f(j)}, lalu bagi ${ang.length}.`; }
  if (/\bluas\b|keliling|volume|\bisi\b/.test(t)) {
    const [a, b, c] = ang, L = /\bluas\b/.test(t), V = /volume|\bisi\b/.test(t);
    if (/lingkaran/.test(t)) { const r = /diameter/.test(t) ? a / 2 : a; return L ? `Luas lingkaran = π × r × r = 3,14 × ${f(r)} × ${f(r)} ≈ ${f(3.14 * r * r, 2)}.` : `Keliling lingkaran = 2 × π × r = 2 × 3,14 × ${f(r)} ≈ ${f(6.28 * r, 2)}.`; }
    if (V && /bola/.test(t)) return `Volume bola = 4/3 × π × r³ = 4/3 × 3,14 × ${f(a ** 3)} ≈ ${f(4 / 3 * 3.14 * a ** 3, 2)}.`;
    if (V && /tabung|silinder/.test(t) && b) return `Volume tabung = π × r × r × t = 3,14 × ${f(a)} × ${f(a)} × ${f(b)} ≈ ${f(3.14 * a * a * b, 2)}. Angka pertama kuanggap jari-jari.`;
    if (V && /kerucut/.test(t) && b) return `Volume kerucut = 1/3 × π × r × r × t ≈ ${f(3.14 * a * a * b / 3, 2)}. Angka pertama kuanggap jari-jari.`;
    if (V && /kubus/.test(t)) return `Volume kubus = sisi × sisi × sisi = ${f(a)} × ${f(a)} × ${f(a)} = ${f(a ** 3)}.`;
    if (V && c) return `Volume balok = p × l × t = ${f(a)} × ${f(b)} × ${f(c)} = ${f(a * b * c)}.`;
    if (/persegi panjang/.test(t) && b) return L ? `Luas persegi panjang = p × l = ${f(a)} × ${f(b)} = ${f(a * b)}.` : `Keliling = 2 × (p + l) = 2 × (${f(a)} + ${f(b)}) = ${f(2 * (a + b))}.`;
    if (/persegi|bujur sangkar/.test(t) && !b) return L ? `Luas persegi = sisi × sisi = ${f(a)} × ${f(a)} = ${f(a * a)}.` : `Keliling persegi = 4 × sisi = 4 × ${f(a)} = ${f(4 * a)}.`;
    if (/segitiga/.test(t)) { if (L && b) return `Luas segitiga = ½ × alas × tinggi = ½ × ${f(a)} × ${f(b)} = ${f(a * b / 2)}.`; if (!L && c) return `Keliling segitiga = ${f(a)} + ${f(b)} + ${f(c)} = ${f(a + b + c)}.`; }
  }
  if ((m = t.match(new RegExp(N + '\\s*([a-z]+)\\s*(?:itu |sama dengan |= ?|ke |jadi |dalam |adalah )*\\s*(?:berapa|brp|ke|jadi|dalam)\\s*([a-z]+)')))) {
    const A = SATUAN[m[2]], B = SATUAN[m[3]];
    if (A && B && A[0] === B[0]) { const a = num(m[1]), h = a * A[1] / B[1], k = A[1] / B[1]; return `${f(a)} ${m[2]} = ${f(h, 6)} ${m[3]}. ${k >= 1 ? `1 ${m[2]} = ${f(k)} ${m[3]}, jadi kalikan ${f(k)}.` : `1 ${m[3]} = ${f(1 / k)} ${m[2]}, jadi bagi dengan ${f(1 / k)}.`}`; }
  }
  // persamaan ax + b = c
  if ((m = t.match(/(-?\s*\d*[.,]?\d*)\s*\*?\s*([xyna])\s*([+-]\s*\d+(?:[.,]\d+)?)?\s*=\s*(-?\s*\d+(?:[.,]\d+)?)/)) && !/\d\s*x\s*\d/.test(t)) {
    const bersih = s => s.replace(/\s/g, ''); const as = bersih(m[1]);
    const a = as === '' ? 1 : as === '-' ? -1 : num(as), b = m[3] ? num(bersih(m[3])) : 0, c = num(bersih(m[4])), v = m[2];
    if (a) return `${v} = ${f((c - b) / a)}. ${b ? `Pertama, ${b > 0 ? 'kurangi' : 'tambah'} kedua sisi dengan ${f(Math.abs(b))}: ${a === 1 ? '' : f(a)}${v} = ${f(c - b)}. ` : ''}${a !== 1 ? `Lalu bagi dengan ${f(a)}.` : ''}`;
  }
  // pecahan a/b + c/d
  if ((m = t.match(/(\d+)\s*\/\s*(\d+)\s*(\+|-|x|\*|kali|tambah|kurang|ditambah|dikurangi|dikali)\s*(\d+)\s*\/\s*(\d+)/))) {
    const [a, b, c, d] = [m[1], m[2], m[4], m[5]].map(Number); if (!b || !d) return null;
    const op = /\+|tambah/.test(m[3]) ? '+' : /-|kurang/.test(m[3]) ? '−' : '×';
    let p, q, cara;
    if (op === '×') { p = a * c; q = b * d; cara = `kalikan atas dengan atas, bawah dengan bawah: ${p}/${q}`; }
    else { q = kpk(b, d); const x = a * q / b, y = c * q / d; p = op === '+' ? x + y : x - y; cara = `samakan penyebutnya jadi ${q}: ${x}/${q} ${op} ${y}/${q} = ${p}/${q}`; }
    const g = fpb(Math.abs(p), q) || 1; const hs = q / g === 1 ? `${p / g}` : `${p / g}/${q / g}`;
    return `${a}/${b} ${op} ${c}/${d} = ${hs}. Caranya: ${cara}${g > 1 ? `, lalu sederhanakan jadi ${hs}` : ''}.`;
  }
  const e = t.replace(/\b(berapa(kah)?|hasil(nya)?|hitung(kan|lah)?|tolong|zetta|itu|dari|sama dengan|ya|dong|sih|coba|kalau|adalah|nya)\b/g, ' ')
    .replace(/\b(dikali(kan)?|kali)\b/g, '*').replace(/(\d)\s*x\s*(?=\d|\()/g, '$1*').replace(/\)\s*x\s*/g, ')*').replace(/\b(dibagi|bagi)\b/g, '/').replace(/(\d)\s*:\s*(?=\d)/g, '$1/')
    .replace(/\b(ditambah(kan)?|tambah|plus)\b/g, '+').replace(/\b(dikurang(i|kan)?|kurang|minus)\b/g, '-').replace(/\bpangkat\b/g, '^').replace(/=/g, ' ').replace(/[.,]\s*$/, '').trim();
  if (/\d\s*[+\-*/^]/.test(e) && /^[\d\s.,+\-*/^()]+$/.test(e)) {
    const h = hitungEkspresi(e);
    if (h === 'nol') return 'Tidak ada bilangan yang bisa menjadi hasil pembagian dengan nol. Coba bayangkan membagi 6 kue ke 0 orang: tidak ada yang menerima.';
    if (h !== null) { const cantik = e.replace(/\*/g, ' × ').replace(/\//g, ' : ').replace(/\+/g, ' + ').replace(/(\d)\s*-/g, '$1 − ').replace(/\s+/g, ' ');
      const mm = e.replace(/\s/g, '').match(/^(\d+)\*(\d+)$/); let tip = '';
      if (mm && +mm[2] > 10 && +mm[2] % 10 && +mm[2] < 1000) { const pul = Math.floor(mm[2] / 10) * 10, sat = mm[2] % 10; tip = ` Pecah saja: ${mm[1]} × ${pul} = ${f(mm[1] * pul)}, lalu ${mm[1]} × ${sat} = ${f(mm[1] * sat)}, dan jumlahkan.`; }
      return `${cantik} = ${f(h)}.${tip}`; }
  }
  return null;
}
