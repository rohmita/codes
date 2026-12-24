// Menghasilkan satu index.html mandiri: three.js, font, dan game semuanya di dalam.
// Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const res = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2022', legalComments: 'none' });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const fonts = [['Saira Extra Condensed', 'saira-extra-condensed', 700], ['Saira Semi Condensed', 'saira-semi-condensed', 500], ['Saira Semi Condensed', 'saira-semi-condensed', 700]]
  .map(([fam, id, w]) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${id}/files/${id}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`).join('\n');
const html = readFileSync('src/template.html', 'utf8').replace('/*__FONTS__*/', () => fonts).replace('/*__APP__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
