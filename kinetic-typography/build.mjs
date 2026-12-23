// Menyatukan font dan skrip menjadi berkas HTML luring. Pakai: node build.mjs
import { readFileSync as r, writeFileSync } from 'node:fs';
const p = f => new URL(f, import.meta.url), txt = f => r(p('src/' + f), 'utf8');
const FONTS = { 'Caveat Brush': [400, 'caveat-brush'], 'Amatic SC': [700, 'amatic-sc'], 'Patrick Hand': [400, 'patrick-hand'], 'Fredericka the Great': [400, 'fredericka-the-great'], 'Cabin Sketch': [700, 'cabin-sketch'], 'Homemade Apple': [400, 'homemade-apple'], 'Rock Salt': [400, 'rock-salt'] };
const face = n => { const [w, f] = FONTS[n]; return `@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${r(p(`src/fonts/${f}-latin-${w}-normal.woff2`)).toString('base64')}) format("woff2")}`; };
function build(out, fonts, files, theme = '', edits = []) {
  let h = txt('template.html'); for (const [a, b] of edits) { if (!h.includes(a)) throw Error('tidak ada: ' + a); h = h.replace(a, () => b); }
  h = h.replace('/*__FONTS__*/', () => fonts.map(face).join('\n')).replace('/*__THEME__*/', () => theme).replace('/*__APP__*/', () => files.map(txt).join('\n'));
  writeFileSync(p(out), h); console.log(out, Math.round(h.length / 1024) + ' KB');
}
build('index.html', ['Caveat Brush', 'Amatic SC', 'Patrick Hand'], ['ink.js', 'scenes.js', 'film.js', 'vendor/mp4-muxer.js', 'mp4.js', 'app.js']);
build('galaxy.html', Object.keys(FONTS), ['ink.js', 'scenes-galaxy.js', 'film-galaxy.js', 'vendor/mp4-muxer.js', 'mp4.js', 'app.js'],
  `:root{color-scheme:dark;--ink:#fbe8c2;--paper:#1b1640;--red:#e0523a}html,body{background:#07061a}button:hover,.file:hover{background:#ffffff1c}.solid{color:#1a0c10;background:#ffb54d}.solid:hover,#start .solid:hover{background:#ffc877}#start .solid{background:#ffb54d}textarea{background:#110d2c}dialog::backdrop{background:#05041099}#sync{background:#1b1640;color:#fbe8c2;border:2px solid #fbe8c2}:focus-visible,.file:focus-within{outline-color:#ffb54d}:root{--red:#ffb54d}`,
  [['<title>Kinetic typography gambar tangan</title>', '<title>Kinetic typography galaksi</title>'],
   [/content="Film lirik[^"]*"/.exec(txt('template.html'))[0], 'content="Film lirik kinetic typography gambar tangan bernuansa galaksi gelap, landscape, enam font: hujan bintang ke gelas kertas, ombak nebula, mandala, mata cahaya, kotak pos di bulan, cincin tawa, dan matahari. Tempel lirik sendiri, pilih berkas lagu, dan sinkronkan dengan ketukan. Disebut juga lyric video."'],
   [/<div id="start">.*<\/div>/.exec(txt('template.html'))[0], '<div id="start"><button class="solid" id="paste">Tempel lirik dan putar</button><button id="go"><svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z"/></svg>Lihat contoh</button></div>']]);
