// Menyatukan semua modul, gaya, dan huruf menjadi satu index.html yang bisa dibuka langsung.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const o = { bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl' }, legalComments: 'none' };
const js = (await build({ ...o, entryPoints: ['src/main.js'], format: 'iife', target: 'es2021', charset: 'utf8' })).outputFiles[0].text;
const css = (await build({ ...o, entryPoints: ['src/style.css'] })).outputFiles[0].text;
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'));
writeFileSync('index.html', html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
