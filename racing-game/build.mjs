// Menghasilkan satu index.html yang bisa dibuka tanpa internet: three.js dan font ikut ditanam.
// Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'esm', minify: true,
  write: false, target: 'es2020', legalComments: 'inline', charset: 'utf8',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const fonts = [
  ['Bungee', 'normal', 400, 'bungee/files/bungee-latin-400-normal.woff2'],
  ['Barlow Semi Condensed', 'normal', 500, 'barlow-semi-condensed/files/barlow-semi-condensed-latin-500-normal.woff2'],
  ['Barlow Semi Condensed', 'normal', 700, 'barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2'],
  ['Barlow Condensed', 'normal', 700, 'barlow-condensed/files/barlow-condensed-latin-700-normal.woff2'],
  ['Barlow Condensed', 'italic', 800, 'barlow-condensed/files/barlow-condensed-latin-800-italic.woff2'],
].map(([fam, style, w, f]) => `@font-face{font-family:"${fam}";font-style:${style};font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync('node_modules/@fontsource/' + f).toString('base64')}) format("woff2")}`).join('\n');

const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__APP__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
