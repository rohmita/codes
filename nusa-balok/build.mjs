// Menggabungkan kode, Three.js, dan font menjadi satu berkas HTML yang jalan tanpa internet.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const akar = dirname(fileURLToPath(import.meta.url));
const baca = (p) => readFileSync(join(akar, p));

const font = (keluarga, berkas, tebal) =>
  `@font-face{font-family:'${keluarga}';font-weight:${tebal};font-display:block;src:url(data:font/woff2;base64,${baca(`node_modules/@fontsource/${berkas}`).toString('base64')}) format('woff2')}`;

const fonts = [
  font('Baloo 2', 'baloo-2/files/baloo-2-latin-700-normal.woff2', 700),
  font('Baloo 2', 'baloo-2/files/baloo-2-latin-800-normal.woff2', 800),
  font('Atkinson Hyperlegible', 'atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2', 400),
  font('Atkinson Hyperlegible', 'atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2', 700),
].join('\n');

const hasil = await build({
  entryPoints: [join(akar, 'src/main.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: ['es2020'],
  write: false,
  legalComments: 'none',
});
const js = hasil.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const lisensi = `<!--
Nusa Balok — dibuat oleh @mtamim.
Memuat Three.js (MIT, © three.js authors), font Baloo 2 dan Atkinson Hyperlegible (SIL OFL 1.1).
-->`;
const html = baca('src/template.html').toString()
  .replace('<!DOCTYPE html>', () => '<!DOCTYPE html>\n' + lisensi)
  .replace('/*FONTS*/', () => fonts)
  .replace('/*JS*/', () => js);

mkdirSync(join(akar, 'dist'), { recursive: true });
writeFileSync(join(akar, 'dist/nusa-balok.html'), html);
console.log(`dist/nusa-balok.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
