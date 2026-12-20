---
name: "geogebra-applet"
description: Membuat applet GeoGebra interaktif (grafik fungsi, geometri, slider, 3D, atau aktivitas geogebra.org lewat material_id) sebagai halaman HTML mandiri yang siap di-embed lewat iframe ke modul interaktif, LMS (Moodle/Google Sites), atau situs web. Bawaan hanya menampilkan layar utama (Graphics View); sidebar aljabar, keyboard virtual, toolbar, menu, tombol zoom/layar penuh/reset, dan tabel nilai bisa dinyalakan. Responsif, dan punya jembatan postMessage agar halaman induk bisa mengendalikan atau membaca applet. Gunakan saat pengguna minta applet GeoGebra, embed GeoGebra, iframe GeoGebra, grafik interaktif, atau GeoGebra untuk modul/LKS digital/web.
---

# Applet GeoGebra Siap-Embed (iframe)

Skill ini membuat **applet GeoGebra interaktif** yang bisa ditanam ke laman web atau modul.
Generatornya `scripts/ggbapplet.py` (hanya Python standar). Hasilnya satu folder:

| Berkas | Isi |
|---|---|
| `index.html` | Halaman applet mandiri. Isinya memenuhi iframe/jendela dan ikut berubah ukuran. **Inilah yang dijadikan `src` iframe.** |
| `embed.html` | Potongan kode `<iframe>` responsif (dengan `aspect-ratio`) untuk ditempel ke modul. |
| `embed-inline.html` | Snippet iframe **mandiri** (`srcdoc`): halaman applet ditanam di dalam iframe, tanpa berkas lain. |
| `demo.html` | Contoh laman modul yang memuat iframe, plus panel uji postMessage. |

Mesin GeoGebra dimuat **oleh browser pembaca** dari `https://www.geogebra.org/apps/deployggb.js`
(sesuai dokumentasi resmi *GeoGebra Apps Embedding*). Jadi pembaca butuh internet, kecuali
memakai bundle offline (lihat §6). Membuat berkas tidak memerlukan jaringan.

> Dokumentasi rujukan (diringkas di `references/`): GeoGebra Apps Embedding, GeoGebra App
> Parameters, GeoGebra Apps API, dan perintah SetPerspective.

---

## 1. Alur kerja

1. Tentukan isi: perintah GeoGebra (bahasa **Inggris**, misalnya `Polygon`, `Slider`, `Circle`), jendela koordinat, warna, dan
   objek yang dikunci atau disembunyikan. Pilihan lain: `material_id` dari geogebra.org, atau berkas `.ggb`.
2. Tentukan UI. **Bawaannya hanya layar utama.** Nyalakan yang diminta pengguna saja (§3).
3. Jalankan generator (§2).
4. **Uji** dengan `scripts/preview.js` jika jaringan ke `www.geogebra.org` tersedia (§7). Periksa
   `errors` kosong dan lihat tangkapan layarnya.
5. Serahkan folder, lalu jelaskan cara meng-embed (§5). Bila applet harus di-host, ingatkan bahwa
   `index.html` perlu diunggah ke hosting (GitHub Pages, Netlify, server sekolah, dan sebagainya), lalu `--embed-src` diisi URL-nya.

## 2. Cara menjalankan

```bash
S=<folder skill ini>/scripts
# Paling sederhana: hanya layar utama
python3 $S/ggbapplet.py --title "Parabola" \
  --cmd 'a=Slider(-3,3,0.1); a=1; f(x)=a*x^2; V=Vertex(f)' \
  --window -5 5 -2 8 --color f:biru -o parabola

# Dengan sidebar aljabar + keyboard virtual + toolbar
python3 $S/ggbapplet.py --cmd 'f(x)=sin(x)' --sidebar --keyboard --toolbar -o sinus

# Dari file spesifikasi JSON (disarankan untuk applet yang rumit)
python3 $S/ggbapplet.py --spec applet.json -o keluaran

# Aktivitas geogebra.org: halaman sendiri, atau iframe resmi geogebra.org saja
python3 $S/ggbapplet.py --material-id RHYH3UQ8 -o materi
python3 $S/ggbapplet.py --material-id RHYH3UQ8 --official-iframe --zoom-buttons -o materi
```

