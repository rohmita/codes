// AI traffic (keeps left, obeys signals) and pedestrians.
import * as THREE from 'three';
import { nodes, edges, hasLight, isRoundabout, ROUNDABOUT, roadWidthX, roadWidthZ, BOUNDS } from './mapdata.js';
import { Vehicle, collideVehicles } from './vehicles.js';
import { createCharacter, animate, randomOutfit } from './characters.js';
import { clamp, damp, dampAngle, dist2d, rng, wrapAngle } from './util.js';
import { G, matrix } from './geo.js';

const R = rng(1234);

const CYCLE = 24;
// Returns 'green' | 'yellow' | 'red' for the given travel axis.
export function lightState(time, node, horizontal) {
  let t = (time + (node.id % 3) * 4) % CYCLE;
  if (horizontal) t = (t + CYCLE / 2) % CYCLE;
  return t < 9.5 ? 'green' : t < 11.5 ? 'yellow' : 'red';
}

export function createSignals(ctx) {
  const { B, M, col, scene } = ctx;
  const lamps = [];
  for (const n of nodes) {
    if (!hasLight(n)) continue;
    const hx = roadWidthX(n.x) / 2 + 0.9, hz = roadWidthZ(n.z) / 2 + 0.9;
    // One pole on the left-hand corner of every approach.
    const approaches = [
      { x: n.x + hx, z: n.z - hz, face: Math.PI, horizontal: false }, // southbound
      { x: n.x - hx, z: n.z + hz, face: 0, horizontal: false }, // northbound
      { x: n.x - hx, z: n.z - hz, face: -Math.PI / 2, horizontal: true }, // eastbound
      { x: n.x + hx, z: n.z + hz, face: Math.PI / 2, horizontal: true }, // westbound
    ];
    for (const a of approaches) {
      B.add(G.cyl(0.09, 0.12, 4.6, 8), M.metal, matrix(a.x, 2.3, a.z), { color: 0x2f3437 });
      B.add(G.box(), M.plain, matrix(a.x, 4.5, a.z, a.face, 0.36, 1.05, 0.3), { color: 0x151719 });
      col.rect(a.x, a.z, 0.3, 0.3, 4);
      for (let k = 0; k < 3; k++) {
        lamps.push({ node: n, horizontal: a.horizontal, k, x: a.x + Math.sin(a.face) * 0.17, y: 4.82 - k * 0.32, z: a.z + Math.cos(a.face) * 0.17 });
      }
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial(), lamps.length);
  lamps.forEach((l, i) => mesh.setMatrixAt(i, matrix(l.x, l.y, l.z)));
  scene.add(mesh);
  const on = [new THREE.Color(4, 0.15, 0.1), new THREE.Color(3.2, 2, 0.1), new THREE.Color(0.1, 3.4, 0.9)];
  const off = [new THREE.Color(0x3a0d0b), new THREE.Color(0x3a2c08), new THREE.Color(0x083018)];
  let acc = 1;
  return (time, dt) => {
    if ((acc += dt) < 0.25) return;
    acc = 0;
    lamps.forEach((l, i) => {
      const s = lightState(time, l.node, l.horizontal);
      const lit = s === 'red' ? 0 : s === 'yellow' ? 1 : 2;
      mesh.setColorAt(i, l.k === lit ? on[l.k] : off[l.k]);
    });
    mesh.instanceColor.needsUpdate = true;
  };
}

const boulevard = (e) => !e.horizontal && nodes[e.a].x === 0;

function laneOffset(edge, type) {
  if (boulevard(edge)) {
    if (type === 'bus') return 4.6;
    if (type === 'motor') return R.pick([11.7, 15.6, 15.8]);
    return R.pick([9.3, 14]);
  }
  if (type === 'motor') return R.pick([5.3, 5.6, 1.4]);
  return 3.2;
}

const trim = (n, horizontal) => (isRoundabout(n) ? 40 : (horizontal ? roadWidthX(n.x) : roadWidthZ(n.z)) / 2 + 4.5);

// Points of the straight lane from node a to node b.
function segment(a, b, edge, off) {
  const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z);
  const lx = dz * off, lz = -dx * off; // left of travel
  const ta = trim(a, edge.horizontal), tb = trim(b, edge.horizontal);
  return {
    start: { x: a.x + dx * ta + lx, z: a.z + dz * ta + lz },
    end: { x: b.x - dx * tb + lx, z: b.z - dz * tb + lz },
    dx, dz,
  };
}

