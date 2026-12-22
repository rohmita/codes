// Menyatukan font dan skrip menjadi satu index.html luring. Pakai: node build.mjs
import { readFileSync as r, writeFileSync } from 'node:fs';
const d = new URL('./', import.meta.url), p = f => new URL(f, d);
const fonts = [['Caveat Brush', 400, 'caveat-brush'], ['Amatic SC', 700, 'amatic-sc'], ['Patrick Hand', 400, 'patrick-hand']].map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${r(p(`src/fonts/${f}-latin-${w}-normal.woff2`)).toString('base64')}) format("woff2")}`).join('\n');
const app = ['ink', 'scenes', 'film', 'app'].map(f => r(p(`src/${f}.js`), 'utf8')).join('\n');
const html = r(p('src/template.html'), 'utf8').replace('/*__FONTS__*/', () => fonts).replace('/*__APP__*/', () => app);
writeFileSync(p('index.html'), html); console.log('index.html', Math.round(html.length / 1024) + ' KB');
