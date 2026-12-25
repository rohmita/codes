// Merakit tiap aplikasi menjadi SATU berkas HTML offline:  node robot-ai/build.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), src = (f) => readFileSync(join(here, 'src', f), 'utf8'), opt = (f) => (existsSync(join(here, 'src', f)) ? src(f) : '');
const light = { bg: '#f8fafc', text: '#0f172a', ghost: 'rgba(15,23,42,.38)', guide: '#7c3aed', ok: '#16a34a', bad: '#dc2626', obj: '#0d9488', obj2: '#5eead4', sky: '#d9f0fb', hill: '#c4e8b5', grass: '#93cf7c',
  panel: 'rgba(255,255,255,.9)', track: '#e2e8f0', ink: '#1f2937', white: '#ffffff', pupil: '#0f172a', screen: '#0b2a33', face: '#7ff5dc', straw: '#f4c95d', yes: '#c2410c', no: '#1d4ed8', c3: '#a21caf',
  hijau: '#4fb84f', merah: '#ef4444', kuning: '#facc15', biru: '#38a9f0', cokelat: '#b07a48', hitam: '#525b6b', bubble: '#ffffff', aroma: '#db2777', kulit1: '#f6cfa8', kulit2: '#d39a6a', kulit3: '#8d5a3b', sarung: '#4f8fe8', jalan: '#cbd5e1' };
const dark = { ...light, bg: '#0b1220', text: '#f8fafc', ghost: 'rgba(226,232,240,.45)', guide: '#c4b5fd', ok: '#4ade80', bad: '#f87171', obj2: '#2dd4bf', sky: '#0e1b30', hill: '#143324', grass: '#1c4a2d', panel: 'rgba(15,23,42,.86)', track: '#334155',
  ink: '#f1f5f9', yes: '#fb923c', no: '#60a5fa', c3: '#e879f9', hijau: '#3f9d47', kuning: '#eab308', biru: '#38a0e6', cokelat: '#a06c3e', hitam: '#5b6577', bubble: '#1e293b', aroma: '#f472b6', jalan: '#334155' };
