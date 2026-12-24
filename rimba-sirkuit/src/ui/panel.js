// Kartu misi: cerita, tujuan, tabel kebenaran, uji, petunjuk, dan pembahasan.
import { h, ROBOT_SVG, starText } from './dom.js';
import { MISSIONS, questById, parFor, countUsed, initialCells } from '../logic/missions.js';
import { combos } from '../logic/evaluate.js';
import { isUnlocked, nextMission, sandboxUnlocked } from '../logic/progress.js';
import { COMPONENTS } from '../logic/components.js';

const bit = (v) => h('span', { class: `bit${v ? ' satu' : ''}` }, v === undefined ? '?' : String(v));

const kunang = (text) => h('div', { class: 'kunang' }, h('span', { html: ROBOT_SVG }), h('p', {}, text));

export function tableModel(q) {
  const port = (id) => q.ports.find((p) => p.id === id);
  if (q.kind === 'truth') {
    return {
      inputs: q.inputs, outputs: q.outputs,
      rows: combos(q.inputs).map((vals) => ({ in: vals, want: q.fn(vals) })),
      title: 'Tabel kebenaran',
      legend: [...q.inputs, ...q.outputs].map((id) => `${id} = ${port(id).label}`).join(', '),
    };
  }
  if (q.kind === 'sequence') {
    return {
      inputs: q.inputs, outputs: q.outputs, title: 'Urutan uji',
      rows: q.steps.map((s) => ({ in: q.inputs.map((n) => s.in[n] || 0), want: q.outputs.map((n) => s.want[n]), label: s.label })),
      legend: [...q.inputs, ...q.outputs].map((id) => `${id} = ${port(id).label}`).join(', '),
    };
  }
  return null;
}

function truthTable(app, q) {
  const m = tableModel(q);
  if (!m) return specTable(app, q);
  const res = app.results[q.id];
  const shown = app.testing?.id === q.id ? app.testing.shown : res ? res.rows.length : 0;
  const source = app.testing?.id === q.id ? app.testing.result : res;
  // Lebih dari satu keluaran: "target" dan "kamu" jadi judul kelompok supaya kolomnya muat di kartu.
  const many = m.outputs.length > 1;
  const span = (count, text) => h('th', { class: 'pisah', colspan: count }, text);
  const signals = () => m.outputs.map((n, i) => h('th', { class: i ? '' : 'pisah' }, n));
  const labelHead = m.rows[0].label ? h('th', { class: 'langkah-label' }, 'Langkah') : null;
  const head = many
    ? [
      h('tr', {}, labelHead ? h('th', {}, '') : null, h('th', { colspan: m.inputs.length }, 'Masukan'), span(m.outputs.length, 'Target'), span(m.outputs.length, 'Kamu'), h('th', {}, '')),
      h('tr', {}, labelHead, m.inputs.map((n) => h('th', {}, n)), signals(), signals(), h('th', {}, '')),
    ]
    : h('tr', {},
      labelHead,
      m.inputs.map((n) => h('th', {}, n)),
      h('th', { class: 'pisah' }, `${m.outputs[0]} target`),
      h('th', { class: 'pisah' }, `${m.outputs[0]} kamu`),
      h('th', {}, ''),
    );
  const body = m.rows.map((row, i) => {
    const r = i < shown ? source?.rows[i] : null;
    return h('tr', {
      class: r && !r.ok ? 'salah' : '',
      'data-row': i,
      tabindex: 0,
      title: 'Pasang kondisi ini di dunia',
      onclick: () => app.forceRow(q.id, i),
      onkeydown: (e) => { if (e.key === 'Enter') app.forceRow(q.id, i); },
    },
      row.label ? h('td', { class: 'langkah-label' }, row.label) : null,
      row.in.map((v) => h('td', {}, bit(v))),
      row.want.map((v, k) => h('td', { class: k ? '' : 'pisah' }, bit(v))),
      m.outputs.map((n, k) => h('td', { class: `milik${k ? '' : ' pisah'}`, 'data-out': k }, bit(r ? r.got[k] : undefined))),
      h('td', { class: 'status' }, r ? h('span', { class: `tanda ${r.ok ? 'ya' : 'tidak'}` }, r.ok ? '✓' : '✗') : ''),
    );
  });
  return h('div', {},
    h('h3', {}, m.title),
    h('div', { class: 'tabel-wrap' }, h('table', { class: many ? 'tabel rapat' : 'tabel' }, h('thead', {}, head), h('tbody', {}, body))),
    h('p', { class: 'tempat' }, `${m.legend}. Ketuk satu baris untuk memasang kondisinya di dunia.`),
  );
}

