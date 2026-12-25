// Builds one offline index.html: three.js, fonts, wordmark outlines and games.json are all inlined.
// Usage: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import opentype from 'opentype.js';

// Outlines for the 3D wordmark, taken from the display font at build time.
const face = opentype.loadSync('node_modules/@fontsource/gasoek-one/files/gasoek-one-latin-400-normal.woff');
const glyphs = Object.fromEntries([...'STEM'].map(ch => {
  const g = face.charToGlyph(ch), r = v => +v.toFixed(4);
  return [ch, {
    adv: r(g.advanceWidth / face.unitsPerEm),
    cmds: g.getPath(0, 0, 1).commands.map(c =>
      [c.type, ...[c.x1, c.y1, c.x2, c.y2, c.x, c.y].filter(v => v !== undefined).map((v, i) => r(i % 2 ? -v : v))]),
  }];
}));

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'esm', minify: true,
  write: false, target: 'es2020', legalComments: 'none',
  define: { __GLYPHS__: JSON.stringify(glyphs) },
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const fonts = [
  ['Gasoek One', '400', 'fontsource/gasoek-one/files/gasoek-one-latin-400-normal.woff2'],
  ['Wix Madefor Text', '400 800', 'fontsource-variable/wix-madefor-text/files/wix-madefor-text-latin-wght-normal.woff2'],
].map(([fam, w, f]) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync('node_modules/@' + f).toString('base64')}) format("woff2")}`).join('\n');

const games = JSON.stringify(JSON.parse(readFileSync('src/games.json', 'utf8')), null, 1).replace(/</g, '\\u003c');
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__GAMES__*/', () => games)
  .replace('/*__APP__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
