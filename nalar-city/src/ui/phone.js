// "Ponsel" pemain: misi, peta, jurnal, rapor, bengkel, kalkulator, pengaturan.
import { modal, note, el, esc, toast, wireScratch } from './ui.js';
import { drawBigMap, mapToWorld } from './map.js';
import { STORY, unlocked, lockReason } from '../missions/story.js';
import { SIDE, CARDS } from '../missions/side.js';
import { PLACES } from '../world/layout.js';
import { state, save, reset, rank } from '../game/state.js';
import { rupiah } from '../edu/logic.js';
import { setSound, setStation, STATIONS, sfx } from '../game/audio.js';

const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

export function openPhone(G) {
  const apps = [['misi', '🎯', 'Misi'], ['peta', '🗺️', 'Peta'], ['jurnal', '📚', 'Kartu Ilmu'], ['rapor', '📊', 'Rapor'], ['kalkulator', '🧮', 'Kalkulator'], ['atur', '⚙️', 'Pengaturan'], ['bantu', '🎮', 'Kontrol'], ['kredit', '✨', 'Tentang']];
  modal({
    kicker: `${esc(state.name)} · ${rank(state.xp)} · ${state.level}`, title: 'Ponsel', dismissible: true,
    html: `<div class="apps">${apps.map(([id, icon, name]) => `<button class="app" data-app="${id}"><span>${icon}</span>${name}</button>`).join('')}</div>`,
    actions: [],
    onMount(body, close) {
      body.querySelectorAll('.app').forEach((b) => (b.onclick = () => { sfx('click'); close(); APPS[b.dataset.app](G); }));
    },
  });
}

function missions(G) {
  const row = (q, story) => {
    const done = state.done[q.id];
    const open = !story || unlocked(q, state);
    return `<li class="mission ${open ? '' : 'locked'}"><div><b>${story ? `${q.n}. ` : ''}${q.title}</b><small>${q.concept} · ${PLACES[q.place].name}${open ? '' : ` · 🔒 ${lockReason(q)}`}</small></div><span class="stars3">${done ? starText(done.stars) : ''}</span>${open ? `<button class="btn" data-mark="${q.place}">GPS</button><button class="btn" data-ride="${q.place}">Ojek</button>` : ''}</li>`;
  };
  modal({
    kicker: 'Daftar tugas', title: 'Misi', wide: true, dismissible: true,
    html: `<p>GPS menandai jalan. Ojek mengantarmu langsung (Rp5.000), berguna bila waktu pelajaran terbatas.</p><h3>Misi utama</h3><ul class="list">${STORY.map((q) => row(q, true)).join('')}</ul><h3>Side quest</h3><ul class="list">${SIDE.map((q) => row(q, false)).join('')}<li class="mission"><div><b>Sandi Grafiti</b><small>Aritmetika modular · ${state.graffiti.length}/4 terbuka · cari tembok bertanda ungu</small></div></li></ul>`,
    onMount(body, close) {
      body.querySelectorAll('[data-mark]').forEach((b) => (b.onclick = () => { G.setWaypoint(PLACES[b.dataset.mark]); close(); toast('Rute GPS dipasang di minimap.', 'ok'); }));
      body.querySelectorAll('[data-ride]').forEach((b) => (b.onclick = () => { close(); G.ride(PLACES[b.dataset.ride]); }));
    },
  });
}

