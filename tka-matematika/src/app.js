"use strict";
(() => {
const MAPEL = DB.mapel;                       // [{cfg, soal, bacaan}]
const BANYAK = MAPEL.length > 1;
const KUNCI_UMUM = DB.kunci || "tka-sd.v1";   // mapel terakhir dan nama, khusus aplikasi gabungan
const SERI = DB.seri ? ` ${DB.seri}` : "";
const JUMLAH = 20, HOTS = 13, DETIK_UJIAN = 40 * 60;
// Mudah = soal LOTS saja, Sulit = soal HOTS saja, Campuran = keduanya
const TINGKAT = {
  mudah:    {nama: "Mudah",    ikon: "🟢", ket: `${JUMLAH} soal dasar (LOTS)`, bacaan: "6 bacaan (2 soal tiap bacaan) dan 8 soal kebahasaan"},
  sulit:    {nama: "Sulit",    ikon: "🔴", ket: `${JUMLAH} soal penalaran (HOTS)`, bacaan: "5 bacaan (3 soal tiap bacaan) dan 5 soal kebahasaan"},
  campuran: {nama: "Campuran", ikon: "🟡", ket: `${JUMLAH - HOTS} mudah dan ${HOTS} sulit`, bacaan: "3 bacaan (5 soal tiap bacaan) dan 5 soal kebahasaan"},
};
const LEVEL = {mudah: "L", sulit: "H"};
const tingkatSesi = s => s.jenis === "ulang" ? "" : TINGKAT[s.tingkat || "campuran"].nama;   // sesi lama = campuran
const SOAL = new Map(MAPEL.flatMap(m => m.soal).map(s => [s.id, s]));
const BACAAN = Object.assign({}, ...MAPEL.map(m => m.bacaan));
const HURUF = "ABCDE";
const NAMA_KELAS = (k, c = CFG) => !c.kelas ? c.mapel : k ? `Kelas ${k}` : "Campuran 4–6";
const sebutan = (k, c = CFG) => BANYAK && c.kelas ? `${c.mapel} · ${NAMA_KELAS(k, c)}` : NAMA_KELAS(k, c);
const app = document.getElementById("app");
const dialog = document.getElementById("dialog");

/* ---------------------------------------------------------------- penyimpanan */
// skema: naikkan bila bentuk data berubah, lalu ubah data lama di muat()
const kosong = () => ({skema: 1, nama: "", kelas: 4, mode: "latihan", tingkat: "campuran", sesi: null, riwayat: [], dilihat: {}, aktivitas: []});
let simpanGagal = false;
function muat(m) {
  try {
    const d = Object.assign(kosong(), JSON.parse(localStorage.getItem(m.cfg.kunci) || "{}"));
    const sah = s => s && Array.isArray(s.soal) && s.soal.length && s.soal.every(x => SOAL.has(x.id));
    if (!sah(d.sesi)) d.sesi = null;
    if (!TINGKAT[d.tingkat]) d.tingkat = "campuran";
    d.riwayat = d.riwayat.filter(sah);
    if (!d.status) {                          // data lama belum punya tanda: hitung dari riwayat
      d.status = {};
      for (const r of [...d.riwayat].reverse()) r.soal.forEach((x, i) => catat(d, x.id, betul(SOAL.get(x.id), r.jawab[i]), r.selesai));
    }
    return d;
  } catch (e) { simpanGagal = true; return {...kosong(), status: {}}; }
}
// status[id] = {ok: jawaban terakhir benar?, salah: berapa kali belum benar, t: waktu terakhir}
function catat(d, id, ok, t) {
  const s = d.status[id] || (d.status[id] = {salah: 0});
  s.ok = ok; s.t = t;
  if (!ok) s.salah++;
}
function catatAktivitas(jenis, rincian) {
  data.aktivitas.unshift({t: Date.now(), jenis, ...rincian});
  data.aktivitas.length = Math.min(data.aktivitas.length, 300);
}
function tulisSimpan(kunci, isi) {
  try { localStorage.setItem(kunci, JSON.stringify(isi)); simpanGagal = false; }
  catch (e) { simpanGagal = true; }
}
const SIMPANAN = MAPEL.map(muat);             // tiap mata pelajaran punya riwayat dan sesi sendiri
let umum = {};
try { if (BANYAK) umum = JSON.parse(localStorage.getItem(KUNCI_UMUM) || "{}") || {}; } catch (e) { simpanGagal = true; }
let M, CFG, data;
function pakai(i) {
  M = MAPEL[i]; CFG = M.cfg; data = SIMPANAN[i];
  if (BANYAK && typeof umum.nama === "string") data.nama = umum.nama;
}
pakai(Math.max(0, MAPEL.findIndex(m => m.cfg.kunci === umum.mapel)));
function pilihMapel(i) {
  pakai(i);
  if (BANYAK) { umum.mapel = CFG.kunci; tulisSimpan(KUNCI_UMUM, umum); }
}
function simpan() {
  if (BANYAK) { umum.mapel = CFG.kunci; umum.nama = data.nama; tulisSimpan(KUNCI_UMUM, umum); }
  tulisSimpan(CFG.kunci, data);
}

/* ---------------------------------------------------------------- utilitas */
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
function acak(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const imgRumus = k => {
  const e = DB.eq[k];
  return `<img class="eq" src="${e.src}" alt="${esc(e.alt)}" style="width:${e.w}em;height:${e.h}em;vertical-align:-${e.d}em">`;
};
const teks = s => esc(s).replace(/⟦(e\d+)⟧/g, (_, k) => imgRumus(k)).replace(/\n/g, "<br>");
const polos = s => s.replace(/⟦(e\d+)⟧/g, (_, k) => DB.eq[k].alt);
const ringkas = t => t.length > 75 ? t.slice(0, 72).trimEnd() + "…" : t;
const jamTeks = d => `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(d % 60).padStart(2, "0")}`;
const tanggal = t => new Date(t).toLocaleString("id-ID", {day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"});

/* ---------------------------------------------------------------- sesi */
function pilihDari(daftar, n) {
  // utamakan soal yang paling jarang muncul, lalu bergiliran antartopik
  const urut = acak([...daftar]).sort((a, b) => (data.dilihat[a.id] || 0) - (data.dilihat[b.id] || 0));
  const topik = new Map();
  for (const s of urut) { if (!topik.has(s.t)) topik.set(s.t, []); topik.get(s.t).push(s); }
  const antre = acak([...topik.values()]), hasil = [];
  while (hasil.length < n && antre.some(a => a.length))
    for (const a of antre) if (a.length && hasil.length < n) hasil.push(a.shift());
  return hasil;
}
function paketBacaan(tingkat) {
  const saring = LEVEL[tingkat];
  const lihatnya = s => data.dilihat[s.id] || 0;
  const grup = new Map();
  for (const s of M.soal) if (s.bc && (!saring || s.l === saring)) { if (!grup.has(s.bc)) grup.set(s.bc, []); grup.get(s.bc).push(s); }
  const urut = acak([...grup.values()]).sort((a, b) => a.reduce((n, s) => n + lihatnya(s), 0) - b.reduce((n, s) => n + lihatnya(s), 0));
  const [banyak, lepasH, lepasL] = {mudah: [6, 0, 8], sulit: [5, 5, 0], campuran: [3, 4, 1]}[tingkat];
  const pilih = [urut.find(g => g[0].t === "Teks Informasi"), urut.find(g => g[0].t === "Teks Sastra")];
  while (pilih.length < banyak) {             // jaga teks informasi dan sastra tetap seimbang
    const sisa = urut.filter(g => !pilih.includes(g));
    const n = jenis => pilih.filter(g => g[0].t === jenis).length;
    pilih.push(sisa.find(g => n(g[0].t) <= n(g[0].t === "Teks Sastra" ? "Teks Informasi" : "Teks Sastra")) || sisa[0]);
  }
  const lepas = M.soal.filter(s => !s.bc);
  return [...acak(pilih).flat(),
          ...acak([...pilihDari(lepas.filter(s => s.l === "H"), lepasH), ...pilihDari(lepas.filter(s => s.l === "L"), lepasL)])];
}
function paketSoal(kelas, tingkat) {
  if (CFG.bacaan) return paketBacaan(tingkat);
  // k = null berarti seluruh bank
  const bagian = !CFG.kelas ? [[null, JUMLAH, HOTS]] : kelas ? [[kelas, JUMLAH, HOTS]] : [[4, 7, 4], [5, 7, 5], [6, 6, 4]];
  const hasil = [];
  for (const [k, n, h] of bagian) {
    const pool = M.soal.filter(s => k === null || s.k === k);
    const sulit = tingkat === "mudah" ? 0 : tingkat === "sulit" ? n : h;
    hasil.push(...pilihDari(pool.filter(s => s.l === "H"), sulit), ...pilihDari(pool.filter(s => s.l === "L"), n - sulit));
  }
  return acak(hasil);
}
const urutanOpsi = s => {
  const i = s.o.map((_, n) => n);
  return s.acak ? acak(i) : i;
};
const perlu = (d, id) => !!d.status[id] && !d.status[id].ok;
const jumlahPerlu = i => MAPEL[i].soal.filter(s => perlu(SIMPANAN[i], s.id)).length;
const jumlahKuasai = i => MAPEL[i].soal.filter(s => SIMPANAN[i].status[s.id] && SIMPANAN[i].status[s.id].ok).length;
const sesiBaru = d => d.riwayat.filter(r => r.jenis !== "ulang");   // skor latihan ulang tidak dihitung
function isiHitung() {
  const n = MAPEL.reduce((a, _, i) => a + jumlahPerlu(i), 0), el = document.getElementById("hitung");
  el.textContent = n; el.hidden = !n;
}
function mulai(daftar, kelas, mode, tingkat, jenis = "baru") {
  if (data.sesi) catatAktivitas("buang");
  catatAktivitas("mulai", {n: daftar.length, mode, tingkat, ulang: jenis === "ulang"});
  data.sesi = {id: Date.now(), kelas, mode, tingkat, jenis, soal: daftar.map(s => ({id: s.id, urut: urutanOpsi(s)})),
               jawab: {}, ragu: {}, cek: {}, idx: 0, detik: 0};
  for (const s of daftar) data.dilihat[s.id] = (data.dilihat[s.id] || 0) + 1;
  simpan();
  tampilKuis();
}
function terjawab(s, j) {
  if (j === undefined || j === null) return false;
  if (s.tipe === "pg") return true;
  if (s.tipe === "mc") return j.length > 0;
  return s.o.every((_, i) => j[i] === true || j[i] === false);
}
function betul(s, j) {
  if (!terjawab(s, j)) return false;
  if (s.tipe === "pg") return j === s.kunci;
  if (s.tipe === "mc") return j.length === s.kunci.length && s.kunci.every(k => j.includes(k));
  return s.kunci.every((k, i) => j[i] === k);
}
function rekap(sesi) {
  const r = {n: sesi.soal.length, benar: 0, salah: 0, kosong: 0, level: {}, topik: {}};
  sesi.soal.forEach((x, i) => {
    const s = SOAL.get(x.id), j = sesi.jawab[i], ok = betul(s, j);
    if (ok) r.benar++; else if (terjawab(s, j)) r.salah++; else r.kosong++;
    for (const [grup, nama] of [[r.level, s.l === "H" ? "HOTS" : "LOTS"], [r.topik, s.t]]) {
      grup[nama] = grup[nama] || [0, 0];
      grup[nama][0] += ok ? 1 : 0; grup[nama][1]++;
    }
  });
  r.skor = Math.round(r.benar / r.n * 100);
  return r;
}
function selesaikan() {
  const s = data.sesi;
  if (!s) return;
  s.selesai = Date.now();
  s.nama = data.nama;
  s.soal.forEach((x, i) => { if (!s.cek[i]) catat(data, x.id, betul(SOAL.get(x.id), s.jawab[i]), s.selesai); });
  const r = rekap(s);
  catatAktivitas("selesai", {n: r.n, benar: r.benar, skor: r.skor, mode: s.mode, tingkat: s.tingkat, ulang: s.jenis === "ulang"});
  data.riwayat.unshift(s);
  data.riwayat.length = Math.min(data.riwayat.length, 100);
  data.sesi = null;
  simpan();
  tampilHasil(s, false);
}

/* ---------------------------------------------------------------- tampilan */
let layar = "beranda", timer = null, lihat = null, saringSalah = false;
function ganti(nama) {
  layar = nama;
  clearInterval(timer); timer = null;
  document.body.classList.toggle("dikuis", nama === "kuis");
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("aktif", b.dataset.tab === nama));
  window.scrollTo(0, 0);
  isiHitung();
}
const peringatan = () => simpanGagal
  ? `<div class="kartu umpan salah">Peramban ini menolak menyimpan data (localStorage). Latihan tetap berjalan, tetapi riwayat akan hilang saat halaman ditutup.</div>` : "";

function tampilBeranda() {
  ganti("beranda");
  const hitung = k => M.soal.filter(s => !k || s.k === k);
  const kartuKelas = [4, 5, 6, 0].map(k => {
    const pool = hitung(k), sudah = pool.filter(s => data.dilihat[s.id]).length;
    const nilai = sesiBaru(data).filter(r => r.kelas === k && (r.tingkat || "campuran") === data.tingkat).map(r => rekap(r).skor);
    return `<button class="pilih ${data.kelas === k ? "aktif" : ""}" data-aksi="kelas" data-nilai="${k}" aria-pressed="${data.kelas === k}">
      <strong>${NAMA_KELAS(k)}</strong><span class="pudar">${pool.length} soal · sudah dicoba ${sudah}</span>
      <span class="bar"><i style="width:${sudah / pool.length * 100}%"></i></span>
      <span class="pudar">Skor terbaik (${TINGKAT[data.tingkat].nama}): ${nilai.length ? Math.max(...nilai) : "–"}</span></button>`;
  }).join("");
  const s = data.sesi;
  const terbaik = d => sesiBaru(d).filter(r => (r.tingkat || "campuran") === data.tingkat).map(r => rekap(r).skor);
  const skor = terbaik(data), namaTingkat = TINGKAT[data.tingkat].nama;
  const kemajuan = i => {
    const n = MAPEL[i].soal.length, k = jumlahKuasai(i), p = jumlahPerlu(i);
    return `<span class="pudar">✅ ${k} benar · 🔁 ${p} perlu dipelajari</span>
      <span class="bar dua"><i class="kuasai" style="width:${k / n * 100}%"></i><i class="ulang" style="width:${p / n * 100}%"></i></span>`;
  };
  const kartuMapel = !BANYAK ? "" : MAPEL.map((m, i) => {
    const d = SIMPANAN[i];
    const nilai = terbaik(d);
    return `<button class="pilih ${m === M ? "aktif" : ""}" data-aksi="mapel" data-nilai="${i}" aria-pressed="${m === M}">
      <strong>${m.cfg.logo} ${m.cfg.mapel}</strong><span class="pudar">${m.soal.length} soal</span>
      ${kemajuan(i)}
      <span class="pudar">Skor terbaik (${namaTingkat}): ${nilai.length ? Math.max(...nilai) : "–"}</span>${d.sesi ? `<span class="label H">Belum selesai</span>` : ""}</button>`;
  }).join("");
  const langkah = [];
  const judulLangkah = t => `<h2>${BANYAK || CFG.kelas ? `${langkah.push(t)}. ` : ""}${t}</h2>`;
  let pilihan = "";
  if (BANYAK) pilihan += `${judulLangkah("Pilih mata pelajaran")}<div class="kisi-kelas">${kartuMapel}</div>`;
  if (CFG.kelas) pilihan += `${judulLangkah("Pilih kelas")}<div class="kisi-kelas">${kartuKelas}</div>`;
  else if (!BANYAK) pilihan += `<p class="pudar">Bank soal: <b>${M.soal.length}</b> · skor terbaik (${namaTingkat}) <b>${skor.length ? Math.max(...skor) : "–"}</b></p>
    <p>${kemajuan(0)}</p>`;
  pilihan += `${judulLangkah("Pilih tingkat soal")}<div class="kisi-kelas">${Object.entries(TINGKAT).map(([k, t]) =>
    `<button class="pilih ${data.tingkat === k ? "aktif" : ""}" data-aksi="tingkat" data-nilai="${k}" aria-pressed="${data.tingkat === k}"><strong>${t.ikon} ${t.nama}</strong><span class="pudar">${CFG.bacaan ? t.bacaan : t.ket}</span></button>`).join("")}</div>`;
  pilihan += judulLangkah("Pilih cara berlatih");
  app.innerHTML = `${peringatan()}
  ${s ? `<div class="kartu deret" style="justify-content:space-between;border-color:var(--kuning)">
      <div><b>Latihan belum selesai</b><div class="pudar">${[sebutan(s.kelas), tingkatSesi(s), `mode ${s.mode}`].filter(Boolean).join(" · ")} · soal ${s.idx + 1} dari ${s.soal.length}</div></div>
      <div class="deret"><button data-aksi="buang">Buang</button><button class="primer" data-aksi="lanjut">Lanjutkan</button></div></div>` : ""}
  <div class="kartu">
    <h1>${BANYAK ? "Siap berlatih? 🎯" : CFG.sapaan}</h1>
    <p class="pudar">Setiap sesi berisi ${JUMLAH} soal sesuai tingkat yang kamu pilih. Soal yang belum pernah muncul didahulukan.</p>
    <label class="deret">Nama kamu <input type="text" id="nama" maxlength="40" value="${esc(data.nama)}" placeholder="tulis nama"></label>
    ${pilihan}
    <div class="kisi-kelas">
      <button class="pilih ${data.mode === "latihan" ? "aktif" : ""}" data-aksi="mode" data-nilai="latihan" aria-pressed="${data.mode === "latihan"}"><strong>📘 Latihan</strong><span class="pudar">Periksa jawaban dan baca pembahasan per soal. Tanpa batas waktu.</span></button>
      <button class="pilih ${data.mode === "ujian" ? "aktif" : ""}" data-aksi="mode" data-nilai="ujian" aria-pressed="${data.mode === "ujian"}"><strong>⏱️ Simulasi ujian</strong><span class="pudar">Waktu ${DETIK_UJIAN / 60} menit. Skor dan pembahasan muncul di akhir.</span></button>
    </div>
    <p style="margin-top:1.2rem"><button class="primer" data-aksi="mulai" style="font-size:1.1rem;padding:.7rem 2rem">Mulai ${JUMLAH} soal →</button></p>
  </div>`;
  document.getElementById("nama").addEventListener("input", e => { data.nama = e.target.value.trim(); simpan(); });
}

/* ---------- kuis ---------- */
const htmlTabel = t => `<div class="gulir"><table class="data">${t.map(r => `<tr>${r.map(c => `<td>${teks(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
const htmlGambar = k => { const g = DB.img[k]; return `<figure><img src="${g.src}" width="${g.w}" alt="${esc(g.alt)}"></figure>`; };
function htmlBacaan(k) {
  const b = BACAAN[k];
  return `<article class="bacaan"><h3>${esc(b.judul)}</h3>${b.isi.split("\n\n").map(p => `<p>${teks(p)}</p>`).join("")}${b.tabel ? htmlTabel(b.tabel) : ""}${b.img ? htmlGambar(b.img) : ""}</article>`;
}
function htmlSoal(s) {
  const g = s.img && DB.img[s.img];
  return `${s.bc ? htmlBacaan(s.bc) : ""}<div class="stem">${teks(s.q)}</div>
  ${s.tabel ? `<div class="gulir"><table class="data">${s.tabel.map(r => `<tr>${r.map(c => `<td>${teks(c)}</td>`).join("")}</tr>`).join("")}</table></div>` : ""}
  ${g ? `<figure><img src="${g.src}" width="${g.w}" alt="${esc(g.alt)}"></figure>` : ""}`;
}
const PETUNJUK = {pg: "Pilih satu jawaban.", mc: "Pilih SEMUA jawaban yang benar (bisa lebih dari satu).", bs: "Tentukan Benar atau Salah untuk setiap pernyataan."};
function htmlJawab(x, j, terkunci) {
  const s = SOAL.get(x.id), mati = terkunci ? "disabled" : "";
  if (s.tipe === "bs") {
    return `<table class="bs">${s.o.map((p, i) => {
      const v = j ? j[i] : null;
      const kelas = terkunci && j ? (v === s.kunci[i] ? "benar" : "salah") : "";
      return `<tr class="${kelas}"><td>${teks(p)}${terkunci ? ` <b>(${s.kunci[i] ? "Benar" : "Salah"})</b>` : ""}</td><td class="pil">
        <button class="${v === true ? "dipilih" : ""}" aria-pressed="${v === true}" data-aksi="bs" data-i="${i}" data-nilai="1" ${mati}>Benar</button>
        <button class="${v === false ? "dipilih" : ""}" aria-pressed="${v === false}" data-aksi="bs" data-i="${i}" data-nilai="0" ${mati}>Salah</button></td></tr>`;
    }).join("")}</table>`;
  }
  return x.urut.map((asli, n) => {
    const dipilih = s.tipe === "pg" ? j === asli : !!j && j.includes(asli);
    const kunci = s.tipe === "pg" ? s.kunci === asli : s.kunci.includes(asli);
    const kelas = terkunci ? (kunci ? "benar" : dipilih ? "salah" : "") : dipilih ? "dipilih" : "";
    const tanda = terkunci ? (kunci ? " ✓" : dipilih ? " ✗" : "") : "";
    return `<button class="opsi ${s.tipe} ${kelas}" data-aksi="opsi" data-nilai="${asli}" aria-pressed="${dipilih}" ${mati}>
      <span class="huruf">${HURUF[n]}</span><span>${teks(s.o[asli])}${tanda}</span></button>`;
  }).join("");
}
const htmlLabel = s => `<span class="label">${esc(s.t)}</span> <span class="label ${s.l}">${s.l === "H" ? "HOTS" : "LOTS"}</span>`;

function tampilKuis() {
  if (!data.sesi) return tampilBeranda();
  ganti("kuis");
  gambarKuis();
  timer = setInterval(() => {
    const k = data.sesi;
    if (!k || document.hidden) return;
    k.detik++;
    simpan();
    if (k.mode === "ujian" && k.detik >= DETIK_UJIAN) {
      if (dialog.open) dialog.close();
      selesaikan();
      return tanya("Waktu habis", "Jawabanmu sudah dikumpulkan.", null, "Lihat hasil");
    }
    const el = document.getElementById("waktu");
    if (el) isiWaktu(el);
  }, 1000);
}
function isiWaktu(el) {
  const k = data.sesi, sisa = k.mode === "ujian" ? DETIK_UJIAN - k.detik : k.detik;
  el.textContent = jamTeks(sisa);
  el.classList.toggle("mepet", k.mode === "ujian" && sisa <= 300);
}
function gambarKuis() {
  const k = data.sesi, i = k.idx, x = k.soal[i], s = SOAL.get(x.id), j = k.jawab[i];
  const terkunci = !!k.cek[i];
  const jumlahJawab = k.soal.filter((y, n) => terjawab(SOAL.get(y.id), k.jawab[n])).length;
  const nomor = k.soal.map((y, n) => {
    const t = SOAL.get(y.id);
    const kelas = k.cek[n] ? (betul(t, k.jawab[n]) ? "benar" : "salah") : k.ragu[n] ? "ragu" : terjawab(t, k.jawab[n]) ? "terjawab" : "";
    const ket = {benar: "benar", salah: "salah", ragu: "ragu-ragu", terjawab: "terjawab", "": "belum dijawab"}[kelas];
    return `<button class="${kelas} ${n === i ? "kini" : ""}" data-aksi="ke" data-nilai="${n}" aria-label="Soal ${n + 1}, ${ket}">${n + 1}</button>`;
  }).join("");
  const umpan = terkunci ? `<div class="umpan ${betul(s, j) ? "benar" : "salah"}" role="status">
      <b>${betul(s, j) ? "Hebat, jawabanmu benar! 🎉" : "Belum tepat. Yuk pelajari caranya."}</b><div>${teks(s.b)}</div></div>` : "";
  isiHitung();
  app.innerHTML = `<div class="kuis">
    <section class="kartu">
      <div class="deret" style="justify-content:space-between"><b>${BANYAK ? `${CFG.mapel} · ` : ""}Soal ${i + 1} dari ${k.soal.length}</b><span>${htmlLabel(s)}${perlu(data, s.id) ? ` <span class="label tanda">🔁 Perlu dipelajari</span>` : ""}</span></div>
      ${htmlSoal(s)}
      <p class="pudar">${PETUNJUK[s.tipe]}</p>
      ${htmlJawab(x, j, terkunci)}
      ${umpan}
      ${!terkunci ? `<div class="alat">
        ${k.mode === "latihan" ? `<button class="periksa" data-aksi="periksa" ${terjawab(s, j) ? "" : "disabled"}>✔ Periksa jawaban</button>` : ""}
        <button data-aksi="ragu" aria-pressed="${!!k.ragu[i]}" style="${k.ragu[i] ? "background:var(--kuning-muda)" : ""}">🚩 Ragu-ragu</button>
      </div>` : ""}
      <div class="navsoal" role="group" aria-label="Pindah soal">
        <button class="mundur" data-aksi="ke" data-nilai="${i - 1}" ${i ? "" : "disabled"}>← Sebelumnya</button>
        <span class="posisi" aria-hidden="true">${i + 1}/${k.soal.length}</span>
        ${i < k.soal.length - 1 ? `<button class="maju" data-aksi="ke" data-nilai="${i + 1}">Berikutnya →</button>` : `<button class="akhir" data-aksi="selesai">Selesai ✓</button>`}
      </div>
    </section>
    <aside class="sisi kartu">
      <div class="deret" style="justify-content:space-between"><span class="pudar">${k.mode === "ujian" ? "Sisa waktu" : "Waktu"}</span><span class="waktu" id="waktu"></span></div>
      <div class="pudar">Terjawab ${jumlahJawab}/${k.soal.length}</div>
      <div class="bar"><i style="width:${jumlahJawab / k.soal.length * 100}%"></i></div>
      <div class="nomor">${nomor}</div>
      <button class="kumpul" data-aksi="selesai">Kumpulkan jawaban</button>
    </aside></div>`;
  isiWaktu(document.getElementById("waktu"));
}

/* ---------- hasil & riwayat ---------- */
const baris = ([nama, [b, n]]) => `<div class="baris"><span>${esc(nama)}</span><span class="bar"><i style="width:${b / n * 100}%"></i></span><span>${b}/${n}</span></div>`;
function tampilHasil(sesi, dariRiwayat) {
  ganti(dariRiwayat ? "riwayat" : "hasil");
  lihat = sesi; saringSalah = false;
  const r = rekap(sesi);
  const pesan = r.skor >= 85 ? "Luar biasa! 🌟" : r.skor >= 70 ? "Bagus, terus tingkatkan! 👍" : r.skor >= 50 ? "Lumayan. Pelajari soal yang keliru. 💪" : "Jangan menyerah, baca pembahasan lalu coba lagi. 🌱";
  const adaSalah = r.benar < r.n;
  app.innerHTML = `${peringatan()}
  <div class="kartu deret" style="gap:1.5rem">
    <div class="skor" style="--p:${r.skor}" role="img" aria-label="Skor ${r.skor}"><b>${r.skor}</b></div>
    <div><h1>${pesan}</h1>
      <div>${sesi.nama ? `<b>${esc(sesi.nama)}</b> · ` : ""}${sebutan(sesi.kelas)}${tingkatSesi(sesi) ? ` · Tingkat ${tingkatSesi(sesi)}` : ""} · ${tanggal(sesi.selesai)}</div>
      <div>✅ Benar <b>${r.benar}</b> · ❌ Salah <b>${r.salah}</b> · ⬜ Kosong <b>${r.kosong}</b> · ⏱️ ${jamTeks(sesi.detik)}</div>
    </div>
  </div>
  <div class="ringkas">
    <div class="kartu"><b>Tingkat soal</b>${Object.entries(r.level).map(baris).join("")}</div>
    <div class="kartu"><b>Materi</b>${Object.entries(r.topik).map(baris).join("")}</div>
  </div>
  <div class="deret">
    <button class="primer" data-aksi="baru">${JUMLAH} soal baru</button>
    ${adaSalah ? `<button data-aksi="ulang">Ulangi yang belum benar (${r.n - r.benar})</button>` : ""}
    <button data-aksi="unduh-hasil" data-nilai="docx">⬇ Unduh Word</button>
    <button data-aksi="unduh-hasil" data-nilai="html">⬇ Unduh HTML</button>
    <button data-aksi="unduh-hasil" data-nilai="zip">⬇ ZIP + gambar</button>
  </div>
  <div class="deret" style="justify-content:space-between"><h2>Pembahasan</h2>
    ${adaSalah ? `<button data-aksi="saring" aria-pressed="false">Tampilkan yang belum benar saja</button>` : ""}</div>
  <div id="tinjau"></div>`;
  isiTinjau();
}
function isiTinjau() {
  const sesi = lihat;
  document.getElementById("tinjau").innerHTML = sesi.soal.map((x, i) => {
    const s = SOAL.get(x.id), j = sesi.jawab[i], ok = betul(s, j);
    if (saringSalah && ok) return "";
    return `<details class="tinjau ${ok ? "" : "salah"}" data-i="${i}"><summary>${ok ? "✅" : terjawab(s, j) ? "❌" : "⬜"} Soal ${i + 1} — ${esc(ringkas(polos(s.q)))}</summary><div></div></details>`;
  }).join("");
  document.querySelectorAll("details.tinjau").forEach(d => d.addEventListener("toggle", () => {
    const isi = d.querySelector("div");
    if (!d.open || isi.innerHTML) return;
    const i = +d.dataset.i, x = sesi.soal[i], s = SOAL.get(x.id);
    isi.innerHTML = `${htmlLabel(s)}${htmlSoal(s)}${htmlJawab(x, sesi.jawab[i], true)}<div class="umpan" style="background:var(--utama-muda)"><b>Pembahasan</b><div>${teks(s.b)}</div></div>`;
  }));
}
function teksAktivitas(a) {
  const t = a.ulang || !TINGKAT[a.tingkat] ? "" : `, ${TINGKAT[a.tingkat].nama.toLowerCase()}`;
  if (a.jenis === "mulai") return `Mulai ${a.ulang ? "mempelajari ulang" : "latihan"} ${a.n} soal (${a.mode}${t})`;
  if (a.jenis === "selesai") return `Selesai${a.ulang ? " mempelajari ulang" : t && ` tingkat ${t.slice(2)}`}: skor ${a.skor} (benar ${a.benar} dari ${a.n})`;
  if (a.jenis === "unduh") return `Mengunduh ${a.file}`;
  return "Membuang sesi yang belum selesai";
}
function tampilRiwayat() {
  ganti("riwayat");
  const r = MAPEL.flatMap((m, i) => SIMPANAN[i].riwayat.map((s, n) => ({c: m.cfg, i, n, s, skor: rekap(s).skor})))
    .sort((a, b) => b.s.selesai - a.s.selesai);
  const log = MAPEL.flatMap((m, i) => SIMPANAN[i].aktivitas.map(a => ({c: m.cfg, a}))).sort((a, b) => b.a.t - a.a.t);
  const rata = d => Math.round(d.reduce((a, x) => a + x.skor, 0) / d.length);
  const perMapel = MAPEL.flatMap((m, i) => Object.entries(TINGKAT).map(([k, t]) =>
    [`${BANYAK ? m.cfg.mapel + " " : ""}${t.nama}`, r.filter(x => x.i === i && x.s.jenis !== "ulang" && (x.s.tingkat || "campuran") === k)])).filter(([, d]) => d.length);
  const kolom = BANYAK ? "Mapel" : CFG.kelas ? "Kelas" : "";
  const dikerjakan = r.reduce((a, {s}) => a + s.soal.filter((x, i) => terjawab(SOAL.get(x.id), s.jawab[i])).length, 0);
  const menit = Math.round(r.reduce((a, x) => a + x.s.detik, 0) / 60);
  const hari = new Set([...log.map(x => x.a.t), ...r.map(x => x.s.selesai)].map(t => new Date(t).toDateString())).size;
  const angka = [["Sesi selesai", r.length], ["Soal dikerjakan", dikerjakan], ["Menit belajar", menit], ["Hari aktif", hari]];
  app.innerHTML = `${peringatan()}<div class="kartu"><h1>Riwayat latihan</h1>
    ${!r.length && !log.length ? `<p>Belum ada latihan.</p><button class="primer" data-aksi="beranda">Mulai berlatih</button>` : `
    <div class="angka">${angka.map(([t, v]) => `<div><b>${v}</b><span class="pudar">${t}</span></div>`).join("")}</div>
    ${perMapel.length ? `<p class="pudar">Rata-rata skor: ${perMapel.map(([nama, d]) => `${nama} <b>${rata(d)}</b> (${d.length} sesi)`).join(" · ")}. Latihan ulang tidak dihitung.</p>` : ""}
    ${r.length ? `<table class="daftar"><tr><th>Waktu</th>${kolom ? `<th>${kolom}</th>` : ""}<th class="sembunyi">Nama / mode</th><th>Skor</th><th></th></tr>
    ${r.map(({c, i, n, s, skor}) => `<tr><td>${tanggal(s.selesai)}</td>${kolom ? `<td>${BANYAK ? sebutan(s.kelas, c) : NAMA_KELAS(s.kelas, c)}</td>` : ""}<td class="sembunyi">${esc(s.nama || "–")} · ${s.mode}${s.jenis === "ulang" ? " · pelajari lagi" : ""}</td>
      <td><b>${skor}</b><div class="pudar">${tingkatSesi(s) || "Ulang"}</div></td><td><button data-aksi="buka" data-nilai="${i}:${n}">Lihat</button></td></tr>`).join("")}</table>` : ""}
    <details class="log"><summary>Catatan aktivitas (${log.length})</summary>
      <ul>${log.slice(0, 100).map(({c, a}) => `<li><span class="pudar">${tanggal(a.t)}</span> ${BANYAK ? `<b>${c.mapel}</b> · ` : ""}${esc(teksAktivitas(a))}</li>`).join("")}</ul></details>
    <p><button data-aksi="hapus">Hapus semua riwayat</button></p>`}
  </div>`;
}
function tampilPelajari() {
  ganti("pelajari");
  const daftar = M.soal.filter(s => perlu(data, s.id)).sort((a, b) => data.status[b.id].t - data.status[a.id].t);
  const pemilih = !BANYAK ? "" : `<div class="deret">${MAPEL.map((m, i) => `<button class="${m === M ? "primer" : ""}" aria-pressed="${m === M}" data-aksi="mapel-pelajari" data-nilai="${i}">${m.cfg.logo} ${m.cfg.mapel} (${jumlahPerlu(i)})</button>`).join("")}</div>`;
  app.innerHTML = `${peringatan()}<div class="kartu"><h1>Pelajari lagi</h1>
    <p class="pudar">Soal yang jawaban terakhirnya belum benar, termasuk yang dikosongkan. Tandanya hilang setelah soal itu dijawab benar.</p>
    ${pemilih}
    ${daftar.length ? `<p><button class="primer" data-aksi="latih-ulang">Kerjakan ulang ${Math.min(JUMLAH, daftar.length)} soal →</button></p>`
      : `<p>Tidak ada soal yang perlu dipelajari di ${CFG.mapel}. ${Object.keys(data.status).length ? "Bagus! 🌟" : "Kerjakan latihan dulu di Beranda."}</p>`}
  </div>
  ${daftar.map(s => `<details class="tinjau salah" data-id="${s.id}"><summary>🔁 ${esc(ringkas(polos(s.q)))} <span class="pudar">· ${esc(s.t)} · belum benar ${data.status[s.id].salah}×</span></summary><div></div></details>`).join("")}`;
  app.querySelectorAll("details.tinjau").forEach(d => d.addEventListener("toggle", () => {
    const isi = d.querySelector("div");
    if (!d.open || isi.innerHTML) return;
    const s = SOAL.get(d.dataset.id), x = {id: s.id, urut: s.o.map((_, n) => n)};
    const pilihan = s.tipe === "bs" ? `<ul>${s.o.map(p => `<li>${teks(p)}</li>`).join("")}</ul>`
      : `<ol type="A">${s.o.map(p => `<li>${teks(p)}</li>`).join("")}</ol>`;
    isi.innerHTML = `${htmlLabel(s)}${htmlSoal(s)}<p class="pudar">${PETUNJUK[s.tipe]}</p>${pilihan}
      <details class="jawaban"><summary>Lihat jawaban dan pembahasan</summary>${htmlJawab(x, null, true)}<div class="umpan" style="background:var(--utama-muda)"><b>Pembahasan</b><div>${teks(s.b)}</div></div></details>`;
  }));
}
function tampilUnduh() {
  ganti("unduh");
  app.innerHTML = `<div class="kartu"><h1>Unduh soal</h1>
    <p class="pudar">Untuk dicetak atau dibagikan. Gambar dan rumus ikut tersimpan di dalam file.</p>
    <p class="deret">${BANYAK ? `<label>Mata pelajaran <select id="u-mapel">${MAPEL.map((m, i) => `<option value="${i}" ${m === M ? "selected" : ""}>${m.cfg.mapel}</option>`).join("")}</select></label>` : ""}
    <label ${CFG.kelas ? "" : "hidden"}>Kelas <select id="u-kelas"><option value="4">Kelas 4</option><option value="5">Kelas 5</option><option value="6">Kelas 6</option><option value="0">Semua kelas</option></select></label>
    <label>Tingkat <select id="u-tingkat">${Object.entries(TINGKAT).reverse().map(([k, t]) => `<option value="${k}">${t.nama}</option>`).join("")}</select></label>
    <label>Isi <select id="u-isi"><option value="paket">Paket ${JUMLAH} soal acak</option><option value="bank">Seluruh bank soal</option></select></label></p>
    <p><label><input type="checkbox" id="u-kunci" checked> Sertakan kunci jawaban dan pembahasan</label></p>
    <div class="deret"><button class="primer" data-aksi="unduh-soal" data-nilai="docx">⬇ Word (.docx)</button>
    <button data-aksi="unduh-soal" data-nilai="html">⬇ HTML (bisa dicetak ke PDF)</button>
    <button data-aksi="unduh-soal" data-nilai="zip">⬇ ZIP (Word + HTML + file gambar)</button></div>
    <p class="pudar">Gambar sudah tertanam di dalam file Word dan HTML. Untuk mengedit, pilih Word. File HTML dibuka di peramban, jangan di Word.</p></div>`;
  document.getElementById("u-kelas").value = CFG.kelas ? data.kelas : 0;
  document.getElementById("u-tingkat").value = data.tingkat;
  if (BANYAK) document.getElementById("u-mapel").addEventListener("change", e => {
    const isi = document.getElementById("u-isi").value, kunci = document.getElementById("u-kunci").checked;
    pilihMapel(+e.target.value);
    tampilUnduh();
    document.getElementById("u-isi").value = isi;
    document.getElementById("u-kunci").checked = kunci;
    fokus("#u-mapel");
  });
}

/* ---------------------------------------------------------------- dialog */
function tanya(judul, isi, lanjut, labelYa, labelBatal = "Batal", utamakanBatal = false) {
  dialog.innerHTML = `<h2 style="margin-top:0">${esc(judul)}</h2><p>${esc(isi)}</p>
    <div class="deret" style="justify-content:flex-end">${lanjut ? `<button id="d-batal" class="${utamakanBatal ? "primer" : ""}">${esc(labelBatal)}</button>` : ""}<button class="${utamakanBatal ? "" : "primer"}" id="d-ya">${esc(labelYa)}</button></div>`;
  dialog.showModal();
  dialog.querySelector("#d-ya").onclick = () => { dialog.close(); if (lanjut) lanjut(); };
  const batal = dialog.querySelector("#d-batal");
  if (batal) batal.onclick = () => dialog.close();
  if (batal && utamakanBatal) batal.focus();
}

/* ---------------------------------------------------------------- dokumen unduhan */
// Dokumen disusun sekali sebagai daftar blok, lalu ditulis ke HTML atau DOCX.
function susunDokumen({judul, info, paket, sesi, kunci}) {
  const B = [{j: "h1", t: judul}, {j: "p", t: info}];
  paket.forEach((x, i) => {
    const s = SOAL.get(x.id);
    if (s.bc && (!i || SOAL.get(paket[i - 1].id).bc !== s.bc)) {
      const b = BACAAN[s.bc];
      let akhir = i;
      while (akhir + 1 < paket.length && SOAL.get(paket[akhir + 1].id).bc === s.bc) akhir++;
      B.push({j: "h2", t: `Bacalah teks berikut untuk menjawab soal ${i + 1}${akhir > i ? `–${akhir + 1}` : ""}.`},
             {j: "p", t: b.judul, tebal: true, lanjut: true}, ...b.isi.split("\n\n").map(t => ({j: "p", t})));
      if (b.tabel) B.push({j: "tabel", baris: b.tabel});
      if (b.img) B.push({j: "img", k: b.img});
    }
    const awal = B.length;
    B.push({j: "h2", t: `Soal ${i + 1}`}, {j: "p", t: s.q});
    if (s.tabel) B.push({j: "tabel", baris: s.tabel});
    if (s.img) B.push({j: "img", k: s.img});
    B.push({j: "p", t: PETUNJUK[s.tipe], miring: true});
    if (s.tipe === "bs") B.push({j: "tabel", lebar: true, baris: [["Pernyataan", "Benar", "Salah"], ...s.o.map(p => [p, "☐", "☐"])]});
    else x.urut.forEach((a, n) => B.push({j: "p", t: `${HURUF[n]}. ${s.o[a]}`, inden: true}));
    for (let n = awal; n < B.length - 1; n++) B[n].lanjut = true;
  });
  if (kunci) {
    B.push({j: "h1", t: "Kunci Jawaban dan Pembahasan", baru: true});
    paket.forEach((x, i) => {
      const s = SOAL.get(x.id);
      const huruf = daftar => daftar.map(a => HURUF[x.urut.indexOf(a)]).sort().join(", ");
      const bsTeks = v => s.o.map((_, n) => `${n + 1}) ${v[n] === true ? "Benar" : v[n] === false ? "Salah" : "–"}`).join("; ");
      const tulis = v => s.tipe === "bs" ? bsTeks(v) : huruf(s.tipe === "pg" ? [v] : v);
      let t = `${i + 1}. Kunci: ${tulis(s.kunci)}  [${s.t}, ${s.l === "H" ? "HOTS" : "LOTS"}]`;
      if (sesi) {
        const j = sesi.jawab[i];
        t += `\nJawaban siswa: ${terjawab(s, j) ? tulis(j) : "(kosong)"} ${betul(s, j) ? "✓ benar" : "✗ belum benar"}`;
      }
      B.push({j: "p", t: `${t}\n${s.b}`});
    });
  }
  return B;
}
function keHTML(judul, B) {
  const isi = B.map(b => {
    if (b.j === "h1") return `<h1${b.baru ? ' class="baru"' : ""}>${esc(b.t)}</h1>`;
    if (b.j === "h2") return `<h2>${esc(b.t)}</h2>`;
    if (b.j === "img") { const g = DB.img[b.k]; return `<p><img src="${g.src}" width="${g.w}" alt="${esc(g.alt)}" style="max-width:100%;height:auto"></p>`; }
    if (b.j === "tabel") return `<table>${b.baris.map(r => `<tr>${r.map(c => `<td>${teks(c)}</td>`).join("")}</tr>`).join("")}</table>`;
    return `<p style="${b.tebal ? "font-weight:bold;" : ""}${b.inden ? "margin:.2em 0 .2em 1.5em;" : ""}${b.miring ? "font-style:italic;color:#555" : ""}">${teks(b.t)}</p>`;
  }).join("\n");
  return `<!DOCTYPE html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(judul)}</title>
<style>body{font:12pt/1.5 Cambria,Georgia,serif;max-width:720px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:16pt}h2{font-size:12pt;margin:1.4em 0 .3em;break-after:avoid}table{border-collapse:collapse}td{border:1px solid #666;padding:3px 10px}img.eq{display:inline-block}p{break-inside:avoid}.baru{break-before:page}@media print{body{margin:0}}</style>
<body>${isi}</body></html>`;
}

/* ---- DOCX (ZIP tanpa kompresi, ditulis langsung di peramban) ---- */
const TABEL_CRC = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = d => { let c = 0xffffffff; for (const b of d) c = TABEL_CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(berkas) {
  const enc = new TextEncoder(), bagian = [], pusat = [];
  let ofs = 0, besarPusat = 0;
  for (const [nama, isi] of berkas) {
    const n = enc.encode(nama), d = typeof isi === "string" ? enc.encode(isi) : isi, crc = crc32(d);
    const kepala = (sig, panjang, mulai) => {
      const h = new DataView(new ArrayBuffer(panjang));
      h.setUint32(0, sig, true);
      h.setUint16(mulai, 20, true); h.setUint16(mulai + 2, 0x0800, true);
      h.setUint16(mulai + 8, 0x21, true);
      h.setUint32(mulai + 10, crc, true); h.setUint32(mulai + 14, d.length, true); h.setUint32(mulai + 18, d.length, true);
      h.setUint16(mulai + 22, n.length, true);
      return h;
    };
    const lokal = kepala(0x04034b50, 30, 4), c = kepala(0x02014b50, 46, 6);
    c.setUint16(4, 20, true); c.setUint32(42, ofs, true);
    bagian.push(new Uint8Array(lokal.buffer), n, d);
    pusat.push(new Uint8Array(c.buffer), n);
    ofs += 30 + n.length + d.length; besarPusat += 46 + n.length;
  }
  const akhir = new DataView(new ArrayBuffer(22));
  akhir.setUint32(0, 0x06054b50, true);
  akhir.setUint16(8, berkas.length, true); akhir.setUint16(10, berkas.length, true);
  akhir.setUint32(12, besarPusat, true); akhir.setUint32(16, ofs, true);
  const semua = [...bagian, ...pusat, new Uint8Array(akhir.buffer)];
  const hasil = new Uint8Array(semua.reduce((t, b) => t + b.length, 0));
  semua.reduce((t, b) => (hasil.set(b, t), t + b.length), 0);
  return hasil;
}
const bytesDariURI = u => Uint8Array.from(atob(u.slice(u.indexOf(",") + 1)), c => c.charCodeAt(0));
function keDOCX(B) {
  const media = new Map();
  let idGambar = 0;
  const gbr = (key, src, cx, cy, alt, turun) => {
    if (!media.has(key)) media.set(key, {rid: `rId${media.size + 1}`, src});
    const n = ++idGambar, rid = media.get(key).rid;
    return `<w:r>${turun ? `<w:rPr><w:position w:val="-${turun}"/></w:rPr>` : ""}<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Gambar ${n}" descr="${esc(alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="${key}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  };
  const PT = 12, EMU_PT = 12700;
  const run = (s, rPr) => s.split(/(⟦e\d+⟧|\n)/).map(p => {
    if (p === "\n") return "<w:r><w:br/></w:r>";
    const m = p.match(/^⟦(e\d+)⟧$/);
    if (m) { const e = DB.eq[m[1]]; return gbr(m[1], e.src, Math.round(e.w * PT * EMU_PT), Math.round(e.h * PT * EMU_PT), e.alt, Math.round(e.d * PT * 2)); }
    return p ? `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(p)}</w:t></w:r>` : "";
  }).join("");
  const par = (isi, pPr = "") => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ""}${isi}</w:p>`;
  const tepi = ["top", "left", "bottom", "right", "insideH", "insideV"].map(s => `<w:${s} w:val="single" w:sz="6" w:color="666666"/>`).join("");
  const badan = B.map(b => {
    if (b.j === "h1") return par(run(b.t, '<w:b/><w:sz w:val="32"/>'), `${b.baru ? "<w:pageBreakBefore/>" : ""}<w:spacing w:after="160"/>`);
    if (b.j === "h2") return par(run(b.t, "<w:b/>"), '<w:keepNext/><w:spacing w:before="240"/>');
    if (b.j === "img") { const g = DB.img[b.k], w = Math.min(g.w * .85, 560); return par(gbr(b.k, g.src, Math.round(w * 9525), Math.round(w * g.h / g.w * 9525), g.alt, 0), `${b.lanjut ? "<w:keepNext/>" : ""}<w:jc w:val="center"/>`); }
    if (b.j === "tabel") {
      const kolom = b.baris[0].length;
      const lebar = i => b.lebar ? (i ? 900 : 7000) : Math.floor(8800 / kolom);
      return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:jc w:val="center"/><w:tblBorders>${tepi}</w:tblBorders></w:tblPr><w:tblGrid>${b.baris[0].map((_, i) => `<w:gridCol w:w="${lebar(i)}"/>`).join("")}</w:tblGrid>${b.baris.map(r => `<w:tr>${r.map((c, i) => `<w:tc><w:tcPr><w:tcW w:w="${lebar(i)}" w:type="dxa"/></w:tcPr>${par(run(c), (b.lanjut ? "<w:keepNext/>" : "") + (b.lebar && !i ? "" : '<w:jc w:val="center"/>'))}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl>${par("", b.lanjut ? "<w:keepNext/>" : "")}`;
    }
    return par(run(b.t, b.miring ? '<w:i/><w:color w:val="555555"/>' : b.tebal ? "<w:b/>" : ""), (b.lanjut ? "<w:keepNext/>" : "") + (b.inden ? '<w:ind w:left="425"/>' : ""));
  }).join("");
  const W = "http://schemas.openxmlformats.org/";
  const dok = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${W}wordprocessingml/2006/main" xmlns:r="${W}officeDocument/2006/relationships" xmlns:wp="${W}drawingml/2006/wordprocessingDrawing" xmlns:a="${W}drawingml/2006/main" xmlns:pic="${W}drawingml/2006/picture"><w:body>${badan}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const gaya = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${W}wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Cambria" w:hAnsi="Cambria" w:cs="Cambria"/><w:sz w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`;
  const rel = (id, jenis, target) => `<Relationship Id="${id}" Type="${W}officeDocument/2006/relationships/${jenis}" Target="${target}"/>`;
  const rels = isi => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${W}package/2006/relationships">${isi}</Relationships>`;
  const M = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
  return zip([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${W}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${M}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${M}styles+xml"/></Types>`],
    ["_rels/.rels", rels(rel("rId1", "officeDocument", "word/document.xml"))],
    ["word/document.xml", dok],
    ["word/styles.xml", gaya],
    ["word/_rels/document.xml.rels", rels([...media].map(([k, m]) => rel(m.rid, "image", `media/${k}.png`)).join("") + rel("rIdGaya", "styles", "styles.xml"))],
    ...[...media].map(([k, m]) => [`word/media/${k}.png`, bytesDariURI(m.src)]),
  ]);
}
function unduh(nama, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const TIPE = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  html: "text/html",
  zip: "application/zip",
};
// File gambar terpisah, diberi nama menurut nomor soal pada dokumen.
function berkasGambar(paket) {
  const sudah = new Set();
  return paket.flatMap((x, i) => {
    const s = SOAL.get(x.id), no = String(i + 1).padStart(3, "0"), hasil = [];
    const b = s.bc && !sudah.has(s.bc) && BACAAN[s.bc];
    if (s.bc) sudah.add(s.bc);
    if (b && b.img) hasil.push([`gambar/bacaan-soal-${no}.png`, bytesDariURI(DB.img[b.img].src)]);
    if (s.img) hasil.push([`gambar/soal-${no}.png`, bytesDariURI(DB.img[s.img].src)]);
    return hasil;
  });
}
function simpanDokumen(namaFile, judul, blok, format, paket) {
  const isi = format === "docx" ? keDOCX(blok)
    : format === "html" ? keHTML(judul, blok)
    : zip([[`${namaFile}.docx`, keDOCX(blok)], [`${namaFile}.html`, keHTML(judul, blok)], ...berkasGambar(paket)]);
  unduh(`${namaFile}.${format}`, new Blob([isi], {type: TIPE[format]}));
}

/* ---------------------------------------------------------------- aksi */
const AKSI = {
  beranda: tampilBeranda, riwayat: tampilRiwayat, unduh: tampilUnduh, lanjut: tampilKuis,
  pelajari: () => {
    // bila mapel aktif sudah bersih, buka mapel pertama yang masih punya tanda
    const i = MAPEL.findIndex((_, n) => jumlahPerlu(n));
    if (i >= 0 && !jumlahPerlu(MAPEL.indexOf(M))) pilihMapel(i);
    tampilPelajari();
  },
  "mapel-pelajari": v => { pilihMapel(+v); tampilPelajari(); fokus(`[data-aksi=mapel-pelajari][data-nilai="${v}"]`); },
  "latih-ulang": () => {
    // yang paling lama tidak dikerjakan didahulukan; soal sebacaan tetap berdampingan
    const daftar = M.soal.filter(s => perlu(data, s.id)).sort((a, b) => data.status[a.id].t - data.status[b.id].t)
      .slice(0, JUMLAH).sort((a, b) => (a.bc || "").localeCompare(b.bc || ""));
    const go = () => mulai(daftar, data.kelas, "latihan", undefined, "ulang");
    data.sesi ? tanya("Mulai sesi ulang?", "Latihan yang belum selesai akan dibuang.", go, "Mulai") : go();
  },
  mapel: v => { pilihMapel(+v); tampilBeranda(); fokus(`[data-aksi=mapel][data-nilai="${v}"]`); },
  kelas: v => { data.kelas = +v; simpan(); tampilBeranda(); },
  mode: v => { data.mode = v; simpan(); tampilBeranda(); fokus(`[data-aksi=mode][data-nilai="${v}"]`); },
  tingkat: v => { data.tingkat = v; simpan(); tampilBeranda(); fokus(`[data-aksi=tingkat][data-nilai="${v}"]`); },
  mulai: () => {
    const go = () => mulai(paketSoal(data.kelas, data.tingkat), data.kelas, data.mode, data.tingkat);
    data.sesi ? tanya("Mulai sesi baru?", "Latihan yang belum selesai akan dibuang.", go, "Mulai baru") : go();
  },
  buang: () => tanya("Buang latihan?", "Jawaban pada sesi ini akan hilang.", () => { catatAktivitas("buang"); data.sesi = null; simpan(); tampilBeranda(); }, "Buang"),
  ke: (v, el) => {
    data.sesi.idx = +v; simpan(); gambarKuis();
    window.scrollTo(0, 0);                    // soal baru selalu terbaca dari atas
    if (el && el.classList) fokus(`.navsoal .${el.classList.contains("mundur") ? "mundur" : "maju"}:not(:disabled)`);
  },
  opsi: v => {
    const k = data.sesi, s = SOAL.get(k.soal[k.idx].id), n = +v;
    if (k.cek[k.idx]) return;
    if (s.tipe === "pg") k.jawab[k.idx] = n;
    else {
      const a = k.jawab[k.idx] || [];
      k.jawab[k.idx] = a.includes(n) ? a.filter(z => z !== n) : [...a, n];
    }
    simpan(); gambarKuis(); fokus(`[data-aksi=opsi][data-nilai="${n}"]`);
  },
  bs: (v, el) => {
    const k = data.sesi, i = +el.dataset.i;
    if (k.cek[k.idx]) return;
    const a = k.jawab[k.idx] || SOAL.get(k.soal[k.idx].id).o.map(() => null);
    a[i] = v === "1";
    k.jawab[k.idx] = a;
    simpan(); gambarKuis(); fokus(`[data-aksi=bs][data-i="${i}"][data-nilai="${v}"]`);
  },
  ragu: () => { const k = data.sesi; k.ragu[k.idx] = !k.ragu[k.idx]; simpan(); gambarKuis(); },
  periksa: () => {
    const k = data.sesi, s = SOAL.get(k.soal[k.idx].id);
    k.cek[k.idx] = true; delete k.ragu[k.idx];
    catat(data, s.id, betul(s, k.jawab[k.idx]), Date.now());
    simpan(); gambarKuis();
  },
  selesai: () => {
    const k = data.sesi;
    const belum = k.soal.filter((x, i) => !terjawab(SOAL.get(x.id), k.jawab[i])).length;
    const ragu = Object.values(k.ragu).filter(Boolean).length;
    const isi = belum ? `Masih ada ${belum} soal yang belum dijawab${ragu ? ` dan ${ragu} soal ragu-ragu` : ""}.` : ragu ? `Ada ${ragu} soal yang masih ragu-ragu.` : "Semua soal sudah dijawab.";
    tanya("Kumpulkan jawaban?", isi, selesaikan, "Kumpulkan", "Kembali mengerjakan", belum + ragu > 0);
  },
  baru: () => {
    const k = lihat.kelas, mode = lihat.mode, t = lihat.tingkat || data.tingkat;
    const go = () => mulai(paketSoal(k, t), k, mode, t);
    data.sesi ? tanya("Mulai sesi baru?", "Latihan yang belum selesai akan dibuang.", go, "Mulai baru") : go();
  },
  ulang: () => {
    const sesi = lihat;
    const salah = sesi.soal.filter((x, i) => !betul(SOAL.get(x.id), sesi.jawab[i])).map(x => SOAL.get(x.id));
    const go = () => mulai(salah, sesi.kelas, "latihan", undefined, "ulang");
    data.sesi ? tanya("Mulai sesi ulang?", "Latihan yang belum selesai akan dibuang.", go, "Mulai") : go();
  },
  saring: (v, el) => {
    saringSalah = !saringSalah;
    el.textContent = saringSalah ? "Tampilkan semua soal" : "Tampilkan yang belum benar saja";
    el.setAttribute("aria-pressed", saringSalah);
    isiTinjau();
  },
  buka: v => {
    const [i, n] = v.split(":").map(Number);
    pilihMapel(i);
    tampilHasil(data.riwayat[n], true);
  },
  hapus: () => tanya("Hapus semua riwayat?", `Skor, aktivitas, dan tanda soal ${BANYAK ? "pada semua mata pelajaran " : ""}akan dihapus.`, () => {
    SIMPANAN.forEach((d, i) => { d.riwayat = []; d.dilihat = {}; d.status = {}; d.aktivitas = []; tulisSimpan(MAPEL[i].cfg.kunci, d); });
    tampilRiwayat();
  }, "Hapus"),
  "unduh-hasil": v => {
    const s = lihat, r = rekap(s);
    const judul = CFG.kelas ? `Hasil Latihan TKA ${CFG.mapel} — ${NAMA_KELAS(s.kelas)}` : `Hasil Latihan ${CFG.mapel} SD${SERI}`;
    const blok = susunDokumen({judul, info: `Nama: ${s.nama || "-"}${tingkatSesi(s) ? `\nTingkat: ${tingkatSesi(s)}` : ""}\nTanggal: ${tanggal(s.selesai)}\nSkor: ${r.skor} (benar ${r.benar} dari ${r.n})`, paket: s.soal, sesi: s, kunci: true});
    const nama = `hasil-${CFG.berkas}-${CFG.kelas ? (s.kelas || "campuran") + "-" : ""}skor-${r.skor}`;
    simpanDokumen(nama, judul, blok, v, s.soal);
    catatAktivitas("unduh", {file: `${nama}.${v}`}); simpan();
  },
  "unduh-soal": v => {
    const k = +document.getElementById("u-kelas").value, semua = document.getElementById("u-isi").value === "bank";
    const t = document.getElementById("u-tingkat").value;
    const daftar = semua ? M.soal.filter(s => (!k || s.k === k) && (!LEVEL[t] || s.l === LEVEL[t])) : paketSoal(k, t);
    const jenis = semua ? "Bank Soal" : "Latihan";
    const judul = CFG.kelas ? `${jenis} TKA ${CFG.mapel} SD — ${k ? NAMA_KELAS(k) : "Kelas 4–6"}` : `${jenis} ${CFG.mapel} SD${SERI}`;
    const tambahan = LEVEL[t] ? ` (${TINGKAT[t].nama})` : "";
    const blok = susunDokumen({judul: judul + tambahan, info: `Nama: ______________________${CFG.kelas ? "   Kelas: ______" : ""}\nJumlah soal: ${daftar.length}`, paket: daftar.map(s => ({id: s.id, urut: urutanOpsi(s)})), kunci: document.getElementById("u-kunci").checked});
    const nama = `soal-${CFG.berkas}-${CFG.kelas ? (k || "semua") + "-" : ""}${semua ? "bank" : "paket"}${LEVEL[t] ? `-${t}` : ""}`;
    simpanDokumen(nama, judul + tambahan, blok, v, daftar);
    catatAktivitas("unduh", {file: `${nama}.${v}`}); simpan();
  },
};
function fokus(sel) { const el = app.querySelector(sel); if (el) el.focus({preventScroll: true}); }
document.addEventListener("click", e => {
  const el = e.target.closest("[data-aksi]");
  if (el && !el.disabled) AKSI[el.dataset.aksi](el.dataset.nilai, el);
});
document.addEventListener("keydown", e => {
  if (layar !== "kuis" || !data.sesi || dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = data.sesi, x = k.soal[k.idx], s = SOAL.get(x.id);
  if (e.key === "ArrowRight" && k.idx < k.soal.length - 1) AKSI.ke(k.idx + 1);
  else if (e.key === "ArrowLeft" && k.idx > 0) AKSI.ke(k.idx - 1);
  else if (s.tipe !== "bs" && e.key.length === 1) {
    const n = "abcde".indexOf(e.key.toLowerCase());
    if (n >= 0 && n < x.urut.length) AKSI.opsi(x.urut[n]);
  }
});

tampilBeranda();
})();
