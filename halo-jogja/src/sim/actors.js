// Fisika arcade kendaraan & pejalan kaki, lalu lintas, warga, dan polisi.
import * as THREE from 'three';
import { vehicle, VEHICLES, human, randomHuman } from '../models.js';
import { clamp, damp, dampAngle, wrapAngle, dist, rng } from '../util.js';
import { XS, ZS } from '../world/city.js';

let uid = 0;

export class Veh {
  constructor(region, { type, x, z, yaw = 0, color, tag }) {
    this.id = ++uid;
    this.region = region;
    this.type = type;
    this.spec = VEHICLES[type];
    this.mesh = vehicle(type, color);
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.y = region.heightAt(x, z);
    this.speed = 0;
    this.steer = 0;
    this.tag = tag;
    this.driver = null; // 'player' | 'ai' | 'police'
    this.radius = this.spec.wid + 0.1;
    this.home = { x, z, yaw };
    this.pitch = 0;
    this.sync();
    region.group.add(this.mesh);
  }
  get fx() { return Math.sin(this.yaw); }
  get fz() { return Math.cos(this.yaw); }
  sync() {
    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
  remove() { this.region.group.remove(this.mesh); }

  // throttle -1..1, steer -1..1 (+ = kiri layar)
  drive(dt, throttle, steer, brake, boost) {
    const s = this.spec;
    const max = s.max * (boost ? 1.22 : 1);
    if (brake) this.speed = damp(this.speed, 0, 3.2, dt);
    else if (throttle > 0) this.speed += (this.speed < 0 ? 18 : s.acc * (1 - Math.max(0, this.speed) / (max + 0.01))) * throttle * dt;
    else if (throttle < 0) this.speed += (this.speed > 0 ? 18 : s.acc * 0.6) * throttle * dt;
    this.speed -= this.speed * 0.25 * dt * (throttle ? 0.2 : 1);
    this.speed = clamp(this.speed, -max * 0.3, max);
    this.steer = damp(this.steer, steer, 8, dt);
    const grip = clamp(Math.abs(this.speed) / 4, 0, 1) * (1 - 0.45 * clamp(Math.abs(this.speed) / s.max, 0, 1));
    this.yawRate = this.steer * s.turn * grip * Math.sign(this.speed) * (brake && Math.abs(this.speed) > 8 ? 1.5 : 1);
    this.yaw += this.yawRate * dt;
  }

  // Gerak + tabrakan dengan dunia. Mengembalikan kekuatan benturan.
  move(dt) {
    const s = this.spec, R = this.region;
    let nx = this.x + this.fx * this.speed * dt, nz = this.z + this.fz * this.speed * dt;
    let impact = 0;
    const off = Math.max(0, s.len - this.radius);
    for (const k of [1, -1]) {
      const p = { x: nx + this.fx * off * k, z: nz + this.fz * off * k };
      const bx = p.x, bz = p.z;
      const hit = R.collide(p, this.radius, this.y);
      if (hit) {
        const into = -(this.fx * hit.x + this.fz * hit.z) * Math.sign(this.speed || 1);
        if (into > 0.25) {
          impact = Math.max(impact, Math.abs(this.speed) * into);
          this.speed *= 1 - into * (Math.abs(this.speed) > 6 ? 1.25 : 0.9);
        }
        nx += p.x - bx;
        nz += p.z - bz;
      }
    }
    // tanjakan terlalu curam menahan kendaraan
    const probe = R.heightAt(nx + this.fx * off * Math.sign(this.speed || 1), nz + this.fz * off * Math.sign(this.speed || 1));
    if (probe - this.y > 1.3) {
      impact = Math.max(impact, Math.abs(this.speed) * 0.5);
      this.speed *= -0.3;
      return impact;
    }
    this.x = nx;
    this.z = nz;
    const hf = R.heightAt(this.x + this.fx * s.len, this.z + this.fz * s.len);
    const hb = R.heightAt(this.x - this.fx * s.len, this.z - this.fz * s.len);
    this.y = damp(this.y, R.heightAt(this.x, this.z), 14, dt);
    this.pitch = damp(this.pitch, -Math.atan2(hf - hb, s.len * 2), 8, dt);
    this.mesh.userData.roll(this.speed * dt, this.steer);
    this.sync();
    return impact;
  }
}

export class Ped {
  constructor(region, mesh, x, z, yaw = 0) {
    this.region = region;
    this.mesh = mesh;
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.speed = 0;
    this.fall = 0;
    this.path = null;
    this.pose = 'walk';
    this.y = region.heightAt(x, z);
    region.group.add(mesh);
    this.sync();
  }
  sync() {
    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.rotation.y = this.yaw;
  }
  remove() { this.region.group.remove(this.mesh); }
  knock(vx, vz) {
    this.fall = 4;
    this.vx = vx;
    this.vz = vz;
  }
  update(dt, t) {
    if (this.fall > 0) {
      this.fall -= dt;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
      this.vx *= 1 - 4 * dt;
      this.vz *= 1 - 4 * dt;
      this.y = this.region.heightAt(this.x, this.z);
      this.mesh.userData.animate(dt, 0, 'fall');
      this.sync();
      return;
    }
    let v = 0;
    if (this.path) {
      const [tx, tz] = this.path[this.i];
      const d = dist(this.x, this.z, tx, tz);
      if (d < 0.6) this.i = (this.i + 1) % this.path.length;
      else {
        v = this.walkSpeed;
        this.yaw = dampAngle(this.yaw, Math.atan2(tx - this.x, tz - this.z), 8, dt);
        this.x += Math.sin(this.yaw) * v * dt;
        this.z += Math.cos(this.yaw) * v * dt;
        this.y = this.region.heightAt(this.x, this.z);
      }
    }
    this.mesh.userData.animate(dt, v, this.pose);
    this.sync();
  }
}

// ---------------- Warga ----------------
export function populate(region, count, spots) {
  const r = rng(region.id.length * 991);
  const peds = [];
  for (let i = 0; i < count; i++) {
    const path = spots(r, i);
    const mesh = randomHuman(r);
    const p = new Ped(region, mesh, path[0][0], path[0][1]);
    p.path = path;
    p.i = 1 % path.length;
    p.walkSpeed = r.range(0.9, 1.7);
    peds.push(p);
  }
  return peds;
}

// Jalur trotoar di kota.
export function sidewalkPath(r) {
  if (r() < 0.55) {
    const side = r.pick([-7.6, 7.6]);
    const z0 = r.range(-170, 20), len = r.range(20, 50);
    return [[side, z0], [side, z0 + len]];
  }
  const horiz = r() < 0.5;
  if (horiz) {
    const z = r.pick([-180, -100, -20, 70, 300]) + r.pick([-7.8, 7.8]);
    const i = r.int(0, XS.length - 2);
    return [[XS[i] + 9, z], [XS[i + 1] - 9, z]];
  }
  const x = r.pick([-150, -70, 70, 160]) + r.pick([-7.8, 7.8]);
  const i = r.int(0, ZS.length - 2);
  return [[x, ZS[i] + 9], [x, ZS[i + 1] - 9]];
}

// ---------------- Lalu lintas ----------------
const lanePoint = (a, b, fromStart) => {
  const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z);
  const lx = dz, lz = -dx; // lajur kiri
  const base = fromStart ? a : b;
  const k = fromStart ? 9 : -9;
  return [base.x + dx * k + lx * 3.1, base.z + dz * k + lz * 3.1];
};

