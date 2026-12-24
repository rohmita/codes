// Pemain, kendaraan, lalu lintas, pejalan kaki, polisi, lampu merah, dan kamera kecepatan.
import * as THREE from 'three';
import { makeCar, makePerson, walkAnim, box, cyl, lambert, glow, canvasTexture, textSprite } from '../world/models.js';
import { resolveCircle, groundHeight, adjacency, nodePos, nodeId, nearestNode, nodePath, roadAt, blockCenter, sightDistance, RIVER_ROW } from '../world/layout.js';

const fwd = (h) => ({ x: Math.sin(h), z: Math.cos(h) });
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const rnd = (a, b) => a + Math.random() * (b - a);

export const AVATARS = [
  { shirt: 0xffb547, pants: 0x27305c, hair: 0x1c1410, style: 'short' },
  { shirt: 0x35d0ba, pants: 0x3a2d55, hair: 0x241a14, style: 'long' },
  { shirt: 0xff5d73, pants: 0x27305c, hair: 0x4a3fa8, style: 'hijab' },
];

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.pos = new THREE.Vector3(-45, 0.3, -13);
    this.heading = 0; this.vy = 0; this.speed = 0; this.car = null;
    this.setAvatar(0);
  }
  setAvatar(i) {
    if (this.mesh) this.scene.remove(this.mesh);
    this.mesh = makePerson(AVATARS[i]);
    this.scene.add(this.mesh);
  }
  update(dt, input, camYaw) {
    const ix = input.axisX(), iy = input.axisY();
    const mag = Math.min(1, Math.hypot(ix, iy));
    const sprint = input.down('ShiftLeft', 'ShiftRight') || mag > 0.96;
    this.speed = mag > 0.1 ? mag * (sprint ? 11 : 6) : 0;
    if (this.speed) {
      const target = camYaw + Math.atan2(-ix, iy);
      this.heading += angleDiff(target, this.heading) * Math.min(1, dt * 14);
      const f = fwd(target);
      this.pos.x += f.x * this.speed * dt;
      this.pos.z += f.z * this.speed * dt;
    }
    resolveCircle(this.pos, 0.5);
    const floor = groundHeight(this.pos.x, this.pos.z);
    if (input.hit('Space') && this.pos.y <= floor + 0.01) this.vy = 6.5;
    this.vy -= 18 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y < floor) { this.pos.y = floor; this.vy = 0; }
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.heading;
    walkAnim(this.mesh, this.speed, dt);
  }
}

export class Vehicle {
  constructor(scene, color, kind = 'sport') {
    this.mesh = makeCar(color, kind);
    scene.add(this.mesh);
    this.pos = this.mesh.position;
    this.heading = 0; this.speed = 0; this.steer = 0; this.kind = kind;
    this.maxSpeed = 28; this.grip = 1;
  }
  place(x, z, heading) { this.pos.set(x, 0, z); this.heading = heading; this.speed = 0; this.sync(0); }
  drive(dt, throttle, steer, brake, others = []) {
    const max = this.maxSpeed;
    if (throttle > 0.05) this.speed += (this.speed < 0 ? 28 : 13 * (1 - Math.max(0, this.speed) / (max * 1.15))) * throttle * dt;
    else if (throttle < -0.05) this.speed += (this.speed > 0.5 ? 26 : 8) * throttle * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 3.5 * dt);
    if (brake) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 22 * dt);
    this.speed = Math.max(-9, Math.min(max, this.speed));
    this.steer += (steer - this.steer) * Math.min(1, dt * 9);
    const sp = Math.abs(this.speed);
    const rate = Math.min(1, sp / 7) * (2.3 - Math.min(1.15, sp / 30)) * this.grip * (brake && sp > 8 ? 1.5 : 1);
    this.heading -= this.steer * rate * Math.sign(this.speed) * dt;
    const f = fwd(this.heading);
    this.pos.x += f.x * this.speed * dt;
    this.pos.z += f.z * this.speed * dt;

    let impact = 0;
    const before = { x: this.pos.x, z: this.pos.z };
    for (const off of [1.25, -1.25]) {
      const c = { x: this.pos.x + f.x * off, z: this.pos.z + f.z * off };
      const ox = c.x, oz = c.z;
      let hit = resolveCircle(c, 1.2);
      for (const o of others) {
        const dx = c.x - o.pos.x, dz = c.z - o.pos.z, d = Math.hypot(dx, dz);
        if (d < 3 && d > 0.01) { c.x = o.pos.x + (dx / d) * 3; c.z = o.pos.z + (dz / d) * 3; hit = true; o.bumped = 1.5; }
      }
      if (hit) { this.pos.x += c.x - ox; this.pos.z += c.z - oz; }
    }
    const px = this.pos.x - before.x, pz = this.pos.z - before.z, pm = Math.hypot(px, pz);
    if (pm > 1e-3) {
      const head = -((px * f.x + pz * f.z) / pm) * Math.sign(this.speed);
      if (head > 0.55) { impact = Math.abs(this.speed); this.speed *= -0.22; }
      else this.speed *= 1 - Math.max(0, head) * 4 * dt;
    }
    this.sync(dt);
    return impact;
  }
  sync(dt) {
    this.mesh.rotation.y = this.heading;
    const u = this.mesh.userData;
    for (const w of u.wheels) {
      w.mesh.rotation.x += (this.speed / 0.46) * dt;
      if (w.front) w.pivot.rotation.y = -this.steer * 0.45;
    }
    u.body.rotation.z = this.steer * Math.min(1, Math.abs(this.speed) / 20) * 0.045;
  }
}

