import * as THREE from 'three';
import * as L from '../edu/logic.js';
import { PLACES } from '../world/layout.js';
import { box, glow, textSprite, makePerson } from '../world/models.js';
import { modal, note, el, toast } from '../ui/ui.js';
import { sfx } from '../game/audio.js';

async function runTaxi(m) {
  const spots = ['rs', 'market', 'school', 'police', 'data', 'garage', 'water', 'power'].map((k) => PLACES[k]);
  const dest = L.pick(spots);
  const from = PLACES.taxi;
  const km = Math.max(2, Math.round((Math.abs(dest.x - from.x) + Math.abs(dest.z - from.z)) / 100));
  const q = L.taxiQuestion(m.level, km);
  const who = L.pick(['Ibu Ratna', 'Pak Joko', 'Kak Mira', 'Mas Bayu', 'Nenek Sri']);
  await m.say(who, [`Ke <b>${dest.name}</b>, ya. Jaraknya ${km} km. Berapa ongkosnya?`], '#ffc400');
  let first = true;
  for (;;) {
    const v = await m.askNumber({ kicker: 'Taksi Nalar · Fungsi linear', title: 'Hitung argo', html: `<p>${q.text}</p>`, unit: 'rupiah', hints: ['Ongkos = tarif buka pintu + (tarif per km × jarak).'], submit: 'Sebutkan ongkos' });
    if (v === q.answer) break;
    first = false; m.stats.mistakes++; sfx('no'); toast(`${who}: “Sepertinya hitungannya belum pas.”`, 'warn');
  }
  sfx('coin');
  m.G.boardCarAt(from.x, -4, Math.PI / 2);
  m.objective(`Antar ${who} ke ${dest.name}`);
  m.waypoint(dest);
  m.marker(dest.x, dest.z, 0xffc400, dest.name);
  let time = 0;
  await m.until((dt) => { time += dt; m.timer(`${time.toFixed(0)} dtk`); return m.near(dest, 14) && m.G.speed() < 4; });
  const tip = first ? 15000 : 0;
  await note('Sampai tujuan', `<p>${q.why}</p>${tip ? `<p>Bonus hitungan tepat sekali coba: ${L.rupiah(tip)}.</p>` : ''}`, { ok: 'Terima ongkos' });
  return { money: 25000 + tip, xp: 30 };
}

async function runSpeed(m) {
  const kmh = L.pick([36, 54, 72]), dist = 270, target = dist / (kmh / 3.6);
  await m.say('Pak Bima', [`Uji kendali! Tempuh lintasan <b>${dist} m</b> dengan kecepatan rata-rata <b>${kmh} km/j</b>.`, 'Speedometer dimatikan. Kamu hanya punya <b>stopwatch</b>, jadi hitung dulu waktu tempuhnya.'], '#3d8bff');
  for (;;) {
    const v = await m.askNumber({ kicker: 'Uji Kecepatan · Satuan', title: 'Berapa detik harus kamu tempuh?', html: `<p>Jarak ${dist} m, kecepatan rata-rata ${kmh} km/j.</p>`, unit: 'detik', hints: ['Ubah km/j ke m/s dengan membagi 3,6.', `t = s ÷ v = ${dist} ÷ (${kmh} ÷ 3,6)`], submit: 'Siap di garis' });
    if (Math.abs(v - target) < 0.1) break;
    m.stats.mistakes++; sfx('no'); toast('Waktunya belum tepat.', 'warn');
  }
  const z = -180;
  m.G.boardCarAt(-168, z - 4, Math.PI / 2);
  m.G.setTraffic(false);
  m.G.speedoHidden = true;
  m.onCleanup(() => { m.G.setTraffic(true); m.G.speedoHidden = false; });
  for (const [x, label] of [[-150, 'START'], [120, 'FINISH']]) {
    const g = m.add(new THREE.Group());
    for (const s of [-8.5, 8.5]) box(0.5, 7, 0.5, 0xffffff, x, 3.5, z + s, g);
    box(0.5, 1.2, 17.5, glow(0x35d0ba, 0.8), x, 7, z, g);
    const t = textSprite(label); t.position.set(x, 9, z); g.add(t);
  }
  m.waypoint({ x: 120, z });
  m.objective(`Target ${L.fmt(target, 1)} detik dari START ke FINISH`);
  let t = 0, running = false;
  await m.until((dt) => {
    const p = m.G.playerPos();
    if (!running && p.x >= -150 && p.x < -135 && Math.abs(p.z - z) < 12) { running = true; t = 0; sfx('click'); }
    if (running) { t += dt; m.timer(`${t.toFixed(1)} dtk`); if (Math.abs(p.z - z) > 30) { running = false; m.timer('Keluar lintasan, ulangi dari START'); } }
    return running && p.x >= 120;
  });
  const avg = (dist / t) * 3.6, err = Math.abs(avg - kmh) / kmh;
  if (err > 0.15) m.stats.mistakes += 2; else if (err > 0.06) m.stats.mistakes++;
  await note(err <= 0.06 ? 'Kendali luar biasa' : err <= 0.15 ? 'Cukup dekat' : 'Masih meleset', `<p class="readout">Waktumu ${L.fmt(t, 1)} dtk · rata-rata <b>${L.fmt(avg, 1)} km/j</b> · target ${kmh} km/j</p><p>Kecepatan rata-rata = seluruh jarak ÷ seluruh waktu, bukan rata-rata angka di speedometer.</p>`);
  return { money: err <= 0.06 ? 60000 : err <= 0.15 ? 30000 : 10000, xp: err <= 0.15 ? 60 : 20 };
}