function specTable(app, q) {
  const res = app.testing?.id === q.id ? null : app.results[q.id];
  const items = q.kind === 'sorter'
    ? [['Saklar mulai mati', 'ban diam'], ['Deretan 1', '5 benda tepat'], ['Deretan 2', '6 benda tepat'], ['Deretan 3', '7 benda tepat']]
    : [['Saklar mati', 'diam 0'], ['Saklar hidup', 'berkedip'], ['Dimatikan lagi', 'diam 0']];
  return h('div', {},
    h('h3', {}, 'Target perilaku'),
    h('div', { class: 'tabel-wrap' }, h('table', { class: 'tabel' },
      h('thead', {}, h('tr', {}, h('th', { class: 'langkah-label' }, 'Uji'), h('th', {}, 'Target'), h('th', {}, 'Hasilmu'), h('th', {}, ''))),
      h('tbody', {}, items.map(([label, want], i) => {
        const r = res?.rows[i];
        return h('tr', { class: r && !r.ok ? 'salah' : '' },
          h('td', { class: 'langkah-label' }, label), h('td', {}, want), h('td', {}, r ? r.got[0] : '?'),
          h('td', {}, r ? h('span', { class: `tanda ${r.ok ? 'ya' : 'tidak'}` }, r.ok ? '✓' : '✗') : ''));
      })),
    )),
    q.kind === 'sorter' ? h('p', { class: 'tempat' }, 'Buah matang = bulat dan merah. Buah mentah = bulat, tidak merah. Daun merah = merah, tidak bulat.') : null,
  );
}

/** Menyorot baris yang sesuai dengan keadaan dunia saat ini. */
export function updateLive(panel, app) {
  const q = app.active && questById(app.active);
  if (!q || (q.kind !== 'truth')) return;
  const now = q.inputs.map((n) => app.game.value(q.id, n));
  const index = now.reduce((a, v) => a * 2 + v, 0);
  const testing = app.testing?.id === q.id;
  for (const tr of panel.querySelectorAll('tr[data-row]')) {
    const i = Number(tr.dataset.row);
    const active = i === index;
    tr.classList.toggle('aktif', active);
    const res = testing ? (i < app.testing.shown ? app.testing.result.rows[i] : null) : app.results[q.id]?.rows[i];
    for (const td of tr.querySelectorAll('.milik')) {
      const k = Number(td.dataset.out);
      const v = active && !testing ? app.game.value(q.id, q.outputs[k]) : res?.got[k];
      const el = td.firstChild;
      const text = v === undefined ? '?' : String(v);
      if (el.textContent !== text) {
        el.textContent = text;
        el.classList.toggle('satu', v === 1);
      }
    }
  }
}

function hintBlock(app, q) {
  const level = app.game.progress.stats[q.id]?.hint || 0;
  if (!level) return null;
  const items = [h('div', { class: 'petunjuk' }, h('b', {}, 'Ide. '), q.hints[0])];
  if (level >= 2) items.push(h('div', { class: 'petunjuk' }, h('b', {}, 'Arah. '), q.hints[1]));
  if (level >= 3) {
    items.push(h('div', { class: 'petunjuk' }, h('b', {}, 'Contoh sebagian. '), q.ghost ? 'Lihat bayangan biru di meja rakit. Itu sebagian dari satu rancangan yang benar; sisanya giliranmu.' : 'Untuk tugas ini tidak ada contoh: coba uji satu per satu dengan mode inspeksi.'));
  }
  return h('div', {}, items);
}

function failureText(q, result) {
  const bad = result.rows.filter((r) => !r.ok);
  if (q.kind === 'sorter') {
    const items = bad.find((r) => r.items?.length);
    const miss = items?.items.find((i) => !i.ok);
    const name = { ripe: 'buah matang', green: 'buah mentah', leaf: 'daun merah' };
    if (bad.some((r) => r.got[0] === 'benda tidak sampai')) return 'Benda tidak sampai ke ujung. Apakah motor ban mendapat sinyal saat S = 1?';
    if (miss) return `Pada ${items.label.toLowerCase()}, ${name[miss.type]} berakhir di ${miss.dest === 'peti' ? 'peti matang' : 'sisa'}. Periksa syarat lengan dan lama penunda.`;
    return 'Ban harus diam ketika saklar mulai mati.';
  }
  if (q.kind === 'blink') return bad[0].label === 'Saklar hidup' ? 'Saat saklar hidup, suar belum berkedip.' : 'Saat saklar mati, suar masih menyala.';
  if (bad.some((r) => r.conflict)) return 'Ada jalur bentrok (merah): dua keluaran menempel pada kabel atau perangkat yang sama.';
  if (bad.some((r) => r.stable === false)) return 'Keluaran tidak stabil: ada kabel umpan balik yang terus membalik nilainya.';
  if (bad.some((r) => r.history)) return 'Hasilnya bergantung pada kejadian sebelumnya. Untuk tugas ini keluaran hanya boleh bergantung pada masukan saat ini.';
  const first = result.rows.indexOf(bad[0]) + 1;
  return `${bad.length} dari ${result.rows.length} baris belum cocok. Mulai dari baris ${first}: ketuk baris itu, nyalakan Inspeksi, lalu telusuri nilainya.`;
}

