// Membuat satu index.html mandiri: three.js, fonta, dan kode disatukan.
// Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const f = (fam, w, p) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync('node_modules/@fontsource/' + p).toString('base64')}) format("woff2")}`;
const fonts = [f('Baloo 2', 700, 'baloo-2/files/baloo-2-latin-700-normal.woff2'), f('Baloo 2', 800, 'baloo-2/files/baloo-2-latin-800-normal.woff2'),
  f('Lexend', 400, 'lexend/files/lexend-latin-400-normal.woff2'), f('Lexend', 600, 'lexend/files/lexend-latin-600-normal.woff2')].join('\n');
const html = readFileSync('src/template.html', 'utf8').replace('/*__FONTS__*/', () => fonts).replace('/*__CSS__*/', () => readFileSync('src/style.css', 'utf8')).replace('/*__APP__*/', () => js);
writeFileSync('STEM-City-5-OUTER-SPACE.html', html);
console.log('STEM-City-5-OUTER-SPACE.html', (html.length / 1024).toFixed(0) + ' KB');
