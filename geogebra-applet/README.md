# geogebra-applet (plugin skill)

Skill untuk membuat applet GeoGebra interaktif yang siap di-embed lewat iframe ke modul/LMS/web.
Bawaan: hanya layar utama. Sidebar, keyboard, toolbar, menu, dan tombol-tombol lain bisa dinyalakan.

- `skills/geogebra-applet/SKILL.md`: petunjuk skill
- `skills/geogebra-applet/scripts/ggbapplet.py`: generator (Python standar)
- `skills/geogebra-applet/scripts/preview.js`: uji & tangkapan layar (Playwright)
- `skills/geogebra-applet/references/`: ringkasan dokumentasi resmi GeoGebra (parameter, API, toolbar) dan resep

Pasang: zip folder ini, lalu unggah sebagai plugin di claude.ai.
- `skills/geogebra-applet/scripts/inline_iframes.py`: jadikan laman modul satu berkas HTML mandiri (iframe → srcdoc)