export function openMap(G) {
  let target = null;
  modal({
    kicker: 'Ketuk peta untuk memasang GPS', title: 'Peta Arunika', wide: true, dismissible: true,
    html: '<canvas id="big" width="720" height="720" aria-label="Peta kota"></canvas><p class="legend">Angka = misi utama · T taksi · K uji kecepatan · P pasar · H Hanoi · B bengkel</p>',
    actions: [{ label: 'Tutup', value: null }],
    onMount(body, close, card) {
      const cv = body.querySelector('#big');
      const ride = el('button', { class: 'btn primary' }, 'Naik ojek ke titik (Rp5.000)');
      ride.disabled = true;
      card.querySelector('footer').append(ride);
      const draw = () => drawBigMap(cv, G.baseMap, { pos: G.playerPos(), heading: G.playerHeading(), blips: G.blips(true), route: G.route() });
      cv.onclick = (e) => {
        const r = cv.getBoundingClientRect();
        const p = mapToWorld((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        const near = G.blips(true).find((b) => Math.hypot(b.x - p.x, b.z - p.z) < 26);
        target = near ? { x: near.x, z: near.z } : p;
        G.setWaypoint(target);
        ride.disabled = false;
        sfx('click'); draw();
      };
      ride.onclick = () => { close(); G.ride(target); };
      draw();
    },
  });
}

function journal() {
  modal({
    kicker: `${state.cards.length}/${CARDS.length} ditemukan`, title: 'Kartu Ilmu', wide: true, dismissible: true,
    html: `<div class="cards">${CARDS.map((c, i) => state.cards.includes(i) ? `<article><h3>${c[2]}</h3><p>${c[3]}</p></article>` : '<article class="locked"><h3>???</h3><p>Cari kartu bercahaya di kota.</p></article>').join('')}</div>`,
  });
}

const SKILLS = ['Matematika', 'Sains', 'Logika', 'Komputasional', 'Data'];
export function openReport() {
  const all = [...STORY, ...SIDE];
  const bars = SKILLS.map((s) => {
    const list = all.filter((q) => q.skill === s);
    const got = list.reduce((n, q) => n + (state.done[q.id]?.stars ?? 0), 0);
    return [s, Math.round((got / (list.length * 3)) * 100)];
  });
  const rows = all.filter((q) => state.done[q.id]).map((q) => [q.title, state.done[q.id]]);
  const text = `Rapor Nalar City — ${state.name} (${state.level})\n${rank(state.xp)}, ${state.xp} XP\n` + bars.map(([s, p]) => `${s}: ${p}%`).join('\n') + '\n' +
    rows.map(([t, d]) => `- ${t}: ${d.stars}/3 bintang, ${d.mistakes} salah, ${d.hints} petunjuk, ${d.plays}x main`).join('\n') + `\nPelanggaran lalu lintas: ${state.offences}`;
  const finished = !!state.done.final;
  modal({
    kicker: `${esc(state.name)} · ${state.level}`, title: finished ? 'Sertifikat Agen Nalar' : 'Rapor belajar', wide: true, dismissible: true,
    html: `${finished ? `<div class="cert"><p>Diberikan kepada</p><h3>${esc(state.name)}</h3><p>yang telah memulihkan Kota Arunika dengan berpikir logis dan teliti.</p><small>Nalar City · dibuat oleh @mtamim</small></div>` : ''}
      <div class="bars">${bars.map(([s, p]) => `<div><span>${s}</span><i><b style="width:${p}%"></b></i><em>${p}%</em></div>`).join('')}</div>
      <div class="scroll">${rows.length ? `<table class="truth"><thead><tr><th>Misi</th><th>Bintang</th><th>Salah</th><th>Petunjuk</th></tr></thead><tbody>${rows.map(([t, d]) => `<tr><td>${t}</td><td>${starText(d.stars)}</td><td>${d.mistakes}</td><td>${d.hints}</td></tr>`).join('')}</tbody></table>` : '<p>Belum ada misi selesai. Temui Dr. Laras di Rumah Sakit untuk mulai.</p>'}</div>
      <p>Persentase = bintang yang diraih dibanding bintang maksimum di bidang itu.</p><textarea id="rep" rows="5" readonly aria-label="Ringkasan untuk guru">${esc(text)}</textarea>`,
    actions: [{ label: 'Tutup', value: null }],
    onMount(body, close, card) {
      const b = el('button', { class: 'btn primary' }, 'Salin untuk guru');
      card.querySelector('footer').append(b);
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(text); toast('Ringkasan tersalin.', 'ok'); }
        catch { body.querySelector('#rep').select(); toast('Salin manual dari kotak teks.', 'warn'); }
      };
    },
  });
}

