# Wadah interlock

Generator wadah 3D parametrik yang saling mengunci, siap cetak 3D. Buka `index.html` langsung di peramban: satu berkas, tanpa internet.

- `src/shapes.js`: 18 bentuk alas dan peran tiap sisi (jantan/betina)
- `src/layout.js`: penyusunan modul tanpa tumpang tindih
- `src/geo.js`: benda padat (Manifold CSG), kait, tutup, kunci, pelat dasar, kupon uji
- `src/view.js`, `src/app.js`, `src/template.html`: panggung three.js dan antarmuka
- `src/export.js`: STL, 3MF, OBJ, SVG, ZIP, dan penataan meja cetak

```bash
npm install
```

```bash
npm run build
```

`npm test` memeriksa semua kombinasi bentuk dan kait: padat, tidak bertabrakan, dan terkunci.
