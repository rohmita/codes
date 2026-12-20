# Ringkasan GeoGebra App Parameters (yang dipakai generator)

Sumber: dokumentasi resmi *GeoGebra App Parameters* (repo geogebra/integration).

| Parameter | Nilai | Keterangan |
|---|---|---|
| appName | classic, graphing, geometry, 3d, suite, scientific, evaluator, notes | Bawaan GeoGebra: classic |
| width, height | px | Wajib, kecuali memakai scaleContainerClass |
| material_id / filename / ggbBase64 | – | Sumber konstruksi |
| perspective | string SetPerspective ("G", "AG", "T", "S/G", …) | Hanya untuk awal kosong |
| showToolBar, showMenuBar, showAlgebraInput, showResetIcon | bool | Bawaan false |
| customToolBar | string | Lihat toolbar.md |
| algebraInputPosition | algebra, top, bottom | Letak input bar |
| showKeyboardOnFocus | false, true, auto | Keyboard virtual |
| detachKeyboard / detachedKeyboardParent | true/false/auto, selector | Tempat menempel keyboard |
| keyboardType | scientific, normal, notes | Untuk evaluator |
| showZoomButtons, showFullscreenButton, showAnimationButton | bool | Tombol di kanvas |
| allowStyleBar | bool | Style bar |
| enableRightClick, enableLabelDrags, enableShiftDragZoom | bool | Interaksi |
| enableUndoRedo, enableFileFeatures | bool | |
| enable3d, enableCAS | bool | Mode ujian |
| errorDialogsActive | bool | Dialog error |
| capturingThreshold | int (3) | Kepekaan pilih objek; 4–5 untuk sentuh |
| language, country | ISO | "id" = Indonesia |
| borderColor, borderRadius | hex, px | Bingkai |
| scale, allowUpscale, autoHeight, scaleContainerClass | – | Penskalaan otomatis |
| disableAutoScale | bool | (deployggb.js) matikan skala otomatis; dipakai mode responsif |
| playButton | bool | Pratinjau + tombol play |
| preventFocus | bool | Jangan ambil fokus saat mulai |
| rounding | "2", "4s", "10r" | Pembulatan |
| randomize, randomSeed | bool, int | Bilangan acak |
| transparentGraphics | bool | Latar Graphics transparan |
| showSuggestionButtons, showStartTooltip, showToolBarHelp | bool | |
| buttonShadows, buttonRounding, buttonBorderColor | – | Gaya tombol GeoGebra |
| appletOnLoad | function(api) | Dijalankan setelah siap |
| id | string | Nama variabel global API (bawaan ggbApplet) |
| useBrowserForJS, disableJavaScript | bool | Skrip dari file |
| featureSet, showExamHeader | – | Mode ujian |

## Kode iframe resmi geogebra.org (`--official-iframe`)
`https://www.geogebra.org/material/iframe/id/<ID>/width/<W>/height/<H>/border/<hex>/` diikuti pasangan:
rc (klik kanan, zoom, edit), ai (input bar), sdz (shift-drag zoom), smb (menu), stb (toolbar),
stbh (bantuan toolbar), ld (geser label), sri (ikon reset), ctl (tombol play), sfsb (tombol layar
penuh; iframe perlu `allowfullscreen`), szb (tombol zoom), asb (style bar). Nilainya `true`/`false`.
Bahasa UI mengikuti bahasa browser.

## Perspektif (SetPerspective)
A Algebra · B Probability · C CAS · D Graphics 2 · G Graphics · L Construction protocol ·
P Properties · S Spreadsheet · T 3D. Huruf berdampingan = kiri-kanan, `/` = atas-bawah,
misalnya "AG", "S/G", "S/(GA)". Gunakan `+X`/`-X` untuk membuka/menutup satu view. Di app modern ada
juga `+Tools`, `+Table`, dan `-Tools`.
