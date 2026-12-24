// Aturan balapan: fisika arkade di koordinat lintasan, lawan AI, lalu lintas, nitro, drift, dan skor gaya.
import * as THREE from 'three';
import { clamp, damp, rng, mod } from './util.js';
import { HALF_W } from './track.js';
import { makeCar, makeTraffic, bakeStatic, underglow, CARS, SLOGANS } from './vehicles.js';
import { Recorder } from './ghost.js';

const WALL = HALF_W - 0.4;
export const RIVALS = [
  { name: 'Mas Gaspol', car: 'garuda', color: 0x7b4bd6, skill: 0.935 },
  { name: 'Bu Sein Kiri', car: 'kancil', color: 0xff5fa2, skill: 1.0 },
  { name: 'Bang Telolet', car: 'angkot', color: 0x2f6fed, skill: 0.965 },
  { name: 'Teh Ngebut', car: 'bajaj', color: 0x2fa84f, skill: 0.98 },
  { name: 'Pak Kumis', car: 'angkot', color: 0xf7f5ee, skill: 0.925 },
];

function entity(spec, model) {
  return { spec, model, s: 0, d: 0, v: 0, psi: 0, slide: 0, h: 0, vy: 0, boost: 0, len: model.len, wid: model.wid };
}

export class Race {
  // mode: 'balapan' | 'hantu'
  constructor({ scene, track, carId, mode, seed, ghost, emit, laps, quick }) {
    this.scene = scene;
    this.track = track;
    this.mode = mode;
    this.emit = emit;
    this.laps = laps || (mode === 'balapan' ? 2 : 1);
    this.total = this.laps * track.length;
    this.time = 0;
    this.state = 'countdown';
    this.count = quick ? 2.1 : 3.6; // ulang cepat: hitungan lebih pendek
    this.style = 0;
    this.combo = 0;
    this.comboT = 0;
    this.bestCombo = 0;
    this.nearMisses = 0;
    this.objects = new THREE.Group();
    scene.add(this.objects);

    const spec = CARS.find((c) => c.id === carId) || CARS[0];
    const model = makeCar(spec.id);
    // cat mobil pemain sedikit menyala agar warnanya tetap terbaca di bawah cahaya neon
    model.root.traverse((o) => {
      if (o.isMesh && o.material.color?.getHex() === spec.color && !o.material.map) {
        o.material.emissive?.setHex(spec.color);
        o.material.emissiveIntensity = 0.28;
        o.material.metalness = 0.25;
      }
    });
    const glow = underglow(spec.color);
    glow.material.opacity = 0.6;
    model.body.add(glow);
    this.player = Object.assign(entity(spec, model), { nitro: 0.35, driftDir: 0, charge: 0, air: 0, draft: 0, hit: 0, wallT: 0, padT: 0, d: 2.5, s: -14 });
    this.objects.add(model.root);

    this.rivals = [];
    if (mode === 'balapan') {
      RIVALS.forEach((r, i) => {
        const m = makeCar(r.car, r.color);
        const e = entity(CARS.find((c) => c.id === r.car), m);
        e.name = r.name;
        e.skill = r.skill;
        e.s = -8 + Math.floor(i / 2) * 9 + (i % 2) * 3;
        e.d = i % 2 ? 3 : -3.5;
        e.lane = ((i % 3) - 1) * 3.2;
        e.finish = 0;
        this.rivals.push(e);
        this.objects.add(m.root);
      });
    }

    // lalu lintas: posisi hanya bergantung pada waktu, jadi sama persis untuk penantang & yang ditantang
    const R = rng(seed + 77);
    this.traffic = [];
    const count = 16;
    for (let i = 0; i < count; i++) {
      const kind = ['truk', 'angkot', 'truk', 'bus', 'motor', 'angkot'][Math.floor(R() * 6)];
      const m = makeTraffic(kind, R);
      bakeStatic(m.root);
      const lane = [-6.2, -2.2, 2.2, 6.2][Math.floor(R() * 4)];
      const t = { ...m, model: m, s0: 170 + ((i + R() * 0.6) / count) * (track.length - 230), v: kind === 'motor' ? 24 + R() * 8 : 15 + R() * 9, d: lane, s: 0, seen: 0 };
      this.traffic.push(t);
      this.objects.add(m.root);
    }

    this.recorder = new Recorder();
    this.ghost = null;
    if (ghost) {
      const gm = makeCar(ghost.meta.car && CARS.some((c) => c.id === ghost.meta.car) ? ghost.meta.car : 'kancil', 0x9ff7ff);
      const mat = new THREE.MeshBasicMaterial({ color: 0x66e8ff, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
      gm.root.traverse((o) => { if (o.isMesh) o.material = mat; });
      this.ghost = { ...ghost, model: gm };
      this.objects.add(gm.root);
    }
    this.placeAll();
  }

  dispose() {
    this.scene.remove(this.objects);
  }

  get position() {
    const p = this.player;
    let pos = 1;
    for (const r of this.rivals) {
      if (r.finish) { if (!p.finish || r.finish < p.finish) pos++; }
      else if (!p.finish && r.s > p.s) pos++;
    }
    return pos;
  }

  addStyle(points, label, kind) {
    this.combo = this.comboT > 0 ? this.combo + 1 : 1;
    this.comboT = 4;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = Math.min(this.combo, 8);
    this.style += points * mult;
    this.emit('style', { label, points: points * mult, combo: this.combo, kind });
  }

  giveNitro(v) {
    this.player.nitro = clamp(this.player.nitro + v * this.player.spec.nitro, 0, 1);
  }

  horn() {
    this.emit('horn');
    // pengendara di depan minggir sebentar saat diklakson
    for (const t of this.traffic) {
      const rel = this.track.rel(this.player.s, t.s);
      if (t.kind === 'motor' && rel > 0 && rel < 40) t.dodge = t.d > 0 ? 7.6 : -7.6;
    }
  }

  update(dt, input) {
    const tr = this.track;
    if (this.state === 'countdown') {
      const before = Math.ceil(this.count);
      this.count -= dt;
      const after = Math.ceil(this.count);
      if (after !== before && after <= 3) this.emit('count', after);
      if (this.count <= 0) {
        this.state = 'racing';
        // start sempurna: gas/nitro tepat saat hitungan habis
        this.player.v = 14;
        this.emit('go');
      }
      this.updateTraffic();
      this.placeAll(dt);
      return;
    }

    this.time += dt;
    const p = this.player;
    this.updateTraffic();
    if (this.state === 'racing') this.drive(p, input, dt);
    else this.coast(p, dt);
    this.updateRivals(dt);
    if (this.state === 'racing') {
      this.interactions(dt);
      this.recorder.sample(this.time, p);
      if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
      const lap = Math.floor(Math.max(0, p.s) / tr.length);
      if (lap > (this.lap || 0) && lap < this.laps) this.emit('lap', lap + 1);
      this.lap = Math.max(this.lap || 0, lap);
      if (p.s >= this.total) {
        this.recorder.sample(this.time + 0.1, p);
        p.finish = this.time;
        this.state = 'finished';
        this.emit('finish', { time: this.time, position: this.position, style: this.style });
      }
    }
    this.placeAll(dt);
  }

  drive(p, input, dt) {
    const tr = this.track;
    const f = tr.frame(p.s, this._f || (this._f = {}));
    const spec = p.spec;
    const air = p.h > 0;
    const steer = input.steer;

    // drift
    if (!air && input.drift && !p.driftDir && Math.abs(steer) > 0.2 && p.v > 24) {
      p.driftDir = Math.sign(steer);
      p.charge = 0;
      p.level = 0;
      this.emit('driftStart');
    }
    if (p.driftDir) {
      if (!input.drift || p.v < 18) {
        if (p.level) {
          p.boost = Math.max(p.boost, [0, 0.7, 1.2, 2.0][p.level]);
          this.addStyle(60 * p.level, ['', 'Drift mantap', 'Drift sangar', 'Drift dewa'][p.level], 'drift');
          this.emit('boost', p.level);
        }
        p.driftDir = 0;
        p.charge = 0;
        p.level = 0;
      } else {
        p.charge += dt * (1 + 0.45 * steer * p.driftDir);
        const level = p.charge > 2.3 ? 3 : p.charge > 1.3 ? 2 : p.charge > 0.55 ? 1 : 0;
        if (level > p.level) this.emit('driftLevel', level);
        p.level = level;
        this.giveNitro(0.055 * dt);
        this.style += Math.round(30 * dt);
      }
    }

    // nitro
    const nitroOn = input.nitro && p.nitro > 0.001;
    if (nitroOn) {
      if (!p.nitroOn) this.emit('nitro');
      p.nitro = Math.max(0, p.nitro - (0.3 / spec.nitro) * dt);
    }
    p.nitroOn = nitroOn;
    if (p.boost > 0) p.boost -= dt;
    const boosting = nitroOn || p.boost > 0;
    p.boosting = boosting;

    // kecepatan
    const drafting = p.draft > 0.8;
    const top = spec.top * (boosting ? 1.3 : 1) * (drafting ? 1.08 : 1);
    if (p.v < top) {
      const acc = (boosting ? spec.acc + 26 : spec.acc) * Math.max(0.12, 1 - (p.v / top) ** 2);
      p.v += acc * (boosting ? 1 : input.throttle) * dt;
    } else p.v = damp(p.v, top, 1.1, dt);
    if (input.brake) p.v = Math.max(0, p.v - 46 * dt);
    if (!input.throttle && !boosting) p.v = Math.max(0, p.v - 9 * dt);

    // setir
    const grip = clamp(p.v / 14, 0, 1) * (1 - clamp((p.v - 40) / 140, 0, 0.22));
    let yaw, assist;
    if (p.driftDir) {
      yaw = p.driftDir * (0.5 + 0.75 * steer * p.driftDir) * spec.turn * 0.72;
      assist = 0.82;
    } else {
      yaw = steer * spec.turn * 0.78 * grip;
      assist = 0.6;
    }
    const sdot = (p.v * Math.cos(p.psi)) / Math.max(0.5, 1 - f.k * p.d);
    if (!air) {
      p.psi += (yaw - f.k * sdot * (1 - assist)) * dt;
      p.psi *= Math.exp(-(Math.abs(steer) < 0.1 && !p.driftDir ? 3.6 : 1.7) * dt);
    } else p.psi += steer * 0.5 * dt;
    p.psi = clamp(p.psi, -0.6, 0.6);
    p.slide = damp(p.slide, p.driftDir * 0.5 + (p.hit > 0 ? Math.sin(p.hit * 18) * 0.3 : 0), 9, dt);
    p.s += sdot * dt;
    p.d += p.v * Math.sin(p.psi) * dt * 0.9;
    p.steer = damp(p.steer || 0, steer, 12, dt);
    if (p.hit > 0) p.hit -= dt;

    // pembatas jalan
    p.scraping = 0;
    if (Math.abs(p.d) > WALL - 0.6) {
      const side = Math.sign(p.d);
      p.d = side * (WALL - 0.6);
      const impact = Math.max(0, p.psi * side);
      if (impact > 0.2 && p.wallT <= 0) {
        p.v *= 1 - impact * 0.45;
        p.psi = -side * impact * 0.45;
        p.wallT = 0.35;
        this.combo = this.comboT = 0;
        this.emit('crash', 0.35 + impact);
      } else if (p.psi * side > 0) p.psi = 0;
      p.v *= Math.exp(-0.55 * dt);
      p.scraping = side;
    }
    p.wallT -= dt;

    // panel boost
    p.padT -= dt;
    for (const pad of tr.pads) {
      const rel = tr.rel(pad.s, p.s);
      if (!air && p.padT <= 0 && rel > 0 && rel < pad.len && Math.abs(p.d - pad.d) < pad.w / 2 + 0.8) {
        p.boost = Math.max(p.boost, 1.1);
        p.v += 8;
        p.padT = 1;
        this.giveNitro(0.08);
        this.emit('boost', 2);
      }
    }
    // ramp & melayang
    for (const r of tr.ramps) {
      const rel = tr.rel(r.s, p.s);
      if (rel > 0 && rel < r.len && Math.abs(p.d - r.d) < r.w / 2 + 0.6 && p.vy <= 0 && p.h <= (rel / r.len) * r.height + 0.4) {
        p.h = (rel / r.len) * r.height;
        p.onRamp = r;
      } else if (p.onRamp === r && rel >= r.len) {
        p.onRamp = null;
        p.vy = clamp(p.v * 0.15, 4, 13);
        p.air = 0;
        this.emit('jump');
      }
    }
    if (p.onRamp && (Math.abs(p.d - p.onRamp.d) > p.onRamp.w / 2 + 0.6)) p.onRamp = null;
    if (!p.onRamp && (p.h > 0 || p.vy > 0)) {
      p.vy -= 24 * dt;
      p.h += p.vy * dt;
      p.air += dt;
      if (p.h <= 0) {
        p.h = 0;
        p.vy = 0;
        this.emit('land', p.air);
        if (p.air > 0.5) {
          this.giveNitro(0.2);
          this.addStyle(Math.round(p.air * 200), 'Terbang!', 'air');
        }
        p.air = 0;
      }
    }
  }

  // setelah finis, mobil pemain melaju santai sendiri
  coast(p, dt) {
    p.v = damp(p.v, 28, 1, dt);
    p.psi = damp(p.psi, 0, 4, dt);
    p.slide = damp(p.slide, 0, 4, dt);
    p.d = damp(p.d, 0, 1.2, dt);
    p.s += p.v * dt;
    p.h = Math.max(0, p.h - 8 * dt);
    p.boosting = p.nitroOn = false;
    p.driftDir = 0;
    p.scraping = 0;
  }

  updateTraffic() {
    const L = this.track.length;
    const t0 = this.time;
    for (const t of this.traffic) t.s = mod(t.s0 + t.v * t0, L);
  }

  updateRivals(dt) {
    const tr = this.track, p = this.player;
    for (const r of this.rivals) {
      const ahead = tr.frame(r.s + 25, this._f2 || (this._f2 = {}));
      let target = r.spec.top * r.skill * (1 - Math.min(0.17, Math.abs(ahead.k) * 11));
      const gap = r.s - p.s;
      // karet gelang: balapan tetap rapat tanpa terasa curang
      if (gap > 45) target *= clamp(1 - (gap - 45) / 700, 0.86, 1);
      else if (gap < -40) target *= clamp(1 + (-gap - 40) / 600, 1, 1.17);
      if (r.finish) target = 28;
      r.v = damp(r.v, target, r.v < target ? 0.75 : 2, dt);

      let want = clamp(ahead.k * 260, -5.5, 5.5) + r.lane * 0.6;
      for (const t of this.traffic) {
        const rel = tr.rel(r.s, t.s);
        if (rel > -4 && rel < 34 && Math.abs(t.d - want) < 3) want = t.d > 0 ? t.d - 3.9 : t.d + 3.9;
      }
      want = clamp(want, -WALL + 1.2, WALL - 1.2);
      const nd = damp(r.d, want, 1.8, dt);
      r.psi = clamp((nd - r.d) / Math.max(1, r.v * dt), -0.3, 0.3);
      r.d = nd;
      r.s += r.v * dt;
      if (!r.finish && r.s >= this.total) r.finish = this.time;
    }
  }

  interactions(dt) {
    const tr = this.track, p = this.player;
    let drafting = false;
    for (const o of [...this.traffic, ...this.rivals]) {
      const rel = tr.rel(p.s, o.s);
      const dd = o.d - p.d;
      const lim = (p.wid + o.wid) / 2 - 0.25;
      const reach = (p.len + o.len) / 2;
      const isTraffic = o.s0 !== undefined;
      if (Math.abs(rel) < reach && Math.abs(dd) < lim && p.h < 1.6) {
        const side = Math.sign(dd) || 1;
        if (rel > reach * 0.45 && p.v > o.v) {
          // menabrak dari belakang
          if (p.hit <= 0) {
            const impact = clamp((p.v - o.v) / 45, 0.2, 1);
            p.hit = 0.7;
            p.v = o.v * (isTraffic ? 0.62 : 0.94);
            this.combo = this.comboT = 0;
            this.emit('crash', isTraffic ? 0.4 + impact : 0.4);
          }
          p.v = Math.min(p.v, o.v);
          p.s -= reach - rel;
          p.d -= side * 6 * dt;
        } else {
          // senggolan samping
          p.d = o.d - side * lim;
          p.psi = -side * 0.08;
          p.v *= 1 - 0.25 * dt;
          if (!isTraffic) o.d += side * 0.4;
          p.scraping = side;
        }
        o.touched = this.time;
      } else if (o.prevRel > 0 && rel <= 0 && Math.abs(o.prevRel) < 20 && p.v - o.v > 9 && p.h < 1.6) {
        const gap = Math.abs(dd) - lim;
        if (gap < 2.0 && this.time - (o.touched ?? -9) > 1.5 && this.time - (o.nearT ?? -9) > 4) {
          o.nearT = this.time;
          this.nearMisses++;
          this.giveNitro(0.13);
          let label = 'Nyaris!';
          if (o.kind === 'truk') label = `"${SLOGANS[o.slogan].join(' ')}"`;
          if (o.kind === 'bus') { label = 'Om telolet om!'; this.emit('horn', 'bus'); }
          if (!isTraffic) label = `Salip ${o.name}`;
          this.addStyle(100, label, 'near');
          this.emit('near', dd);
        }
      }
      o.prevRel = rel;
      if (rel > reach && rel < 22 && Math.abs(dd) < 1.5 && p.v > 35) drafting = true;
      if (o.dodge !== undefined) o.d = damp(o.d, o.dodge, 3, dt);
    }
    const before = p.draft;
    p.draft = drafting ? Math.min(1.6, p.draft + dt) : Math.max(0, p.draft - dt * 2);
    if (before <= 0.8 && p.draft > 0.8) this.emit('draft');
    if (p.draft > 0.8) this.giveNitro(0.07 * dt);
    // lawan tidak saling menembus
    for (let i = 0; i < this.rivals.length; i++) for (let j = i + 1; j < this.rivals.length; j++) {
      const a = this.rivals[i], b = this.rivals[j];
      if (Math.abs(a.s - b.s) < 4 && Math.abs(a.d - b.d) < 2.2) {
        const push = (a.d < b.d ? -1 : 1) * 3 * dt;
        a.d += push;
        b.d -= push;
      }
    }
  }

  place(e, dt = 0) {
    const tr = this.track;
    const f = tr.frame(e.s, this._f3 || (this._f3 = {}));
    const m = e.model;
    tr.point(e.s, e.d, e.h || 0, m.root.position);
    m.root.rotation.set(-f.pitch - (e.h > 0 && !e.onRamp ? clamp(e.vy * 0.018, -0.2, 0.2) : e.onRamp ? 0.15 : 0), f.theta - (e.psi || 0) - (e.slide || 0), f.bank * 0.9, 'YXZ');
    for (const w of m.wheels) {
      w.userData.spin.rotation.x += ((e.v || 0) * dt) / w.userData.r;
      w.rotation.y = w.userData.front ? -(e.steer || 0) * 0.35 + (e.slide || 0) * 0.8 : 0;
    }
  }

  placeAll(dt = 0) {
    const p = this.player;
    this.place(p, dt);
    p.model.body.rotation.z = damp(p.model.body.rotation.z, -(p.steer || 0) * 0.05 - p.driftDir * 0.06, 8, dt);
    for (const r of this.rivals) this.place(r, dt);
    for (const t of this.traffic) {
      this.place(t, dt);
      t.model.root.visible = true;
    }
    if (this.ghost) {
      const g = this.ghostState;
      const m = this.ghost.model;
      if (g) {
        this.place({ s: g.s, d: g.d, psi: g.psi, v: 40, model: m }, dt);
        m.root.visible = Math.abs(this.track.rel(p.s, g.s)) > 1.5 || Math.abs(g.d - p.d) > 1.5;
      } else m.root.visible = false;
    }
  }
}
