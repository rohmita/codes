// Gabungkan semua kode, font, dan gaya menjadi satu index.html yang bisa dibuka tanpa server.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const out = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false,
  legalComments: 'inline',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const font = (family, pkg, weight) => {
  const data = readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff2`).toString('base64');
  return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${data}) format('woff2')}`;
};
const fonts = [
  font('Saira Condensed', 'saira-condensed', 500),
  font('Saira Condensed', 'saira-condensed', 700),
  font('Saira Extra Condensed', 'saira-extra-condensed', 900),
].join('\n');
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*FONTS*/', () => fonts)
  .replace('/*SCRIPT*/', () => js);
writeFileSync('index.html', html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);
