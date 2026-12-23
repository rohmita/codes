import { readFileSync } from 'node:fs';
const v = f => readFileSync(new URL('../vendor/' + f, import.meta.url));
/** The H5P libraries and player, as inert text that the app unpacks when it needs them. */
export const assets = () =>
  `<script type="text/plain" id="h5p-libs">${v('h5p-libs.bin.gz').toString('base64')}</script>\n` +
  `<script type="text/plain" id="h5p-core-js">${v('h5p-core.js').toString().replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--')}</script>\n` +
  `<script type="text/plain" id="h5p-core-css">${v('h5p-core.css')}</script>`;
