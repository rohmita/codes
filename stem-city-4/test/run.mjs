// npm test  (isi env KODE untuk ikut menguji mode AI). Bagian dijalankan bersamaan, empat sekaligus.
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const T = [['penuh.mjs'], ['dunia.mjs'], ['ai.mjs'], ['simpan.mjs'], ['zetta.mjs'], ['jalan.mjs', 'sekar,bima,laras,karsa'], ['jalan.mjs', 'ratih,wira,intan,puncak']]; let gagal = 0;
const satu = ([f, ...a]) => new Promise(r => { let o = ''; const p = spawn(process.execPath, [fileURLToPath(new URL(f, import.meta.url)), ...a]); p.stdout.on('data', d => (o += d)); p.stderr.on('data', d => (o += d)); p.on('close', c => { if (c) gagal++; console.log(`\n== ${f} ${a} ${c ? 'GAGAL' : 'lulus'}\n${o.trim()}`); r(); }); });
await Promise.all([0, 1, 2, 3].map(async () => { while (T.length) await satu(T.shift()); })); console.log(gagal ? `\n${gagal} bagian gagal` : '\nSemua lulus'); process.exit(gagal ? 1 : 0);