function turnPoints(node, from, to) {
  const out = [];
  if (isRoundabout(node)) {
    const r = ROUNDABOUT.r + 1 + R.range(-3, 5);
    let a0 = Math.atan2(from.end.z - node.z, from.end.x - node.x);
    let a1 = Math.atan2(to.start.z - node.z, to.start.x - node.x);
    a0 += 0.25;
    a1 -= 0.25;
    while (a1 < a0) a1 += Math.PI * 2;
    for (let a = a0; a <= a1; a += 0.22) out.push({ x: node.x + Math.cos(a) * r, z: node.z + Math.sin(a) * r });
    out.push(to.start);
    return out;
  }
  const p0 = from.end, p2 = to.start;
  const straight = from.dx === to.dx && from.dz === to.dz;
  const c = straight ? { x: (p0.x + p2.x) / 2, z: (p0.z + p2.z) / 2 } : from.dx !== 0 ? { x: p2.x, z: p0.z } : { x: p0.x, z: p2.z };
  for (let i = 1; i <= 8; i++) {
    const t = i / 8, u = 1 - t;
    out.push({ x: u * u * p0.x + 2 * u * t * c.x + t * t * p2.x, z: u * u * p0.z + 2 * u * t * c.z + t * t * p2.z });
  }
  return out;
}

const edgeBetween = (a, link) => ({ a, b: nodes[link.to], edge: edges[link.edge] });

function pickNext(prev, node, type) {
  let options = node.links.filter((l) => l.to !== prev.id);
  if (type === 'angkot' || type === 'bajaj') {
    const side = options.filter((l) => !boulevard(edges[l.edge]));
    if (side.length) options = side;
  }
  if (type === 'bus') {
    const wide = options.filter((l) => boulevard(edges[l.edge]) || edges[l.edge].width >= 18);
    if (wide.length) options = wide;
  }
  if (!options.length) options = node.links;
  return R.pick(options);
}

export class Traffic {
  constructor(game) {
    this.game = game;
    this.cars = [];
    this.peds = [];
    this.target = game.quality.traffic;
    this.pedTarget = game.quality.peds;
  }

  randomType(edge) {
    const roll = R();
    if (boulevard(edge)) return roll < 0.44 ? 'motor' : roll < 0.58 ? 'mpv' : roll < 0.68 ? 'sedan' : roll < 0.76 ? 'suv' : roll < 0.84 ? 'taxi' : roll < 0.96 ? 'bus' : 'mpv';
    return roll < 0.5 ? 'motor' : roll < 0.62 ? 'mpv' : roll < 0.68 ? 'sedan' : roll < 0.73 ? 'suv' : roll < 0.85 ? 'angkot' : roll < 0.95 ? 'bajaj' : 'taxi';
  }

  spawnCar(focus, minDist) {
    for (let tries = 0; tries < 12; tries++) {
      const e = R.pick(edges);
      const flip = R() < 0.5;
      const a = nodes[flip ? e.b : e.a], b = nodes[flip ? e.a : e.b];
      const type = this.randomType(e);
      if (type === 'bus' && this.cars.filter((c) => c.v.type === 'bus').length >= 4) continue;
      const off = laneOffset(e, type);
      const seg = segment(a, b, e, off);
      const t = R.range(0.05, 0.85);
      const x = seg.start.x + (seg.end.x - seg.start.x) * t, z = seg.start.z + (seg.end.z - seg.start.z) * t;
      const d = dist2d(x, z, focus.x, focus.z);
      if (d < minDist || d > 210) continue;
      if (this.game.allVehicles().some((v) => dist2d(x, z, v.pos.x, v.pos.z) < 13)) continue;
      let driver = randomOutfit(R);
      if (driver.scale) driver = { ...driver, scale: undefined };
      if (type === 'motor') driver = { ...driver, hat: 'helmet', skirt: undefined, hatColor: driver.shirt[1] === 'ojek' ? 0x12a150 : R.pick([0x111111, 0xdc2626, 0x1d4ed8, 0xf1f5f9]) };
      else if (driver.hat === 'caping') driver = { ...driver, hat: undefined };
      const v = new Vehicle(this.game, type, x, z, Math.atan2(seg.dx, seg.dz), { driver });
      const car = {
        v, a, b, edge: e, off, seg, path: [seg.end], speed: 4, stuck: 0, ignore: 0, honked: 0, knocked: 0,
        cruise: (type === 'motor' ? R.range(8, 12.5) : type === 'bus' || type === 'bajaj' ? R.range(6, 8) : R.range(7, 10.5)),
      };
      this.cars.push(car);
      return car;
    }
    return null;
  }

