// Sepuluh misi utama. Cerita dan tokoh fiksi.
import * as THREE from 'three';
import { human, arcaModel, crate } from '../models.js';
import { Ped, Veh, Fleer, Sentry, Traffic, nearestNode, pathTo } from '../sim/actors.js';
import { NICHES } from '../world/prambanan.js';
import { VILLAGERS, riverX } from '../world/merapi.js';
import { BORO_TIERS } from '../world/borobudur.js';
import { dist, wrapAngle, clamp, damp, dampAngle } from '../util.js';
import { mat } from '../gfx/builder.js';
import * as tex from '../gfx/textures.js';

export class MissionFail extends Error {}
export class MissionAbort extends Error {}

export class Run {
  constructor(game, def, assist, retry) {
    this.game = game;
    this.def = def;
    this.assist = assist;
    this.retry = retry;
    this.waits = [];
    this.ticks = new Set();
    this.cleanups = [];
    this.time = null;
    this.failure = null;
    this.aborted = false;
  }
  update(dt) {
    if (this.aborted) return;
    if (this.time !== null && !this.game.busy) {
      this.time -= dt;
      if (this.time <= 0) this.failure = this.failure || 'Waktu habis.';
    }
    this.game.hud.timer(this.time);
    if (!this.game.busy) for (const f of [...this.ticks]) f(dt);
    if (this.failure) return this.settle(new MissionFail(this.failure));
    if (this.game.busy) return;
    for (const w of [...this.waits]) {
      if (w.pred()) {
        this.waits.splice(this.waits.indexOf(w), 1);
        w.resolve();
      }
    }
  }
  settle(err) {
    this.aborted = true;
    const w = this.waits;
    this.waits = [];
    w.forEach((x) => x.reject(err));
  }
  until(pred) {
    return new Promise((resolve, reject) => {
      if (this.aborted) return reject(new MissionAbort());
      this.waits.push({ pred, resolve, reject });
    });
  }
  delay(sec) {
    let t = sec;
    const off = this.tick((dt) => { t -= dt; });
    return this.until(() => t <= 0).then(off);
  }
  tick(f) {
    this.ticks.add(f);
    return () => this.ticks.delete(f);
  }
  onEnd(f) { this.cleanups.push(f); return f; }
  end() {
    if (!this.aborted) this.settle(new MissionAbort());
    this.cleanups.reverse().forEach((f) => f());
    this.cleanups = [];
    this.ticks.clear();
    const g = this.game;
    g.hud.timer(null);
    g.hud.progress(null);
    g.setMarker(null);
    g.hud.objective(null);
    g.blips = [];
    g.noTravel = false;
    g.timeLock = null;
  }
  fail(msg) { this.failure = msg; }

  // ---- alat bantu ----
  alive() { if (this.aborted) throw this.failure ? new MissionFail(this.failure) : new MissionAbort(); }
  async say(who, lines) {
    this.alive();
    await this.game.hud.dialog(who, lines);
    this.alive();
  }
  async quiz(key, bonus = 10000) {
    this.alive();
    await this.game.hud.quiz(key, bonus);
    this.alive();
  }
  objective(text) { this.game.hud.objective(this.def.title, text); }
  mark(region, x, z) { this.game.setMarker(region ? { region, x, z } : null); }
  startTimer(sec) { this.time = Math.round(sec * (this.assist ? 1.35 : 1)); }
  stopTimer() { this.time = null; }

  async goto(region, x, z, text, { r = 4, cond, y } = {}) {
    this.objective(text);
    this.mark(region, x, z);
    await this.until(() => {
      const g = this.game;
      if (g.regionId !== region) return false;
      const p = g.playerPos();
      return dist(p.x, p.z, x, z) < r && (y === undefined || Math.abs(p.y - y) < 1.2) && (!cond || cond());
    });
    this.mark(null);
    this.game.audio.sfx('click');
  }
  // Tunggu pemain menekan aksi di suatu titik.
  async use(region, x, z, label, text, { r = 2.6, y = null, mark = true } = {}) {
    if (text) this.objective(text);
    if (mark) this.mark(region, x, z);
    let done = false;
    const remove = this.action(region, { x, z, r, y, label, use: () => { done = true; } });
    await this.until(() => done);
    remove();
    if (mark) this.mark(null);
  }
  action(region, a) {
    const R = this.game.getRegion(region);
    const full = R.action({ priority: 1, ...a });
    const remove = () => {
      const i = R.actions.indexOf(full);
      if (i >= 0) R.actions.splice(i, 1);
    };
    this.onEnd(remove);
    return remove;
  }
  npc(region, look, x, z, yaw = 0) {
    const R = this.game.getRegion(region);
    const p = new Ped(R, human(look), x, z, yaw);
    this.game.addActor(region, p);
    this.onEnd(() => this.game.removeActor(region, p));
    return p;
  }
  veh(region, spec) {
    const v = this.game.spawnVeh(region, spec);
    this.onEnd(() => this.game.removeVeh(region, v));
    return v;
  }
  prop(region, mesh, x, z, y) {
    const R = this.game.getRegion(region);
    mesh.position.set(x, y ?? R.heightAt(x, z), z);
    R.group.add(mesh);
    const remove = () => R.group.remove(mesh);
    this.onEnd(remove);
    return remove;
  }
}

const SEKAR = { shirt: '#2f6b5e', pants: '#27405c', head: 'kerudung', scarf: '#c9b27b', scale: 0.96 };
const LASTRI = { shirt: '#7a3b52', head: 'kerudung', scarf: '#e8e2d4', batikKind: 'truntum', scale: 0.95 };
const GITO = { shirt: '#3c3c3c', pants: '#4b3a2a', head: 'blangkon', skin: '#93603f' };
const BAYU = { shirt: '#e2792a', pants: '#3a3a3a', head: 'helm', scarf: '#d9261c' };
const TINI = { shirt: '#c96f3b', head: 'bun', scale: 0.95 };
const JUMADI = { shirt: '#5a3418', batikKind: 'kawung', head: 'peci' };
const BASKARA = { shirt: '#1a1a1e', pants: '#1a1a1e', head: 'hair', hair: '#8a8a8a', scale: 1.08 };