stdout berisi satu baris JSON: `{"out", "files", "commands", "iframe_src"}`.
Gunakan tanda kutip tunggal di shell. Perintah dipisah `;` atau baris baru (titik koma di
dalam kurung atau tanda kutip tidak memisah). Baris yang diawali `#` diabaikan.

### Spesifikasi JSON (`--spec`)
Semua kunci opsional; kunci yang tidak dikenal ditolak. Argumen CLI menimpa isi spec.

```json
{
  "title": "Garis berat segitiga",
  "app": "classic",
  "commands": ["A=(0,0)", "B=(6,0)", "C=(2,4)", "t=Polygon(A,B,C)", "G=Centroid(t)"],
  "window": [-1, 7, -1, 5],
  "window_mode": "fit",
  "colors": {"t": "jingga", "G": "merah"},
  "fix": ["B"], "hide": [], "line_thickness": {"t": 6},
  "grid": false, "axes": true,
  "sidebar": false, "keyboard": false, "toolbar": false,
  "watch": ["G"],
  "width": 800, "height": 500
}
```

## 3. Pilihan tampilan (bawaan: semua MATI = hanya layar utama)

| Opsi CLI / kunci spec | Efek | Parameter GeoGebra |
|---|---|---|
| `--sidebar` / `sidebar` | Algebra View di samping kiri (memakai perspektif `AG`) | `perspective`, `showAlgebraInput` |
| `--input` / `input` | Baris input saja. Di classic letaknya di bawah. | `showAlgebraInput`, `algebraInputPosition` |
| `--keyboard` / `keyboard` | Keyboard matematika muncul saat input diketuk (otomatis menyalakan input) | `showKeyboardOnFocus:"auto"` |
| `--toolbar` / `toolbar` | Toolbar alat konstruksi | `showToolBar` |
| `--custom-toolbar "0 \| 1 501 \| 15"` | Toolbar hanya berisi alat tertentu (lihat `references/toolbar.md`) | `customToolBar` |
| `--menu` / `menu` | Menu bar | `showMenuBar` |
| `--stylebar` | Style bar | `allowStyleBar` |
| `--zoom-buttons` | Tombol home/zoom +/− | `showZoomButtons` |
| `--fullscreen-button` | Tombol layar penuh | `showFullscreenButton` |
| `--reset-button` | Ikon reset di pojok kanan atas | `showResetIcon` |
| `--table` | Tabel nilai (app graphing) | `SetPerspective("+Table")` |
| `--perspective "AG"` | Atur tata letak manual (`G` grafik, `A` aljabar, `T` 3D, `S` spreadsheet, `C` CAS, `D` grafik 2; `/` = atas-bawah) | `perspective` |
| `--full-ui` | Nyalakan semua UI di atas | – |

Interaksi:

| Opsi | Bawaan | Arti |
|---|---|---|
| `--no-pan-zoom` | geser/zoom **aktif** | Matikan geser kanvas dan zoom dengan roda/cubit |
| `--right-click` | mati | Menu klik kanan & dialog properti |
| `--label-drag` | mati | Label objek bisa digeser |
| `--capture 4` | 3 | Ambang sentuh untuk memilih objek; 4–5 lebih mudah dipakai di HP |
| `--grid 0/1`, `--axes 0/1` | bawaan app | Grid dan sumbu |
| `--axis-labels x y` | – | Label sumbu |
| `--play-button` | mati | Tampilkan pratinjau + tombol play; applet baru dimuat saat diklik (hemat bandwidth bila ada banyak applet di satu laman) |

