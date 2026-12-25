// Merakit satu berkas HTML yang berjalan luring: three.js, fon, gaya, dan permainan ditanam semua.
// Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const js = (await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true,
  write: false, target: 'es2020', legalComments: 'none', charset: 'utf8',
})).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const fonts = [
  ['Unbounded', 700, 'unbounded/files/unbounded-latin-700-normal.woff2'],
  ['Atkinson', 400, 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-400-normal.woff2'],
  ['Atkinson', 700, 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff2'],
].map(([f, w, p]) => `@font-face{font-family:"${f}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${
  readFileSync('node_modules/@fontsource/' + p).toString('base64')}) format("woff2")}`).join('\n');

const html = readFileSync('src/index.html', 'utf8')
  .replace('/*GAYA*/', () => fonts + '\n' + readFileSync('src/style.css', 'utf8'))
  .replace('/*PERMAINAN*/', () => js);
writeFileSync('STEM-7-CYBER.html', html);
console.log('STEM-7-CYBER.html', (html.length / 1024).toFixed(0) + ' KB');
