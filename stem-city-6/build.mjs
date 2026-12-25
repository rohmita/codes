// Satu index.html yang berdiri sendiri: three.js, permainan, dan huruf ditanam di dalamnya.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const f = [['Bagel Fat One', 400, 'bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2'], ['Lexend', 400, 'lexend/files/lexend-latin-400-normal.woff2'], ['Lexend', 600, 'lexend/files/lexend-latin-600-normal.woff2']]
  .map(([n, w, p]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync('node_modules/@fontsource/' + p).toString('base64')}) format("woff2")}`).join('\n');
const html = readFileSync('src/template.html', 'utf8').replace('/*FONT*/', () => f).replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8')).replace('/*JS*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', Math.round(html.length / 1024) + ' KB');
