// Uji logika tanpa peramban: soal, kasus detektif, dan level robot.
import { build } from 'esbuild'; import { writeFileSync, unlinkSync } from 'node:fs';
const r = await build({ stdin: { contents: "export * from './src/questions.js'; export {PUZZLES,makeCase} from './src/puzzles.js';", resolveDir: '.' }, bundle: true, format: 'esm', write: false, platform: 'node', logLevel: 'error' });
writeFileSync('test/.b.mjs', r.outputFiles[0].text); const M = await import('./.b.mjs'); unlinkSync('test/.b.mjs'); let bad = 0, n = 0; const ck = (c, m) => { n++; if (!c) { bad++; console.log('GAGAL', m); } };
const chk = (q, id) => ck(q.a >= 0 && q.o.length >= 3 && new Set(q.o).size === q.o.length && q.w && !/NaN|undefined/.test(JSON.stringify(q)), id + ' ' + JSON.stringify(q));
for (const k in M.GEN) for (let l = 1; l <= 4; l++) for (let i = 0; i < 250; i++) { const q = M.GEN[k](l); chk(q, k); const m = q.q.match(/^(\d+) ([+−×÷]) (\d+) = \?$/); if (m) { const [a, b] = [+m[1], +m[3]]; ck(+q.o[q.a] === { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]], q.q); } }
for (const f of [...M.BANK, ...M.TRAFFIC]) chk(f(), 'bank');
for (let i = 0; i < 500; i++) { const c = M.makeCase(); ck(c.sus.length === 6 && c.sus.filter(s => { try { return /petunjuk 0/.test(c.why(s)); } catch { return true; } }).length === 1, 'kasus'); }
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; M.PUZZLES.robot.levels.forEach((L, i) => { let [x, y, d] = L.s, ok = false; for (const c of L.sol.flatMap(c => c === 'P' ? L.psol : [c])) { if (c === 'F') { x += D[d][0]; y += D[d][1]; if (x < 0 || y < 0 || x >= L.w || y >= L.h || L.wall.some(w => w[0] === x && w[1] === y)) break; } else d = (d + (c === 'R' ? 1 : 3)) % 4; if (x === L.g[0] && y === L.g[1]) { ok = true; break; } } ck(ok && L.sol.length <= L.max, 'robot ' + (i + 1)); });
console.log(`${n} pemeriksaan, ${bad} gagal`); process.exit(bad ? 1 : 0);