async function runMarket(m) {
  await m.say('Mbak Yuni', ['Di pasarku, yang teliti yang untung. Empat pertanyaan, mau coba?'], '#58b368');
  const list = L.marketQuestions(m.level);
  let right = 0;
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    const pickd = await m.askChoice({ kicker: `Pasar Cerdas · ${i + 1}/${list.length}`, title: 'Pilih dengan cermat', html: `<p>${q.text}</p>`, options: q.options });
    const ok = pickd === q.answer;
    if (ok) right++; else m.stats.mistakes++;
    sfx(ok ? 'ok' : 'no');
    await note(ok ? 'Tepat' : 'Belum tepat', `<p>${ok ? '' : `Jawaban: <b>${q.options[q.answer]}</b>. `}${q.why}</p>`, { ok: 'Lanjut' });
  }
  return { money: right * 12000, xp: right * 15 };
}

async function runHanoi(m) {
  const n = m.level === 'SMP' ? 3 : 4;
  await m.say('Kakek Lukas', [`Pindahkan semua cakram ke tiang <b>ketiga</b>. Satu per satu, dan cakram besar tak boleh menindih yang kecil.`], '#7c6cff');
  const moves = await modal({
    kicker: 'Menara Hanoi · Rekursi', title: `${n} cakram, minimal ${L.hanoiMin(n)} langkah`, wide: true,
    html: `<div class="hanoi" id="hz"></div><p class="readout" id="hm"></p><button class="link" id="rs">Ulang</button>`,
    actions: [{ label: 'Nanti saja', value: null }],
    onMount(body, close) {
      let pegs, held, count;
      const init = () => { pegs = [Array.from({ length: n }, (_, i) => n - i), [], []]; held = null; count = 0; draw(); };
      const draw = () => {
        const hz = body.querySelector('#hz');
        hz.innerHTML = '';
        pegs.forEach((p, k) => {
          const b = el('button', { class: 'peg' + (held === k ? ' held' : ''), 'aria-label': `Tiang ${k + 1}` }, p.map((d) => `<i class="d${d}" style="width:${30 + d * 17}%"></i>`).reverse().join(''));
          b.onclick = () => {
            if (held === null) { if (p.length) held = k; }
            else {
              const d = pegs[held][pegs[held].length - 1];
              if (k !== held && (!p.length || p[p.length - 1] > d)) { p.push(pegs[held].pop()); count++; sfx('click'); }
              else if (k !== held) toast('Cakram besar tidak boleh di atas yang kecil.', 'warn');
              held = null;
            }
            draw();
            if (pegs[2].length === n) { sfx('ok'); setTimeout(() => close(count), 600); }
          };
          hz.append(b);
        });
        body.querySelector('#hm').textContent = `${count} langkah · ketuk tiang asal, lalu tiang tujuan`;
      };
      body.querySelector('#rs').onclick = init;
      init();
    },
  });
  if (moves === null) m.abort();
  if (moves > L.hanoiMin(n)) m.stats.mistakes += moves > L.hanoiMin(n) + 4 ? 2 : 1;
  await note('Menara berpindah', `<p>${moves} langkah. Minimalnya <b>2ⁿ − 1 = ${L.hanoiMin(n)}</b>.</p><p>Polanya <b>rekursif</b>: pindahkan n−1 cakram ke tiang bantu, pindahkan cakram terbesar, lalu pindahkan n−1 cakram itu di atasnya.</p>`);
  return { money: moves === L.hanoiMin(n) ? 50000 : 25000, xp: moves === L.hanoiMin(n) ? 70 : 40 };
}