function resultBlock(app, q) {
  if (app.testing?.id === q.id) {
    return h('div', { class: 'hasil' }, h('p', {}, 'Menguji di dunia… perhatikan lampunya.'), h('button', { type: 'button', id: 'btn-skip', onclick: () => app.skipTest() }, 'Lewati animasi'));
  }
  const r = app.results[q.id];
  if (!r) return null;
  if (!r.pass) {
    return h('div', { class: 'hasil gagal' }, h('h3', {}, 'Belum tepat'), h('p', {}, failureText(q, r)), h('p', { class: 'tempat' }, 'Tidak ada hukuman. Ubah sirkuitmu lalu uji lagi.'));
  }
  const next = q.num ? nextMission(app.game.progress) : null;
  const par = parFor(q);
  return h('div', { class: 'hasil lulus' },
    h('h3', {}, 'Sirkuitmu benar ', h('span', { class: 'bintang' }, starText(r.stars))),
    h('ul', {},
      h('li', {}, 'Perilaku sesuai target'),
      h('li', {}, `${r.used.gates <= par.gates ? 'Hemat gerbang' : 'Gerbang masih bisa dikurangi'}: ${r.used.gates} (target ${par.gates})`),
      h('li', {}, `${r.used.tiles <= par.tiles ? 'Hemat blok' : 'Blok masih bisa dikurangi'}: ${r.used.tiles} (target ${par.tiles})`),
    ),
    h('h3', {}, 'Pembahasan'), h('p', {}, q.debrief),
    h('h3', {}, 'Di dunia nyata'), h('p', {}, q.realWorld),
    q.id === 'm3' ? h('p', {}, h('b', {}, 'Mode bebas terbuka. '), 'Pilih lewat Menu untuk bereksperimen di mana saja.') : null,
    q.id === 'm8' ? h('p', {}, h('b', {}, 'Stasiun Rimba hidup kembali! '), 'Antena mengirim kabar ke kota. Terima kasih, teknisi.') : null,
    h('div', { class: 'tombol' },
      next ? h('button', { type: 'button', class: 'utama', id: 'btn-next', onclick: () => app.goTo(next.id) }, `Lanjut: ${next.title}`) : h('button', { type: 'button', class: 'utama', onclick: () => app.openReport() }, 'Lihat rapor'),
    ),
  );
}

function radioBlock(app, q) {
  const state = app.game.radioState();
  const done = app.game.progress.done.radio;
  return h('div', {},
    h('h3', {}, `Siaran ${state.round + 1} dari ${state.targets.length}: frekuensi`),
    h('div', { class: 'radio-angka', id: 'radio-target' }, String(state.targets[state.round])),
    h('p', { class: 'tempat' }, 'Tuas bernilai 8, 4, 2, dan 1. Lampu di sebelahnya menunjukkan bit yang menyala.'),
    h('div', { class: 'tombol' }, h('button', { type: 'button', class: 'utama', id: 'btn-lock', onclick: () => app.lockRadio() }, 'Kunci frekuensi')),
    app.radioMessage ? h('div', { class: `hasil ${app.radioMessage.pass ? 'lulus' : 'gagal'}` }, h('p', {}, app.radioMessage.text)) : null,
    done ? h('div', { class: 'hasil lulus' }, h('h3', {}, 'Selesai ', h('span', { class: 'bintang' }, starText(done.stars))), h('p', {}, q.debrief), h('p', {}, q.realWorld)) : null,
  );
}

const TUTORIAL = [
  ['walk', 'Jalan-jalan: tombol WASD, atau tuas di layar sentuh'],
  ['build', 'Tekan "Meja rakit" (tombol V)'],
  ['wire', 'Pilih Kabel, lalu pasang petak demi petak atau seret'],
  ['lever', 'Tekan saklar S dan lihat apa yang menyala'],
  ['test', 'Tekan "Uji sirkuit"'],
];

