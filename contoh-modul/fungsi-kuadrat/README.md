# Modul interaktif: Fungsi Kuadrat (SMA kelas X)

- `index.html`: **modul siap pakai, satu berkas**. Applet GeoGebra sudah tertanam (srcdoc). Bisa dibuka
  langsung dari disk, dikirim, atau diunggah ke LMS. Butuh internet untuk memuat GeoGebra.
- `template.html` + `applets/`: sumber untuk diedit. Setelah mengubahnya, bangun ulang dengan:

```bash
python3 ../../geogebra-applet/skills/geogebra-applet/scripts/inline_iframes.py template.html -o index.html
```