// ---------- lampu lalu lintas ----------
export class Lights {
  constructor(scene) {
    this.list = [[1, 1], [2, 2], [4, 1], [5, 2], [1, 4], [3, 5], [4, 4], [3, 2]].map(([i, j], k) => {
      const x = roadAt(i), z = roadAt(j);
      const mats = { x: glow(0x00ff66, 2.2), z: glow(0xff2233, 2.2) };
      for (const [sx, sz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) {
        const px = x + sx * 9.3, pz = z + sz * 9.3;
        cyl(0.14, 0.14, 4.6, 0x30364f, px, 2.6, pz, scene, 6);
        box(0.55, 0.55, 0.55, mats.x, px - sx * 0.45, 4.8, pz, scene);
        box(0.55, 0.55, 0.55, mats.z, px, 5.5, pz - sz * 0.45, scene);
      }
      return { x, z, mats, offset: k * 3.7, state: { x: 'green', z: 'red' } };
    });
    this.byNode = new Map(this.list.map((l) => [nodeId((l.x + 270) / 90, (l.z + 270) / 90), l]));
  }
  update(t) {
    const colors = { green: 0x00ff66, yellow: 0xffc400, red: 0xff2233 };
    for (const l of this.list) {
      const p = (t + l.offset) % 22;
      l.state.x = p < 9 ? 'green' : p < 11 ? 'yellow' : 'red';
      l.state.z = p < 11 ? 'red' : p < 20 ? 'green' : 'yellow';
      for (const a of ['x', 'z']) l.mats[a].emissive.setHex(colors[l.state[a]]);
    }
  }
}

// ---------- kamera kecepatan ----------
export function buildSpeedCameras(scene) {
  const cams = [
    { x: -135, z: 180, limit: 50, axis: 'x' },
    { x: 90, z: -135, limit: 50, axis: 'z' },
    { x: -45, z: 90, limit: 30, axis: 'x', school: true },
    { x: 180, z: -45, limit: 50, axis: 'z' },
    { x: -180, z: 135, limit: 50, axis: 'z' },
  ];
  for (const c of cams) {
    const tex = canvasTexture(128, 128, (g) => {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
      g.strokeStyle = '#e02433'; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke();
      g.fillStyle = '#111'; g.font = '700 58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.limit, 64, 68);
    });
    const px = c.axis === 'x' ? c.x : c.x + 9.2, pz = c.axis === 'x' ? c.z - 9.2 : c.z;
    cyl(0.14, 0.14, 5, 0x30364f, px, 2.8, pz, scene, 6);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
    s.position.set(px, 6, pz); s.scale.set(2.4, 2.4, 1); scene.add(s);
    if (c.school) { const t = textSprite('Zona Sekolah', { scale: 0.7 }); t.position.set(px, 7.9, pz); scene.add(t); }
    box(0.8, 0.5, 0.6, 0xf2f2f2, px, 4.4, pz, scene);
  }
  return cams;
}

// ---------- lalu lintas (lajur kiri seperti di Indonesia) ----------
export class Traffic {
  constructor(scene, lights, count) {
    this.lights = lights;
    const colors = [0x3d8bff, 0xf2f2f2, 0xffc400, 0x35d0ba, 0x8a5cf6, 0x2c2f3f, 0xe8603c];
    this.cars = [];
    for (let i = 0; i < count; i++) {
      const angkot = i % 4 === 0;
      const v = new Vehicle(scene, angkot ? [0x22a06b, 0x1f7ae0, 0xe23d4f][i % 3] : colors[i % colors.length], angkot ? 'angkot' : 'sedan');
      let a, b;
      do { a = Math.floor(Math.random() * 49); b = adjacency[a][Math.floor(Math.random() * adjacency[a].length)]; }
      while (Math.hypot(nodePos(a).x + 45, nodePos(a).z + 45) < 80);
      const car = { v, pos: v.pos, a, b, queue: [], cruise: rnd(7, 11), wait: 0, bumped: 0 };
      this.segment(car);
      const p = car.queue.shift(), q = car.queue[0];
      const t = Math.random() * 0.8;
      v.place(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Math.atan2(q.x - p.x, q.z - p.z));
      this.cars.push(car);
    }
  }
  lane(a, b) {
    const A = nodePos(a), B = nodePos(b), h = Math.atan2(B.x - A.x, B.z - A.z), f = fwd(h);
    const lx = f.z * 4, lz = -f.x * 4;
    return [{ x: A.x + f.x * 10 + lx, z: A.z + f.z * 10 + lz }, { x: B.x - f.x * 10 + lx, z: B.z - f.z * 10 + lz, stop: b, axis: Math.abs(f.x) > 0.5 ? 'x' : 'z' }];
  }
  segment(car) { car.queue.push(...this.lane(car.a, car.b)); }
  extend(car) {
    const opts = adjacency[car.b].filter((n) => n !== car.a);
    const next = opts.length ? opts[Math.floor(Math.random() * opts.length)] : car.a;
    const [, end] = this.lane(car.a, car.b), [start, stop] = this.lane(car.b, next);
    const h1 = Math.abs(nodePos(car.a).z - nodePos(car.b).z) < 1;
    const h2 = Math.abs(nodePos(car.b).z - nodePos(next).z) < 1;
    const corner = h1 === h2 ? { x: (end.x + start.x) / 2, z: (end.z + start.z) / 2 } : h1 ? { x: start.x, z: end.z } : { x: end.x, z: start.z };
    for (let k = 1; k < 5; k++) {
      const t = k / 5, u = 1 - t;
      car.queue.push({ x: u * u * end.x + 2 * u * t * corner.x + t * t * start.x, z: u * u * end.z + 2 * u * t * corner.z + t * t * start.z });
    }
    car.queue.push(start, stop);
    car.a = car.b; car.b = next;
  }
  update(dt, player) {
    for (const car of this.cars) {
      while (car.queue.length < 8) this.extend(car);
      const v = car.v, target = car.queue[0];
      const dx = target.x - v.pos.x, dz = target.z - v.pos.z, dist = Math.hypot(dx, dz);
      let want = car.cruise;
      if (target.stop !== undefined) {
        const l = this.lights.byNode.get(target.stop);
        if (l && l.state[target.axis] !== 'green' && dist < 9 && dist > 1) want = 0;
      }
      const f = fwd(v.heading);
      const ahead = (p, reach) => {
        const rx = p.x - v.pos.x, rz = p.z - v.pos.z, along = rx * f.x + rz * f.z;
        return along > 0 && along < reach && Math.abs(rx * f.z - rz * f.x) < 2.4;
      };
      const blockedByCar = this.cars.some((o) => o !== car && ahead(o.pos, 8));
      if (ahead(player.car ? player.car.pos : player.pos, 9)) want = 0;
      else if (blockedByCar) { car.wait += dt; if (car.wait < 5) want = 0; }
      else car.wait = 0;
      if (car.bumped > 0) { car.bumped -= dt; want = 0; }
      v.speed += Math.max(-22 * dt, Math.min(6 * dt, want - v.speed));
      v.speed = Math.max(0, v.speed);
      if (dist > 0.01) v.heading += angleDiff(Math.atan2(dx, dz), v.heading) * Math.min(1, dt * 7);
      const move = Math.min(dist, v.speed * dt);
      if (dist > 0.01) { v.pos.x += (dx / dist) * move; v.pos.z += (dz / dist) * move; }
      if (dist < 1.2) car.queue.shift();
      v.sync(dt);
    }
  }
}

// ---------- pejalan kaki ----------
export class Pedestrians {
  constructor(scene, count) {
    const shirts = [0xff5d73, 0x3d8bff, 0x58b368, 0xffffff, 0x8a5cf6, 0xffc400];
    this.list = Array.from({ length: count }, (_, k) => {
      let i, j;
      do { i = Math.floor(Math.random() * 6); j = Math.floor(Math.random() * 6); } while (j === RIVER_ROW);
      const mesh = makePerson({ shirt: shirts[k % 6], hair: [0x1c1410, 0x3b2a20, 0x2b3a67][k % 3], style: ['short', 'long', 'hijab'][k % 3] });
      mesh.traverse((o) => (o.castShadow = false));
      scene.add(mesh);
      return { mesh, c: blockCenter(i, j), t: Math.random() * 4, dir: k % 2 ? 1 : -1, speed: rnd(1.2, 2.2), dodge: 0, ox: 0, oz: 0 };
    });
  }
  update(dt, car, onScare) {
    const R = 35.3;
    const corners = [[-R, -R], [R, -R], [R, R], [-R, R]];
    for (const p of this.list) {
      if (p.dodge > 0) p.dodge -= dt;
      else p.t = (p.t + (p.dir * p.speed * dt) / (2 * R) + 4) % 4;
      const k = Math.floor(p.t), u = p.t - k, a = corners[k], b = corners[(k + 1) % 4];
      let x = p.c.x + a[0] + (b[0] - a[0]) * u, z = p.c.z + a[1] + (b[1] - a[1]) * u;
      if (car && Math.hypot(car.pos.x - x - p.ox, car.pos.z - z - p.oz) < 3.6 && Math.abs(car.speed) > 4) {
        const dx = x + p.ox - car.pos.x, dz = z + p.oz - car.pos.z, d = Math.hypot(dx, dz) || 1;
        p.ox += (dx / d) * 3.5; p.oz += (dz / d) * 3.5;
        if (p.dodge <= 0) onScare();
        p.dodge = 1.6;
      }
      p.ox *= 1 - dt * 0.6; p.oz *= 1 - dt * 0.6;
      x += p.ox; z += p.oz;
      p.mesh.position.set(x, 0.3 + (p.dodge > 1.2 ? (p.dodge - 1.2) * 2 : 0), z);
      p.mesh.rotation.y = Math.atan2((b[0] - a[0]) * p.dir, (b[1] - a[1]) * p.dir);
      walkAnim(p.mesh, p.dodge > 0 ? 0 : p.speed, dt);
    }
  }
}

// ---------- polisi & wanted level ----------
export class Wanted {
  constructor(scene) {
    this.scene = scene; this.units = []; this.stars = 0;
    this.cool = 0; this.escape = 0; this.caught = 0; this.clock = 0;
  }
  add() {
    if (this.cool > 0) return false;
    this.cool = 4; this.escape = 0;
    this.stars = Math.min(5, this.stars + 1);
    return true;
  }
  clear() {
    this.stars = 0; this.escape = 0; this.caught = 0;
    for (const u of this.units) this.scene.remove(u.v.mesh);
    this.units = [];
  }
  spawn(target) {
    let best = null;
    for (let tries = 0; tries < 60 && !best; tries++) {
      const id = Math.floor(Math.random() * 49), p = nodePos(id);
      const d = Math.hypot(p.x - target.x, p.z - target.z);
      const sameBank = (p.z > 45) === (target.z > 45);
      if (d > 80 && d < 160 && sameBank) best = p;
    }
    if (!best) return;
    const v = new Vehicle(this.scene, 0xf4f6ff, 'police');
    const first = nodePos(nodePath(nearestNode(best.x, best.z), nearestNode(target.x, target.z))[1] ?? nearestNode(target.x, target.z));
    v.place(best.x, best.z, Math.atan2(first.x - best.x, first.z - best.z));
    this.units.push({ v, pos: v.pos, path: [], think: 0, stuck: 0 });
  }
  update(dt, player) {
    this.cool -= dt; this.clock += dt;
    if (!this.stars) return { busted: false, escaped: false, dist: Infinity };
    const target = player.car ? player.car.pos : player.pos;
    while (this.units.length < Math.min(3, this.stars)) {
      const n = this.units.length;
      this.spawn(target);
      if (this.units.length === n) break;
    }
    let nearest = Infinity;
    for (const u of this.units) {
      const v = u.v, d = Math.hypot(target.x - v.pos.x, target.z - v.pos.z);
      nearest = Math.min(nearest, d);
      u.think -= dt;
      if (u.think <= 0) {
        u.think = 0.6;
        const ids = nodePath(nearestNode(v.pos.x, v.pos.z), nearestNode(target.x, target.z));
        u.path = ids.map(nodePos);
        // Lewati simpang pertama bila sudah dekat, atau bila mobil sudah berada di ruas menuju simpang berikutnya.
        if (u.path.length > 1) {
          const [a, b] = u.path;
          const past = (a.x - v.pos.x) * (b.x - a.x) + (a.z - v.pos.z) * (b.z - a.z) < 0 && Math.min(Math.abs(v.pos.x - a.x), Math.abs(v.pos.z - a.z)) < 10;
          if (past || Math.hypot(a.x - v.pos.x, a.z - v.pos.z) < 14) u.path.shift();
        }
      }
      const direct = d < 55 && sightDistance(v.pos.x, v.pos.z, target.x, target.z, 1) === 1;
      const goal = direct || !u.path.length ? target : u.path[0];
      if (!direct && u.path.length && Math.hypot(goal.x - v.pos.x, goal.z - v.pos.z) < 11) u.path.shift();
      const diff = angleDiff(Math.atan2(goal.x - v.pos.x, goal.z - v.pos.z), v.heading);
      v.maxSpeed = 16 + this.stars * 2.2;
      let throttle = Math.abs(diff) > 1 && Math.abs(v.speed) > 9 ? -0.5 : 1;
      if (d < 5) throttle = v.speed > 1 ? -1 : 0;
      if (u.stuck > 1) { throttle = -1; if (u.stuck > 2.2) u.stuck = 0; }
      v.drive(dt, throttle, Math.max(-1, Math.min(1, -diff * 2.2)) * (v.speed < 0 ? -1 : 1), false);
      u.stuck = (Math.abs(v.speed) < 1.5 && d > 7) || u.stuck > 1 ? u.stuck + dt : 0;
      const flash = Math.floor(this.clock * 6) % 2;
      v.mesh.userData.lights[0].emissiveIntensity = flash ? 4 : 0.2;
      v.mesh.userData.lights[1].emissiveIntensity = flash ? 0.2 : 4;
    }
    const speed = player.car ? Math.abs(player.car.speed) : player.speed;
    this.caught = nearest < (player.car ? 5.6 : 3.6) && speed < 3.5 ? this.caught + dt : 0;
    this.escape = nearest > 100 ? this.escape + dt : 0;
    if (this.escape > 10) { this.clear(); return { busted: false, escaped: true, dist: nearest }; }
    if (this.caught > 1.2) return { busted: true, escaped: false, dist: nearest };
    return { busted: false, escaped: false, dist: nearest };
  }
}
