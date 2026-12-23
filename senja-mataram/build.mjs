// Merakit src/ + three.js + font menjadi SATU index.html yang jalan offline.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const font = w => readFileSync(`node_modules/@fontsource/saira-extra-condensed/files/saira-extra-condensed-latin-${w}-normal.woff2`).toString('base64');
const fonts = [500, 700, 900].map(w => `@font-face{font-family:Saira;font-weight:${w};src:url(data:font/woff2;base64,${font(w)}) format("woff2")}`).join('\n');
const html = readFileSync('src/template.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*GAME*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1048576).toFixed(2), 'MB');
