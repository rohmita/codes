import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { assets } from './assets.mjs';
const src = readFileSync('dist/index.html', 'utf8');
if (!src.includes('<!--h5p-assets-->')) throw new Error('Penanda <!--h5p-assets--> tidak ditemukan.');
writeFileSync('luminade.html', src.replace('<!--h5p-assets-->', () => assets()));
console.log('luminade.html', (statSync('luminade.html').size / 1048576).toFixed(1) + ' MB');