export class Traffic {
  constructor(region, count) {
    this.region = region;
    this.nodes = region.graph;
    this.cars = [];
    const r = rng(77);
    const types = ['mobil', 'mobil', 'motor', 'motor', 'motor', 'motor', 'bus', 'truk', 'becak', 'andong'];
    const colors = ['#c94f3f', '#3f6fc9', '#e8e2d4', '#2c2c31', '#d9a441', '#3c8c5c', '#8a9aa8'];
    for (let i = 0; i < count; i++) {
      const from = r.int(0, this.nodes.length - 1);
      const to = r.pick(this.nodes[from].next);
      const a = this.nodes[from], b = this.nodes[to];
      const p0 = lanePoint(a, b, true), p1 = lanePoint(a, b, false);
      const k = r();
      const type = types[i % types.length];
      const v = new Veh(region, {
        type, x: p0[0] + (p1[0] - p0[0]) * k, z: p0[1] + (p1[1] - p0[1]) * k,
        yaw: Math.atan2(b.x - a.x, b.z - a.z),
        color: ['mobil', 'motor'].includes(type) ? r.pick(colors) : undefined,
      });
      v.driver = 'ai';
      if (['motor', 'becak', 'andong'].includes(type)) {
        const d = human({ head: type === 'motor' ? 'helm' : 'caping', scarf: r.pick(colors), shirt: r.pick(colors) });
        d.userData.animate(0, 0, type === 'andong' ? 'sit' : 'ride');
        const s = v.spec.seat;
        d.position.set(s[0], s[1] - (type === 'motor' ? 0.05 : 0), s[2]);
        v.mesh.add(d);
      }
      v.ai = { from, to, target: p1, entering: false, cruise: Math.min(v.spec.max * 0.6, r.range(7.5, 11)), wait: 0, ghost: 0 };
      this.cars.push(v);
    }
    this.r = r;
  }
  update(dt, obstacles, focus) {
    for (const v of this.cars) {
      const a = v.ai;
      if (v.driver !== 'ai') continue;
      const [tx, tz] = a.target;
      const d = dist(v.x, v.z, tx, tz);
      if (d < 2.5 || (d < 7 && Math.abs(wrapAngle(Math.atan2(tx - v.x, tz - v.z) - v.yaw)) > 1.6)) {
        if (a.entering) {
          a.entering = false;
          a.target = lanePoint(this.nodes[a.from], this.nodes[a.to], false);
        } else {
          const opts = this.nodes[a.to].next.filter((n) => n !== a.from);
          const next = opts.length ? this.r.pick(opts) : a.from;
          a.from = a.to;
          a.to = next;
          a.entering = true;
          a.target = lanePoint(this.nodes[a.from], this.nodes[a.to], true);
        }
        continue;
      }
      const want = Math.atan2(tx - v.x, tz - v.z);
      const turning = Math.abs(wrapAngle(want - v.yaw));
      let speed = turning > 0.35 ? Math.min(a.cruise, 5) : a.cruise;
      a.ghost -= dt;
      if (a.ghost <= 0) {
        for (const o of obstacles) {
          if (o === v) continue;
          const dx = o.x - v.x, dz = o.z - v.z;
          const ahead = dx * v.fx + dz * v.fz;
          if (ahead < 0 || ahead > 6 + v.spec.len + Math.abs(v.speed) * 0.4) continue;
          if (Math.abs(dx * v.fz - dz * v.fx) < 1.8) { speed = 0; break; }
        }
      }
      if (speed === 0) {
        a.wait += dt;
        if (a.wait > 5) { a.ghost = 2.5; a.wait = 0; }
      } else a.wait = 0;
      v.speed = damp(v.speed, speed, speed === 0 ? 7 : 1.5, dt);
      v.yaw = dampAngle(v.yaw, want, turning > 0.35 ? 4 : 3, dt);
      v.x += v.fx * v.speed * dt;
      v.z += v.fz * v.speed * dt;
      v.y = 0;
      if (Math.abs(v.x - focus.x) < 140 && Math.abs(v.z - focus.z) < 140) {
        v.mesh.visible = true;
        v.mesh.userData.roll(v.speed * dt, clamp(wrapAngle(want - v.yaw), -1, 1));
        v.sync();
      } else v.mesh.visible = false;
    }
  }
}