const CODES = [['BELAJAR', 3], ['PRIMA', 5], ['SUDUT', 7], ['VEKTOR', 4]];
export async function runGraffiti(m, index) {
  const [word, k] = CODES[index];
  const enc = L.caesar(word, k);
  const sma = m.level === 'SMA';
  for (;;) {
    const answer = await modal({
      kicker: 'Sandi Grafiti · Aritmetika modular', title: enc,
      html: `<p>${sma ? `Sandi Caesar dengan geseran tak diketahui. Petunjuk: huruf pertama aslinya <b>${word[0]}</b>.` : `Sandi Caesar: tiap huruf digeser <b>maju ${k}</b>. Geser balik untuk membacanya.`}</p><p class="places">ABCDEFGHIJKLMNOPQRSTUVWXYZ</p><label class="answer"><span>Pesan asli</span><input id="w" autocomplete="off" autocapitalize="characters" maxlength="12"></label>`,
      actions: [{ label: 'Nanti saja', value: null }],
      onMount(body, close, card) {
        const go = el('button', { class: 'btn primary' }, 'Buka sandi');
        card.querySelector('footer').append(go);
        const inp = body.querySelector('#w');
        go.onclick = () => close(inp.value.trim().toUpperCase() || ' ');
        inp.onkeydown = (e) => e.key === 'Enter' && go.click();
      },
    });
    if (answer === null) m.abort();
    if (answer === word) break;
    m.stats.mistakes++; sfx('no'); toast('Belum terbaca.', 'warn');
  }
  sfx('ok');
  if (!m.G.state.graffiti.includes(index)) m.G.state.graffiti.push(index);
  await note('Sandi terbuka', `<p><b>${enc}</b> = <b>${word}</b> dengan geseran ${k}. Geseran huruf sama dengan penjumlahan modulo 26: setelah Z kembali ke A.</p>`);
  return { money: 30000, xp: 40 };
}

export const SIDE = [
  { id: 'taksi', title: 'Taksi Nalar', place: 'taxi', color: 0xffc400, concept: 'Fungsi linear', skill: 'Matematika', run: runTaxi },
  { id: 'kecepatan', title: 'Uji Kecepatan', place: 'speed', color: 0x3d8bff, concept: 'Kecepatan & satuan', skill: 'Sains', run: runSpeed },
  { id: 'pasar', title: 'Pasar Cerdas', place: 'market', color: 0x58b368, concept: 'Diskon & harga satuan', skill: 'Matematika', run: runMarket },
  { id: 'hanoi', title: 'Menara Hanoi', place: 'hanoi', color: 0x9aa0ff, concept: 'Rekursi', skill: 'Logika', run: runHanoi },
];

export const CARDS = [
  [-18, -28, 'Pythagoras', 'Pada segitiga siku-siku, kuadrat sisi miring sama dengan jumlah kuadrat dua sisi lainnya: a² + b² = c².'],
  [-126, -176, 'Al-Khwarizmi', 'Kata “algoritma” berasal dari namanya, dan “aljabar” dari judul bukunya, al-jabr.'],
  [90, -90, 'Ada Lovelace', 'Pada 1843 ia menulis algoritma untuk mesin hitung Charles Babbage, jauh sebelum ada komputer elektronik.'],
  [-270, -90, 'Hukum II Newton', 'F = m · a. Benda yang massanya lebih besar butuh gaya lebih besar untuk percepatan yang sama.'],
  [180, -225, 'Energi kinetik', 'Ek = ½ m v². Kecepatan 2 kali lipat berarti energi 4 kali lipat, dan jarak rem ikut membengkak.'],
  [-225, 135, 'Bit dan byte', 'Komputer bekerja dengan 0 dan 1. Delapan bit (1 byte) bisa menyatakan 256 nilai berbeda.'],
  [0, 45, 'George Boole', 'Ia merumuskan logika sebagai aljabar pada abad ke-19. Gerbang logika di chip bersandar pada gagasannya.'],
  [135, 180, 'Edsger Dijkstra', 'Ia menemukan algoritma rute terpendek pada 1956, konon sambil beristirahat di sebuah kafe.'],
  [-90, 225, 'Pencarian biner', 'Dengan membagi dua terus-menerus, satu juta data terurut cukup ditelusuri sekitar 20 langkah.'],
  [225, 135, 'Median', 'Nilai tengah data terurut. Satu angka yang sangat ekstrem hampir tidak menggesernya.'],
  [112, 0, 'Sudut 45°', 'Tanpa hambatan udara dan pada tinggi yang sama, sudut 45° memberi lompatan terjauh.'],
  [-180, -270, 'Menara Hanoi', 'Dengan 64 cakram dan satu langkah per detik, menyelesaikannya perlu sekitar 585 miliar tahun.'],
  [270, 270, 'Sandi Caesar', 'Julius Caesar menyandikan surat dengan menggeser huruf tiga langkah.'],
  [-270, 270, 'Teori graf', 'Lahir dari teka-teki tujuh jembatan Königsberg yang dipecahkan Leonhard Euler pada 1736.'],
  [270, -270, 'Bug pertama?', 'Pada 1947 tim komputer Harvard Mark II, tempat Grace Hopper bekerja, menempelkan ngengat asli di buku catatan. Istilah “bug” sendiri sudah lebih tua.'],
  [0, -135, 'Luas dan skala', 'Jika panjang sisi diperbesar 3 kali, luas menjadi 9 kali dan volume 27 kali.'],
];
