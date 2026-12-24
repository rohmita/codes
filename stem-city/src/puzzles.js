// Teka-teki misi: benda yang bisa diutak-atik, bukan hanya pilihan ganda.
import { bunyi } from './audio.js';
import { nilai } from './brain.js';
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const f1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
const geser = (id, label, min, max, step, val) => `<label class="geser" for="${id}"><span>${label}</span><output id="${id}o"></output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
const T = {};

T.sirkuit = {
  judul: 'Rakit rangkaian Zetta', mapel: 'Fisika', topik: 'baterai', cerita: 'Zetta butuh tepat 4,5 volt. Setiap sel 1,5 volt. Ketuk sel untuk membaliknya, lalu tutup sakelar.',
  petunjuk: ['Pada susunan seri, tegangan sel dijumlahkan, asal arahnya sama.', 'Sel yang terbalik mengurangi tegangan. Kutub + harus bertemu kutub - sel berikutnya.'],
  buat(b, api) {
    const s = [1, -1, 1], sw = { on: false }; s.sort(() => Math.random() - .5); b.innerHTML = '<svg viewBox="0 0 520 250" class="gbr"></svg>'; const g = b.firstChild;
    const gambar = () => { const v = Math.abs(s.reduce((a, x) => a + x * 1.5, 0)), nyala = sw.on ? v / 4.5 : 0; g.innerHTML = `<path d="M60 190V60h130M330 60h130v130h-80M60 190h40" class="kawat ${sw.on ? 'aktif' : ''}"/>
      ${s.map((x, i) => `<g class="ketuk" data-i="${i}" tabindex="0" role="button" aria-label="Sel ${i + 1}, ketuk untuk membalik" transform="translate(${150 + i * 90} 190)"><rect x="-44" y="-26" width="88" height="52" rx="10" fill="#ffc93c"/><rect x="${x > 0 ? 6 : -44}" y="-26" width="38" height="52" rx="10" fill="#d9694a"/><rect x="${x > 0 ? 42 : -50}" y="-9" width="8" height="18" rx="2" fill="#0e3b43"/><text x="${x > 0 ? 25 : -25}" y="9" class="tk">+</text><text x="${x > 0 ? -22 : 22}" y="8" class="tk">−</text></g>`).join('')}
      <g class="ketuk" data-s="1" tabindex="0" role="button" aria-label="Sakelar" transform="translate(120 60)"><circle cx="-30" r="7" fill="#0e3b43"/><circle cx="30" r="7" fill="#0e3b43"/><rect x="-46" y="-34" width="92" height="56" fill="transparent"/><line x1="-30" y1="0" x2="${sw.on ? 30 : 20}" y2="${sw.on ? 0 : -30}" stroke="#0e3b43" stroke-width="8" stroke-linecap="round"/></g>
      <g transform="translate(260 66)"><circle r="${44 + nyala * 24}" fill="#58e8da" opacity="${nyala * .35}"/><ellipse rx="42" ry="38" fill="#fff" stroke="#0e3b43" stroke-width="4"/><rect x="-30" y="-18" width="60" height="32" rx="14" fill="#0b2b33"/>${nyala > .95 ? '<path d="M-19 0a6 6 0 0 1 12 0M7 0a6 6 0 0 1 12 0" stroke="#7cf5e8" stroke-width="4" fill="none" stroke-linecap="round"/>' : `<path d="M-19 0h12M7 0h12" stroke="#7cf5e8" opacity="${.3 + nyala}" stroke-width="4" stroke-linecap="round"/>`}</g><text x="260" y="138" class="tk besar">${f1(v)} V</text>`; };
    const klik = e => { const k = e.target.closest?.('.ketuk'); if (!k || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); bunyi('klik'); if (k.dataset.s) sw.on = !sw.on; else s[k.dataset.i] *= -1; const q = k.dataset.s ? '[data-s]' : `[data-i="${k.dataset.i}"]`; gambar(); if (e.type === 'keydown') g.querySelector(q).focus(); };
    g.addEventListener('click', klik); g.addEventListener('keydown', klik); gambar();
    api.cek(() => { const v = Math.abs(s.reduce((a, x) => a + x, 0)) * 1.5; if (v < 4.5) return [false, `Baru ${f1(v)} volt. Ada sel yang arahnya berlawanan.`]; if (!sw.on) return [false, 'Tegangannya sudah pas, tetapi sakelarnya masih terbuka.']; return [true, 'Tiga sel seri searah: 1,5 + 1,5 + 1,5 = 4,5 volt. Zetta menyala penuh!']; });
  },
};
T.tangki = {
  judul: 'Isi tangki kebun', mapel: 'Matematika', topik: 'volume', cerita: 'Kebun perlu 40.000 liter air. Alas tangki 5 m × 4 m. Setinggi berapa airnya? Ingat, 1 m³ = 1.000 liter.',
  petunjuk: ['Ubah dulu 40.000 liter menjadi meter kubik.', 'Volume = panjang × lebar × tinggi. Jadi 40 = 5 × 4 × tinggi.'],
  buat(b, api) {
    b.innerHTML = `<svg viewBox="0 0 520 240" class="gbr"></svg>${geser('gT', 'Tinggi air', 0, 3, .25, .5)}`; const g = b.firstChild, i = b.querySelector('input'), o = b.querySelector('output');
    const gb = () => { const h = +i.value, y = h * 50; o.textContent = String(h).replace('.', ',') + ' m'; g.innerHTML = `<polygon points="150,${200 - y} 350,${200 - y} 420,${165 - y} 220,${165 - y}" fill="#7fdbe6"/><polygon points="150,200 350,200 350,${200 - y} 150,${200 - y}" fill="#36b4c2" opacity=".85"/><polygon points="350,200 420,165 420,${165 - y} 350,${200 - y}" fill="#2694a6" opacity=".9"/><path d="M150 200h200V50H150zM350 200l70-35V15l-70 35M150 50l70-35h200" fill="none" stroke="#0e3b43" stroke-width="4" stroke-linejoin="round"/><text x="250" y="226" class="tk">5 m</text><text x="404" y="202" class="tk">4 m</text><path d="M130 200v-${y}" stroke="#d9694a" stroke-width="6"/><text x="92" y="${206 - y / 2}" class="tk">${o.textContent}</text>`; }; i.oninput = gb; gb();
    api.cek(() => { const h = +i.value, v = 20 * h; return [h === 2, h === 2 ? '5 × 4 × 2 = 40 m³, sama dengan 40.000 liter. Pas!' : `Isinya baru 5 × 4 × ${String(h).replace('.', ',')} = ${f1(v)} m³, atau ${(v * 1000).toLocaleString('id-ID')} liter. ${h < 2 ? 'Masih kurang.' : 'Terlalu banyak, meluap!'}`]; });
  },
};
T.fotosintesis = {
  judul: 'Dapur di dalam daun', mapel: 'Biologi', topik: 'fotosintesis', cerita: 'Pilih tiga bahan yang dipakai daun untuk memasak makanannya sendiri.', petunjuk: ['Daun punya "panel surya" kecil bernama klorofil.', 'Satu bahan dihisap akar, satu masuk lewat pori daun, satu datang dari langit.'],
  buat(b, api) {
    const B = [['Air', 1, 'dari akar'], ['Karbon dioksida', 1, 'dari udara'], ['Cahaya', 1, 'dari Matahari'], ['Oksigen', 0, 'gas'], ['Gula', 0, 'manis'], ['Batu', 0, 'dari tanah']].sort(() => Math.random() - .5), pil = new Set();
    b.innerHTML = `<svg viewBox="0 0 520 150" class="gbr"></svg><div class="kartu6">${B.map((x, i) => `<button class="pil" data-i="${i}" aria-pressed="false"><b>${x[0]}</b><small>${x[2]}</small></button>`).join('')}</div>`; const g = b.firstChild;
    const gb = () => { g.innerHTML = `<path d="M90 120C110 20 260-10 440 40 380 140 210 165 90 120z" fill="${pil.size === 3 ? '#4caf5a' : '#8fc76b'}"/><path d="M70 130C180 100 290 70 430 44M190 98l20-46M260 80l30-44M210 94l54 34M290 72l62 30" stroke="#f6f1d8" stroke-width="5" fill="none" stroke-linecap="round"/>${[...pil].map((i, k) => `<g transform="translate(${190 + k * 85} ${88 - k * 12})"><rect x="-40" y="-17" width="80" height="34" rx="17" fill="#fff8ea"/><text class="tk kecil" y="6">${B[i][0].split(' ')[0]}</text></g>`).join('')}`; };
    b.addEventListener('click', e => { const k = e.target.closest('.pil'); if (!k) return; bunyi('klik'); const i = +k.dataset.i; pil.has(i) ? pil.delete(i) : pil.size < 3 && pil.add(i); b.querySelectorAll('.pil').forEach((q, j) => q.setAttribute('aria-pressed', pil.has(j))); gb(); }); gb();
    api.cek(() => { if (pil.size < 3) return [false, 'Pilih tiga bahan dulu.']; const s = [...pil].filter(i => !B[i][1]).map(i => B[i][0]); return s.length ? [false, s.some(x => x === 'Oksigen' || x === 'Gula') ? `${s.join(' dan ')} adalah hasil masakan daun, bukan bahannya.` : 'Batu tidak bisa dimasak daun!'] : [true, 'Air + karbon dioksida + cahaya menjadi gula dan oksigen.']; });
  },
};
T.kpk = {
  judul: 'Samakan kedip lampu', mapel: 'Matematika', topik: 'fpb_kpk', cerita: 'Lampu utara menyala tiap 6 detik, lampu timur tiap 8 detik. Geser penanda ke detik pertama saat keduanya menyala bersama lagi.', petunjuk: ['Lihat titik di kedua garis. Kapan keduanya sejajar?', 'Kelipatan 6: 6, 12, 18, ... Kelipatan 8: 8, 16, ... Cari yang sama.'],
  buat(b, api) {
    b.innerHTML = `<svg viewBox="0 0 520 190" class="gbr"></svg>${geser('gK', 'Detik ke-', 1, 50, 1, 5)}`; const g = b.firstChild, i = b.querySelector('input'), o = b.querySelector('output'), X = v => 30 + v * 9.2;
    const gb = () => { const v = +i.value; o.textContent = v; g.innerHTML = [[6, 50, '#d9694a', 'Utara'], [8, 142, '#17908a', 'Timur']].map(([k, y, w, n]) => `<text x="30" y="${y - 26}" class="tk kiri">${n}: tiap ${k} detik</text><path d="M30 ${y}H494" stroke="#0e3b43" stroke-width="4"/>${[...Array(50 / k | 0)].map((_, j) => { const m = (j + 1) * k, kena = m === v; return `<circle cx="${X(m)}" cy="${y}" r="${kena ? 15 : 10}" fill="${w}"/><text x="${X(m)}" y="${y + 32}" class="tk kecil">${m}</text>`; }).join('')}`).join('') + `<path d="M${X(v)} 30V160" stroke="#ffb000" stroke-width="5" stroke-dasharray="9 7"/>`; }; i.oninput = gb; gb();
    api.cek(() => { const v = +i.value; return [v === 24, v === 24 ? 'KPK dari 6 dan 8 adalah 24. Setiap 24 detik seluruh lampu serempak!' : v === 48 ? '48 memang sama-sama menyala, tetapi ada yang lebih dulu.' : v % 6 && v % 8 ? 'Di detik itu tidak ada lampu yang menyala.' : `Baru lampu ${v % 6 ? 'timur' : 'utara'} yang menyala di detik itu.`]; });
  },
};
T.kode = {
  judul: 'Program robot pembersih', mapel: 'Teknologi', topik: 'pemrograman', cerita: 'Susun perintah supaya robot sampai ke bintang. Paling banyak 7 blok, jadi manfaatkan "Ulangi".', petunjuk: ['Robot menghadap ke atas. "Belok" hanya memutar, tidak melangkah.', 'Maju 4 bisa ditulis sebagai "Ulangi 4" lalu "Maju". Ulangi hanya berlaku untuk satu blok setelahnya.'],
  buat(b, api) {
    const N = 6, TB = new Set(['1,2', '2,2', '3,2', '3,4', '5,3', '0,0', '2,5', '4,5']), mul = { x: 0, y: 4, d: 3 }, tuj = [4, 0], NM = { maju: 'Maju', kiri: 'Belok kiri', kanan: 'Belok kanan', u3: 'Ulangi 3', u4: 'Ulangi 4' }, D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let pr = [], r = { ...mul }, jalan = 0;
    b.innerHTML = `<div class="kode"><svg viewBox="0 0 244 244" class="gbr"></svg><div><div class="palet">${Object.entries(NM).map(([k, v]) => `<button class="blok b-${k[0] === 'u' ? 'u' : k}" data-k="${k}">${v}</button>`).join('')}</div><ol class="prog" aria-label="Program"></ol><button class="tipis" data-x="1">Hapus blok terakhir</button></div></div>`; const g = b.querySelector('svg'), ol = b.querySelector('ol');
    const gb = () => { let s = ''; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) s += `<rect x="${x * 40 + 4}" y="${y * 40 + 4}" width="36" height="36" rx="7" fill="${TB.has(x + ',' + y) ? '#c97a56' : '#e9f2df'}"/>`; s += `<path transform="translate(${tuj[0] * 40 + 22} ${tuj[1] * 40 + 22})" d="M0-14l4.200 9 9.800 1-7.200 6.600 2 9.900L0 7.500l-8.800 5 2-9.900L-14-4l9.800-1z" fill="#ffb000"/><g transform="translate(${r.x * 40 + 22} ${r.y * 40 + 22}) rotate(${r.d * 90})"><rect x="-13" y="-13" width="26" height="26" rx="8" fill="#17908a"/><path d="M4-7l8 7-8 7z" fill="#fff8ea"/></g>`; g.innerHTML = s; ol.innerHTML = pr.length ? pr.map((k, i) => `<li class="blok b-${k[0] === 'u' ? 'u' : k} ${i === jalan - 1 ? 'jalan' : ''}">${NM[k]}</li>`).join('') : '<li class="kosong">Ketuk blok di atas untuk mulai</li>'; };
    b.addEventListener('click', e => { const q = e.target.closest('button'); if (!q || jalan) return; bunyi('klik'); if (q.dataset.x) pr.pop(); else if (pr.length < 7) pr.push(q.dataset.k); else api.kata(false, 'Sudah 7 blok. Hapus satu dulu.'); r = { ...mul }; gb(); }); gb();
    api.cek(async () => { if (!pr.length) return [false, 'Programnya masih kosong.']; r = { ...mul }; let ul = 1, tab = false; const td = () => new Promise(z => setTimeout(z, 230)); for (let i = 0; i < pr.length && !tab; i++) { jalan = i + 1; const k = pr[i]; if (k[0] === 'u') { ul = +k[1]; gb(); await td(); continue; } for (let n = 0; n < ul && !tab; n++) { if (k === 'maju') { const x = r.x + D[r.d][0], y = r.y + D[r.d][1]; if (x < 0 || y < 0 || x >= N || y >= N || TB.has(x + ',' + y)) tab = true; else { r.x = x; r.y = y; } } else r.d = (r.d + (k === 'kanan' ? 1 : 3)) % 4; bunyi('langkah'); gb(); await td(); } ul = 1; } const ke = jalan; jalan = 0; gb(); return r.x === tuj[0] && r.y === tuj[1] && !tab ? [true, `Sampai dengan ${pr.length} blok! Perulangan membuat program lebih pendek.`] : [false, tab ? `Robot menabrak di blok ke-${ke}. Periksa langkah sebelumnya.` : 'Robot berhenti sebelum bintang. Itu biasa, namanya mencari kutu program!']; });
  },
};
T.jembatan = {
  judul: 'Kabel Jembatan Cahaya', mapel: 'Matematika', topik: 'pythagoras', cerita: 'Tiang tingginya 6 m. Titik ikat di jalan berjarak 8 m dari kaki tiang. Berapa panjang kabel miringnya?', petunjuk: ['Tiang dan jalan membentuk sudut siku-siku, kabel adalah sisi miringnya.', '6² + 8² = 36 + 64 = 100. Bilangan berapa yang dikali dirinya sendiri hasilnya 100?'],
  buat(b, api) {
    b.innerHTML = `<svg viewBox="0 0 520 240" class="gbr"></svg>${geser('gJ', 'Panjang kabel', 6, 15, .5, 7)}`; const g = b.firstChild, i = b.querySelector('input'), o = b.querySelector('output');
    const gb = () => { const L = +i.value, s = 26, ax = 130, ay = 210 - 6 * s, pas = L === 10, k = Math.min(L, 10) / 10, ex = ax + 8 * s * k, ey = ay + 6 * s * k, lbh = Math.max(0, L - 10); o.textContent = String(L).replace('.', ',') + ' m'; g.innerHTML = `<rect x="0" y="210" width="520" height="30" fill="#7c868c"/><rect x="${ax - 10}" y="${ay - 6}" width="20" height="${6 * s + 6}" fill="#d9694a"/><path d="M${ax + 10} 194h16v16" fill="none" stroke="#0e3b43" stroke-width="3"/><circle cx="${ax + 8 * s}" cy="210" r="9" fill="#ffb000"/><path d="${lbh ? `M${ax} ${ay}Q${ax + 4 * s} ${ay + 3 * s + lbh * 26} ${ax + 8 * s} 210` : `M${ax} ${ay}L${ex} ${ey}`}" stroke="${pas ? '#17908a' : '#0e3b43'}" stroke-width="6" fill="none" stroke-linecap="round"/><text x="${ax - 42}" y="${ay + 3 * s}" class="tk">6 m</text><text x="${ax + 4 * s}" y="232" class="tk" fill="#fff" style="fill:#fff">8 m</text><text x="${ax + 5 * s + 30}" y="${ay + 2.2 * s}" class="tk">${o.textContent}</text>`; }; i.oninput = gb; gb();
    api.cek(() => { const L = +i.value; return [L === 10, L === 10 ? '6² + 8² = 100 = 10². Kabel 10 meter kencang sempurna!' : L < 10 ? 'Kabelnya tidak sampai ke titik ikat.' : 'Kabelnya kendur. Terlalu panjang.']; });
  },
};
T.energi = {
  judul: 'Susun energi malam', mapel: 'Teknologi', topik: 'terbarukan', cerita: 'Malam ini kota perlu 100 sampai 110 MW, tanpa asap. Atur berapa pembangkit yang menyala.', petunjuk: ['Sekarang malam. Apa yang terjadi pada panel surya?', 'Coba 4 turbin angin dulu: 4 × 15 = 60 MW. Kurang berapa lagi?'],
  buat(b, api) {
    const P = [['Angin', 15, 4, '#7cc7d8'], ['Air terjun', 20, 3, '#2f8fb5'], ['Surya', 25, 4, '#ffb000'], ['Batu bara', 50, 2, '#6b6b6b']], n = [1, 0, 2, 0];
    b.innerHTML = `<svg viewBox="0 0 520 120" class="gbr"></svg><div class="atur">${P.map((p, i) => `<div><b>${p[0]}</b><small>${p[1]} MW per unit</small><span><button data-i="${i}" data-d="-1" aria-label="Kurangi ${p[0]}">−</button><output></output><button data-i="${i}" data-d="1" aria-label="Tambah ${p[0]}">+</button></span></div>`).join('')}</div>`; const g = b.firstChild, hasil = () => P.map((p, i) => i === 2 ? 0 : p[1] * n[i]);
    const gb = () => { const h = hasil(), t = h.reduce((a, x) => a + x, 0); let x = 20; g.innerHTML = `<rect x="20" y="46" width="480" height="36" rx="10" fill="#e4dcc6"/>${h.map((v, i) => { const w = v * 3, s = `<rect x="${x}" y="46" width="${Math.min(w, 500 - x)}" height="36" fill="${P[i][3]}"/>`; x += w; return x - w < 500 && w ? s : ''; }).join('')}<rect x="320" y="36" width="30" height="56" fill="none" stroke="#d9694a" stroke-width="4" rx="5"/><text x="335" y="26" class="tk kecil">100-110</text><text x="20" y="112" class="tk kiri">Total ${t} MW${n[2] ? '  (surya 0, sedang malam)' : ''}</text>${n[3] ? '<g fill="#6b6b6b" opacity=".6"><circle cx="440" cy="22" r="14"/><circle cx="462" cy="16" r="18"/><circle cx="484" cy="24" r="12"/></g>' : ''}`; b.querySelectorAll('output').forEach((o, i) => { o.textContent = n[i]; }); };
    b.addEventListener('click', e => { const q = e.target.closest('button[data-i]'); if (!q) return; bunyi('klik'); const i = +q.dataset.i; n[i] = Math.max(0, Math.min(P[i][2], n[i] + +q.dataset.d)); gb(); }); gb();
    api.cek(() => { const t = hasil().reduce((a, x) => a + x, 0); if (n[3]) return [false, 'Batu bara memang kuat, tetapi asapnya mengotori udara. Cari tanpa asap.']; if (t < 100) return [false, `Baru ${t} MW, kurang ${100 - t} MW.${n[2] ? ' Panel surya tidak bekerja malam hari.' : ''}`]; return t > 110 ? [false, `${t} MW terlalu banyak. Kurangi sedikit.`] : [true, `${t} MW bersih dari angin dan air. Kota terang tanpa asap!`]; });
  },
};
T.kecepatan = {
  judul: 'Hitung laju kurir', mapel: 'Matematika', topik: 'kecepatan', cerita: 'Obat harus menempuh 480 meter dalam 60 detik. Berapa laju paling kecil supaya sampai tepat waktu?', petunjuk: ['Laju = jarak : waktu.', '480 : 60 sama dengan 48 : 6.'],
  buat(b, api) {
    b.innerHTML = `<svg viewBox="0 0 520 150" class="gbr"></svg>${geser('gV', 'Laju', 2, 14, 1, 4)}`; const g = b.firstChild, i = b.querySelector('input'), o = b.querySelector('output');
    const gb = () => { const v = +i.value, x = 30 + Math.min(1.08, v * 60 / 480) * 420; o.textContent = `${v} m/detik (${f1(v * 3.6)} km/jam)`; g.innerHTML = `<path d="M30 100H490" stroke="#7c868c" stroke-width="22" stroke-linecap="round"/><path d="M40 100H480" stroke="#fff6df" stroke-width="3" stroke-dasharray="16 14"/><path d="M450 100V44h34l-8 11 8 11h-34" fill="#17908a" stroke="#17908a" stroke-width="4"/><g transform="translate(${x} 88)"><rect x="-26" y="-14" width="52" height="20" rx="7" fill="#d9694a"/><rect x="-14" y="-26" width="28" height="15" rx="6" fill="#2b5561"/><circle cx="-14" cy="8" r="7" fill="#0e3b43"/><circle cx="14" cy="8" r="7" fill="#0e3b43"/></g><text x="30" y="36" class="tk kiri">Setelah 60 detik</text>`; }; i.oninput = gb; gb();
    api.cek(() => { const v = +i.value; return [v === 8, v === 8 ? '480 : 60 = 8 meter per detik, atau 28,8 km/jam. Ayo berangkat!' : v < 8 ? `Dengan ${v} m/detik, kamu baru menempuh ${v * 60} meter.` : `${v} m/detik sampai lebih awal, tetapi kita mencari yang paling kecil supaya aman.`]; });
  },
};
T.biner = {
  judul: 'Baca lampu biner', mapel: 'Teknologi', topik: 'biner', cerita: 'Tembok menyala: 1101, 0101, 1010. Nyala bernilai 8, 4, 2, 1. Ubah menjadi angka biasa.', petunjuk: ['Jumlahkan nilai lampu yang menyala saja.', '1101 berarti 8 + 4 + 0 + 1.'],
  buat(b, api) {
    const K = ['1101', '0101', '1010'], n = [0, 0, 0]; b.innerHTML = `<div class="biner">${K.map((k, i) => `<div><div class="bits">${[...k].map((c, j) => `<span><small>${8 >> j}</small><i class="${c === '1' ? 'on' : ''}"></i></span>`).join('')}</div><span class="langkah"><button data-i="${i}" data-d="-1" aria-label="Kurangi">−</button><output>0</output><button data-i="${i}" data-d="1" aria-label="Tambah">+</button></span></div>`).join('')}</div>`;
    b.addEventListener('click', e => { const q = e.target.closest('button[data-i]'); if (!q) return; bunyi('klik'); const i = +q.dataset.i; n[i] = (n[i] + +q.dataset.d + 16) % 16; b.querySelectorAll('output')[i].textContent = n[i]; });
    api.cek(() => { const s = n.findIndex((v, i) => v !== parseInt(K[i], 2)); return s < 0 ? [true, '13, 5, 10. Itu nomor pintu rahasia pabrik!'] : [false, `Periksa kelompok ke-${s + 1}. ${n[s] < parseInt(K[s], 2) ? 'Nilainya masih kurang.' : 'Nilainya kebanyakan.'}`]; });
  },
};
T.sandi = {
  judul: 'Pecahkan pesan Nol', mapel: 'Teknologi', topik: 'sandi', cerita: 'Setiap huruf digeser dengan jumlah yang sama. Putar roda sampai pesannya terbaca.', petunjuk: ['Cari kata yang sudah kamu kenal dari kepingan huruf.', 'Kepingan hurufmu: T, O, L, O, N, G. Geser sampai kata pertamanya cocok.'],
  buat(b, api) {
    const g = 'YTQTSL FOFWN FPZ'; b.innerHTML = `<div class="sandi"><p class="kode-asli">${g}</p><p class="kode-buka" aria-live="polite"></p></div>${geser('gS', 'Geser mundur', 0, 12, 1, 0)}`; const i = b.querySelector('input'), o = b.querySelector('output'), p = b.querySelector('.kode-buka'); const gb = () => { o.textContent = i.value; p.textContent = g.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 65 - i.value + 26) % 26 + 65)); }; i.oninput = gb; gb();
    api.cek(() => [+i.value === 5, +i.value === 5 ? 'TOLONG AJARI AKU. Jadi selama ini ada yang meminta diajari!' : 'Belum menjadi kata yang bisa dibaca.']);
  },
};
T.roket = {
  judul: 'Tenaga Bintang Nusa', mapel: 'Fisika', topik: 'aksi_reaksi', cerita: 'Berat roket 5.000 kN menarik ke bawah. Satu mesin mendorong 1.500 kN ke atas. Pasang mesin sesedikit mungkin supaya roket naik.', petunjuk: ['Roket naik hanya jika gaya dorong lebih besar daripada beratnya.', '3 mesin = 4.500 kN. Cukupkah?'],
  buat(b, api) {
    let n = 1; b.innerHTML = `<svg viewBox="0 0 520 250" class="gbr"></svg><div class="atur satu"><div><b>Mesin</b><small>1.500 kN per mesin</small><span><button data-d="-1" aria-label="Kurangi mesin">−</button><output></output><button data-d="1" aria-label="Tambah mesin">+</button></span></div></div>`; const g = b.firstChild, o = b.querySelector('output');
    const gb = (y = 0, api_) => { const d = n * 1500; o.textContent = n; g.innerHTML = `<rect y="222" width="520" height="28" fill="#c9ced0"/><g transform="translate(260 ${-y})">${api_ ? [...Array(n)].map((_, i) => `<path d="M${(i - (n - 1) / 2) * 15 - 6} 212l6 ${26 + Math.random() * 18} 6-${26}z" fill="#ffb000"/>`).join('') : ''}<path d="M-26 196V84Q-26 40 0 18 26 40 26 84v112z" fill="#fff" stroke="#0e3b43" stroke-width="4"/><path d="M-22 62Q-14 34 0 18 14 34 22 62z" fill="#d9694a"/><circle cy="98" r="12" fill="#36b4c2" stroke="#0e3b43" stroke-width="4"/><path d="M-26 150l-24 48h24zM26 150l24 48H26z" fill="#d9694a"/>${[...Array(n)].map((_, i) => `<path d="M${(i - (n - 1) / 2) * 15 - 5} 197h10l3 14h-16z" fill="#0e3b43"/>`).join('')}</g><g stroke-width="12" stroke-linecap="round" fill="none"><path d="M120 120v${70}" stroke="#0e3b43"/><path d="M400 200v-${d / 71}" stroke="#17908a"/></g><path d="M104 184h32l-16 24z" fill="#0e3b43"/><path d="M384 ${206 - d / 71}h32l-16-24z" fill="#17908a"/><text x="120" y="100" class="tk">Berat 5.000</text><text x="420" y="240" class="tk">Dorong ${d.toLocaleString('id-ID')}</text>`; };
    b.addEventListener('click', e => { const q = e.target.closest('button[data-d]'); if (!q) return; bunyi('klik'); n = Math.max(1, Math.min(6, n + +q.dataset.d)); gb(); }); gb();
    api.cek(async () => { const ok = n * 1500 > 5000; bunyi('dor'); for (let i = 0; i < 22; i++) { gb(ok ? i * i * .5 : i < 11 ? Math.random() * 3 : 0, true); await new Promise(r => setTimeout(r, 45)); } gb(); return ok ? n === 4 ? [true, '4 × 1.500 = 6.000 kN, lebih besar dari 5.000 kN. Uji nyala berhasil!'] : [false, `${n} mesin bisa naik, tetapi boros. Ada yang lebih sedikit?`] : [false, `Dorongan ${(n * 1500).toLocaleString('id-ID')} kN masih kalah oleh berat 5.000 kN.`]; });
  },
};
export const TEKA = T;

/** Teka-teki penjelasan bebas; dinilai JEV. */
export const jelaskan = ({ tanya, kunci, kata, mapel, topik }) => ({
  judul: 'Jelaskan kepada Zetta', mapel, topik, cerita: tanya, petunjuk: [`Mulailah dengan kata "karena". Pikirkan: ${kunci.split(/[,;.]/)[0]}.`], bebas: true,
  buat(b, api) {
    b.innerHTML = '<textarea id="gE" rows="3" maxlength="240" placeholder="Tulis dengan kata-katamu sendiri..." aria-label="Penjelasanmu"></textarea><p class="catatan">Tidak ada nilai jelek di sini. Jangan tulis nama lengkap, alamat, atau nomor telepon.</p>'; const ta = b.querySelector('textarea'); let ke = 0;
    api.cek(async () => { const s = ta.value.trim(); if (s.length < 6) return [false, 'Tulis dulu satu kalimat, ya.']; ke++; const { skor } = await nilai(tanya, kunci, kata, s); if (skor === 2) return [true, `Tepat! ${kunci}`]; if (skor === 1) return ke > 1 ? [true, `Hampir lengkap, bagus! Intinya: ${kunci}`] : [false, 'Sebagian sudah benar! Bisa kamu tambah sedikit lagi?']; return ke > 1 ? [true, `Terima kasih sudah mencoba. Intinya: ${kunci}`] : [false, `Belum pas. ${this.petunjuk[0]}`]; });
  },
});
export { el };
