// AI JEV: pengambil keputusan. Tidak menulis teks, hanya memilih, ya/tidak, dan menilai.
import { S, tunggu, WARNA } from './core.js';
const ALAMAT = 'https://taraka.id/api/jev.php', KUNCI = 4133216400430020;
const cincang = s => { let a = 0xdeadbeef ^ 6, b = 0x41c6ce57 ^ 6; for (const c of s) { const n = c.charCodeAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return 4294967296 * (2097151 & b) + (a >>> 0); };
export const kodeBenar = s => cincang('mikro:' + String(s).trim().toUpperCase()) === KUNCI;
/** Buang data pribadi yang mudah dikenali sebelum dikirim. */
export const bersih = s => String(s).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(surel)').replace(/https?:\/\/\S+/g, '(tautan)').replace(/\+?\d[\d\s-]{7,}\d/g, '(nomor)').slice(0, 300);

/** Satu panggilan. Melempar galat kalau gagal, dan pemanggil wajib punya jalan cadangan. */
export async function tanya(state, questions, batas = 12000) {
  if (!S.ai) throw new Error('AI mati');
  const kirim = async () => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), batas);
    try { const r = await fetch(ALAMAT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state, questions }), signal: c.signal }); if (r.status === 502) return null; const d = await r.json(); if (!d.ok) throw new Error(d.error || 'HTTP ' + r.status); return d.results; } finally { clearTimeout(t); }
  };
  let h = await kirim(); if (!h) { await tunggu(1500); h = await kirim(); } if (!h) throw new Error('HTTP 502'); return h;
}
const pilihan = (instructions, criteria) => ({ type: 'choice', instructions, criteria });
const yakin = (r, n = 55) => r && !r.needs_review && r.confidence >= n || r && r.confidence >= Math.max(n, 70);

