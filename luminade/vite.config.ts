import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { assets } from './tools/assets.mjs';

export default defineConfig({
  base: './',
  plugins: [preact(), viteSingleFile(), { name: 'h5p-dev', apply: 'serve', transformIndexHtml: h => h.replace('<!--h5p-assets-->', () => assets()) }],
});
