// Jendela, dialog, dan panel informasi.
import { G, S, $, el, esc, sfx, save, wipe, canSave, say, hush, clamp, WARNA, cap, num, pick, shuffle, STOP } from './core.js';
import { TEMPAT, LC, lokasi } from './world.js';
import { INGATAN, KARTU, KAT, GELAR, level, batas, KUIS } from './data.js';

const IKON = { x: '<path d="M6 6l12 12M18 6L6 18"/>', peta: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>', jurnal: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM5 17a3 3 0 0 1 3-3h11"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', naik: '<path d="M12 20V5M6 11l6-6 6 6"/>', tangan: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-5a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6c-3 0-4-1-6-4l-1.600-2.600a1.500 1.500 0 0 1 2.600-1.500L8 13"/>', motor: '<circle cx="6" cy="16" r="3.200"/><circle cx="18" cy="16" r="3.200"/><path d="M6 16l4-6h5l3 6M13 6h3l1.500 4"/>', lari: '<path d="M5 5l7 7-7 7M12 5l7 7-7 7"/>', kirim: '<path d="M4 12h15M13 6l6 6-6 6"/>' };
export const ikon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IKON[k]}</svg>`;

/* ---------- pesan singkat ---------- */
let tT; export function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('s'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('s'), 3200); }
let bT; export function spanduk(a, b) { const e = $('ban'); e.children[0].textContent = a; e.children[1].textContent = b || ''; e.classList.add('s'); clearTimeout(bT); bT = setTimeout(() => e.classList.remove('s'), 3400); }
export const fade = on => new Promise(r => { $('fade').classList.toggle('s', on); setTimeout(r, 380); });

/* ---------- balon bicara ---------- */
let zT, seri = 0;
export function balon(nama, peran, teks, opsi = [], input) {
  clearTimeout(zT); const b = $('bic'); b.hidden = false; b.innerHTML = `<header><b>${esc(nama)}</b>${peran ? `<span>${esc(peran)}</span>` : ''}</header><p>${esc(teks)}</p>`; const id = ++seri;
  if (opsi.length) { const o = el('div', '', 'op'); opsi.forEach(q => { const k = el('button', esc(q.t), q.g ? 'g' : ''); if (q.d) k.dataset.d = q.d; k.onclick = () => { sfx('klik'); q.fn(); }; o.append(k); }); b.append(o); }
  if (input) { const f = el('form', `<input maxlength="160" placeholder="${esc(input.ph)}" aria-label="${esc(input.ph)}"><button class="bt">Kirim</button>`); f.autocomplete = 'off'; f.onsubmit = e => { e.preventDefault(); const v = f.children[0].value.trim(); if (v) input.fn(v); }; b.append(f); } return id;
}
export const tutupBalon = () => { clearTimeout(zT); $('bic').hidden = true; G.dialog = false; G.bicara = null; hush(); };
export function kata(nama, peran, baris, tutup = 'Lanjut', who) { // urutan kalimat; selesai saat tombol terakhir ditekan
  return new Promise(res => { G.dialog = true; G.bicara = who || null; let i = 0; const f = () => { let t = baris[i], n = nama, p = peran, w = who; if (Array.isArray(t)) { n = t[0]; p = ''; w = t[2] ?? 'zetta'; t = t[1]; } const g = w === 'zetta' ? G.zetta : w?.g || w; if (g?.userData) { g.userData.talk = clamp(t.length * .045, .8, 4); G.bicara = g; } sfx('zetta'); say(t); const last = ++i >= baris.length; balon(n, p, t, [{ t: last ? tutup : 'Lanjut', d: 'lanjut', fn: () => { if (last) { tutupBalon(); res(); } else f(); } }]); $('bic').querySelector('button').focus({ preventScroll: true }); }; f(); });
}
export function zkata(teks, opsi, dur) { // Zetta bicara tanpa menghentikan permainan
  if (G.dialog) return; const z = G.zetta || G.besar; if (z) z.userData.talk = clamp(teks.length * .04, .8, 4); sfx('zetta'); say(teks); const id = balon(G.zetta?.visible ? 'Zetta kecil' : 'Zetta', '', teks, (opsi || []).map(o => ({ ...o, fn: () => { $('bic').hidden = true; o.fn(); } })));
  zT = setTimeout(() => { if (id === seri && !G.dialog) $('bic').hidden = true; }, 1000 * (dur || (opsi?.length ? 16 : clamp(teks.length * .075, 4, 13))));
}

/* ---------- jendela ---------- */
let mdl = null;
export function jendela(judul, isi, o = {}) {
  if (mdl) tutup('ganti'); G.modal = true; const m = $('modal'), w = el('div', `<header><h2>${esc(judul)}</h2>${o.lock ? '' : `<button class="x" aria-label="Tutup">${ikon('x')}</button>`}</header><div class="isi"></div>`, 'win' + (o.small ? ' s' : '')); w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', judul); m.innerHTML = ''; m.append(w); m.hidden = false; const me = mdl = { o, w, balik: document.activeElement }; if (!o.lock) w.querySelector('.x').onclick = () => { sfx('klik'); tutup(); };
  isi(w.querySelector('.isi'), w); (o.fokus ? w.querySelector(o.fokus) : w.querySelector('.isi button, .x'))?.focus({ preventScroll: true }); return me;
}
export function tutup(r) { if (!mdl) return; const m = mdl; mdl = null; $('modal').hidden = true; $('modal').innerHTML = ''; G.modal = false; m.o.tutup?.(r); m.balik?.isConnected && m.balik !== document.body && m.balik.blur?.(); }
export const jendelaAda = () => mdl;
export const tab = (root, w, daftar, awal = 0) => { const bar = el('div', '', 'tabs'); bar.setAttribute('role', 'tablist'); w.insertBefore(bar, root); const f = i => { [...bar.children].forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', i === j); }); root.innerHTML = ''; root.scrollTop = 0; daftar[i][1](root); }; daftar.forEach(([n], i) => { const b = el('button', esc(n)); b.setAttribute('role', 'tab'); b.onclick = () => { sfx('klik'); f(i); }; bar.append(b); }); f(awal); };

/* ---------- HUD ---------- */
export function hud() {
  const n = S.mem.length; $('ing').innerHTML = [...Array(24)].map((_, i) => `<i${i < n ? ` style="background:${LC[i % 8]}"` : ''}></i>`).join(''); $('ingT').textContent = `Ingatan Zetta ${n} dari 24`; const l = level(S.xp), a = batas(l), b = batas(l + 1); $('lvT').textContent = GELAR[l]; $('lvB').style.width = (l >= GELAR.length - 1 ? 100 : clamp((S.xp - a) / (b - a) * 100, 0, 100)) + '%';
}
export function xp(n) { const a = level(S.xp); S.xp += n; save(); hud(); if (level(S.xp) > a) { toast(`Naik tingkat: sekarang kamu ${GELAR[level(S.xp)]}!`); sfx('menang'); } }
export function kartu(id) { const k = KARTU.find(k => k.id === id); if (!k) return; if (!S.cards.includes(id)) { S.cards.push(id); save(); } return k; }

export function jurnal(ke = 0, MISI) {
  jendela('Jurnal', (r, w) => tab(r, w, [
    ['Misi', d => { MISI.slice(1).forEach((m, j) => { const i = j + 1, st = i < S.m ? 'selesai' : i === S.m ? 'jalan' : 'kunci'; const e = el('div', `<div><b>${i < 9 ? i + '. ' : ''}${st === 'kunci' ? 'Belum terbuka' : esc(m.nama)}</b><small>${esc(st === 'kunci' ? TEMPAT[m.tempat].nama : m.ilmu)}</small></div><span class="${st}">${{ selesai: 'Selesai', jalan: 'Sedang berjalan', kunci: '' }[st]}</span>`, 'set'); d.append(e); }); d.append(el('p', `<br><b>${S.bugs} bug diperbaiki.</b> Menemukan bug adalah keahlian, bukan kegagalan.`)); }],
    ['Ingatan', d => { d.append(el('p', `${S.mem.length} dari 24 pecahan. Yang tersembunyi berkilau di tiap lokasi. Minta Zetta memindai supaya arahnya terlihat.`)); const g = el('div', '', 'gd lebar'); INGATAN.forEach((m, i) => { const ada = S.mem.includes(i); g.append(el('div', ada ? `<b>${esc(m[0])}</b><p>${esc(m[1])}</p><small>${esc(m[2])}</small>` : `<b class="pudar">Belum pulih</b><small>${esc(TEMPAT[m[3]].nama)}${m[4] ? '' : ', hadiah misi'}</small>`, 'kt' + (ada ? ' ada' : ''))); if (ada) g.lastChild.style.setProperty('--w', LC[i % 8]); }); d.append(g); }],
    ['Kartu ilmu', d => { d.append(el('p', 'Semua kartu boleh dibaca kapan saja. Isinya ditulis dan diperiksa manusia.')); const q = el('input'); q.className = 'inp'; q.placeholder = 'Cari, misalnya: biner'; q.setAttribute('aria-label', 'Cari kartu'); const h = el('div'); d.append(q, h); const f = () => { h.innerHTML = ''; const s = q.value.toLowerCase(); for (const k in KAT) { const l = KARTU.filter(c => c.kat === k && (!s || (c.j + c.isi + c.kw).toLowerCase().includes(s))); if (!l.length) continue; h.append(el('h3', KAT[k])); const g = el('div', '', 'gd'); l.forEach(c => { const b = el('button', `${esc(c.j)}<small>${S.cards.includes(c.id) ? 'Sudah dibaca' : 'Belum dibaca'}</small>`); b.onclick = () => { kartu(c.id); jendela(c.j, r2 => { r2.append(el('p', esc(c.isi))); const x = el('button', 'Kembali ke kartu', 'bt l'); x.onclick = () => jurnal(2, MISI); r2.append(x); }, { small: 1 }); }; g.append(b); }); h.append(g); } if (!h.children.length) h.append(el('p', 'Belum ada kartu tentang itu.')); }; q.oninput = f; f(); }],
    ['Jujur soal AI', d => { d.innerHTML = `<p><b>AI belajar dari contoh.</b> Ia mencari pola, bukan mengerti seperti kamu.</p><p><b>AI bisa keliru</b>, bahkan saat terdengar yakin. Karena itu Zetta menunjukkan seberapa yakin JEV menebak maksudmu, dan kamu selalu bisa berkata "bukan itu".</p><p><b>Manusia yang memeriksa.</b> Kartu ilmu di permainan ini ditulis manusia. JEV hanya memilih kartu atau kemampuan yang cocok, tidak mengarang isinya.</p><table><tr><th>Di permainan</th><th>Sebenarnya</th></tr>${[['Adik belajar dari belasan gambar dengan 4 ciri', 'AI pengenal gambar memakai jutaan contoh dan jutaan angka'], ['Paket data berbentuk kotak yang terlihat', 'Paket data adalah pola sinyal listrik, cahaya, atau radio'], ['Memori komputer seperti kota', 'Memori berupa sel sangat kecil di dalam chip'], ['Zetta punya perasaan', 'Zetta tokoh rekaan. AI sungguhan tidak diketahui punya perasaan'], ['Menebak sandi 10.000 kali per detik', 'Kecepatannya sangat beragam, bisa jauh lebih cepat'], ['Sandi Caesar mengamankan surat', 'Internet memakai penyandian yang jauh lebih kuat']].map(a => `<tr><td>${a[0]}</td><td>${a[1]}</td></tr>`).join('')}</table>`; }],
  ], ke));
}

/* ---------- peta ---------- */
export function gambarPeta(x, W, H, k, cx, cz, o = {}) { // k = piksel per satuan
  const X = a => W / 2 + (a - cx) * k, Y = a => H / 2 + (a - cz) * k, R = (a, b, w, d, c, r = 4) => { x.fillStyle = c; x.beginPath(); x.roundRect(X(a - w / 2), Y(b - d / 2), w * k, d * k, r * k); x.fill(); };
  x.fillStyle = '#7bdcf0'; x.fillRect(0, 0, W, H); x.strokeStyle = '#ff9124'; x.lineWidth = Math.max(1.5, 2.4 * k); x.beginPath(); x.roundRect(X(-191), Y(-191), 382 * k, 354 * k, 22 * k); x.stroke();
  [[0, 74, 12, 34], [66, 0, 17, 10], [95, 0, 18, 10], [80, 0, 12, 10, S.m > 3 || (S.m === 3 && S.s > 3)], [140, -70, 14, 56], [0, -140, 196, 14], [-140, -71, 12, 54], [-79.5, 0, 45, 10]].forEach(([a, b, w, d, v]) => v !== false && R(a, b, w, d, '#6b7cc0', 0));
  const C = { kota: '#8fe3b4', terminal: '#c9d2ff', pabrik: '#ffc3d9', ai: '#d9ee9c', perpus: '#ffdf8c' }; for (const i in C) { const t = TEMPAT[i]; R(t.x, t.z, t.w, t.d, C[i], 9); } x.fillStyle = '#b9e6fb'; x.beginPath(); x.arc(X(0), Y(120), 30 * k, 0, 7); x.fill(); R(0, -34, 9, 9, '#5b8def', 4); R(-152, 0, 8, 8, '#ff9124', 4);
  return { X, Y };
}
export function minimap(yaw) {
  const c = $('mini'), x = c.getContext('2d'), W = c.width, p = G.P.pos; x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.clip(); if (Math.abs(p.z - 600) < 60) { x.fillStyle = '#c4ea9f'; x.fillRect(0, 0, W, W); x.fillStyle = '#f4d3a6'; x.fillRect(W / 2 + (-15 - p.x) * 6, W / 2 + (589 - p.z) * 6, 180, 132); } else gambarPeta(x, W, W, 1.7, p.x, p.z);
  const k = Math.abs(p.z - 600) < 60 ? 6 : 1.7, titik = (q, col, r, tepi) => { let a = (q.x - p.x) * k, b = (q.z - p.z) * k; const d = Math.hypot(a, b), m = W / 2 - 16; if (d > m) { if (!tepi) return; a *= m / d; b *= m / d; } x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(W / 2 + a, W / 2 + b, r, 0, 7); x.fill(); x.stroke(); };
  G.npcs.forEach(n => n.g.visible && titik(n.g.position, '#2f7cf6', 6)); G.vehs.forEach(v => titik(v.pos, '#14b8b0', 6)); if (G.radar > 0) G.pecahan.forEach(q => q.g.visible && titik(q.g.position, '#8a56ec', 7, 1)); if (G.tujuan) titik(G.tujuan, '#ef4056', 10, 1);
  x.translate(W / 2, W / 2); x.rotate(Math.PI - yaw); x.fillStyle = '#1b2a5c'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -17); x.lineTo(12, 13); x.lineTo(0, 6); x.lineTo(-12, 13); x.closePath(); x.stroke(); x.fill(); x.restore();
}
export function peta(pergi) {
  jendela('Peta komputer kota', d => {
    const box = el('div', '', 'peta'), c = el('canvas'); c.width = 1000; c.height = 940; const m = gambarPeta(c.getContext('2d'), 1000, 940, 2.38, 0, -14), x = c.getContext('2d'); box.append(c); const info = el('div', '', 'petaI'), di = lokasi(G.P.pos);
    const buka = k => { box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); const t = TEMPAT[k], ada = S.buka?.includes(k) || S.tamat; info.innerHTML = `<h3>${esc(t.nama)}</h3><p>${esc(t.sub)}. Ingatan tersembunyi di sini: ${INGATAN.filter((q, i) => q[3] === k && q[4] && S.mem.includes(i)).length} dari ${INGATAN.filter(q => q[3] === k && q[4]).length}.</p>`; const b = el('button', di === k ? 'Kamu ada di sini' : ada ? 'Pergi lewat jalur cepat' : 'Kunjungi dulu untuk membuka jalur cepat', 'bt'); b.id = 'pergi'; b.disabled = di === k || !ada; b.onclick = () => { tutup(); pergi(k); }; info.append(b); };
    for (const k in TEMPAT) if (k !== 'rumah') { const t = TEMPAT[k], b = el('button', esc(t.nama)); b.dataset.k = k; b.style.left = m.X(t.x) / 10 + '%'; b.style.top = m.Y(t.z) / 9.4 + '%'; b.onclick = () => { sfx('klik'); buka(k); }; box.append(b); }
    const p = G.P.pos; if (Math.abs(p.z) < 300) { x.fillStyle = '#1b2a5c'; x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(m.X(p.x), m.Y(p.z), 11, 0, 7); x.stroke(); x.fill(); } if (G.tujuan && Math.abs(G.tujuan.z) < 300) { x.fillStyle = '#ef4056'; x.strokeStyle = '#fff'; x.beginPath(); x.arc(m.X(G.tujuan.x), m.Y(G.tujuan.z), 14, 0, 7); x.stroke(); x.fill(); }
    const w = el('div', '', 'petaW'); w.append(box, info); d.append(w); if (S.m === 0 && Math.abs(p.z) > 300) info.innerHTML = '<p>Kamu masih di Rumah & Lab. Masuk ke komputer kota dulu.</p>'; else buka(di && di !== 'rumah' ? di : 'kota');
  });
}

/* ---------- teka-teki Zetta ---------- */
export function kuis(selesai) {
  if (G.dialog) return; const A = KUIS.map((q, i) => [q, i]).filter(([q]) => q.lv === S.qLv); let B = A.filter(([, i]) => !S.seenQ.includes(i)); if (!B.length) { S.seenQ = S.seenQ.filter(i => KUIS[i].lv !== S.qLv); B = A; } const [q, i] = pick(B); S.seenQ.push(i); G.dialog = true; G.jawab = q.a; sfx('zetta'); say(q.q);
  const j = a => { tutupBalon(); if (a === q.a) { sfx('ya'); S.streak = Math.max(0, S.streak) + 1; if (S.streak >= 2 && S.qLv < 3) { S.qLv++; S.streak = 0; } xp(8); zkata('Benar! ' + q.y); selesai?.(true); } else { sfx('salah'); S.streak = Math.min(0, S.streak) - 1; if (S.streak <= -2 && S.qLv > 1) { S.qLv--; S.streak = 0; } zkata(`Belum tepat. Jawabannya: ${q.a}. ${q.y}`, [{ t: 'Coba soal lain', fn: () => kuis(selesai) }]); } save(); };
  balon('Zetta kecil', 'Teka-teki tingkat ' + q.lv, q.q, [...shuffle([q.a, ...q.w]).map(a => ({ t: a, fn: () => j(a) })), { t: 'Nanti saja', g: 1, fn: tutupBalon }]);
}
