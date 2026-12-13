// Builds one offline index.html: fonts and scripts are inlined. Usage: npm install && npm run build
import { readFileSync, writeFileSync } from 'node:fs';
const fonts = [400, 600, 700, 800].map(w => `@font-face{font-family:"Plus Jakarta Sans";font-weight:${w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`).join('\n');
const js = ['core', 'lab1', 'lab2', 'lab3', 'lab4', 'main'].map(f => readFileSync(`src/${f}.js`, 'utf8')).join('\n');
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__APP__*/', () => '{\n' + js.replace(/<\/script/gi, '<\\/script') + '\n}');
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