// ---------------- Pelarian (jambret / truk) & pengejar ----------------
export function nearestNode(nodes, x, z) {
  let best = 0, bd = 1e9;
  nodes.forEach((n, i) => {
    const d = dist(n.x, n.z, x, z);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}
export function pathTo(nodes, a, b) {
  const prev = new Array(nodes.length).fill(-1);
  const q = [a];
  prev[a] = a;
  while (q.length) {
    const n = q.shift();
    if (n === b) break;
    for (const m of nodes[n].next) if (prev[m] < 0) { prev[m] = n; q.push(m); }
  }
  const out = [];
  for (let n = b; n !== a && n >= 0; n = prev[n]) out.unshift(n);
  return out;
}

// Kendaraan yang kabur menyusuri graf jalan, menjauhi pemain.
export class Fleer {
  constructor(veh, startNode, speed) {
    this.veh = veh;
    this.nodes = veh.region.graph;
    this.node = startNode;
    this.prev = -1;
    this.speed = speed;
    this.stun = 0;
    veh.driver = 'mission';
  }
  update(dt, px, pz) {
    const v = this.veh, n = this.nodes[this.node];
    if (dist(v.x, v.z, n.x, n.z) < 5) {
      const opts = n.next.filter((i) => i !== this.prev);
      const list = opts.length ? opts : n.next;
      let best = list[0], bs = -1e9;
      for (const i of list) {
        const m = this.nodes[i];
        const s = dist(m.x, m.z, px, pz) + Math.random() * 45 - (Math.abs(m.x) > 200 || Math.abs(m.z) > 220 ? 50 : 0);
        if (s > bs) { bs = s; best = i; }
      }
      this.prev = this.node;
      this.node = best;
      return;
    }
    this.stun -= dt;
    const want = Math.atan2(n.x - v.x, n.z - v.z);
    const turning = Math.abs(wrapAngle(want - v.yaw));
    const d = dist(v.x, v.z, px, pz);
    // melambat bila pemain tertinggal jauh
    // melambat di kejauhan dan saat dipepet, agar selalu bisa terkejar
    let sp = this.speed * (d > 60 ? 0.55 : d > 30 ? 0.75 : d > 14 ? 0.95 : 0.8);
    if (turning > 0.4) sp *= 0.55;
    if (this.stun > 0) sp *= 0.45;
    v.speed = damp(v.speed, sp, 2, dt);
    v.yaw = dampAngle(v.yaw, want, 6, dt);
    v.x += v.fx * v.speed * dt;
    v.z += v.fz * v.speed * dt;
    v.mesh.userData.roll(v.speed * dt, 0);
    v.sync();
  }
}

export class Police {
  constructor(game) {
    this.game = game;
    this.stars = 0;
    this.units = [];
    this.seen = 0;
    this.hidden = 0;
    this.arrest = 0;
    this.cool = 0;
    this.enabled = true;
  }
  add(n, reason) {
    if (!this.enabled || this.cool > 0) return;
    const before = this.stars;
    this.stars = Math.min(5, this.stars + n);
    this.hidden = 0;
    this.cool = 1.5;
    if (this.stars > before) {
      this.game.audio.sfx('warn');
      this.game.hud.toast(`${reason} Tingkat buronan ${'★'.repeat(this.stars)}`, 'bad');
    }
  }
  clear() {
    this.stars = 0;
    this.hidden = this.arrest = 0;
    for (const u of this.units) u.remove();
    this.units = [];
  }
  get evading() { return this.stars > 0 && this.hidden > 2; }

  spawn(region, px, pz) {
    if (region.graph) {
      const cand = region.graph.filter((n) => { const d = dist(n.x, n.z, px, pz); return d > 45 && d < 120; });
      const n = cand[Math.floor(Math.random() * cand.length)] || region.graph[0];
      const type = this.stars >= 3 && this.units.length % 2 ? 'polisi' : 'polisiMotor';
      const v = new Veh(region, { type, x: n.x + 3, z: n.z + 3, yaw: Math.atan2(px - n.x, pz - n.z) });
      v.driver = 'police';
      if (type === 'polisiMotor') {
        const d = human({ head: 'helm', scarf: '#e8e8ea', shirt: '#4a3b28' });
        d.userData.animate(0, 0, 'ride');
        d.position.set(...v.spec.seat);
        v.mesh.add(d);
      }
      v.path = [];
      v.repath = 0;
      v.stuck = 0;
      this.units.push(v);
    } else {
      const a = Math.random() * 6.28;
      const p = new Ped(region, human({ shirt: '#27405c', pants: '#1c2430', head: 'peci' }), px + Math.sin(a) * 30, pz + Math.cos(a) * 30);
      p.guard = true;
      p.stuck = 0;
      this.units.push(p);
    }
  }

  update(dt) {
    const g = this.game;
    this.cool -= dt;
    if (!this.stars) return;
    const R = g.region, pl = g.playerPos();
    const want = R.graph ? Math.min(this.stars, 4) : Math.min(this.stars + 1, 3);
    this.spawnT = (this.spawnT || 0) - dt;
    if (this.units.length < want && this.spawnT <= 0) {
      this.spawn(R, pl.x, pl.z);
      this.spawnT = 2.5;
    }
    let spotted = false, close = 1e9;
    for (const u of this.units) {
      const d = dist(u.x, u.z, pl.x, pl.z);
      const los = d < 65 && !R.blocked(u.x, u.z, pl.x, pl.z);
      if (los) spotted = true;
      close = Math.min(close, d);
      const hiding = this.hidden > 3;
      if (u instanceof Veh) {
        u.repath -= dt;
        let tx = pl.x, tz = pl.z;
        if (!los || hiding) {
          if (u.repath <= 0 || !u.path.length) {
            const a = nearestNode(R.graph, u.x, u.z);
            const b = hiding ? Math.floor(Math.random() * R.graph.length) : nearestNode(R.graph, pl.x, pl.z);
            u.path = [a, ...pathTo(R.graph, a, b)];
            u.repath = hiding ? 8 : 3;
          }
          const n = R.graph[u.path[0]];
          if (n) {
            tx = n.x; tz = n.z;
            if (dist(u.x, u.z, tx, tz) < 6) u.path.shift();
          }
        }
        const err = wrapAngle(Math.atan2(tx - u.x, tz - u.z) - u.yaw);
        const top = (12 + this.stars * 1.6) * (hiding ? 0.6 : 1);
        let thr = u.speed < (Math.abs(err) > 0.7 ? 6 : top) ? 1 : -0.3;
        if (d < 7 && !hiding) thr = u.speed > 1 ? -1 : 0.1;
        if (u.stuck > 1.2) {
          u.drive(dt, -1, -clamp(err * 2, -1, 1), false);
          u.stuck += dt;
          if (u.stuck > 2.4) u.stuck = 0;
        } else {
          u.drive(dt, thr, clamp(err * 2, -1, 1), false);
          if (Math.abs(u.speed) < 1 && d > 9) u.stuck += dt;
          else u.stuck = 0;
        }
        u.move(dt);
        const sr = u.mesh.userData.siren;
        if (sr) {
          const on = Math.floor(performance.now() / 180) % 2;
          sr[0].visible = !!on;
          sr[1].visible = !on;
        }
        if (d > 180) { u.remove(); u.dead = true; }
      } else {
        const tx = hiding ? u.x + Math.sin(u.y + u.stuck) : pl.x, tz = hiding ? u.z + 1 : pl.z;
        const yaw = Math.atan2(tx - u.x, tz - u.z);
        u.yaw = dampAngle(u.yaw, yaw, 6, dt);
        const sp = d > 1.6 ? (hiding ? 1.2 : 4.6 + this.stars * 0.3) : 0;
        const p = { x: u.x + Math.sin(u.yaw) * sp * dt, z: u.z + Math.cos(u.yaw) * sp * dt };
        R.collide(p, 0.4, u.y);
        const h = R.heightAt(p.x, p.z);
        if (h - u.y < 0.75) { u.x = p.x; u.z = p.z; u.y = h; }
        u.mesh.userData.animate(dt, sp);
        u.sync();
        if (d > 90) { u.remove(); u.dead = true; }
      }
    }
    this.units = this.units.filter((u) => !u.dead);

    if (spotted) this.hidden = 0;
    else this.hidden += dt;
    if (this.hidden > 9) {
      this.clear();
      g.hud.toast('Kamu lolos dari kejaran.', 'good');
      return;
    }
    const slow = g.playerSpeed() < 2.5;
    if (close < (g.player.vehicle ? 5.5 : 2.3) && slow && !g.busy) this.arrest += dt;
    else this.arrest = Math.max(0, this.arrest - dt * 2);
    if (this.arrest > 1.4) g.busted();
  }
}

// Penjaga patroli dengan kerucut pandang (misi mengendap).
export class Sentry extends Ped {
  constructor(region, x, z, path, range = 11) {
    super(region, human({ shirt: '#23262e', pants: '#141519', head: 'peci' }), x, z);
    this.path = path;
    this.i = 1;
    this.walkSpeed = 1.6;
    this.range = range;
    this.fov = 0.62;
    const geo = new THREE.CircleGeometry(1, 20, Math.PI * 1.5 - this.fov, this.fov * 2);
    geo.rotateX(-Math.PI / 2);
    this.cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    this.cone.position.y = 0.2;
    this.mesh.add(this.cone);
    this.cone.scale.setScalar(range);
  }
  sees(x, z, noisy) {
    const d = dist(this.x, this.z, x, z);
    if (d < (noisy ? 5 : 1.4)) return !this.region.blocked(this.x, this.z, x, z);
    if (d > this.range) return false;
    if (Math.abs(wrapAngle(Math.atan2(x - this.x, z - this.z) - this.yaw)) > this.fov) return false;
    return !this.region.blocked(this.x, this.z, x, z);
  }
}
