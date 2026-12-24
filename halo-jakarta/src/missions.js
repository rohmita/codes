// Original story and missions. Each mission is a generator stepped once per frame.
import * as THREE from 'three';
import { animate, createCharacter, OUTFITS, randomOutfit } from './characters.js';
import { PLACES, nodes, getNode } from './mapdata.js';
import { ondelObject } from './props.js';
import { clamp, dist2d, rng, wrapAngle, rupiah } from './util.js';

const R = rng(555);
const say = (who, text) => ({ who, text });

export class Mission {
  constructor(game, def) {
    this.game = game;
    this.def = def;
    this.vehicles = [];
    this.npcs = [];
    this.markers = [];
    this.crashes = 0;
    this.gen = def.run(this);
  }

  step(dt) {
    this.dt = dt;
    return this.gen.next();
  }

  cleanup() {
    const g = this.game;
    this.markers.forEach((m) => m.remove());
    this.npcs.forEach((n) => n.remove());
    for (const v of this.vehicles) {
      if (v === g.player.vehicle) continue; // keep what the player is using
      g.removeVehicle(v);
    }
    g.ui.objective(null);
    g.ui.meter(null);
    g.ui.closeDialog();
    g.setTarget(null);
  }

  // ---- helpers ----
  npc(outfit, x, z, heading = 0, pose = 'idle') {
    const n = this.game.addNPC(outfit, x, z, heading, pose);
    this.npcs.push(n);
    return n;
  }
  vehicle(type, x, z, heading, opts) {
    const v = this.game.spawnVehicle(type, x, z, heading, opts);
    this.vehicles.push(v);
    return v;
  }
  marker(x, z, color) {
    const m = this.game.addMarker(x, z, color);
    this.markers.push(m);
    return m;
  }

  *talk(...lines) {
    this.game.ui.dialog(lines);
    while (this.game.ui.dialogOpen) yield;
  }

  *wait(seconds) {
    let t = 0;
    while (t < seconds) {
      t += this.dt;
      yield;
    }
  }

  // Go somewhere. Returns false when the time limit runs out.
  *reach(x, z, text, { r = 5, stop = false, limit = 0, need = null, color = 0xffd23f, onTick } = {}) {
    const g = this.game;
    const m = this.marker(x, z, color);
    let left = limit;
    g.setTarget({ x, z });
    for (;;) {
      const p = g.player;
      const ok = !need || need(p);
      g.ui.objective(text, limit ? Math.ceil(left) : null);
      if (onTick && onTick() === false) break;
      if (ok && dist2d(p.pos.x, p.pos.z, x, z) < r && (!stop || (p.mode === 'vehicle' ? p.vehicle.speed < 1.5 : true))) {
        m.remove();
        g.audio.blip();
        g.setTarget(null);
        return true;
      }
      if (limit && (left -= this.dt) <= 0) break;
      yield;
    }
    m.remove();
    g.setTarget(null);
    return false;
  }

  *board(type, text, spawn) {
    const g = this.game;
    if (g.player.vehicle?.type === type) return g.player.vehicle;
    const v = spawn ? this.vehicle(type, spawn[0], spawn[1], spawn[2], spawn[3]) : null;
    const m = v ? this.marker(v.pos.x, v.pos.z, 0x4ade80) : null;
    if (v) g.setTarget({ x: v.pos.x, z: v.pos.z });
    while (g.player.vehicle?.type !== type) {
      g.ui.objective(text);
      yield;
    }
    m?.remove();
    g.setTarget(null);
    return g.player.vehicle;
  }

  passenger(v, outfit, x, y, z) {
    const ch = createCharacter({ ...outfit, scale: undefined });
    ch.root.position.set(x, y - 0.93, z);
    for (let i = 0; i < 40; i++) animate(ch, 'ride', 0.1);
    v.body.add(ch.root);
    return () => v.body.remove(ch.root);
  }
}

const RATNA = { skin: 0xc99470, female: true, face: 'faceF2', shirt: [0xffffff, 'batikGreen'], pants: [0x1f2937, 'white'], longSleeve: true, hat: 'hijab', hatColor: 0x14532d, backpack: 0x111827 };