/** Kalimat bebas -> {perintah, arg, topik, obrol, ragu, bahaya} */
export async function maksud(teks, { daya, kartu, benda, holo, tempat, keadaan }) {
  const niat = Object.fromEntries(Object.entries(daya).map(([k, d]) => [k, d.d]));
  Object.assign(niat, { tanya: 'Bertanya tentang ilmu pengetahuan, alam, matematika, atau angkasa', obrol: 'Menyapa, bercerita, memuji, bercanda, atau mengobrol santai', lainnya: 'Tidak jelas, atau di luar semua pilihan' });
  const tak = 'Tidak disebut';
  const r = await tanya(`Permainan anak "Microworld". Anak berbicara kepada robot pendampingnya, Zetta. Keadaan: ${keadaan}\nKalimat anak: "${bersih(teks)}"`, {
    niat: pilihan('Apa maksud utama atau permintaan PERTAMA anak?', niat),
    niat2: pilihan('Kalau anak meminta DUA hal berbeda, apa permintaan KEDUA?', { ...niat, tidak_ada: 'Hanya ada satu permintaan' }),
    topik: pilihan('Topik ilmu apa yang ditanyakan?', { ...Object.fromEntries(kartu.map(k => [k.id, k.judul])), tidak_ada: 'Bukan pertanyaan ilmu, atau topiknya tidak ada di daftar' }),
    warna: pilihan('Warna apa yang disebut?', { ...Object.fromEntries(Object.keys(WARNA).map(w => [w.replace(' ', '_'), w])), tidak_ada: tak }),
    bagian: pilihan('Benda apa yang ingin diganti warnanya?', { baju: 'Baju anak', zetta: 'Tubuh robot Zetta', kumbang: 'Kumbang robot', langit: 'Langit', tidak_ada: tak }),
    benda: pilihan('Benda apa yang ingin dibangun atau dibuat?', { ...benda, tidak_ada: tak }),
    kendaraan: pilihan('Kendaraan mana yang disebut?', { kumbang: 'Kumbang robot yang bisa terbang', perahu: 'Perahu daun untuk di air', kapsul: 'Kapsul sel, kapal selam mungil', tidak_ada: tak }),
    tempat: pilihan('Tempat tujuan mana yang disebut?', { ...tempat, tidak_ada: tak }),
    skala: pilihan('Tubuh anak ingin menjadi seukuran apa?', { semut: 'Seukuran semut, ukuran paling besar', sel: 'Seukuran sel atau bakteri', atom: 'Seukuran atom atau molekul, ukuran paling kecil', tidak_ada: 'Tidak meminta mengubah ukuran tubuh ke salah satu skala itu' }),
    holo: pilihan('Hologram apa yang diminta?', { ...holo, tidak_ada: tak }),
    obrol: pilihan('Jika ini obrolan santai, jenisnya apa?', { salam: 'Menyapa', kabar: 'Bertanya kabar', siapa: 'Bertanya siapa atau apa Zetta', bisa: 'Bertanya apa saja kemampuan Zetta', puji: 'Memuji atau berterima kasih', sedih: 'Merasa sedih, takut, atau kesal', bosan: 'Merasa bosan atau lelah', lucu: 'Minta lelucon', kasar: 'Mengejek atau berkata kasar', pamit: 'Berpamitan', lainnya: 'Selain itu' }),
    bahaya: { type: 'noul', instructions: 'Apakah anak bercerita bahwa ia sungguh-sungguh dalam bahaya, disakiti orang, atau ingin menyakiti diri sendiri?', criteria: { true: 'Ya, ini kejadian nyata dan serius', false: 'Tidak, ini obrolan biasa, permainan, atau pertanyaan' } }
  });
  if (r.bahaya?.value === true && r.bahaya.confidence >= 60) return { bahaya: true };
  const arg = {}; for (const k of ['warna', 'bagian', 'benda', 'kendaraan', 'tempat', 'skala', 'holo']) if (r[k] && r[k].value !== 'tidak_ada' && r[k].confidence >= 50) arg[k] = k === 'warna' ? r[k].value.replace('_', ' ') : r[k].value;
  const topik = r.topik?.value !== 'tidak_ada' && r.topik?.confidence >= 45 ? r.topik.value : null, n = r.niat;
  if (n.confidence < 50) { const u = Object.entries(n.probabilities || {}).sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(k => daya[k]).slice(0, 2); if (u.length || topik) return { ragu: u, topik, arg }; }
  if (n.value === 'tanya') return topik ? { topik } : { obrol: 'tidak_tahu' };
  if (n.value === 'obrol') return { obrol: r.obrol?.value || 'lainnya' };
  if (!daya[n.value]) return topik && r.topik.confidence >= 75 ? { topik } : { obrol: 'tidak_tahu' };
  const p = [{ id: n.value, arg }]; if (daya[r.niat2?.value] && r.niat2.value !== n.value && r.niat2.confidence >= 75 && /\b(lalu|terus|trus|kemudian|dan|habis itu|setelah itu|sambil)\b/i.test(teks)) p.push({ id: r.niat2.value, arg });
  return { perintah: p };
}
/** Menilai penjelasan anak: 0 belum nyambung .. 3 tepat. */
export async function nilaiJelas(soal, kunci, jawab) {
  const r = await tanya(`Murid SD menjelaskan dengan kata-katanya sendiri. Pertanyaan: ${soal}\nJawaban acuan: ${kunci}\nJawaban murid: "${bersih(jawab)}"`, { paham: { type: 'score', instructions: 'Seberapa tepat gagasan murid? Abaikan ejaan, kalimat pendek, dan bahasa santai. Nilai gagasannya saja.', criteria: ['Tidak nyambung, kosong, atau hanya bercanda', 'Ada kata yang berkaitan tetapi gagasannya keliru', 'Gagasan utama benar walau belum lengkap', 'Gagasan utama benar dan alasannya jelas'] } });
  return { nilai: r.paham.value, ragu: !!r.paham.needs_review && r.paham.confidence < 45 };
}
/** Memilih jawaban tokoh untuk kalimat bebas anak. */
export async function pilihJawab(tokoh, teks, daftar) {
  const r = await tanya(`Anak berbicara kepada ${tokoh} di permainan. Kalimat anak: "${bersih(teks)}"`, { t: pilihan('Hal mana yang ditanyakan atau dibicarakan anak?', { ...daftar, salam: 'Hanya menyapa atau berterima kasih', lainnya: 'Tidak berkaitan dengan pilihan lain' }) });
  return yakin(r.t, 45) ? r.t.value : 'lainnya';
}
