// Rakit satu berkas HTML mandiri (game, fon, dan gaya di dalamnya).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url).pathname, f = (p) => readFileSync(root + 'node_modules/' + p).toString('base64');
const r = await build({ entryPoints: [root + 'src/main.js'], bundle: true, write: false, format: 'iife', target: 'es2022', legalComments: 'none', minifySyntax: true, minifyWhitespace: true, logLevel: 'warning' });
const face = (n, w, b) => `@font-face{font-family:"${n}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${b}) format("woff2")}`;
const fonts = [face('Lilita One', 400, f('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')), face('Outfit Variable', '100 900', f('@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2')), face('Noto Sans Balinese', 600, f('@fontsource/noto-sans-balinese/files/noto-sans-balinese-balinese-600-normal.woff2'))].join('\n');
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(root + 'src/template.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*APP*/', () => js);
writeFileSync(root + 'index.html', html); console.log('index.html', (html.length / 1048576).toFixed(2), 'MB');
