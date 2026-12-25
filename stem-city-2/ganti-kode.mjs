// Mengganti kode AI: npm run kode -- KODEBARU   lalu   npm run build
import { writeFileSync } from 'node:fs';
import { sidik } from './src/kunci.js';
const k = process.argv[2]; if (!k) { console.error('Tulis kodenya, misalnya: npm run kode -- KODEBARU'); process.exit(1); }
writeFileSync('src/sidik.js', `export const SIDIK = '${sidik(k)}';\n`); console.log('Kode diganti. Sekarang jalankan npm run build.');