  clear() {
    for (let i = this.cars.length - 1; i >= 0; i--) if (!this.cars[i].keep) this.removeCar(this.cars[i]);
  }

  // A scripted runaway: never despawns, ignores signals and other traffic.
  spawnMission(type, a, b, color) {
    const edge = edges[a.links.find((l) => l.to === b.id).edge];
    const off = boulevard(edge) ? 9.3 : 3.2;
    const seg = segment(a, b, edge, off);
    const x = (seg.start.x + seg.end.x) / 2, z = (seg.start.z + seg.end.z) / 2;
    for (let i = this.cars.length - 1; i >= 0; i--) {
      if (dist2d(x, z, this.cars[i].v.pos.x, this.cars[i].v.pos.z) < 20) this.removeCar(this.cars[i]);
    }
    const v = new Vehicle(this.game, type, x, z, Math.atan2(seg.dx, seg.dz), { color, driver: randomOutfit(R) });
    const car = { v, a, b, edge, off, seg, path: [seg.end], speed: 0, stuck: 0, ignore: 0, honked: 0, knocked: 0, cruise: 10, keep: true, reckless: true };
    this.cars.push(car);
    return car;
  }

  removeCar(car, keepVehicle = false) {
    const i = this.cars.indexOf(car);
    if (i >= 0) this.cars.splice(i, 1);
    if (!keepVehicle) car.v.dispose();
  }

  updateCar(car, dt, time, obstacles) {
    const { v } = car;
    if (car.knocked > 0) {
      car.knocked -= dt;
      v.drive(dt, { handbrake: true }, this.game.colliders);
      v.sync(dt);
      if (car.knocked <= 0) car.speed = 0;
      return;
    }
    // Refill the path when the current leg is nearly done.
    if (car.path.length === 0) {
      const link = pickNext(car.a, car.b, v.type);
      const next = edgeBetween(car.b, link);
      const off = laneOffset(next.edge, v.type);
      const seg = segment(next.a, next.b, next.edge, off);
      car.path.push(...turnPoints(car.b, car.seg, seg), seg.end);
      Object.assign(car, { a: next.a, b: next.b, edge: next.edge, off, seg });
    }
    const p = car.path[0];
    const dx = p.x - v.pos.x, dz = p.z - v.pos.z;
    const d = Math.hypot(dx, dz);
    let target = car.cruise;
    // Red light at the end of the straight leg.
    if (!car.reckless && car.path.length === 1 && hasLight(car.b) && d < 26) {
      const s = lightState(time, car.b, car.edge.horizontal);
      if (s === 'red' || (s === 'yellow' && d > 6)) target = Math.min(target, Math.max(0, (d - 1) * 0.8));
    }
    if (car.path.length > 1) target = Math.min(target, car.cruise * 0.7);
    const h = v.heading;
    const fx = Math.sin(h), fz = Math.cos(h);
    if (car.ignore > 0) car.ignore -= dt;
    else if (!car.reckless) {
      const look = 5 + car.speed * 1.2 + v.spec.len / 2;
      for (const o of obstacles) {
        if (o.ref === v) continue;
        const ox = o.x - v.pos.x, oz = o.z - v.pos.z;
        const ahead = ox * fx + oz * fz;
        if (ahead <= 0 || ahead > look + o.len / 2) continue;
        const side = Math.abs(ox * fz - oz * fx);
        if (side > (v.spec.wid + o.wid) / 2 + 0.15) continue;
        const gap = ahead - v.spec.len / 2 - o.len / 2 - 1.4;
        target = Math.min(target, Math.max(0, gap * 1.1));
        if (o.player && target < 1 && car.honked <= 0) {
          car.honked = R.range(3, 7);
          this.game.audio.horn(v.type, dist2d(v.pos.x, v.pos.z, this.game.focus.x, this.game.focus.z));
        }
      }
    }
    car.honked -= dt;
    if (target < 0.6 && car.speed < 0.8) {
      car.stuck += dt;
      if (car.stuck > 13) {
        car.ignore = 2.5;
        car.stuck = 0;
      }
    } else car.stuck = 0;
    car.speed = car.speed < target ? Math.min(target, car.speed + 4 * dt) : Math.max(target, car.speed - 12 * dt);
    let move = car.speed * dt;
    while (car.path.length && move > 0) {
      const q = car.path[0];
      const qx = q.x - v.pos.x, qz = q.z - v.pos.z;
      const qd = Math.hypot(qx, qz);
      if (qd <= move + 0.05) {
        v.pos.x = q.x;
        v.pos.z = q.z;
        move -= qd;
        car.path.shift();
      } else {
        v.pos.x += (qx / qd) * move;
        v.pos.z += (qz / qd) * move;
        move = 0;
      }
    }
    if (d > 0.4) {
      const want = Math.atan2(dx, dz);
      const before = v.heading;
      v.heading = dampAngle(v.heading, want, 7, dt);
      v.steer = damp(v.steer, clamp(-wrapAngle(v.heading - before) / Math.max(dt, 0.001), -1, 1), 6, dt);
    }
    v.braking = target < car.speed - 0.3 || car.speed < 0.3;
    v.vx = Math.sin(v.heading) * car.speed;
    v.vz = Math.cos(v.heading) * car.speed;
    v.sync(dt);
  }

