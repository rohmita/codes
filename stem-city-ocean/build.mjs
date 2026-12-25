// index.html adalah versi pertama dan sengaja tidak disentuh lagi.
const HASIL = 'STEM-City-OCEAN-v2.html';
// Membuat satu berkas HTML luring: three.js, huruf, gaya, dan kode tertanam.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const res = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'none' });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const fonts = [['Baloo 2', 700, 'baloo-2/files/baloo-2-latin-700-normal'], ['Baloo 2', 800, 'baloo-2/files/baloo-2-latin-800-normal'],
  ['Lexend', 400, 'lexend/files/lexend-latin-400-normal'], ['Lexend', 600, 'lexend/files/lexend-latin-600-normal']]
  .map(([f, w, p]) => `@font-face{font-family:"${f}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${p}.woff2`).toString('base64')}) format("woff2")}`).join('\n');
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__CSS__*/', () => fonts + '\n' + readFileSync('src/style.css', 'utf8'))
  .replace('/*__APP__*/', () => js);
writeFileSync(HASIL, html);
console.log(HASIL, (html.length / 1024).toFixed(0) + ' KB');
