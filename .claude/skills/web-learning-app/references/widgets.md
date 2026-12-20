# Katalog pola simulasi

Pilih pola yang paling dekat dengan **mekanisme** konsep, lalu sesuaikan. Setiap pola punya kondisi selesai yang terukur yang memanggil `api.done()`.

Daftar isi:
1. Slider + visual langsung (misi nilai target)
2. Stepper + objek yang bereaksi (timbangan SVG)
3. Seret-kelompokkan (`dragSort`)
4. Prosedur dengan tombol jebakan + log langkah
5. Grafik/koordinat SVG yang digambar ulang
6. Simulasi acak berulang (peluang, eksperimen)
7. Animasi berbasis waktu (fisika, proses)
8. Morf istilah (beri nama)
9. Tantangan kilat (`challenge`)
10. Ide pemetaan per mata pelajaran

---

## 1. Slider + visual langsung

Cocok untuk: ekspresi, fungsi, persen, pecahan, konsentrasi, harga, sudut.

```js
init(r,api){
  let won=false;const sl=$('#x',r);
  const draw=()=>{
    const x=+sl.value, v=2*x+3;                       // model sebenarnya
    $('#s',r).innerHTML=/* gambar yang dihitung dari x */'';
    $('#val',r).innerHTML=`2 × <b style="color:var(--a)">${x}</b> + 3 = <b>${v}</b>`;
    if(v===15){fb($('#f',r),'ok','✓ …penjelasan…');if(!won){won=true;api.attempt('k',true);api.done()}}
    else fb($('#f',r),'hint',v<15?'Masih kurang.':'Sudah lewat.');   // petunjuk arah, bukan jawaban
  };
  sl.addEventListener('input',draw);draw();
}
```
HTML: `<span class="goal">🎯 Misi: …</span>`, `.strip` untuk visual, `<input type="range">`, `.val`, `.fb`.

## 2. Stepper + objek yang bereaksi (timbangan)

Cocok untuk: persamaan, keseimbangan gaya, momen, stoikiometri, neraca.

Teknik inti: bangun SVG sekali, lalu ubah **CSS transform** pada grup supaya bertransisi halus. `transform-origin` dalam koordinat viewBox.

```js
function Balance(host){
  host.innerHTML=`<svg viewBox="0 0 600 312" role="img" aria-label="Timbangan">
   <rect x="210" y="294" width="180" height="14" rx="7" fill="var(--mute)"/>
   <polygon points="300,74 270,296 330,296" fill="var(--mute)"/>
   <g class="beam" style="transform-origin:300px 71px;transition:transform .7s cubic-bezier(.3,1.4,.5,1)">
     <rect x="80" y="64" width="440" height="14" rx="7" fill="var(--mute)"/></g>
   ${[-1,1].map(s=>`<g class="pan" data-s="${s}" style="transition:transform .7s cubic-bezier(.3,1.4,.5,1)">
     <path d="M0 0 L-76 132 M0 0 L76 132" stroke="var(--mute)" stroke-width="2" fill="none"/>
     <path d="M-84 132 h168 a84 20 0 0 1 -168 0z" fill="var(--blue)"/><g class="items"></g></g>`).join('')}
   <circle cx="300" cy="71" r="10" fill="var(--pink)"/></svg>`;
  const pans=[...host.querySelectorAll('.pan')],beam=host.querySelector('.beam');
  return {set(itemsL,itemsR,wL,wR){                 // items: string SVG yang sudah diposisikan di atas piring (y < 132)
    const a=Math.max(-13,Math.min(13,(wR-wL)*3.2)),rad=a*Math.PI/180;
    beam.style.transform=`rotate(${a}deg)`;
    pans.forEach((p,i)=>{const s=+p.dataset.s;
      p.style.transform=`translate(${300+s*220*Math.cos(rad)}px,${71+s*220*Math.sin(rad)}px)`;
      p.querySelector('.items').innerHTML=i?itemsR:itemsL});
    return a;}};
}
```
Tumpuk item 4 per baris, jarak 36px, baris naik dari y=114. Kotak variabel: `rect` 32×32 rx 7 warna `--a`; satuan: `circle r=15` warna `--b` dengan teks "1". Contoh lengkap: `examples/aljabar.html`.