function calculator() {
  note('Kalkulator', '<p>Mendukung + − × ÷ ^ kurung, akar(), sin(), cos(), tan() (derajat).</p><details class="scratch" open><summary>Hitung</summary><input id="scratch" autocomplete="off" aria-label="Kalkulator"><output id="scratch-out">= …</output></details>', { ok: 'Tutup' });
  wireScratch(document.querySelector('#layer'));
}

function settings(G) {
  const s = state.settings;
  const opt = (v, cur, label) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${label}</option>`;
  modal({
    kicker: 'Sesuaikan', title: 'Pengaturan', dismissible: true,
    html: `<label class="field">Jenjang soal<select id="lv">${opt('SMP', state.level, 'SMP')}${opt('SMA', state.level, 'SMA')}</select></label>
      <label class="field">Kualitas grafis<select id="q">${opt('tinggi', G.quality(), 'Tinggi (bayangan + pendar)')}${opt('ringan', G.quality(), 'Ringan (ponsel lama)')}</select></label>
      <label class="field">Suara<select id="snd">${opt(true, s.sound, 'Hidup')}${opt(false, s.sound, 'Mati')}</select></label>
      <label class="field">Radio<select id="rad">${STATIONS.map((x, i) => opt(i, s.station, x ? x.name : 'Radio mati')).join('')}</select></label>
      <label class="field">Mode guru: buka semua misi<select id="all">${opt(false, state.unlockAll, 'Tidak')}${opt(true, state.unlockAll, 'Ya')}</select></label>
      <button class="link danger" id="wipe">Hapus semua progres</button>`,
    onMount(body, close) {
      body.querySelector('#lv').onchange = (e) => { state.level = e.target.value; save(); };
      body.querySelector('#q').onchange = (e) => { s.quality = e.target.value; G.setQuality(s.quality); save(); };
      body.querySelector('#snd').onchange = (e) => { s.sound = e.target.value === 'true'; setSound(s.sound); save(); };
      body.querySelector('#rad').onchange = (e) => { s.station = Number(e.target.value); setStation(s.station); save(); };
      body.querySelector('#all').onchange = (e) => { state.unlockAll = e.target.value === 'true'; G.refresh(); save(); };
      body.querySelector('#wipe').onclick = async () => {
        close();
        const yes = await modal({ title: 'Hapus semua progres?', html: '<p>Misi, uang, XP, dan kartu akan hilang dan tidak bisa dikembalikan.</p>', actions: [{ label: 'Batal', value: false, primary: true }, { label: 'Ya, hapus', value: true }] });
        if (yes) { reset(); G.restart(); }
      };
    },
  });
}

export const helpHtml = `<table class="keys"><tbody>
<tr><th>Bergerak / mengemudi</th><td>W A S D atau panah · joystick</td></tr>
<tr><th>Lari (jalan kaki) / turbo</th><td>Shift</td></tr>
<tr><th>Lompat / rem tangan</th><td>Spasi</td></tr>
<tr><th>Bicara, mulai misi</th><td>E</td></tr>
<tr><th>Naik / turun mobil</th><td>F</td></tr>
<tr><th>Ponsel · Peta · Radio</th><td>P · M · R</td></tr>
<tr><th>Putar kamera</th><td>seret layar · roda untuk jarak</td></tr></tbody></table>`;

const APPS = {
  misi: missions,
  peta: openMap,
  jurnal: journal,
  rapor: openReport,
  kalkulator: calculator,
  atur: settings,
  bantu: () => note('Kontrol', helpHtml, { ok: 'Tutup' }),
  kredit: () => note('Nalar City', `<p>Game dunia terbuka edukatif untuk SMP/SMA.</p><p class="big">Pembuat: <b>@mtamim</b></p><p>Kota, tokoh, model, dan musik seluruhnya orisinal. Dibangun dengan Three.js; huruf Chakra Petch dan Plus Jakarta Sans (SIL Open Font License).</p><p>Uang di dompetmu: ${rupiah(state.money)}.</p>`, { ok: 'Tutup' }),
};