export function renderPanel(panel, app) {
  const { game } = app;
  const scroll = panel.scrollTop;
  const q = app.active && questById(app.active);
  const collapse = h('button', { type: 'button', class: 'lipat', id: 'btn-fold', onclick: () => app.toggleFold() }, app.folded ? 'Tampilkan soal' : 'Sembunyikan');
  const parts = [];

  if (!q) {
    parts.push(h('div', { class: 'kepala' }, h('h2', {}, 'Mode bebas'), collapse));
    parts.push(kunang('Semua komponen boleh dipakai di mana saja. Coba buat lampu yang menyala bergantian, atau pintu yang hanya terbuka saat malam.'));
    parts.push(h('div', { class: 'tombol' },
      h('button', { type: 'button', onclick: () => app.openMissions() }, 'Kembali ke misi'),
      h('button', { type: 'button', onclick: () => app.clearFree() }, 'Bersihkan sirkuit bebas')));
    parts.push(componentInfo(app));
  } else {
    const done = game.progress.done[q.id];
    const open = isUnlocked(game.progress, q.id);
    parts.push(h('div', { class: 'kepala' }, h('h2', {}, q.num ? `${q.num}. ${q.title}` : q.title), collapse));
    parts.push(h('p', { class: 'tempat' }, `${q.num ? 'Misi utama' : 'Side quest'} di ${q.place.toLowerCase()}. `, done ? h('span', { class: 'bintang' }, starText(done.stars)) : 'Belum selesai.'));
    if (!open) {
      const need = q.num ? MISSIONS[q.num - 2] : questById('m2');
      parts.push(kunang(`Meja ini masih terkunci. Selesaikan "${need.title}" dulu, atau minta guru menyalakan Mode guru.`));
      parts.push(h('div', { class: 'tombol' }, h('button', { type: 'button', class: 'utama', onclick: () => app.goTo(need.id) }, `Ke ${need.title}`)));
    } else {
      parts.push(kunang(q.story));
      parts.push(h('div', { class: 'tujuan' }, q.goal));
      parts.push(h('div', { class: 'tombol' },
        app.view.mode === 'walk' ? h('button', { type: 'button', class: 'utama', id: 'btn-build', onclick: () => app.toggleView() }, 'Buka meja rakit') : null,
        app.view.mode === 'walk' ? h('button', { type: 'button', onclick: () => app.teleport(q.id) }, 'Pergi ke lokasi') : null));
      if (q.id === 'm1' && !done) {
        parts.push(h('div', {}, h('h3', {}, 'Latihan singkat'), h('ul', { class: 'daftar-latihan' }, TUTORIAL.map(([k, text]) => h('li', { class: app.learned.has(k) ? 'selesai' : '' }, text)))));
      }
      if (q.kind === 'radio') parts.push(radioBlock(app, q));
      else {
        parts.push(resultBlock(app, q));
        parts.push(truthTable(app, q));
        const level = game.progress.stats[q.id]?.hint || 0;
        parts.push(h('div', { class: 'tombol' },
          h('button', { type: 'button', class: 'utama', id: 'btn-test', disabled: Boolean(app.testing), onclick: () => app.runCheck() }, 'Uji sirkuit'),
          h('button', { type: 'button', id: 'btn-hint', disabled: level >= 3, onclick: () => app.hint() }, level >= 3 ? 'Petunjuk habis' : `Petunjuk ${level + 1} dari 3`),
          h('button', { type: 'button', id: 'btn-reset', onclick: () => app.resetBoard() }, 'Reset meja')));
      }
      if (q.kind === 'radio') parts.push(h('div', { class: 'tombol' }, h('button', { type: 'button', id: 'btn-hint', onclick: () => app.hint() }, 'Petunjuk')));
      parts.push(hintBlock(app, q));
      const forced = [...game.overrides.keys()].some((k) => k.startsWith(`${q.id}:`)) || [...game.board(q.id).cells.values()].some((c) => c.force !== undefined);
      if (forced && !app.testing) parts.push(h('div', { class: 'petunjuk' }, 'Kondisi uji sedang dipasang paksa. ', h('button', { type: 'button', id: 'btn-release', onclick: () => app.releaseForced() }, 'Lepas')));
      parts.push(componentInfo(app));
      if (q.kind !== 'radio') {
        const used = countUsed(game.board(q.id).cells);
        const par = parFor(q);
        const base = countUsed(initialCells(q));
        parts.push(h('p', { class: 'tempat', id: 'pakai' }, `Bintang tambahan bila hemat: paling banyak ${par.gates} gerbang dan ${par.tiles} blok. Sekarang ${used.gates} gerbang, ${used.tiles} blok${base.tiles ? ' (termasuk bawaan)' : ''}.`));
      }
      if (q.id === 'm3' && done && sandboxUnlocked(game.progress)) parts.push(h('p', { class: 'tempat' }, 'Mode bebas tersedia di Menu.'));
    }
  }
  panel.replaceChildren(...parts.filter(Boolean));
  panel.classList.toggle('terlipat', app.folded);
  panel.scrollTop = scroll;
}

function componentInfo(app) {
  const def = COMPONENTS[app.selected];
  if (!def) return null;
  return h('p', { class: 'tempat', id: 'info-komponen' }, h('b', {}, `${def.name}. `), def.desc);
}