Lain-lain: `--app` (`classic` *bawaan*, `graphing`, `geometry`, `3d`, `suite`, `scientific`,
`evaluator`, `notes`), `--view 3d`, `--language` (bawaan `id`), `--width/--height` (ukuran
dasar/rasio), `--no-responsive` (ukuran tetap), `--rounding 2` atau `4s`, `--scale 1.2`,
`--bg`, `--border-color`, `--border-radius`, `--aspect 16/9`.

**Kenapa bawaannya `classic`?** Tata letak app ini paling patuh pada `perspective`, sehingga "hanya
layar utama" terjamin. App modern (`graphing`, `geometry`, `3d`) juga didukung: skrip memanggil
`setPerspective` di `appletOnLoad` untuk menutup sidebar-nya. Catatan: pada `graphing` dengan
`--sidebar`, ikon keyboard kecil selalu tampil di sidebar (bawaan GeoGebra).

## 4. Isi konstruksi

- **Perintah**: sintaks input bar GeoGebra versi Inggris, misalnya `f(x)=x^2-1`, `A=(1,2)`, `c=Circle(A,3)`,
  `a=Slider(0,5,0.1)`, `Text("Luas = "+Area(t),(1,4))`, `SetCaption(A,"Puncak")`,
  `SetConditionToShowObject(...)`, `ShowLabel(A,false)`. Perintah gaya (`SetColor`, `SetLineThickness`,
  `SetFixed`, `SetVisibleInView`, `SetLabelMode`, dll.) boleh ditulis langsung. Contoh pola untuk
  modul ada di `references/recipes.md`.
- **Jendela** `--window xmin xmax ymin ymax` (3D: tambah `zmin zmax`).
  `window_mode`: `fit` (bawaan) menjaga area itu **selalu terlihat penuh dengan skala x = y** di
  ukuran iframe berapa pun, dan ditata ulang saat resize. `exact` memasang batas persis; skala x≠y
  boleh (cocok untuk grafik `sin` dengan y sempit).
- **Gaya**: `--color nama:warna` (nama Indonesia/Inggris atau hex), `--hide`, `--fix` (dikunci,
  tak bisa dipilih), `line_thickness`.
- **Berkas**: `--material-id ID`, `--filename url.ggb` (dimuat saat runtime, relatif terhadap
  `index.html`), atau `--ggb file.ggb` (ditanam sebagai base64, jadi tidak perlu berkas terpisah).
  Perintah tambahan tetap dijalankan setelah file dimuat.
- **JS tambahan**: `--on-load-js 'api.setAnimating("a",true); api.startAnimation();'`
  (variabel `api` = GeoGebra Apps API, lihat `references/api.md`).

## 5. Meng-embed ke modul / web

> **PENTING — berkas lokal.** Iframe `src="applets/a1/index.html"` hanya jalan jika folder applet
> ikut terbawa di samping laman. Bila laman dibuka dari dalam zip, disalin sendirian, dikirim lewat
> WA/email, atau ditempel ke LMS, iframe tampil kosong dengan ikon "dokumen sedih".
> **Bawaan yang aman untuk modul: hasilkan SATU berkas HTML mandiri.** Caranya: tulis laman dengan
> `src` relatif seperti biasa (sebagai template), lalu jalankan
> `python3 scripts/inline_iframes.py template.html -o index.html`. Setiap iframe lokal diubah
> menjadi `srcdoc`. Laman tetap butuh internet untuk memuat GeoGebra.
> Untuk satu applet saja, pakai isi `embed-inline.html`.

1. Unggah folder (minimal `index.html`) ke hosting, atau taruh di samping halaman modul.
2. Tempel isi `embed.html`, dengan `src` diganti URL `index.html`. Untuk itu jalankan ulang dengan
   `--embed-src https://…/parabola/index.html` supaya snippet langsung benar.

```html
<div style="position:relative;width:100%;max-width:800px;aspect-ratio:4/3;margin:1em auto;">
  <iframe src="https://contoh.id/parabola/index.html" title="Parabola"
    style="position:absolute;inset:0;width:100%;height:100%;border:0;"
    loading="lazy" allow="fullscreen" allowfullscreen scrolling="no"></iframe>
</div>
```

