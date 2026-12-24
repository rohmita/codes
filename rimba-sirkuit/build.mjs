// Membundel seluruh gim menjadi SATU berkas HTML yang berjalan tanpa internet.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('.', import.meta.url);
const read = (p) => readFileSync(new URL(p, root));

const fonts = [
  ['Chakra Petch', 'chakra-petch', 600],
  ['Chakra Petch', 'chakra-petch', 700],
  ['Atkinson Hyperlegible', 'atkinson-hyperlegible', 400],
  ['Atkinson Hyperlegible', 'atkinson-hyperlegible', 700],
].map(([family, pkg, weight]) => {
  const data = read(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff2`).toString('base64');
  return `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${data}) format('woff2')}`;
}).join('\n');

const bundle = await build({
  entryPoints: [new URL('src/main.js', root).pathname],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
  legalComments: 'none',
  charset: 'utf8',
});

const css = read('src/style.css').toString().replace('/*FONTS*/', () => fonts);
const js = bundle.outputFiles[0].text.replaceAll('</script', '<\\/script');
const license = `<!--
  Rimba Sirkuit, dibuat oleh @mtamim.
  Memuat huruf Chakra Petch dan Atkinson Hyperlegible (SIL Open Font License 1.1)
  serta three.js dengan lisensi berikut:

${read('node_modules/three/LICENSE').toString().trim()}
-->`;
const html = read('src/template.html').toString()
  .replace('<head>', () => `${license}\n<head>`)
  .replace('/*STYLE*/', () => css)
  .replace('/*SCRIPT*/', () => js);
writeFileSync(new URL('rimba-sirkuit.html', root), html);
console.log(`rimba-sirkuit.html: ${(html.length / 1024).toFixed(0)} KB`);