export const MISSIONS = [
  {
    id: 'pulang', title: 'Pulang Kampung', hero: 'raka', at: { x: -245, z: 551 }, needs: [], reward: 50000,
    brief: 'Temui Babe Jali di warungnya.',
    *run(m) {
      const g = m.game;
      const babe = m.npc(OUTFITS.babe, -249, 548.5, 0.8);
      yield* m.talk(
        say('Babe Jali', 'Eh, Raka! Pulang juga lu. Jakarta kagak banyak berubah, macetnya masih setia.'),
        say('Raka', 'Kangen, Beh. Sama macetnya juga… dikit.'),
        say('Babe Jali', 'Lusa hari jadi kota, sanggar kita tampil di Monas. Tapi PT Megah Sentosa mau gusur kampung ini.'),
        say('Sari', 'Kalau surat-surat tanah nggak keurus, selesai kita, Rak. Butuh biaya.'),
        say('Babe Jali', 'Noh, motor tua gue. Pake buat ngojek. Coba dulu keliling ke Bundaran HI.'),
      );
      babe.pose = 'wave';
      const v = m.vehicle('motor', -235, 551.5, Math.PI / 2, { color: 0x047857 });
      g.ui.hint('Jalan: WASD · Lari: Shift · Naik/turun kendaraan: F');
      yield* m.board(v.type, 'Naik motor Babe (tekan F di dekatnya)');
      g.ui.hint('Gas: W · Rem/mundur: S · Rem tangan: Spasi · Klakson: H · Radio: R · Peta: M');
      yield* m.reach(24, 268, 'Kendarai ke Bundaran HI. Ingat: jalur KIRI!', { r: 9 });
      yield* m.talk(say('Raka', 'Bundaran HI… air mancurnya masih cakep. Oke, saatnya cari penumpang.'));
      return true;
    },
  },
  {
    id: 'ojek', title: 'Tarikan Pertama', hero: 'raka', at: PLACES.roundabout, needs: ['pulang'], reward: 60000,
    brief: 'Antar Bu Ratna ke Kota Tua. Jangan sampai nabrak!',
    *run(m) {
      const g = m.game;
      const ratna = m.npc(RATNA, 30, 276, -2.2, 'wave');
      yield* m.talk(say('Bu Ratna', 'Bang OjekKita! Saya ada rapat di Kota Tua. Cepat tapi jangan ugal-ugalan, ya.'));
      const v = yield* m.board('motor', 'Siapkan motor', [20, 280, 0, { color: 0x047857 }]);
      yield* m.reach(ratna.x, ratna.z, 'Berhenti di dekat Bu Ratna', { r: 6, stop: true, need: (p) => p.vehicle?.type === 'motor' });
      ratna.remove();
      const bike = g.player.vehicle ?? v;
      const off = m.passenger(bike, { ...RATNA, hat: 'helmet', hatColor: 0x12a150 }, 0, 0.98, -0.6);
      m.crashes = 0;
      const ok = yield* m.reach(PLACES.kotatua.x, PLACES.kotatua.z, 'Antar Bu Ratna ke Kota Tua', {
        r: 8, stop: true, limit: 150, need: (p) => p.vehicle === bike,
      });
      off();
      if (!ok) return 'Waktu habis, Bu Ratna ketinggalan rapat.';
      const stars = clamp(5 - m.crashes, 1, 5);
      m.npc(RATNA, PLACES.kotatua.x + 3, PLACES.kotatua.z - 2, -1.6, 'wave');
      yield* m.talk(say('Bu Ratna', stars >= 4 ? 'Halus banget bawanya. Bintang lima deh!' : 'Sampai sih… tapi pinggang saya protes.'));
      m.bonus = stars * 8000;
      g.ui.toast(`Rating ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)} · tip ${rupiah(m.bonus)}`);
      return true;
    },
  },
  {
    id: 'kerak', title: 'Kerak Telor Anget', hero: 'sari', at: { x: -256, z: 551 }, needs: ['pulang'], reward: 80000,
    brief: 'Antar tiga pesanan kerak telor sebelum dingin.',
    *run(m) {
      const g = m.game;
      yield* m.talk(
        say('Sari', 'Pesanan online masuk tiga sekaligus: Monas, Glodok, sama depan Katedral.'),
        say('Babe Jali', 'Kerak telor enaknya anget, Sar. Kalo dingin, rasanya kayak sandal.'),
      );
      yield* m.board('motor', 'Ambil motor antar', [-254, 553, Math.PI / 2, { color: 0xf97316 }]);
      let warmth = 100;
      const stops = [
        ['Monas', PLACES.monas, 'Pak Guru'],
        ['Glodok', PLACES.glodok, 'Ci Mei'],
        ['Katedral', PLACES.cathedral, 'Bang Tigor'],
      ];
      // Nearest first is the player's choice; all three markers show the next in line.
      for (const [name, place, who] of stops) {
        const customer = m.npc(randomOutfit(R), place.x + 2, place.z - 2, 0, 'wave');
        const ok = yield* m.reach(place.x, place.z, `Antar ke ${name}`, {
          r: 7, stop: true,
          onTick: () => {
            warmth -= m.dt * 0.42;
            g.ui.meter('Kehangatan', warmth / 100, warmth > 50 ? '#f97316' : '#60a5fa');
            return warmth > 0;
          },
        });
        if (!ok) return 'Kerak telornya sudah dingin. Pelanggan batal.';
        customer.pose = 'cheer';
        g.audio.coin();
        g.ui.toast(`${who}: “Mantap, masih anget!”`);
        warmth = Math.min(100, warmth + 14);
      }
      m.bonus = Math.round(warmth) * 500;
      return true;
    },
  },
  {
    id: 'copet', title: 'Copet di Pasar', hero: 'raka', at: PLACES.market, needs: ['ojek'], reward: 70000,
    brief: 'Kejar copet yang mengambil dompet Babe. Jalan kaki!',
    *run(m) {
      const g = m.game;
      yield* m.talk(say('Babe Jali', '(telepon) Rak! Dompet gue dicopet di Pasar Tanah Lapang! Ada surat tanah di dalemnya!'));
      if (g.player.mode === 'vehicle') g.player.exit(true);
      const path = [[-334, -6], [-334, -59], [-378.5, -59], [-378.5, 30.75], [-340, 30.75], [-325.5, 31], [-325.5, 76], [-325.5, 150], [-325.5, 225], [-318, 232], [-240, 232], [-166, 232], [-166, 90], [-240, 88], [-314, 88], [-325.5, 70], [-334, 30]];
      const thief = m.npc(OUTFITS.copet, -334, -10, Math.PI, 'run');
      const arrow = m.marker(thief.x, thief.z, 0xff4d4d);
      let i = 0, grace = 2.5;
      for (;;) {
        const p = g.player;
        const d = dist2d(p.pos.x, p.pos.z, thief.x, thief.z);
        if (p.mode === 'foot' && d < 1.7 && grace <= 0) break;
        if (d > 80) return 'Copetnya kabur terlalu jauh.';
        grace -= m.dt;
        const target = path[i % path.length];
        const dx = target[0] - thief.x, dz = target[1] - thief.z;
        const len = Math.hypot(dx, dz);
        // He eases off when far ahead and sprints when you close in.
        const speed = d > 30 ? 3 : d > 12 ? 4.9 : 5.7;
        if (len < 0.8) i++;
        else {
          thief.x += (dx / len) * speed * m.dt;
          thief.z += (dz / len) * speed * m.dt;
          thief.heading = Math.atan2(dx, dz);
        }
        thief.pose = 'run';
        thief.speed = speed;
        arrow.move(thief.x, thief.z);
        g.setTarget({ x: thief.x, z: thief.z });
        g.ui.objective(`Tangkap copetnya! (${Math.round(d)} m)`);
        yield;
      }
      arrow.remove();
      g.setTarget(null);
      thief.pose = 'cheer';
      yield* m.talk(
        say('Copet', 'Ampun, Bang! Saya cuma disuruh! Orang PT Megah yang bayar buat ambil surat itu!'),
        say('Raka', 'Jadi ini ulah mereka. Balikin dompetnya.'),
      );
      return true;
    },
  },
  {
    id: 'angkot', title: 'Kejar Setoran', hero: 'raka', at: PLACES.angkotBase, needs: ['ojek'], reward: 75000,
    brief: 'Narik angkot: jemput penumpang lalu antar ke terminal.',
    *run(m) {
      const g = m.game;
      yield* m.talk(say('Bang Ucok', 'Sopir gue sakit. Lu gantiin narik, setoran bagi dua. Angkot itu jalannya pelan aja, yang penting penuh!'));
      if (g.player.mode === 'vehicle') g.player.exit(true);
      const v = yield* m.board('angkot', 'Naik angkot di pangkalan', [-323.4, 122, Math.PI, { color: 0x1d4ed8 }]);
      const stops = [[-325.5, -10], [-262, -89.5], [-167, -168], [-90, -246], [-96, -393]];
      let left = 230, riders = 0;
      const offs = [];
      for (let k = 0; k < stops.length; k++) {
        const [x, z] = stops[k];
        const last = k === stops.length - 1;
        const who = last ? null : m.npc(randomOutfit(R), x, z, 0, 'wave');
        const ok = yield* m.reach(x, z, last ? 'Turunkan semua penumpang di terminal' : `Jemput penumpang (${riders}/4)`, {
          r: 8.5, stop: true, need: (p) => p.vehicle === v,
          onTick: () => {
            left -= m.dt;
            g.ui.meter('Waktu narik', left / 230, '#22c55e');
            return left > 0;
          },
        });
        if (!ok) return 'Setoran tidak terkejar.';
        if (who) {
          who.remove();
          offs.push(m.passenger(v, who.outfit, riders % 2 ? 0.45 : -0.45, 1.05, -0.3 - Math.floor(riders / 2) * 0.8));
          riders++;
          g.audio.coin();
          g.ui.toast(`Penumpang naik · +${rupiah(5000)}`);
          g.addMoney(5000);
        }
      }
      offs.forEach((f) => f());
      yield* m.talk(say('Bang Ucok', 'Penuh terus! Bakat lu jadi sopir. Nih bagian lu.'));
      return true;
    },
  },
  {
    id: 'banjir', title: 'Banjir Kiriman', hero: 'sari', at: PLACES.posko, needs: ['copet'], reward: 120000,
    brief: 'Kampung Melati terendam. Evakuasi warga dengan perahu karet.',
    *run(m) {
      const g = m.game;
      g.env.setWeather('rain');
      g.env.setFlood(true);
      m.after = () => {
        g.env.setFlood(false);
        g.env.setWeather(null);
      };
      yield* m.talk(
        say('Pak RW', 'Air kiriman dari hulu! Kampung Melati sudah sepinggang. Empat warga masih terjebak.'),
        say('Sari', 'Perahunya mana, Pak? Saya jemput.'),
      );
      const boat = yield* m.board('boat', 'Naik perahu karet', [333, 190, Math.PI / 2]);
      const people = [[400, 130], [400, 198], [438, 240], [400, 312]].map(([x, z]) => {
        const n = m.npc(randomOutfit(R), x, z, -Math.PI / 2, 'wave');
        n.marker = m.marker(x, z, 0x38bdf8);
        return n;
      });
      let left = 300, aboard = [], saved = 0;
      while (saved < 4) {
        const p = g.player;
        left -= m.dt;
        if (left <= 0) return 'Air keburu makin tinggi. Tim SAR mengambil alih.';
        g.ui.meter('Waktu evakuasi', left / 300, '#38bdf8');
        const waiting = people.filter((n) => !n.gone);
        if (aboard.length < 2 && waiting.length) {
          waiting.sort((a, b) => dist2d(p.pos.x, p.pos.z, a.x, a.z) - dist2d(p.pos.x, p.pos.z, b.x, b.z));
          const n = waiting[0];
          g.setTarget({ x: n.x, z: n.z });
          if (p.vehicle === boat && boat.speed < 2.5 && dist2d(p.pos.x, p.pos.z, n.x, n.z) < 4.5) {
            n.gone = true;
            n.marker.remove();
            n.remove();
            aboard.push(m.passenger(boat, n.outfit, aboard.length ? 0.3 : -0.3, 0.66, aboard.length ? 0.55 : -0.35));
            g.audio.blip();
            g.ui.toast('“Alhamdulillah, makasih, Neng!”');
          }
        } else {
          g.setTarget({ x: 329, z: 182 });
          if (p.vehicle === boat && boat.speed < 3 && dist2d(p.pos.x, p.pos.z, 329, 182) < 8) {
            saved += aboard.length;
            aboard.forEach((f) => f());
            aboard = [];
            g.audio.coin();
          }
        }
        const full = aboard.length >= 2 || !waiting.length;
        g.ui.objective(`${full ? 'Antar ke posko' : 'Jemput warga'} · selamat ${saved}/4 · di perahu ${aboard.length}`);
        yield;
      }
      g.setTarget(null);
      yield* m.talk(say('Pak RW', 'Semua selamat! Kampung ini nggak akan lupa sama kalian.'));
      return true;
    },
  },
  {
    id: 'balap', title: 'Grand Prix Bajaj', hero: 'raka', at: PLACES.bajajBase, needs: ['angkot'], reward: 150000,
    brief: 'Balapan bajaj satu putaran keliling Thamrin. Harus juara satu.',
    *run(m) {
      const g = m.game;
      yield* m.talk(say('Bang Jago', 'Hadiahnya lumayan buat ngurus surat tanah. Satu putaran, belok kiri terus. Berani?'), say('Raka', 'Bajaj lawan bajaj? Gas!'));
      if (g.player.mode === 'vehicle') g.player.exit(true);
      const busy = g.traffic.target;
      g.traffic.target = Math.min(busy, 14);
      g.traffic.clear();
      m.after = () => {
        g.traffic.target = busy;
      };
      const route = [[12, 150], [12, 196], [23, 218], [30, 240], [23, 263], [13, 292], [13, 384], [22, 396], [40, 397], [100, 397], [146, 397], [156, 388], [157, 368], [157, 240], [157, 100], [149, 84], [128, 83], [70, 83], [30, 84], [16, 94], [12, 118]];
      const me = m.vehicle('bajaj', 14.5, 100, 0, { color: 0x1e63c8 });
      g.player.enter(me);
      const rivals = [[9.5, 108, 0xdc2626], [14.5, 114, 0xf59e0b], [9.5, 96, 0x16a34a]].map(([x, z, color], k) => {
        const v = m.vehicle('bajaj', x, z, 0, { color, driver: randomOutfit(R) });
        v.locked = true;
        return { v, i: 0, pace: 0.87 + k * 0.035, stuck: 0 };
      });
      for (const c of ['3', '2', '1']) {
        g.ui.big(c);
        g.audio.tone(440, 0.2, { type: 'square', gain: 0.12 });
        yield* m.wait(1);
      }
      g.ui.big('GAS!');
      g.audio.tone(880, 0.5, { type: 'square', gain: 0.14 });
      let mine = 0;
      const gate = m.marker(route[0][0], route[0][1]);
      for (;;) {
        const p = g.player.pos;
        if (dist2d(p.x, p.z, route[mine][0], route[mine][1]) < 15) {
          mine++;
          if (mine >= route.length) break;
          gate.move(route[mine][0], route[mine][1]);
          g.audio.blip();
        }
        g.setTarget({ x: route[mine][0], z: route[mine][1] });
        let ahead = 0;
        for (const r of rivals) {
          const t = route[r.i % route.length];
          const dx = t[0] - r.v.pos.x, dz = t[1] - r.v.pos.z;
          if (Math.hypot(dx, dz) < 9) r.i++;
          if (r.i >= route.length) return 'Kalah cepat. Latih belokan, lalu coba lagi.';
          const diff = wrapAngle(Math.atan2(dx, dz) - r.v.heading);
          const slow = Math.abs(diff) > 0.45 && r.v.speed > 9;
          // Rubber-banding keeps the race close.
          const band = r.i > mine + 2 ? 0.86 : r.i < mine - 2 ? 1.1 : 1;
          if (r.v.speed < 1) r.stuck += m.dt;
          else r.stuck = 0;
          const reverse = r.stuck > 1.6;
          r.v.drive(m.dt, { throttle: reverse ? -1 : slow ? 0.1 : 1, steer: clamp(-diff * 2.4, -1, 1) * (reverse ? -1 : 1), boost: r.pace * band }, g.colliders);
          if (r.stuck > 2.8) r.stuck = 0;
          r.v.sync(m.dt);
          if (r.i > mine) ahead++;
        }
        g.ui.objective(`Posisi ${ahead + 1}/4 · gerbang ${mine}/${route.length}`);
        yield;
      }
      g.setTarget(null);
      yield* m.talk(say('Bang Jago', 'Gila, juara satu! Duitnya sah punya lu.'));
      return true;
    },
  },
  {
    id: 'ondel', title: 'Ondel-Ondel Hilang', hero: 'raka', at: { x: -229, z: 551 }, needs: ['balap', 'banjir', 'kerak'], reward: 200000,
    brief: 'Kejar truk PT Megah yang membawa kabur ondel-ondel. Tabrak sampai berhenti!',
    *run(m) {
      const g = m.game;
      yield* m.talk(
        say('Babe Jali', 'Celaka! Ondel-ondel sanggar digondol! Itu truknya, PT Megah Sentosa!'),
        say('Sari', 'Kalau nggak balik malam ini, kita batal tampil. Kejar, Rak!'),
      );
      if (g.player.mode !== 'vehicle') yield* m.board('suv', 'Naik SUV pinjaman tetangga', [-240, 555.5, Math.PI / 2, { color: 0x9a3412 }]);
      const car = g.traffic.spawnMission('truck', getNode(-160, 560), getNode(0, 560), 0xeab308);
      const truck = car.v;
      m.after = () => g.traffic.removeCar(car);
      truck.pos.x = -146;
      truck.locked = true;
      const loads = [[true, -0.5, -0.4], [false, 0.5, -1.9]].map(([male, x, z]) => {
        const o = ondelObject(g.M, male);
        o.scale.setScalar(0.62);
        o.position.set(x, 1.0, z);
        truck.body.add(o);
        return o;
      });
      let hp = 100, left = 260, cooldown = 0;
      const arrow = m.marker(truck.pos.x, truck.pos.z, 0xff4d4d);
      m.onHit = (a, b, impact) => {
        if ((a === truck || b === truck) && cooldown <= 0) {
          hp -= clamp(impact * 3.2, 6, 24);
          cooldown = 0.7;
          g.shake = 0.6;
          g.audio.crash(impact);
        }
      };
      while (hp > 0) {
        const p = g.player;
        const d = dist2d(p.pos.x, p.pos.z, truck.pos.x, truck.pos.z);
        cooldown -= m.dt;
        left -= m.dt;
        // The driver slows when you fall far behind.
        car.cruise = d > 90 ? 7 : d > 40 ? 11 : 14.5;
        if (p.mode === 'vehicle' && d < 9) hp -= m.dt * 2.5;
        if (d > 230) return 'Truknya lolos.';
        if (left <= 0) return 'Truknya keburu masuk gudang.';
        arrow.move(truck.pos.x, truck.pos.z);
        g.setTarget({ x: truck.pos.x, z: truck.pos.z });
        g.ui.meter('Ketahanan truk', hp / 100, '#ef4444');
        g.ui.objective('Tabrak atau pepet truknya sampai berhenti', Math.ceil(left));
        yield;
      }
      arrow.remove();
      car.cruise = 0;
      car.parked = true;
      truck.vx = truck.vz = 0;
      g.setTarget(null);
      if (g.player.mode === 'vehicle') g.player.vehicle.vx = g.player.vehicle.vz = 0;
      const fx = Math.cos(truck.heading), fz = -Math.sin(truck.heading);
      m.npc(OUTFITS.bos, truck.pos.x + fx * 3.4, truck.pos.z + fz * 3.4, truck.heading - Math.PI / 2, 'idle');
      yield* m.talk(
        say('Pak Broto', 'Sabar, sabar! Ini cuma… pengamanan aset!'),
        say('Raka', 'Aset siapa? Copet Bapak sudah ngaku. Rekamannya ada di hape saya.'),
        say('Pak Broto', '…Baik. Proyek gusuran saya batalkan. Jangan sebar rekamannya.'),
        say('Raka', 'Tanda tangan dulu. Baru kita ngobrol.'),
      );
      loads.forEach((o) => truck.body.remove(o));
      return true;
    },
  },
  {
    id: 'pesta', title: 'Malam Hari Jadi', hero: 'sari', at: { x: -236, z: 551 }, needs: ['ondel'], reward: 500000,
    brief: 'Bawa ondel-ondel ke Monas dan rayakan ulang tahun kota.',
    *run(m) {
      const g = m.game;
      g.env.hour = 19.2;
      g.env.setWeather('clear');
      m.after = () => {
        g.env.setWeather(null);
        g.env.fireworkRate = 0;
      };
      yield* m.talk(say('Babe Jali', 'Malam ini malamnya, Sar. Bawa ondel-ondel ke Monas. Pelan-pelan, jangan sampe benjol!'));
      if (g.player.mode === 'vehicle') g.player.exit(true);
      const truck = yield* m.board('truck', 'Naik truk sanggar', [-214, 555.5, Math.PI / 2, { color: 0x7f1d1d }]);
      const loads = [[true, -0.5, -0.4], [false, 0.5, -1.9]].map(([male, x, z]) => {
        const o = ondelObject(g.M, male);
        o.scale.setScalar(0.62);
        o.position.set(x, 1.0, z);
        truck.body.add(o);
        return o;
      });
      let safe = 100;
      m.onCrash = (impact) => (safe -= impact * 2.4);
      const ok = yield* m.reach(0, -22, 'Antar ondel-ondel ke pelataran Monas (masuk dari selatan)', {
        r: 9, stop: true, need: (p) => p.vehicle === truck,
        onTick: () => {
          g.ui.meter('Keutuhan ondel-ondel', safe / 100, '#f472b6');
          return safe > 0;
        },
      });
      loads.forEach((o) => truck.body.remove(o));
      g.ui.meter(null);
      g.ui.objective(null);
      if (!ok) return 'Ondel-ondelnya penyok. Coba lagi, pelan-pelan.';
      g.player.exit(true);
      g.player.teleport(0, -18, Math.PI);
      for (const [male, x] of [[true, -5], [false, 5]]) {
        const o = ondelObject(g.M, male);
        o.position.set(x, 0.14, -28);
        g.scene.add(o);
        const t0 = R() * 6;
        m.npcs.push({
          remove: () => g.scene.remove(o),
          tick: (time) => {
            o.rotation.y = Math.sin(time * 1.6 + t0) * 0.9;
            o.position.x = x + Math.sin(time * 0.9 + t0) * 1.4;
          },
        });
        g.npcs.push(m.npcs.at(-1));
      }
      m.npc(OUTFITS.babe, -2.5, -23, 0.3, 'wave');
      m.npc(OUTFITS.nyai, 2.8, -23, -0.3, 'cheer');
      for (let i = 0; i < 22; i++) {
        const a = -1.2 + (i / 21) * 2.4;
        m.npc(randomOutfit(R), Math.sin(a) * (11 + (i % 3) * 2), -28 + Math.cos(a) * (11 + (i % 3) * 2), a + Math.PI, i % 2 ? 'cheer' : 'wave');
      }
      g.env.fireworkRate = 0.55;
      g.rig.yaw = Math.PI;
      g.rig.pitch = -0.2;
      yield* m.wait(4);
      yield* m.talk(
        say('Babe Jali', 'Lihat tuh… kota kita. Ribut, macet, kebanjiran, tapi kagak ada duanya.'),
        say('Raka', 'Halo, Jakarta. Gue pulang beneran.'),
        say('Sari', 'Kampung aman, sanggar tampil. Besok? Narik lagi, dong.'),
      );
      yield* m.wait(6);
      g.ui.big('TAMAT — kota tetap bisa dijelajahi');
      return true;
    },
  },
];

export const available = (def, done) => !done.has(def.id) && def.needs.every((id) => done.has(id));
export { nodes };