const tail = 'Ada 4 tahap, 6 misi berbintang, dan mode terang/gelap. Alat peraga digital, virtual manipulative.';
const APPS = [
  { id: 'robot-telinga', out: 'SD-Robot_Telinga', judul: 'Robot Telinga', logo: 'i-sound', misiJudul: 'Rumah Kakek Damar', misiCerita: 'Kakek sulit mendengar. Lampu bahayanya menyala, padahal cuma telolet!',
    cari: 'Aplikasi belajar interaktif untuk murid SD tentang cara robot AI mengenali bunyi. Murid mendengarkan sirene, burung, dan telolet, memberi label, melatih robot, lalu memperbaiki alarm palsu.', l: { sky: '#e4e9fb', hill: '#c3cdf0', grass: '#8fa3d9', obj: '#4f46e5', obj2: '#a5b4fc' }, d: { sky: '#10142c', hill: '#20284f', grass: '#2b3566', obj: '#4f46e5', obj2: '#818cf8' } },
  { id: 'robot-pesan', out: 'SD-Robot_Satpam_Pesan', judul: 'Satpam Pesan', logo: 'i-shield', misiJudul: 'HP Rara', misiCerita: 'Tobi memblokir pesan Bu Guru. Tugas Rara jadi terlambat!',
    cari: 'Aplikasi belajar interaktif untuk murid SD tentang cara AI menyaring pesan penipuan. Murid memberi label pesan, merakit pesan, dan mengatur ketatnya satpam untuk memahami salah blokir dan kecolongan.', l: { sky: '#fdeef3', hill: '#f7d9e4', grass: '#e2a9bf', obj: '#be185d', obj2: '#f9a8d4' }, d: { sky: '#241320', hill: '#38202f', grass: '#4d2a3f', obj: '#be185d', obj2: '#f472b6' } },
  { id: 'robot-buah', out: 'SD-Robot_Penyortir_Buah', judul: 'Sortir Mangga', logo: 'i-leaf', misiJudul: 'Gudang Pak Wayan', misiCerita: 'Tobi membuang Arumanis matang karena kulitnya hijau!',
    cari: 'Aplikasi belajar interaktif untuk murid SD tentang sensor dan ciri pada robot AI. Murid melatih robot menyortir mangga matang, memilih sensor kamera, hidung, jari, atau timbangan, dan menemukan jalan pintas warna.', l: { sky: '#fff3d6', hill: '#f3dfa6', grass: '#dfb877', obj: '#c2570c', obj2: '#fdba74' }, d: { sky: '#251a0c', hill: '#3a2a13', grass: '#4d3718', obj: '#c2570c', obj2: '#fb923c' } },
  { id: 'robot-isyarat', out: 'SD-Robot_Juru_Isyarat', judul: 'Juru Isyarat', logo: 'i-hand', misiJudul: 'Penyeberangan Sekolah', misiCerita: 'Tobi salah membaca tangan kidal dan tangan bersarung!',
    cari: 'Aplikasi belajar interaktif untuk murid SD tentang cara robot AI mengenali isyarat tangan. Murid membuat pose, menyimpan contoh, dan memperbaiki data agar adil untuk tangan kidal dan bersarung.', l: { sky: '#dff3ee', hill: '#b9e0d6', grass: '#aeb8c4', obj: '#0f766e', obj2: '#5eead4' }, d: { sky: '#0c2024', hill: '#163a3a', grass: '#29323f', obj: '#0f766e', obj2: '#2dd4bf' } },
  { id: 'robot-kurir', out: 'SD-Robot_Kurir_Kampung', judul: 'Kurir Kampung', logo: 'i-box', engine: false, misiJudul: 'Obat untuk Nenek', misiCerita: 'Tobi berputar mengejar koin. Obat Nenek tidak sampai!',
    cari: 'Aplikasi belajar interaktif untuk murid SD tentang robot AI yang belajar dari coba-coba (reinforcement learning). Murid mengatur hadiah dan hukuman, mengubah peta kampung, lalu melatih robot kurir mengantar paket.', l: { sky: '#e6f5d8', hill: '#cfe9b8', grass: '#a8d58a', obj: '#ea580c', obj2: '#fdba74' }, d: { sky: '#12210f', hill: '#1c3517', grass: '#28481f', obj: '#ea580c', obj2: '#fb923c' } },
];
for (const a of APPS) {
  if (!existsSync(join(here, 'src', a.id + '.js'))) continue;
  const keys = Object.keys(light), css = (o) => keys.map((k) => `  --cv-${k}: ${o[k]};`).join('\n').trimStart();
  const misi = a.engine === false ? opt(a.id + '.misi.html') : src('misi.html').replace('{{misiExtra}}', () => opt(a.id + '.misi.html'));
  let h = src('shell.html').replace('/*CV_light*/', css({ ...light, ...a.l })).replace('/*CV_dark*/', css({ ...dark, ...a.d }));
  const js = [src('core.js').replace('/*PAL_KEYS*/', keys.map((k) => `'cv-${k}'`).join(', ')), a.engine === false ? '' : src('engine-label.js'), src(a.id + '.js')].join('\n');
  const vars = { judul: a.judul, cari: a.cari + ' ' + tail, logo: '#' + a.logo, misiJudul: a.misiJudul, misiCerita: a.misiCerita, jelajah: opt(a.id + '.html'), misi };
  h = h.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k]);
  const used = new Set([...(h + js).matchAll(/#(i-[\w]+)/g)].map((m) => m[1]));
  h = h.split('\n').filter((l) => { const m = l.match(/<symbol id="(i-[\w]+)"/); return !m || used.has(m[1]); }).join('\n').replace('/*SCRIPT*/', () => js);
  writeFileSync(join(here, a.out + '.html'), h); console.log(a.out + '.html', Math.round(h.length / 1024) + ' KB');
}
