// Membuat satu index.html mandiri: three.js, font, dan kode game disisipkan.
// Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const res = await build({
  entryPoints: ['src/app.js'], bundle: true, format: 'iife', minify: true,
  write: false, target: 'es2020', legalComments: 'inline',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const fonts = [
  ['Fraunces', 700, 'fraunces/files/fraunces-latin-700-normal.woff2'],
  ['Nunito Sans', 400, 'nunito-sans/files/nunito-sans-latin-400-normal.woff2'],
  ['Nunito Sans', 700, 'nunito-sans/files/nunito-sans-latin-700-normal.woff2'],
].map(([fam, w, f]) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync('node_modules/@fontsource/' + f).toString('base64')}) format("woff2")}`).join('\n');

const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__APP__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
