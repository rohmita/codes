#!/usr/bin/env node
// Memakai kode aplikasi (assets/nexus.html) sebagai satu-satunya sumber persona, prompt, dan ilustrasi.
const fs = require('fs'), path = require('path'), vm = require('vm');
const app = fs.readFileSync(path.join(__dirname, '../assets/nexus.html'), 'utf8');
const cut = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i); if (i < 0 || j < 0) throw new Error('Penanda tidak ada di nexus.html: ' + a); return app.slice(i, j); };

const [cmd, ...rest] = process.argv.slice(2), args = { _: [] };
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith('--')) args._.push(rest[i]);
  else if (rest[i] === '--quiz') args.quiz = true;
  else args[rest[i].slice(2)] = rest[++i];
}
const fail = m => { console.error(m); process.exit(1); };

const prose = app.match(/<style id="proseCss">([\s\S]*?)<\/style>/)[1], font = app.match(/href="([^"]*css2[^"]*)"/)[1].replace(/&amp;/g, '&');
const ctx = { $: () => ({ textContent: prose }), document: { querySelector: () => ({ href: font }) }, clean: h => h };
vm.createContext(ctx);
const code = [
  cut('const ENGINES', '</script>'),
  cut('const ART_GROUPS', 'const $ = id'),
  cut('const esc =', '// ============================================================\n// PENYIMPANAN'),
  cut('const SYSTEM', '// ============================================================\n// PANGGILAN AI'),
  cut('function artHtml', 'function read('),
  cut('const slug =', 'async function copyText'),
  'this.api = { PERSONAS, GROUPS, STRENGTHS, ADDRESS, READERS, ARTS, buildPrompt, SYSTEM, makeSVG, exportDoc, esc };'
].join('\n');
vm.runInContext(code, ctx);
const { PERSONAS, STRENGTHS, ADDRESS, READERS, ARTS, buildPrompt, SYSTEM, makeSVG, exportDoc, esc } = ctx.api;

const one = (set, v, what) => Object.prototype.hasOwnProperty.call(set, v) ? v : fail(`${what} "${v}" tidak ada. Pilihan: ${Object.keys(set).join(', ')}`);
function form() {
  if (!args.topic) fail('--topic wajib diisi');
  const persona = one(PERSONAS, args.persona || 'harari', 'Persona'), p = PERSONAS[persona];
  const shape = args.shape || p.shapes[0][0];
  if (!p.shapes.some(s => s[0] === shape)) fail(`Alur "${shape}" tidak ada. Pilihan: ${p.shapes.map(s => s[0]).join(', ')}`);
  for (const k of ['open', 'close']) if (args[k] && !p[k].some(o => o[0] === args[k])) fail(`--${k} "${args[k]}" tidak ada. Pilihan: ${p[k].map(o => o[0]).join(' | ')}`);
  return { topic: args.topic, persona, shape, open: args.open || '', close: args.close || '', quizOn: !!args.quiz,
    strength: one(STRENGTHS, args.strength || 'sedang', 'Kekuatan'), address: one(ADDRESS, args.address || 'auto', 'Sapaan'), reader: one(READERS, args.reader || 'umum', 'Pembaca'),
    words: Math.min(1500, Math.max(300, +args.words || 800)), art: one(ARTS, args.art || 'generatif', 'Gaya gambar') };
}
const newSeed = () => args.seed ? +args.seed : 1 + Math.floor(Math.random() * 1e9);

// Markdown ringkas: cukup untuk format yang diminta prompt. HTML mentah selalu di-escape.
function toHtml(md) {
  const inline = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>').replace(/\b_(.+?)_\b/g, '<em>$1</em>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const out = []; let buf = [], kind = '';
  const flush = () => {
    if (!buf.length) return;
    if (kind === 'p') out.push(`<p>${inline(buf.join(' '))}</p>`);
    else if (kind === 'quote') out.push(`<blockquote><p>${inline(buf.join(' '))}</p></blockquote>`);
    else out.push(`<${kind}>${buf.map(x => `<li>${inline(x)}</li>`).join('')}</${kind}>`);
    buf = [];
  };
  for (const line of md.split(/\r?\n/)) {
    let m;
    if (!line.trim()) flush();
    else if ((m = line.match(/^(#{1,4})\s+(.*)/))) { flush(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); }
    else if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { flush(); out.push('<hr>'); }
    else {
      const [k, text] = (m = line.match(/^>\s?(.*)/)) ? ['quote', m[1]] : (m = line.match(/^\s*[-*]\s+(.*)/)) ? ['ul', m[1]] : (m = line.match(/^\s*\d+[.)]\s+(.*)/)) ? ['ol', m[1]] : ['p', line.trim()];
      if (k !== kind) flush(); kind = k; buf.push(text);
    }
  }
  flush(); return out.join('\n');
}
const write = text => { if (!args.out) return console.log(text); fs.writeFileSync(args.out, text); };

if (cmd === 'list') {
  const k = args._[0];
  if (!k) for (const [key, p] of Object.entries(PERSONAS)) console.log(`${key.padEnd(14)} ${p.author} | ${p.style} | ${p.rhythm}`);
  else { const p = PERSONAS[one(PERSONAS, k, 'Persona')]; console.log(`${p.author} (${p.work}): ${p.style}\nAlur (--shape):\n${p.shapes.map(s => `  ${s[0]}: ${s[1]} (${s[2].join(' > ')})`).join('\n')}\nPembuka (--open): ${p.open.map(o => o[0]).join(' | ')}\nPenutup (--close): ${p.close.map(o => o[0]).join(' | ')}`); }
} else if (cmd === 'arts') {
  for (const [k, name] of Object.entries(ARTS)) console.log(`${k.padEnd(14)} ${name}`);
} else if (cmd === 'prompt') {
  let prev = null;
  if (args.prev) { const md = fs.readFileSync(args.prev, 'utf8'); prev = { title: (md.match(/^#\s+(.*)/m) || [, path.basename(args.prev)])[1], heads: [...md.matchAll(/^##\s+(.*)/gm)].map(m => m[1]).join('; '), tail: md.trim().slice(-700) }; }
  write(SYSTEM + '\n\n' + buildPrompt(form(), prev));
} else if (cmd === 'svg') {
  if (!args.topic) fail('--topic wajib diisi');
  const seed = newSeed(), svg = makeSVG(args.topic, one(ARTS, args.art || 'generatif', 'Gaya gambar'), '', seed);
  write(svg.replace('<svg ', '<svg width="1600" height="800" '));
  if (args.out) console.log(`${args.out} (seed ${seed})`);
} else if (cmd === 'build') {
  if (!args._[0]) fail('Pakai: build artikel.md --topic "..." --persona ... --out artikel.html');
  const f = form(), seed = newSeed(), p = PERSONAS[f.persona];
  let md = fs.readFileSync(args._[0], 'utf8').trim();
  const title = (md.match(/^#\s+(.*)/m) || [, f.topic])[1].replace(/[*_`]/g, '');
  md = md.replace(/^#\s+.*\n?/m, '');
  args.out = args.out || 'artikel.html';
  write(exportDoc({ v: 2, title, topic: f.topic, personaKey: f.persona, illustrationType: f.art, artSeed: seed, contentHtml: toHtml(md), date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) }));
  const words = md.replace(/^## Uji pemahaman[\s\S]*/m, '').split(/\s+/).filter(w => /\p{L}|\d/u.test(w)).length;
  console.log(`${args.out} | ${p.author} | ${words} kata | seed ${seed}`);
} else fail('Perintah: list [persona] | arts | prompt | build <artikel.md> | svg');