Stepper: `<div class="stepper"><button class="btn ghost">−</button><div class="big"></div><button class="btn ghost">+</button></div>`.

## 3. Seret-kelompokkan

Cocok untuk: suku sejenis, klasifikasi makhluk hidup, jenis kata, unsur/senyawa, sumber energi, bilangan genap/ganjil, benua.

```js
dragSort(r,{
  items:[{label:'x',cat:'x'},{label:'1',cat:'u',cls:'b'}],   // cls 'b' = warna objek kedua
  trays:[{cat:'x',name:'Suku x'},{cat:'u',name:'Konstanta'}],
  out:$('#f',r),
  wrongMsg:(it,cat)=>'x dan 1 bukan suku sejenis.',          // jelaskan MENGAPA salah
  // Jangan mewarnai item menurut kategori jawabannya kecuali warna itu memang bagian konsep (x vs 1);
  // kalau tidak, warnanya membocorkan jawaban.
  onDone(){ fb(...); /* lalu munculkan pertanyaan lanjutan, mis. mc(...) */ }
});
```
Taruh `<div data-dragsort></div>` di body tempat widget muncul. Mendukung seret pointer (sentuh/mouse), ketuk-lalu-ketuk, dan keyboard (Enter).

## 4. Prosedur dengan tombol jebakan + log

Cocok untuk: menyelesaikan persamaan, langkah reaksi, algoritma, menyusun kalimat, langkah pembuktian.

Pola:
- State model (`L`, `R`, …) + fungsi `draw()` yang menurunkan semua tampilan dari state.
- 2-3 tombol operasi benar (`.btn`), **satu tombol jebakan** (`.btn.warn`) yang melanggar aturan.
- Jebakan: ubah state → `draw()` memperlihatkan akibat (miring/merah/≠) → `api.attempt(key,false)` → setelah 1.6 detik kembalikan state + `fb(...,'hint','…aturannya…')`. Kunci tombol selama animasi (`busy`).
- Tombol yang tidak berlaku saat ini dinonaktifkan atau memberi alasan ("Singkirkan koin dulu…").
- `<ul class="log">` mencatat setiap langkah: `<li><b>2x = 8</b><span>−3 di kedua sisi</span></li>`.
- Tombol "Ulangi dari awal" (`.btn.ghost`).

## 5. Grafik/koordinat SVG

Cocok untuk: y = mx + c, fungsi kuadrat, gerak lurus (s-t, v-t), penawaran-permintaan, transformasi geometri.

- SVG `viewBox="-10 -10 20 20"` dengan `transform="scale(1,-1)"` pada grup data agar sumbu y ke atas; teks digambar di luar grup tersebut.
- Grid tiap 1 satuan `stroke:var(--line)`, sumbu `stroke:var(--mute)`.
- Garis/kurva milik variabel utama berwarna `--a`, target/titik sasaran `--pink`, data pembanding `--b`.
- Misi: "buat garis melewati kedua titik pink" → cek dengan toleransi.
- Titik yang bisa diseret: `circle r=0.5` dengan pointer events, konversi koordinat pakai `svg.getScreenCTM().inverse()`.

## 6. Simulasi acak berulang

Cocok untuk: peluang, hukum bilangan besar, sampling, genetika (persilangan), peluruhan.

- Tombol "Lempar 1×", "10×", "1000×". Hitung dengan model acak sungguhan.
- Tampilkan batang frekuensi relatif (HTML `div` dengan lebar %) + garis putus di nilai teoretis.
- Minta prediksi **sebelum** menjalankan (pilihan ganda), lalu bandingkan.
- Kondisi selesai: total percobaan ≥ N dan pelajar menjawab pertanyaan refleksi.

## 7. Animasi berbasis waktu

