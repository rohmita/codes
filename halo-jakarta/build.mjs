// Builds one self-contained index.html: code, three.js and fonts are all inlined.
// Usage: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'esm', minify: true,
  write: false, target: 'es2022', legalComments: 'none',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const fonts = [
  ['Bungee', 400, 'bungee/files/bungee-latin-400-normal.woff2'],
  ['Plus Jakarta Sans', 500, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2'],
  ['Plus Jakarta Sans', 700, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2'],
  ['Plus Jakarta Sans', 800, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2'],
].map(([family, weight, file]) => {
  const data = readFileSync('node_modules/@fontsource/' + file).toString('base64');
  return `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${data}) format("woff2")}`;
}).join('\n');

const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__APP__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
