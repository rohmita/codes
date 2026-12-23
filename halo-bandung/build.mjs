// Menyatukan three.js, peta, dan huruf menjadi satu index.html yang jalan luring. Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'esm', minify: true, write: false, target: 'es2022', legalComments: 'none', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const fonts = [['Righteous', 400, 'righteous/files/righteous-latin-400-normal'], ['Barlow Condensed', 600, 'barlow-condensed/files/barlow-condensed-latin-600-normal'], ['Barlow Condensed', 700, 'barlow-condensed/files/barlow-condensed-latin-700-normal']].map(([f, w, p]) => `@font-face{font-family:"${f}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${p}.woff2`).toString('base64')}) format("woff2")}`).join('\n');
const h = readFileSync('src/template.html', 'utf8').replace('/*__FONTS__*/', () => fonts).replace('/*__APP__*/', () => js);
writeFileSync('index.html', h); console.log('index.html', (h.length / 1048576).toFixed(2), 'MB');