Cocok untuk: gerak, gaya & percepatan, gelombang, rangkaian listrik (arus sebagai titik bergerak), difusi, siklus air.

- `requestAnimationFrame` dengan `dt` nyata; model fisika sederhana (Euler) dalam satuan SI, lalu skala ke piksel.
- Tombol Mulai/Jeda/Ulang; parameter lewat slider dikunci saat berjalan atau diperbarui langsung.
- Grafik kecil yang tergambar bersamaan (posisi/kecepatan) memperkuat hubungan representasi.
- Hentikan loop saat langkah berganti: simpan id rAF dan batalkan di awal `init` berikutnya (mis. variabel global `stopAnim`).
- Hormati `prefers-reduced-motion`: tampilkan keadaan akhir + tombol langkah demi langkah.

## 8. Morf istilah

Untuk langkah "beri nama": `<div class="morph"><div class="mbox">?</div><span class="arrow">→</span><div class="mbox var">x</div></div>` dengan `.mbox` 72px warna `--a` dan animasi putar Y. Lalu panel berisi bentuk formal (`.eq`) + 1 soal cepat (`num`/`mc`).

CSS (tambahkan bila dipakai):
```css
.morph{display:flex;align-items:center;justify-content:center;gap:16px;margin:14px 0}
.mbox{width:72px;height:72px;border-radius:16px;background:var(--a);box-shadow:inset 0 -6px 0 var(--ad);color:#fff;display:grid;place-items:center;font-size:38px;font-weight:700}
.mbox.var{font-style:italic;animation:flip 2.4s infinite}
@keyframes flip{0%,40%{transform:rotateY(0)}50%,90%{transform:rotateY(360deg)}}
.arrow{font-size:30px;color:var(--mute)}
```

## 9. Tantangan kilat

```js
init(r,api){challenge(r,{n:5,api,make(){
  const a=rnd(2,6),x=rnd(1,9),b=rnd(1,12),c=a*x+b;           // bangun dari JAWABAN agar selalu bersih
  return{q:`${a}<span class="va">x</span> + <span class="vb">${b}</span> = ${c}`,ans:x,
         ok:`${c} − ${b} = ${c-b}, lalu ${c-b} : ${a} = ${x}.`,hint:`kurangi ${b} dulu, lalu bagi ${a}.`}}})}
```
Selalu bangkitkan soal **dari jawabannya** agar hasilnya bilangan bulat yang wajar.

## 10. Pemetaan mata pelajaran → pola

| Topik | Teka-teki pembuka | Simulasi inti | Jebakan/miskonsepsi |
|---|---|---|---|
| Pecahan | pizza dibagi | slider jumlah potongan, tumpuk dua pita | menjumlah pembilang & penyebut langsung |
| Gradien | tangga mana lebih curam | slider m, c pada grafik | mengira c mengubah kemiringan |
| Peluang | tebak hasil 10 lemparan | lempar 1-1000× | "sudah 5× angka, pasti gambar" |
| Pythagoras | panjang tangga ke jendela | seret sudut, persegi di tiap sisi | berlaku untuk segitiga non-siku |
| Statistika | gaji rata-rata kantor | seret titik data, tambah pencilan | mean selalu mewakili |
| Hukum Newton | dorong kereta | gaya, massa, gesekan + grafik v-t | benda berhenti karena "gaya habis" |
| Rangkaian listrik | nyalakan lampu | susun seri/paralel | arus "habis" di lampu pertama |
| Reaksi kimia | timbang sebelum-sesudah | setarakan atom dengan stepper koefisien | mengubah indeks, bukan koefisien |
| Fotosintesis | tanaman di kotak gelap | slider cahaya, CO₂, air → laju | tanaman "makan tanah" |
| Penawaran-permintaan | harga tiket konser | geser kurva, titik keseimbangan | harga naik = permintaan naik |
| Jenis kata | kalimat acak | seret kata ke kategori | kata sama, fungsi beda |
| Algoritma | urutkan kartu | tukar dua kartu, hitung langkah | urutan langkah tidak penting |