export const MISSIONS = [
  // 1 -------------------------------------------------
  {
    id: 'pulang', title: '1 · Sugeng Rawuh Maneh', brief: 'Antar gudeg ke Tugu naik skutik', reward: 25000,
    giver: { region: 'city', x: 13, z: -57, name: 'Bu Lastri', look: LASTRI, yaw: -Math.PI / 2 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Bu Lastri', [
          'Raka! Warung rame lagi sejak Juragan Wiro dibekuk. Tapi kamu dengar kabar baru? Arca dan batu candi mulai hilang.',
          'Ada mahasiswi arkeologi yang menyelidikinya, namanya Sekar. Dia butuh teman yang tahu jalan.',
          'Sekalian antar gudeg ini ke dia di Tugu. Skutikmu ada di depan. Dekati, lalu tekan F (atau tombol Naik).',
        ]);
      }
      m.objective('Naik skutik di depan warung (F)');
      const sk = g.vehicles('city').find((v) => v.tag === 'skutik');
      if (sk) m.mark('city', sk.x, sk.z);
      await m.until(() => g.player.vehicle?.type === 'motor');
      m.npc('city', SEKAR, -9.5, -169, Math.PI / 2);
      await m.goto('city', -4, -171, 'Antar gudeg ke Sekar di Tugu (utara, ikuti tanda !)', { r: 7 });
      await m.say('Sekar', [
        'Gudegnya masih hangat! Aku Sekar. Terima kasih sudah mau repot.',
        'Lihat tugu itu. Bentuk aslinya bukan begini: dulu tiangnya bulat dengan bola di puncaknya, disebut golong-gilig.',
        'Gempa besar tahun 1867 merobohkannya. Yang sekarang dibangun 1889. Coba, kamu paham maknanya?',
      ]);
      g.unlockFact('tugu');
      await m.quiz('tugu');
    },
  },
  // 2 -------------------------------------------------
  {
    id: 'sumbu', title: '2 · Garis Imajiner', brief: 'Kayuh becak halus menyusuri Sumbu Filosofi', reward: 40000,
    giver: { region: 'city', x: -10.5, z: 13, name: 'Pakdhe Gito', look: GITO, yaw: Math.PI / 2 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Pakdhe Gito', [
          'Le, mau paham Jogja? Jangan ngebut. Susuri garisnya: Tugu, Titik Nol, lalu Kraton.',
          'Pakai becakku. Mbak Sekar jadi penumpang. Kayuh halus: jangan nabrak, jangan belok mendadak saat kencang.',
        ]);
      }
      m.objective('Naik becak Pakdhe (F)');
      const becak = g.vehicles('city').find((v) => v.tag === 'becak');
      if (becak) m.mark('city', becak.x, becak.z);
      await m.until(() => g.player.vehicle?.type === 'becak');
      const sekar = human(SEKAR);
      sekar.userData.animate(0, 0, 'sit');
      sekar.position.set(0, -0.1, 0.35);
      const v = g.player.vehicle;
      v.mesh.add(sekar);
      m.onEnd(() => v.mesh.remove(sekar));
      let comfort = 100, warned = 0;
      m.tick((dt) => {
        const car = g.player.vehicle;
        warned -= dt;
        if (car && Math.abs(car.speed * (car.yawRate || 0)) > 6.5) comfort -= dt * (m.assist ? 6 : 11);
        else comfort = Math.min(100, comfort + dt * 2);
        const hit = g.takeImpact();
        if (hit > 2) {
          comfort -= hit * (m.assist ? 3 : 5);
          if (warned < 0) { g.hud.toast('Sekar: "Aduh! Pelan-pelan, Mas."', 'bad'); warned = 3; }
        }
        g.hud.progress(comfort / 100, `Kenyamanan penumpang ${Math.max(0, Math.round(comfort))}%`);
        if (comfort <= 0) m.fail('Penumpang turun karena mual.');
      });
      await m.goto('city', -3.5, -171, 'Ujung utara sumbu: antar Sekar ke Tugu', { r: 8, cond: () => g.player.vehicle === v });
      await m.say('Sekar', ['Titik pertama: Tugu. Dulu Sultan konon memandang ke arah sini saat bermeditasi. Sekarang kita ke selatan.']);
      await m.goto('city', -2, 62, 'Susuri Malioboro ke Titik Nol (selatan)', { r: 9, cond: () => g.player.vehicle === v });
      await m.say('Pakdhe Gito', ['Ini Titik Nol. Sebelah timur ada Benteng Vredeburg. Terus ke selatan: Alun-alun Utara, lalu gerbang Kraton.']);
      await m.goto('city', 0, 141, 'Lintasi Alun-alun Utara ke gerbang Kraton', { r: 7, cond: () => g.player.vehicle === v });
      await m.say('Sekar', [
        'Sampai! Panggung Krapyak di selatan, Kraton di tengah, Tugu di utara: satu garis, lambang perjalanan hidup manusia.',
        'UNESCO mengakuinya sebagai Warisan Dunia pada 2023. Masih ingat urutannya?',
      ]);
      g.unlockFact('sumbu');
      g.unlockFact('kraton');
      await m.quiz('sumbu');
    },
  },
  // 3 -------------------------------------------------
  {
    id: 'jambret', title: '3 · Buku yang Dijambret', brief: 'Kejar penjambret buku catatan Sekar', reward: 60000,
    giver: { region: 'city', x: -96, z: 160, name: 'Sekar', look: SEKAR, yaw: Math.PI },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Sekar', [
          'Ini Taman Sari, dulu pesanggrahan dengan kolam dan lorong air, dibangun pada masa Sultan Hamengkubuwono I.',
          'Di buku ini aku catat candi mana saja yang batunya hilang. Kalau sampai...',
          'HEI! Bukuku! Orang bermotor itu! Cepat, kejar pakai motor. Senggol pelan tiga kali sampai dia berhenti.',
        ]);
      }
      g.unlockFact('tamansari');
      m.veh('city', { type: 'motor', x: -96, z: 154, yaw: Math.PI / 2, color: '#d9432b' });
      const R = g.getRegion('city');
      const start = nearestNode(R.graph, -150, 150);
      const n = R.graph[start];
      const thief = m.veh('city', { type: 'motor', x: n.x, z: n.z, yaw: Math.PI, color: '#222228' });
      const rider = human({ shirt: '#23262e', head: 'helm', scarf: '#111' });
      rider.userData.animate(0, 0, 'ride');
      rider.position.set(0, 0.25, -0.18);
      thief.mesh.add(rider);
      const flee = new Fleer(thief, start, 0.1);
      let started = false, hits = 0, cd = 0, away = 0;
      g.noTravel = true;
      g.chase = true;
      m.onEnd(() => { g.chase = false; });
      m.objective('Naik motor (F) lalu kejar penjambret');
      g.blips = [{ x: thief.x, z: thief.z, icon: '!' }];
      m.tick((dt) => {
        const p = g.playerPos();
        if (g.player.vehicle) started = true;
        flee.speed = started ? (m.assist ? 10.5 : 12.5) : 0.01;
        if (hits < 3) flee.update(dt, p.x, p.z);
        g.blips = [{ x: thief.x, z: thief.z, icon: '!' }];
        const d = dist(p.x, p.z, thief.x, thief.z);
        cd -= dt;
        if (hits < 3 && d < 2.8 && g.player.vehicle && Math.abs(g.player.vehicle.speed) > 4 && cd <= 0) {
          hits++;
          cd = 2.2;
          flee.stun = 2.2;
          g.player.vehicle.speed *= 0.45;
          g.audio.sfx('hit');
          g.shake(0.4);
          g.hud.toast(['"Heh! Minggir!"', '"Aduh, motorku!"', '"Ampun, ampun!"'][hits - 1]);
        }
        g.hud.progress(hits / 3, `Senggolan ${hits}/3`);
        if (started && hits < 3) {
          away = d > 150 ? away + dt : Math.max(0, away - dt);
          if (away > 6) m.fail('Penjambret lolos.');
        }
      });
      await m.until(() => hits >= 3);
      thief.speed = 0;
      thief.mesh.remove(rider);
      const fallen = m.npc('city', { shirt: '#23262e', head: 'hair' }, thief.x + thief.fz * 1.6, thief.z - thief.fx * 1.6);
      fallen.knock(0, 0);
      fallen.fall = 1e9;
      g.blips = [];
      g.hud.progress(null);
      await m.use('city', fallen.x, fallen.z, 'Ambil buku catatan', 'Ambil kembali buku catatan Sekar', { r: 3.6 });
      await m.say('Penjambret', ['Ampun, Mas! Saya cuma disuruh Tuan Baskara. Dia kolektor. Semua yang tua dan bisa dijual, dia mau.']);
      await m.say('Sekar (lewat telepon)', ['Baskara... Di catatanku ada jejaknya: ia mengincar Borobudur. Temui aku di warung Bu Lastri.']);
    },
  },
  // 4 -------------------------------------------------
  {
    id: 'stupa', title: '4 · Stupa yang Sunyi', brief: 'Pradaksina di Borobudur dan cari pesan rahasia', reward: 75000,
    giver: { region: 'city', x: 12.5, z: -64, name: 'Sekar', look: SEKAR, yaw: -Math.PI / 2 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Sekar', [
          'Juru pelihara di Borobudur menemukan secarik pesan aneh: "Yang berjalan dengan stupa di sisi kanan akan menemukan."',
          'Borobudur itu di Magelang, sekitar 40 km barat laut. Kita naik Bus Wisata. Halte-nya di depan Stasiun Kota.',
        ]);
      }
      await m.goto('borobudur', 50, 0, 'Pergi ke Candi Borobudur (Halte Bus Wisata, seberang warung)', { r: 9 });
      m.npc('borobudur', JUMADI, 45, 3.2, Math.PI / 2);
      await m.say('Pak Jumadi', [
        'Sugeng rawuh. Borobudur dibaca seperti buku: dari bawah ke atas, sambil berjalan searah jarum jam. Itu namanya pradaksina.',
        'Candi selalu di sisi KANAN badanmu. Dari timur, belok ke kiri dulu (ke selatan).',
        'Naik tangga timur sampai lantai pertama. Jangan memanjat stupa, ya.',
      ]);
      g.unlockFact('pradaksina');
      await m.goto('borobudur', 27.5, 0, 'Naik tangga timur ke kaki candi (Kamadhatu)', { r: 3.5, y: 2 });
      await m.say('Sekar', ['Kaki candi = Kamadhatu, dunia nafsu. Di sini ada relief Karmawibhangga tentang sebab-akibat; sebagian besar tertutup kaki tambahan.']);

      const tour = async (tierIndex, name, clues) => {
        const [edge, y] = BORO_TIERS[tierIndex];
        const circle = tierIndex >= 4;
        const need = Math.PI * 1.5;
        let last = null, sum = 0, back = 0, shown = 0;
        m.objective(`${name}: naik tangga, lalu kelilingi searah jarum jam`);
        const off = m.tick(() => {
          const p = g.playerPos();
          const r = circle ? Math.hypot(p.x, p.z) : Math.max(Math.abs(p.x), Math.abs(p.z));
          const on = g.regionId === 'borobudur' && p.y > y - 0.5 && p.y < y + 1.1 && r <= edge + 0.2;
          if (!on) {
            last = null;
            m.mark('borobudur', edge - 1.8, 0);
          } else {
            const a = Math.atan2(p.z, p.x);
            if (last !== null) {
              const d = wrapAngle(a - last);
              sum = Math.max(0, sum + d);
              back = d < 0 ? back - d : 0;
              if (back > 0.3) {
                g.hud.toast('Sekar: "Terbalik! Searah jarum jam, candi di kananmu."', 'bad');
                g.audio.sfx('warn');
                back = 0;
              }
            }
            last = a;
            const next = a + 0.45;
            const rr = edge - (circle ? 0.8 : 2);
            const k = circle ? rr : rr / Math.max(Math.abs(Math.cos(next)), Math.abs(Math.sin(next)));
            m.mark('borobudur', Math.cos(next) * k, Math.sin(next) * k);
            const mile = Math.floor(sum / (need / (clues.length + 0.001)));
            if (mile > shown && shown < clues.length) {
              g.hud.toast(clues[shown++], 'good');
              g.audio.sfx('card');
            }
          }
          g.hud.progress(sum / need, `${name} · putaran ${Math.min(100, Math.round((sum / need) * 100))}%`);
        });
        await m.until(() => sum >= need);
        off();
        m.mark(null);
        g.hud.progress(null);
        g.audio.sfx('win');
      };

      await tour(2, 'Rupadhatu (lantai batu persegi)', [
        'Relief Lalitavistara: riwayat hidup Sang Buddha.',
        'Relief Jataka: kisah kebajikan sebelum menjadi Buddha.',
        'Relief Gandawyuha: pencarian kebijaksanaan oleh Sudhana.',
      ]);
      await m.say('Sekar', ['Sekarang naik ke teras bundar: Arupadhatu, dunia tanpa wujud. Lihat, tidak ada lagi relief. Hanya stupa dan langit.']);
      await tour(4, 'Arupadhatu (teras bundar)', ['32 stupa di teras ini...', '...24 di teras berikutnya...', '...dan 16 di teratas. Totalnya 72.']);
      g.unlockFact('dhatu');
      await m.use('borobudur', 4.7, -2.2, 'Periksa dasar stupa induk', 'Naik ke puncak dan periksa dasar stupa induk', { y: 15, r: 3 });
      await m.say('Sekar', [
        'Ada kertas diselipkan! "Tiga penghuni Candi Siwa sudah dikemas. Ambil di Prambanan."',
        'Agastya, Ganesha, Durga... mereka mau membawa arcanya! Tapi sebelum pergi, jawab dulu.',
      ]);
      g.unlockFact('stupa');
      await m.quiz('borobudur');
      await m.quiz('stupa');
    },
  },
  // 5 -------------------------------------------------
  {
    id: 'arca', title: '5 · Tiga Arca, Empat Arah', brief: 'Kembalikan arca ke ruang yang benar di Prambanan', reward: 80000,
    giver: { region: 'prambanan', x: 56, z: 5, name: 'Sekar', look: SEKAR, yaw: Math.PI / 2 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Sekar', [
          'Satpam menggagalkan pengangkutannya. Tiga peti ditinggal di sekitar halaman candi.',
          'Kita kembalikan ke Candi Siwa. Ruang timur sudah ditempati Siwa. Selatan, barat, utara masih kosong.',
          'Arca mana di arah mana? Ada papan informasi di dekat candi. Huruf U di minimap menunjuk utara.',
        ]);
      }
      const R = g.getRegion('prambanan');
      const crates = [['ganesha', 'Ganesha', 'barat', -62, 8], ['agastya', 'Agastya', 'selatan', 18, 70], ['durga', 'Durga', 'utara', -20, -72]];
      let placed = 0, carried = null, wrong = 0, held = null;
      const carry = new THREE.Group();
      g.player.mesh.add(carry);
      carry.position.set(0, 0.55, 0.55);
      carry.scale.setScalar(0.55);
      m.onEnd(() => g.player.mesh.remove(carry));
      for (const c of crates) {
        const [key, name, , x, z] = c;
        const remove = m.prop('prambanan', crate(), x, z);
        const off = m.action('prambanan', {
          x, z, r: 2.6, label: 'Buka peti dan angkat arca',
          use: () => {
            if (carried) return g.hud.toast('Tanganmu penuh. Taruh dulu arcanya.');
            carried = c;
            c.taken = true;
            held = arcaModel(key);
            carry.add(held);
            remove(); off();
            g.audio.sfx('door');
            g.hud.toast(`Ini arca ${name}. Taruh di ruang yang tepat.`, 'good');
          },
        });
      }
      for (const dir of ['selatan', 'barat', 'utara']) {
        const n = NICHES[dir];
        let filled = false;
        m.action('prambanan', {
          x: n.x, z: n.z, y: 3, r: 1.7, label: `Letakkan arca di ${n.label}`,
          when: () => !!carried && !filled && !g.player.vehicle,
          use: () => {
            const [key, name, right] = carried;
            if (dir !== right) {
              wrong++;
              g.audio.sfx('fail');
              g.hud.toast(wrong >= 2 ? `Sekar: "${name} tempatnya di sisi ${right}."` : `Sekar: "${name} bukan di sisi ${dir}. Baca papan di timur laut tangga."`, 'bad');
              return;
            }
            filled = true;
            placed++;
            const a = arcaModel(key);
            const s = R.niches[dir];
            a.rotation.y = s.yaw;
            a.scale.setScalar(1.3);
            m.prop('prambanan', a, s.x, s.z, s.y);
            carry.remove(held);
            carried = held = null;
            g.audio.sfx('card');
            g.hud.toast(`${name} pulang ke ruang ${dir}.`, 'good');
          },
        });
      }
      g.noTravel = true;
      m.tick(() => {
        g.blips = [];
        if (carried) m.mark('prambanan', 13.5, 0);
        else {
          m.mark(null);
          for (const c of crates) if (!c.taken) g.blips.push({ x: c[3], z: c[4], color: '#ffb02f', icon: '?' });
        }
        m.objective(carried ? `Bawa arca ${carried[1]} ke Candi Siwa (ruang yang tepat)` : `Cari peti berisi arca (${placed}/3 kembali)`);
        g.hud.progress(placed / 3, `Arca kembali ${placed}/3`);
      });
      await m.until(() => placed >= 3);
      g.unlockFact('arca');
      g.unlockFact('trimurti');
      await m.say('Pak Jumadi', [
        'Lengkap! Siwa di timur, Agastya di selatan, Ganesha di barat, Durga di utara.',
        'Yang di depan sana candi wahana: Nandi untuk Siwa, Angsa untuk Brahma, Garuda untuk Wisnu.',
      ]);
      await m.quiz('arca');
      await m.quiz('prambanan');
      await m.say('Sekar', ['Pelakunya kabur ke arah kota. Informanku bilang Baskara punya gudang di Kotagede. Pak Harjo menunggu di sana nanti malam.']);
    },
  },
  // 6 -------------------------------------------------
  {
    id: 'malam', title: '6 · Bayang-bayang Kotagede', brief: 'Foto tiga bukti tanpa ketahuan penjaga', reward: 90000,
    giver: { region: 'city', x: 171, z: 205, name: 'Pak Harjo', look: GITO, yaw: -Math.PI / 2 },
    async run(m) {
      const g = m.game;
      g.timeLock = 22.3;
      if (!m.retry) {
        await m.say('Pak Harjo', [
          'Kotagede ini dulu ibu kota awal Mataram Islam, Mas. Sekarang lorongnya dipakai anak buah Baskara.',
          'Jangan berkelahi. Kumpulkan BUKTI: foto tiga peti mereka, biar polisi yang bertindak.',
          'Hindari sorot kuning senter mereka. Kalau berlari, langkahmu terdengar. Tembok lorong bisa jadi tempat sembunyi.',
        ]);
      }
      g.unlockFact('kotagede');
      const R = g.getRegion('city');
      const paths = [
        [[186, 224], [220, 224]], [[214, 184], [214, 230]], [[234, 212], [234, 256]], [[202, 264], [234, 258]],
      ];
      const guards = paths.map((p) => {
        const s = new Sentry(R, p[0][0], p[0][1], p, m.assist ? 8 : 10);
        g.addActor('city', s);
        m.onEnd(() => g.removeActor('city', s));
        return s;
      });
      const shots = [[190, 200], [236, 204], [214, 269]].map(([x, z]) => {
        const s = { x, z, done: false };
        const rm = m.prop('city', crate(), x, z);
        const off = m.action('city', {
          x, z, r: 2.8, label: 'Foto isi peti',
          use: () => {
            if (g.player.vehicle) return g.hud.toast('Turun dulu, mesin motor terlalu berisik.');
            s.done = true;
            off();
            g.flash();
            g.audio.sfx('shutter');
            g.hud.toast(`Bukti ${shots.filter((q) => q.done).length}/3 terfoto: kepala arca tanpa surat.`, 'good');
          },
        });
        s.rm = rm;
        return s;
      });
      let caught = 0, alert = 0;
      g.noTravel = true;
      m.tick((dt) => {
        const p = g.playerPos();
        const noisy = (g.player.speed > 6) || !!g.player.vehicle;
        const seen = guards.some((s) => s.sees(p.x, p.z, noisy));
        alert = clamp(alert + (seen ? dt * 1.6 : -dt), 0, 1);
        const n = shots.filter((s) => s.done).length;
        g.blips = shots.filter((s) => !s.done).map((s) => ({ x: s.x, z: s.z, color: '#ffb02f', icon: '?' }))
          .concat(guards.map((s) => ({ x: s.x, z: s.z, color: '#ffef7a', icon: '' })));
        const next = shots.find((s) => !s.done);
        if (next) m.mark('city', next.x, next.z);
        m.objective(`Foto bukti di lorong Kotagede (${n}/3)`);
        g.hud.progress(alert > 0 ? alert : n / 3, alert > 0 ? 'Awas, kamu terlihat!' : `Bukti ${n}/3`);
        for (const s of guards) s.cone.material.color.set(alert > 0.05 && s.sees(p.x, p.z, noisy) ? '#ff4a3c' : '#ffd23c');
        if (alert >= 1) {
          alert = 0;
          caught++;
          g.audio.sfx('fail');
          g.teleport(172, 205, Math.PI / 2);
          g.hud.toast(`Ketahuan! Kembali ke mulut lorong (bukti tetap tersimpan).`, 'bad');
          if (caught === 2) guards.forEach((s) => { s.range = 7.5; s.cone.scale.setScalar(7.5); s.walkSpeed = 1.2; });
        }
      });
      await m.until(() => shots.every((s) => s.done));
      m.mark(null);
      await m.say('Pak Harjo', [
        'Cukup! Kirim ke polisi. Ingat, UU Cagar Budaya: mencuri atau menyelundupkan benda begini tindak pidana.',
        'Orang biasa pun wajib melapor kalau menemukan benda yang diduga cagar budaya.',
      ]);
      g.unlockFact('cagar');
      await m.quiz('cagar');
      await m.quiz('kotagede');
      await m.say('Sekar (lewat telepon)', ['Polisi bergerak pagi ini. Tapi status Merapi baru dinaikkan. Relawan di lereng butuh sopir. Kamu bisa?']);
    },
  },
  // 7 -------------------------------------------------
  {
    id: 'merapi', title: '7 · Wedhus Gembel', brief: 'Evakuasi lima warga lereng Merapi', reward: 100000,
    giver: { region: 'merapi', x: -28, z: 101, name: 'Mas Bayu', look: BAYU, yaw: 0 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Mas Bayu', [
          'Terima kasih sudah datang. Aktivitas naik dari Siaga ke Awas: tingkat tertinggi. (Ini skenario gim.)',
          'Ada lima warga belum turun. Ambil masker dulu, lalu pakai jeep. Jeep muat tiga orang: antar ke barak, lalu jemput lagi.',
          'JANGAN turun ke Kali Gendol. Awan panas mengalir lewat lembah sungai.',
        ]);
      }
      g.sky.ash = 0.55;
      m.onEnd(() => { g.sky.ash = 0; });
      g.unlockFact('status');
      await m.use('merapi', -26, 104, 'Pakai masker', 'Ambil masker di barak pengungsian', { r: 3 });
      g.audio.sfx('door');
      g.hud.toast('Masker terpasang. Abu vulkanik berbahaya bagi paru-paru dan mata.', 'good');
      g.player.mesh.add(maskMesh(m, g));
      m.objective('Naik jeep di dekat barak (F)');
      m.mark('merapi', -5, 108);
      await m.until(() => g.player.vehicle?.type === 'jeep');
      m.startTimer(210);
      g.noTravel = true;
      const people = VILLAGERS.map((v) => {
        const p = m.npc('merapi', { shirt: '#8a4f7d', head: v.head, scarf: '#d8d2c6' }, v.x, v.z, 0);
        p.pose = 'walk';
        return { ...v, ped: p, state: 'wait' };
      });
      const aboard = [];
      m.onEnd(() => aboard.forEach((a) => a.car.mesh.remove(a.rider)));
      let saved = 0;
      // awan panas menyusuri lembah
      const cloudMat = new THREE.SpriteMaterial({ map: tex.puff(), color: '#9a8f86', transparent: true, opacity: 0.95, depthWrite: false });
      const cloud = new THREE.Group();
      for (let i = 0; i < 26; i++) {
        const s = new THREE.Sprite(cloudMat);
        s.position.set((Math.random() - 0.5) * 14, 3 + Math.random() * 9, (Math.random() - 0.5) * 30);
        s.scale.setScalar(9 + Math.random() * 9);
        cloud.add(s);
      }
      cloud.visible = false;
      const R = g.getRegion('merapi');
      R.group.add(cloud);
      m.onEnd(() => R.group.remove(cloud));
      let cz = 999, next = 18;
      m.tick((dt) => {
        next -= dt;
        if (next <= 0) {
          next = 32;
          cz = -150;
          g.audio.sfx('boom');
          g.shake(0.7);
          g.hud.toast('Gemuruh! Awan panas guguran meluncur di Kali Gendol. Jauhi sungai!', 'bad');
        }
        if (cz < 100) {
          cz += dt * 24;
          cloud.visible = true;
          cloud.position.set(riverX(cz), R.heightAt(riverX(cz), cz), cz);
          for (const s of cloud.children) s.material.rotation += dt * 0.05;
          const p = g.playerPos();
          if (Math.abs(p.x - riverX(p.z)) < 14 && Math.abs(p.z - cz) < 20) g.hurt(38 * dt, 'Terkena awan panas.');
        } else cloud.visible = false;

        const car = g.player.vehicle;
        const p = g.playerPos();
        for (const v of people) {
          if (v.state !== 'wait') continue;
          v.ped.mesh.userData.animate(0, 0);
          if (car?.type === 'jeep' && Math.abs(car.speed) < 3 && dist(p.x, p.z, v.x, v.z) < 6.5) {
            if (aboard.length >= 3) {
              if (!v.told) { g.hud.toast('Jeep penuh! Antar ke barak dulu.'); v.told = true; }
              continue;
            }
            v.state = 'aboard';
            v.ped.hidden = true;
            v.ped.mesh.visible = false;
            const rider = human({ shirt: '#8a4f7d', head: v.head, scarf: '#d8d2c6', scale: 0.9 });
            rider.userData.animate(0, 0, 'sit');
            rider.position.set([-0.45, 0.45, 0][aboard.length], 0.5, -1.0);
            car.mesh.add(rider);
            aboard.push({ v, rider, car });
            g.audio.sfx('door');
            g.hud.toast(`${v.name} naik. (${aboard.length}/3 di jeep)`, 'good');
          }
        }
        if (aboard.length && dist(p.x, p.z, R.barak.x, R.barak.z) < 17) {
          for (const a of aboard) {
            a.car.mesh.remove(a.rider);
            a.v.state = 'safe';
            a.v.ped.x = -44 + saved * 4;
            a.v.ped.z = 112;
            a.v.ped.y = R.heightAt(a.v.ped.x, 112) + 0.2;
            a.v.ped.hidden = false;
            a.v.ped.sync();
            saved++;
          }
          aboard.length = 0;
          people.forEach((v) => { v.told = false; });
          g.audio.sfx('coin');
          g.hud.toast(`Selamat sampai barak: ${saved}/5`, 'good');
        }
        const waiting = people.filter((v) => v.state === 'wait').sort((a, b) => dist(p.x, p.z, a.x, a.z) - dist(p.x, p.z, b.x, b.z));
        g.blips = waiting.map((v) => ({ x: v.x, z: v.z, color: '#ff8a3c', icon: '✚' }));
        const toBarak = aboard.length >= 3 || (!waiting.length && aboard.length);
        if (toBarak) m.mark('merapi', R.barak.x, R.barak.z);
        else if (waiting[0]) m.mark('merapi', waiting[0].x, waiting[0].z);
        m.objective(toBarak ? 'Antar warga ke barak pengungsian' : `Jemput warga: berhenti di dekat mereka (${saved} selamat, ${aboard.length} di jeep)`);
        g.hud.progress(saved / 5, `Warga selamat ${saved}/5`);
      });
      await m.until(() => saved >= 5);
      m.stopTimer();
      m.mark(null);
      g.blips = [];
      await m.say('Mas Bayu', [
        'Kelimanya aman. Tepat sekali: jalur evakuasi, masker, dan jauhi sungai.',
        'Merapi itu tetangga. Warga di sini hidup berdampingan dengannya dengan selalu waspada.',
      ]);
      g.unlockFact('mitigasi');
      await m.quiz('status');
      await m.say('Sekar (lewat telepon)', ['Kabar dari Parangtritis: kurir Baskara mau menyerahkan peti ke perahu. Bu Tini menunggu di sana.']);
    },
  },
  // 8 -------------------------------------------------
  {
    id: 'paris', title: '8 · Angin Selatan', brief: 'Potong kurir lewat gumuk pasir dengan ATV', reward: 100000,
    giver: { region: 'paris', x: 50, z: -14, name: 'Bu Tini', look: TINI, yaw: Math.PI / 2 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Bu Tini', [
          'Kurirnya jalan memutar lewat barat. Kalau potong lewat gumuk pasir, masih terkejar!',
          'Sewa ATV di sebelah utara. Lewati bendera-bendera kuning berurutan.',
        ]);
      }
      m.objective('Naik ATV (F) di tempat sewa');
      m.mark('paris', 36, -62);
      await m.until(() => g.player.vehicle?.type === 'atv');
      g.noTravel = true;
      const courier = m.npc('paris', { shirt: '#23262e', head: 'caping' }, -70, 42, Math.PI);
      m.prop('paris', crate(), -68.6, 42);
      const gates = [[14, -66], [-28, -76], [-62, -86], [-94, -60], [-98, -20], [-74, 6], [-68, 34]];
      const R = g.getRegion('paris');
      const flags = gates.map(([x, z]) => {
        const f = new THREE.Group();
        const mk = (color) => mat('flag:' + color, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 }));
        for (const dx of [-3, 3]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), mk('#eeeeee'));
          pole.position.set(dx, 1.5, 0);
          const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.05), mk('#ffd21f'));
          cloth.position.set(dx + 0.6, 2.6, 0);
          f.add(pole, cloth);
        }
        m.prop('paris', f, x, z);
        return f;
      });
      gates.forEach((p, i) => {
        const q = gates[i + 1] || [-70, 42], o = gates[i - 1] || [36, -62];
        flags[i].rotation.y = Math.atan2(q[0] - o[0], q[1] - o[1]);
      });
      let n = 0;
      m.startTimer(75);
      m.tick(() => {
        const p = g.playerPos();
        if (n < gates.length && dist(p.x, p.z, gates[n][0], gates[n][1]) < 6.5) {
          R.group.remove(flags[n]);
          n++;
          g.audio.sfx('coin');
        }
        const [x, z] = gates[n] || [-70, 40];
        m.mark('paris', x, z);
        m.objective(n < gates.length ? `Lewati bendera gumuk (${n}/${gates.length})` : 'Hadang kurir di pantai barat!');
        g.hud.progress(n / gates.length, `Gerbang ${n}/${gates.length}`);
        g.blips = [{ x: courier.x, z: courier.z, icon: '!' }];
      });
      await m.until(() => n >= gates.length && dist(g.playerPos().x, g.playerPos().z, -70, 41) < 7);
      m.stopTimer();
      m.mark(null);
      g.blips = [];
      g.hud.progress(null);
      await m.say('Kurir', ['Lho?! Lewat mana kalian? ...Ya sudah, ambil petinya. Bos Baskara yang akan bawa sisanya pakai truk.']);
      // penyelamatan arus balik
      g.hud.toast('Teriakan dari laut! Ada wisatawan terseret di zona bendera merah.', 'bad');
      g.audio.sfx('warn');
      const swimmer = m.npc('paris', { shirt: '#c96f3b', head: 'hair' }, -9, 72, Math.PI);
      let phase = 0;
      m.tick((dt) => {
        phase += dt;
        if (swimmer.safe === 1) swimmer.x = Math.min(20, swimmer.x + dt * 6);
        else if (swimmer.safe === 2) swimmer.z = Math.max(46, swimmer.z - dt * 6);
        else swimmer.z = Math.min(80, 72 + phase * 0.15);
        if (swimmer.safe === 1 && swimmer.x >= 20) swimmer.safe = 2;
        swimmer.y = Math.max(R.heightAt(swimmer.x, swimmer.z), -1.55 + Math.sin(phase * 3) * 0.12);
        swimmer.mesh.userData.animate(dt, swimmer.z > 52 ? 7 : 3);
        swimmer.sync();
      });
      await m.goto('paris', -10, 46, 'Ke tepi pantai depan bendera merah', { r: 9 });
      let right = false;
      while (!right) {
        right = await g.hud.quiz('rip', 10000, { title: 'Teriakkan petunjuk yang benar!' });
        m.alive();
      }
      g.unlockFact('rip');
      m.objective('Tunggu ia keluar dari arus');
      swimmer.safe = 1;
      await m.until(() => swimmer.z <= 47);
      await m.say('Wisatawan', ['Hah... hah... Terima kasih. Saya tadi panik, melawan arus lurus ke pantai, malah makin jauh.']);
      await m.say('Bu Tini', ['Makanya bendera merah jangan dilanggar. Gumuk pasir ini juga dijaga: angin yang membentuknya sejak lama.']);
      g.unlockFact('gumuk');
      await m.quiz('gumuk');
    },
  },
  // 9 -------------------------------------------------
  {
    id: 'truk', title: '9 · Kejar Truk Arca', brief: 'Hentikan truk Baskara bersama polisi', reward: 150000,
    giver: { region: 'city', x: 100, z: -58, name: 'Komandan Ratri', look: { shirt: '#4a3b28', pants: '#2c2418', head: 'bun' }, yaw: 0 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Komandan Ratri', [
          'Bukti dari Kotagede kami terima. Truk Baskara baru saja keluar gudang.',
          'Unit kami terbatas. Kamu yang paling hafal jalan. Pepet dan benturkan sampai mesinnya menyerah. Kali ini atas izin polisi.',
          'Mobil merah di halaman boleh dipakai.',
        ]);
      }
      g.police.clear();
      g.police.enabled = false;
      m.onEnd(() => { g.police.enabled = true; });
      m.veh('city', { type: 'mobil', x: 104, z: -61, yaw: Math.PI / 2, color: '#d9432b' });
      m.objective('Naik mobil atau motor (F)');
      m.mark('city', 104, -61);
      await m.until(() => !!g.player.vehicle);
      const R = g.getRegion('city');
      const start = nearestNode(R.graph, 160, 30);
      const n = R.graph[start];
      const truck = m.veh('city', { type: 'truk', x: n.x, z: n.z, yaw: Math.PI, color: '#7a3b3b' });
      const flee = new Fleer(truck, start, m.assist ? 10 : 11.5);
      g.chase = true;
      m.onEnd(() => { g.chase = false; });
      const cop = m.veh('city', { type: 'polisi', x: 100, z: -100, yaw: 0 });
      cop.driver = 'mission';
      cop.ghost = true; // pengawal tidak boleh menghalangi pemain
      let path = [], repath = 0, hits = 0, cd = 0, away = 0, met = false;
      const need = m.assist ? 5 : 6;
      g.noTravel = true;
      m.tick((dt) => {
        const p = g.playerPos();
        if (hits < need) flee.update(dt, p.x, p.z);
        // mobil polisi membuntuti
        repath -= dt;
        if (repath <= 0 || !path.length) {
          const a = nearestNode(R.graph, cop.x, cop.z);
          path = pathTo(R.graph, a, nearestNode(R.graph, truck.x, truck.z));
          repath = 3;
        }
        const t = path.length ? R.graph[path[0]] : truck;
        if (dist(cop.x, cop.z, t.x, t.z) < 6) path.shift();
        const gap = dist(cop.x, cop.z, truck.x, truck.z);
        cop.speed = damp(cop.speed, gap < 16 ? 0 : 11, 2, dt);
        cop.yaw = dampAngle(cop.yaw, Math.atan2(t.x - cop.x, t.z - cop.z), 5, dt);
        cop.x += cop.fx * cop.speed * dt;
        cop.z += cop.fz * cop.speed * dt;
        cop.sync();
        const on = Math.floor(performance.now() / 180) % 2;
        cop.mesh.userData.siren[0].visible = !!on;
        cop.mesh.userData.siren[1].visible = !on;
        g.blips = [{ x: truck.x, z: truck.z, icon: '!' }, { x: cop.x, z: cop.z, color: '#4a7bff', icon: '' }];
        m.mark('city', truck.x, truck.z);
        cd -= dt;
        const car = g.player.vehicle;
        if (hits < need && car && cd <= 0 && dist(car.x, car.z, truck.x, truck.z) < car.spec.len + truck.spec.len + 0.7 && Math.abs(car.speed) > 5) {
          hits++;
          cd = 1.6;
          flee.stun = 1.4;
          car.speed *= 0.4;
          g.audio.sfx('hit');
          g.shake(0.6);
          g.hud.toast(`Benturan ${hits}/${need}!`, 'good');
        }
        m.objective('Pepet truk Baskara!');
        g.hud.progress(1 - hits / need, `Mesin truk ${Math.round((1 - hits / need) * 100)}%`);
        if (hits < need) {
          const d = dist(p.x, p.z, truck.x, truck.z);
          // baru bisa lolos setelah pemain sempat mendekat
          met ||= d < 90;
          away = met && d > 190 ? away + dt : Math.max(0, away - dt);
          if (away > 12) m.fail('Truk menghilang dari pandangan.');
        }
      });
      await m.until(() => hits >= need);
      truck.speed = 0;
      g.blips = [];
      g.hud.progress(null);
      // bisa dibuka dari sisi mana pun, di mana pun truknya berhenti
      await m.use('city', truck.x, truck.z, 'Buka bak truk', 'Periksa bak truk', { r: 5.5 });
      await m.say('Komandan Ratri', ['Lima arca dan tujuh batu relief. Semuanya akan diserahkan ke balai pelestarian. Tapi Baskara tidak ada di truk.']);
      await m.say('Sekar (lewat telepon)', ['Dia mengambil Topeng Panji dari pameran! Katanya menunggu di Alun-alun Utara saat senja. Bu Lastri tahu ceritanya.']);
    },
  },
  // 10 ------------------------------------------------
  {
    id: 'senja', title: '10 · Senja di Alun-alun', brief: 'Hadapi Baskara dan pulangkan Topeng Panji', reward: 300000,
    giver: { region: 'city', x: 13, z: -57, name: 'Bu Lastri', look: LASTRI, yaw: -Math.PI / 2 },
    async run(m) {
      const g = m.game;
      if (!m.retry) {
        await m.say('Bu Lastri', [
          'Makan dulu kalau tenagamu kurang. Anak buahnya pasti tidak cuma satu.',
          'Pukul dengan K (atau klik kiri, tombol Pukul). Jangan sampai terkepung.',
        ]);
      }
      g.timeLock = 17.7;
      await m.goto('city', 0, 97, 'Datangi Alun-alun Utara saat senja', { r: 10, cond: () => !g.player.vehicle });
      const boss = m.npc('city', BASKARA, 0, 122, Math.PI);
      await m.say('Tuan Baskara', [
        'Kalian ribut soal batu tua. Di ruang tamuku, batu-batu itu akan dirawat lebih baik.',
        'Mau topeng ini? Lewati dulu orang-orangku.',
      ]);
      g.police.clear();
      g.police.enabled = false;
      m.onEnd(() => { g.police.enabled = true; });
      g.noTravel = true;
      g.brawl = true;
      m.onEnd(() => { g.brawl = false; });
      const goons = [[-9, 108], [9, 108], [-14, 118], [14, 118], [0, 112]].map(([x, z]) => {
        const p = m.npc('city', { shirt: '#3a2a2a', pants: '#17171a', head: 'hair' }, x, z, Math.PI);
        p.hp = 3;
        p.wind = 1 + Math.random();
        p.path = null;
        p.update = () => {};
        return p;
      });
      const R = g.getRegion('city');
      m.tick((dt) => {
        const pl = g.playerPos();
        let left = 0;
        for (const p of goons) {
          if (p.hp <= 0) {
            p.mesh.userData.animate(dt, 0, 'fall');
            continue;
          }
          left++;
          const d = dist(p.x, p.z, pl.x, pl.z);
          p.yaw = dampAngle(p.yaw, Math.atan2(pl.x - p.x, pl.z - p.z), 8, dt);
          let v = 0;
          p.stun = (p.stun || 0) - dt;
          if (d > 1.5 && p.stun <= 0) {
            v = m.assist ? 2.2 : 2.8;
            const q = { x: p.x + Math.sin(p.yaw) * v * dt, z: p.z + Math.cos(p.yaw) * v * dt };
            for (const o of goons) if (o !== p && o.hp > 0 && dist(q.x, q.z, o.x, o.z) < 0.9) { q.x += (q.x - o.x) * 0.2; q.z += (q.z - o.z) * 0.2; }
            R.collide(q, 0.4, 0);
            p.x = q.x;
            p.z = q.z;
          } else if (d <= 1.7 && p.stun <= 0) {
            p.wind -= dt;
            if (p.wind <= 0) {
              p.wind = (m.assist ? 2.4 : 1.7) + Math.random() * 0.6;
              p.mesh.userData.punch();
              g.hurt(m.assist ? 5 : 8, 'Kamu tumbang dikeroyok.');
              g.audio.sfx('punch');
              g.shake(0.25);
            }
          }
          p.mesh.userData.animate(dt, v);
          p.sync();
        }
        g.blips = goons.filter((p) => p.hp > 0).map((p) => ({ x: p.x, z: p.z, icon: '' }));
        m.objective(`Lumpuhkan anak buah Baskara (${5 - left}/5)`);
        g.hud.progress((5 - left) / 5, `Tersisa ${left} orang`);
      });
      g.punchTargets = goons;
      m.onEnd(() => { g.punchTargets = null; });
      await m.until(() => goons.every((p) => p.hp <= 0));
      g.brawl = false;
      g.hud.progress(null);
      g.blips = [];
      g.health = 100;
      await m.say('Tuan Baskara', [
        'Cukup! Baik. Kalian bilang benda ini "milik bersama". Buktikan kalian paham isinya.',
        'Lima pertanyaan. Jawab benar tiga, topeng ini kuserahkan sendiri.',
      ]);
      const pool = ['sumbu', 'borobudur', 'prambanan', 'status', 'batik', 'rip', 'arca', 'stupa'];
      let score = 0, round = 0;
      while (score < 3) {
        score = 0;
        const set = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
        for (const k of set) {
          const ok = await g.hud.quiz(k, 0, { title: `Ujian Kebijaksanaan · benar ${score}/3` });
          m.alive();
          if (ok) score++;
          if (score >= 3) break;
        }
        round++;
        if (score < 3) await m.say('Sekar', ['Tenang, Raka. Baca lagi Buku Jejak (J) kalau perlu, lalu coba sekali lagi.']);
      }
      await m.say('Tuan Baskara', ['...Selama ini aku cuma melihat harganya. Ambil.']);
      boss.yaw = Math.PI;
      await m.say('Komandan Ratri', ['Tuan Baskara, Anda ditahan berdasarkan Undang-Undang Cagar Budaya.']);
      g.fireworks(14);
      await m.say('Bu Lastri', [
        'Topeng Panji pulang lagi. Kamu tidak cuma menjaga barang lama, Le. Kamu menjaga cerita yang membuat kita kita.',
        'Malam ini gudeg gratis!',
      ]);
    },
  },
];

function maskMesh(m, g) {
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.06), mat('mask', () => new THREE.MeshStandardMaterial({ color: '#dfe8ee' })));
  mask.position.set(0, 1.68, 0.16);
  m.onEnd(() => g.player.mesh.remove(mask));
  return mask;
}
