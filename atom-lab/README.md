# AtomLab: simulasi teori atom SMP–SMA

Satu file HTML (`index.html`) berisi 7 simulasi interaktif. Berjalan offline tanpa koneksi internet.

| Simulasi | Konsep | Fase |
|---|---|---|
| Model atom Dalton | Reaksi menata ulang atom; kekekalan massa; perbandingan tetap | E · SMA 10 |
| Model atom Thomson | Sinar katode dibelokkan medan listrik dan magnet; elektron bermuatan negatif | E · SMA 10 |
| Model atom Rutherford | Hamburan partikel alfa; inti kecil padat; model Thomson vs Rutherford | E · SMA 10 |
| Model atom Bohr | Tingkat energi Eₙ = −13,6/n² eV; serapan dan pancaran foton; spektrum garis | E · SMA 10 |
| Model mekanika kuantum | Orbital sebagai peluang posisi elektron (1s–3d), grafik peluang jarak | F · SMA 11 |
| Partikel penyusun atom | Proton, neutron, elektron; A = Z + N; isotop dan ion | D–E · SMP–SMA |
| Konfigurasi elektron | Aufbau, Hund, Pauli; kulit dan subkulit; letak di tabel periodik (Z 1–36) | F · SMA 11 |

Setiap simulasi punya satu salah paham sasaran, 4 misi yang tercentang otomatis, dan catatan konsep. Beranda memuat linimasa model atom, tabel analisis, rumus kunci, dan kuis 8 soal.

Ukuran inti, jari-jari lintasan, dan kecepatan partikel tidak digambar berskala. Label Fase adalah perkiraan.

## Membangun ulang

```bash
npm ci
npm run build
```

Sumber ada di `src/` (`core.js`, `labA.js`–`labC.js`, `main.js`, `template.html`). `build.mjs` menggabungkannya dan menyisipkan font Plus Jakarta Sans.
