// Membuat satu index.html yang sepenuhnya mandiri (offline): three.js, Manifold WASM, worker, dan font disematkan.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const opt = { bundle: true, format: 'esm', minify: true, write: false, target: 'es2022', legalComments: 'none', external: ['node:module'], loader: { '.json': 'json' } };
const worker = (await build({ ...opt, format: 'iife', logOverride: { 'empty-import-meta': 'silent' }, entryPoints: ['src/worker.js'] })).outputFiles[0].text;
const js = (await build({ ...opt, entryPoints: ['src/app.js'], define: { __WORKER__: JSON.stringify(worker), __WASM__: JSON.stringify(readFileSync('node_modules/manifold-3d/manifold.wasm').toString('base64')) } })).outputFiles[0].text;
const font = readFileSync('node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2').toString('base64');
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__FONTS__*/', () => `@font-face{font-family:Rubik;font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`)
  .replace('/*__APP__*/', () => js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'));
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
