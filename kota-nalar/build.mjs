// Membuat satu index.html mandiri (three.js, kode, dan font tertanam) agar bisa dibuka tanpa internet.
// Pakai: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2021', legalComments: 'none', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const F = [['Bungee', 400, 'bungee/files/bungee-latin-400-normal'], ['Lexend', 500, 'lexend/files/lexend-latin-500-normal'], ['Lexend', 700, 'lexend/files/lexend-latin-700-normal'], ['Lexend', 800, 'lexend/files/lexend-latin-800-normal']];
const fonts = F.map(([f, w, p]) => `@font-face{font-family:${f};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${p}.woff2`).toString('base64')}) format("woff2")}`).join('\n');
const html = readFileSync('src/template.html', 'utf8').replace('/*__FONTS__*/', () => fonts).replace('/*__APP__*/', () => js);
writeFileSync('index.html', html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
