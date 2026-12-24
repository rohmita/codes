// Officers on motorbikes chase reckless drivers. Getting caught costs a fine.
import { nodes, edges } from './mapdata.js';
import { OUTFITS } from './characters.js';
import { clamp, dist2d, wrapAngle } from './util.js';

export function nearestNode(x, z) {
  let best = null, bd = 1e9;
  for (const n of nodes) {
    if (!n.links.length) continue;
    const d = (n.x - x) ** 2 + (n.z - z) ** 2;
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  return best;
}

// Shortest route over the road graph, as a list of nodes.
export function route(a, b) {
  const dist = new Map([[a.id, 0]]), prev = new Map(), open = new Set([a.id]);
  while (open.size) {
    let cur = null, cd = 1e12;
    for (const id of open) if (dist.get(id) < cd) (cd = dist.get(id)), (cur = id);
    open.delete(cur);
    if (cur === b.id) break;
    for (const l of nodes[cur].links) {
      const d = cd + edges[l.edge].len;
      if (d < (dist.get(l.to) ?? 1e12)) {
        dist.set(l.to, d);
        prev.set(l.to, cur);
        open.add(l.to);
      }
    }
  }
  const out = [b];
  let c = b.id;
  while (prev.has(c)) out.unshift(nodes[(c = prev.get(c))]);
  return out;
}

export class Police {
  constructor(game) {
    this.game = game;
    this.heat = 0;
    this.units = [];
    this.caught = 0;
    this.lost = 0;
    this.age = 0;
    this.siren = 0;
  }

  add(amount) {
    const before = this.level;
    this.heat = clamp(this.heat + amount, 0, 3.4);
    this.lost = 0;
    if (this.level > before) this.game.ui.toast(before === 0 ? '🚨 Petugas melihatmu! Kabur atau menepi.' : 'Petugas tambahan datang!');
  }

  get level() {
    return Math.min(3, Math.floor(this.heat));
  }

  clear() {
    this.age = 0;
    this.lost = 0;
    this.heat = 0;
    this.caught = 0;
    for (const u of this.units) if (u.v !== this.game.player.vehicle) this.game.removeVehicle(u.v);
    this.units = [];
  }

  spawn() {
    const p = this.game.player.pos;
    const options = nodes.filter((n) => n.links.length && dist2d(n.x, n.z, p.x, p.z) > 70 && dist2d(n.x, n.z, p.x, p.z) < 150);
    const n = options[Math.floor(Math.random() * options.length)];
    if (!n) return;
    const v = this.game.spawnVehicle('motor', n.x, n.z, Math.atan2(p.x - n.x, p.z - n.z), { color: 0xf1f5f9, driver: OUTFITS.petugasMotor });
    v.locked = true;
    this.units.push({ v, path: [], repath: 0, stuck: 0, reverse: 0 });
  }

  clearLine(a, b) {
    const d = dist2d(a.x, a.z, b.x, b.z);
    for (let s = 2; s < d; s += 3) {
      if (this.game.colliders.solid(a.x + ((b.x - a.x) * s) / d, a.z + ((b.z - a.z) * s) / d, 0.6)) return false;
    }
    return true;
  }

  update(dt) {
    if (!this.level) {
      if (this.units.length) this.clear();
      this.heat = Math.max(0, this.heat - dt * 0.02);
      return;
    }
    const game = this.game, p = game.player;
    while (this.units.length < this.level) {
      const n = this.units.length;
      this.spawn();
      if (this.units.length === n) break;
    }
    let closest = 1e9;
    for (const u of this.units) {
      const v = u.v;
      const d = dist2d(v.pos.x, v.pos.z, p.pos.x, p.pos.z);
      closest = Math.min(closest, d);
      if ((u.repath -= dt) <= 0) {
        u.repath = 0.8;
        u.direct = d < 60 && this.clearLine(v.pos, p.pos);
        if (!u.direct) {
          u.path = route(nearestNode(v.pos.x, v.pos.z), nearestNode(p.pos.x, p.pos.z));
          // Already at the player's junction: leave the road graph and close in.
          if (u.path.length <= 1) u.direct = true;
          else {
            const [a, b] = u.path;
            // Skip the first node when we are already on the way to the second.
            if (dist2d(v.pos.x, v.pos.z, b.x, b.z) < dist2d(a.x, a.z, b.x, b.z)) u.path.shift();
          }
        }
      }
      let target = p.pos;
      if (!u.direct && u.path.length) {
        if (dist2d(v.pos.x, v.pos.z, u.path[0].x, u.path[0].z) < 9) u.path.shift();
        target = u.path[0] ?? p.pos;
      }
      const diff = wrapAngle(Math.atan2(target.x - v.pos.x, target.z - v.pos.z) - v.heading);
      if (v.speed < 1 && d > 7) u.stuck += dt;
      else u.stuck = 0;
      if (u.stuck > 1.3) {
        u.reverse = 0.9;
        u.stuck = 0;
      }
      u.reverse -= dt;
      // Brake before junctions so the turn can be made.
      const corner = !u.direct && u.path.length > 1 && dist2d(v.pos.x, v.pos.z, target.x, target.z) < 22 && v.speed > 11;
      let throttle = d < 5 ? 0 : (Math.abs(diff) > 0.7 && v.speed > 8) || corner ? -0.6 : d < 16 && v.speed > 9 ? -0.3 : 0.95;
      let steer = clamp(-diff * 2.2, -1, 1);
      if (u.reverse > 0) (throttle = -1), (steer = -steer);
      v.drive(dt, { throttle, steer, handbrake: d < 5, boost: 0.82 + this.level * 0.06 }, game.colliders);
      v.sync(dt);
    }
    if ((this.siren -= dt) <= 0 && closest < 90) {
      this.siren = 0.9;
      game.audio.siren();
    }
    const still = p.mode === 'vehicle' ? p.vehicle.speed < 2.5 : p.moveSpeed < 2;
    if (closest < 6 && still) this.caught += dt;
    else this.caught = Math.max(0, this.caught - dt);
    if (this.caught > 1.6) {
      const fine = Math.min(game.money, 50000);
      game.addMoney(-fine);
      this.clear();
      game.ui.big('DITILANG!');
      game.ui.toast('Denda Rp 50.000. Tertib berlalu lintas, ya.');
      return;
    }
    // Break line of sight (or get far enough) for a while and they give up.
    this.age += dt;
    const seen = this.units.some((u) => {
      const d = dist2d(u.v.pos.x, u.v.pos.z, p.pos.x, p.pos.z);
      return d < 12 || (d < 110 && this.clearLine(u.v.pos, p.pos));
    });
    if (this.age > 14 && !seen) this.lost += dt;
    else this.lost = Math.max(0, this.lost - dt * 2);
    if (this.lost > 9) {
      this.clear();
      game.ui.toast('Kamu berhasil lolos.');
    }
  }
}