- Applet mengisi iframe dan menyesuaikan ukuran saat iframe berubah, karena `api.setSize`
  dipanggil saat resize dan `disableAutoScale` aktif.
- LMS yang hanya menerima iframe ke situs tertentu: pakai `--official-iframe` dengan `material_id`
  (URL `https://www.geogebra.org/material/iframe/id/...`). Kekurangannya, tidak ada perintah
  tambahan atau postMessage.
- Tanpa iframe: isi `<script>` di `index.html` juga bisa disalin langsung ke halaman (div `#ggb-element`).

### Jembatan postMessage (bawaan aktif, matikan dengan `--no-bridge`)
Halaman induk dapat mengendalikan applet di dalam iframe:

```js
const fr = document.querySelector("iframe");
fr.contentWindow.postMessage({ ggb: "setValue", args: ["a", 2], id: 1 }, "*");
fr.contentWindow.postMessage({ ggb: "evalCommand", args: ["P=(1,1)"], id: 2 }, "*");
window.addEventListener("message", (e) => {
  if (e.data?.source !== "ggb-applet") return;
  // {type:"ready"} | {type:"result", id, method, result|error}
  // {type:"update", name, objType, value, text, x?, y?}   ← untuk objek di --watch
});
```

Hanya metode dalam daftar aman yang diizinkan (evalCommand, setValue, getValue, setCoords,
setVisible, setColor, reset, undo, …; lihat `SAFE` di `index.html`). Metode lain dijawab dengan
`error`. Batasi asal pesan dengan `--allowed-origins https://modul.sekolah.id`.
`--watch a P` mengirim event `update` setiap kali objek itu berubah. Gunakan ini untuk umpan
balik ("titik sudah di puncak!"), penilaian, atau sinkronisasi dengan teks modul.

## 6. Offline / versi terkunci

Unduh *GeoGebra Math Apps Bundle* (`https://download.geogebra.org/package/geogebra-math-apps-bundle`),
taruh foldernya di samping `index.html`, lalu:

```bash
python3 $S/ggbapplet.py ... --deploy-js GeoGebra/deployggb.js --codebase GeoGebra/HTML5/5.0/web3d/
```

Untuk mengunci versi CDN: `--codebase https://www.geogebra.org/apps/5.4.907.0/web3d`.

## 7. Uji & pratinjau

```bash
NODE_PATH=$(npm root -g) node $S/preview.js parabola parabola.png 900 600            # index.html
NODE_PATH=$(npm root -g) node $S/preview.js parabola demo.png 1000 900 demo.html     # via iframe
```

Keluarannya JSON `{ready, objects, errors}`. `errors` berisi perintah yang gagal (`[ggb] perintah gagal: …`).
Periksa tangkapan layarnya dengan Read. Perlu Playwright/Chromium dan akses jaringan ke
`www.geogebra.org`/`cdn.geogebra.org`. Jika diblokir, minta izin host itu atau lewati uji ini dan
sampaikan bahwa applet belum diuji di browser.

## 8. Aturan & jebakan

- Nama perintah **harus bahasa Inggris** (`Polygon`, bukan `Poligon`), meskipun `language` = `id`.
- Perintah skrip (`SetColor`, `SetCaption`, `ShowLabel`, `StartAnimation`, …) tetap berjalan meski
  `evalCommand` mengembalikan `false`. Generator tidak melaporkannya sebagai gagal.
- Desimal memakai titik (`0.5`), dan argumen dipisah koma.
- `Slider(min,max,langkah)` lalu `a=1` = mengatur nilai awal slider (slider tetap ada).
- Objek bantu yang tidak perlu dilihat: `--hide`. Objek yang tidak boleh digeser siswa: `--fix`.
- Jangan menyalakan UI yang tidak diminta. Default layar bersih lebih cocok untuk modul.
- Untuk HP: `--capture 4` dan ukuran dasar landscape 4:3 atau 16:10.
- Jangan menaruh `</script` di perintah atau JS (skrip menolaknya).
