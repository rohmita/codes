// Menggabungkan semuanya (three.js, font, data) menjadi satu index.html.
// Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true,
  write: false, target: 'es2020', legalComments: 'none',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const font = (fam, w, f) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync('node_modules/' + f).toString('base64')}) format("woff2")}`;
const at = '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-';
const fonts = [
  font('Unbounded', '200 900', '@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2'),
  font('Atkinson', 400, at + '400-normal.woff2'),
  font('Atkinson', 700, at + '700-normal.woff2'),
].join('\n');
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__CSS__*/', () => readFileSync('src/style.css', 'utf8'))
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__APP__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