  // --- pedestrians ---
  sidewalkPoint(e, side, t) {
    const a = nodes[e.a], b = nodes[e.b];
    const off = e.width / 2 + 2.5;
    const inset = isRoundabout(a) ? 40 / e.len : 0, inset2 = isRoundabout(b) ? 40 / e.len : 0;
    const u = clamp(t, inset, 1 - inset2);
    return {
      x: a.x + (b.x - a.x) * u + (e.horizontal ? 0 : off * side),
      z: a.z + (b.z - a.z) * u + (e.horizontal ? off * side : 0),
    };
  }

  spawnPed(focus, minDist) {
    for (let tries = 0; tries < 10; tries++) {
      const e = R.pick(edges);
      const side = R() < 0.5 ? -1 : 1, t = R.range(0.08, 0.92);
      const p = this.sidewalkPoint(e, side, t);
      const d = dist2d(p.x, p.z, focus.x, focus.z);
      if (d < minDist || d > 120 || this.game.colliders.solid(p.x, p.z, 0.5)) continue;
      const outfit = randomOutfit(R);
      const ch = createCharacter(outfit);
      ch.root.position.set(p.x, 0.14, p.z);
      this.game.scene.add(ch.root);
      const ped = { ch, e, side, t, dir: R() < 0.5 ? -1 : 1, speed: R.range(1.1, 1.8), x: p.x, z: p.z, heading: 0, down: 0, scared: 0 };
      this.peds.push(ped);
      return ped;
    }
    return null;
  }

  addFleeing(outfit, x, z, heading) {
    const ch = createCharacter(outfit);
    ch.root.position.set(x, 0.14, z);
    this.game.scene.add(ch.root);
    const e = R.pick(edges);
    this.peds.push({ ch, e, side: 1, t: 0.5, dir: 1, speed: 1.5, x, z, heading, down: 0, scared: 6, fleeDir: heading });
  }

  removePed(ped) {
    const i = this.peds.indexOf(ped);
    if (i >= 0) this.peds.splice(i, 1);
    this.game.scene.remove(ped.ch.root);
    ped.ch.mesh.skeleton.dispose();
  }

