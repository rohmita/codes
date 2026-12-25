// Merakit satu index.html mandiri: three.js, kode, dan huruf disematkan. Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const res = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2021', legalComments: 'none' });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const fonts = [
  ['Grandstander', 800, 'grandstander/files/grandstander-latin-800-normal.woff2'],
  ['Grandstander', 900, 'grandstander/files/grandstander-latin-900-normal.woff2'],
  ['Atkinson Hyperlegible', 400, 'atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2'],
  ['Atkinson Hyperlegible', 700, 'atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2'],
].map(([f, w, p]) => `@font-face{font-family:"${f}";font-weight:${w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${readFileSync('node_modules/@fontsource/' + p).toString('base64')}) format("woff2")}`).join('\n');
const html = readFileSync('src/template.html', 'utf8').replace('/*__FONTS__*/', () => fonts).replace('/*__APP__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