  updatePed(ped, dt, time, vehicles, camDist) {
    const root = ped.ch.root;
    root.visible = camDist < 150;
    if (ped.down > 0) {
      ped.down -= dt;
      root.rotation.x = damp(root.rotation.x, ped.down > 0.8 ? -Math.PI / 2 : 0, 9, dt);
      root.position.y = this.game.groundY(ped.x, ped.z) + 0.1;
      if (ped.down <= 0) {
        root.rotation.x = 0;
        ped.scared = 4;
        ped.fleeDir = ped.heading + Math.PI;
      }
      return;
    }
    // Get out of the way of fast vehicles, or be knocked over.
    for (const v of vehicles) {
      const speed = v.speed;
      if (speed < 2) continue;
      const dx = ped.x - v.pos.x, dz = ped.z - v.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 9) continue;
      const hit = v.circles().some((c) => Math.hypot(ped.x - c.x, ped.z - c.z) < c.r + 0.25);
      if (hit) {
        ped.down = 3;
        ped.heading = Math.atan2(-v.vx, -v.vz);
        root.rotation.y = ped.heading;
        ped.x += (v.vx / speed) * 1.2;
        ped.z += (v.vz / speed) * 1.2;
        root.position.x = ped.x;
        root.position.z = ped.z;
        this.game.onPedHit(v, ped);
        return;
      }
      if (speed > 6 && d < 6 && (dx * v.vx + dz * v.vz) / (d * speed) > 0.75) {
        const side = dx * v.vz - dz * v.vx > 0 ? 1 : -1;
        ped.scared = 1.6;
        ped.fleeDir = Math.atan2((v.vz / speed) * side, (-v.vx / speed) * side);
      }
    }
    let speed = ped.speed, want;
    if (ped.scared > 0) {
      ped.scared -= dt;
      want = ped.fleeDir;
      speed = 4.2;
    } else {
      const goalT = ped.dir > 0 ? 0.985 : 0.015;
      const goal = this.sidewalkPoint(ped.e, ped.side, goalT);
      if (Math.hypot(goal.x - ped.x, goal.z - ped.z) < 1.6) {
        const node = nodes[ped.dir > 0 ? ped.e.b : ped.e.a];
        const link = R.pick(node.links);
        ped.e = edges[link.edge];
        ped.dir = ped.e.a === node.id ? 1 : -1;
        ped.side = R() < 0.5 ? -1 : 1;
      }
      want = Math.atan2(goal.x - ped.x, goal.z - ped.z);
    }
    ped.heading = dampAngle(ped.heading, want, 6, dt);
    ped.x += Math.sin(ped.heading) * speed * dt;
    ped.z += Math.cos(ped.heading) * speed * dt;
    const pos = { x: ped.x, y: 0, z: ped.z };
    if (this.game.colliders.resolve(pos, 0.3)) {
      ped.x = pos.x;
      ped.z = pos.z;
      ped.heading += dt * 2.5;
    }
    ped.x = clamp(ped.x, BOUNDS.x0, BOUNDS.x1);
    ped.z = clamp(ped.z, BOUNDS.z0, BOUNDS.z1);
    root.position.set(ped.x, this.game.groundY(ped.x, ped.z), ped.z);
    root.rotation.y = ped.heading;
    if (camDist < 75) animate(ped.ch, speed > 3 ? 'run' : 'walk', dt, speed, time);
  }

  update(dt, time) {
    const game = this.game;
    const focus = game.focus;
    while (this.cars.length < this.target) if (!this.spawnCar(focus, this.filled ? 75 : 16)) break;
    while (this.peds.length < this.pedTarget) if (!this.spawnPed(focus, this.filled ? 55 : 5)) break;
    this.filled = true;

    const obstacles = [];
    for (const v of game.allVehicles()) obstacles.push({ x: v.pos.x, z: v.pos.z, len: v.spec.len, wid: v.spec.wid, ref: v, player: v === game.player.vehicle });
    if (game.player.mode === 'foot') obstacles.push({ x: game.player.pos.x, z: game.player.pos.z, len: 0.6, wid: 0.8, player: true });
    for (const p of this.peds) obstacles.push({ x: p.x, z: p.z, len: 0.5, wid: 0.5 });

    for (let i = this.cars.length - 1; i >= 0; i--) {
      const car = this.cars[i];
      const d = dist2d(car.v.pos.x, car.v.pos.z, focus.x, focus.z);
      if (d > 250 && !car.keep) {
        this.removeCar(car);
        continue;
      }
      this.updateCar(car, dt, time, obstacles);
      car.v.mesh.visible = d < 200 || car.keep;
    }

    const moving = game.allVehicles();
    for (let i = this.peds.length - 1; i >= 0; i--) {
      const ped = this.peds[i];
      const d = dist2d(ped.x, ped.z, focus.x, focus.z);
      if (d > 170) {
        this.removePed(ped);
        continue;
      }
      this.updatePed(ped, dt, time, moving, d);
    }

    // Player and mission vehicles shove traffic around.
    for (const v of game.vehicles) {
      for (const car of this.cars) {
        const impact = collideVehicles(v, car.v);
        if (impact > 2.5) {
          if (!car.reckless) car.knocked = 1.6;
          game.onVehicleHit(v, car.v, impact);
        }
      }
    }
  }
}
