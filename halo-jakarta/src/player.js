// The controllable character (two protagonists) and the third-person camera.
import * as THREE from 'three';
import { createCharacter, animate, OUTFITS } from './characters.js';
import { BOUNDS } from './mapdata.js';
import { clamp, damp, dampAngle, dist2d, wrapAngle } from './util.js';

export const HEROES = {
  raka: { name: 'Raka', title: 'Pengemudi ojek, baru pulang kampung' },
  sari: { name: 'Sari', title: 'Penerus warung kerak telor' },
};

export class Player {
  constructor(game) {
    this.game = game;
    this.hero = 'raka';
    this.mode = 'foot';
    this.vehicle = null;
    this.pos = new THREE.Vector3(-240, 0.14, 552);
    this.heading = 0;
    this.vy = 0;
    this.air = 0;
    this.stamina = 1;
    this.health = 1;
    this.moveSpeed = 0;
    this.chars = {};
    for (const id of Object.keys(HEROES)) {
      const c = createCharacter(OUTFITS[id]);
      c.root.visible = false;
      game.scene.add(c.root);
      this.chars[id] = c;
    }
    this.other = { sari: { x: -232, z: 550, heading: 0 } };
    this.chars.raka.root.visible = true;
    const s = this.chars.sari.root;
    s.visible = true;
    s.position.set(-232, 0.14, 550);
  }

  get char() {
    return this.chars[this.hero];
  }

  switchHero() {
    if (this.mode !== 'foot' || this.air > 0) return false;
    const next = this.hero === 'raka' ? 'sari' : 'raka';
    this.other[this.hero] = { x: this.pos.x, z: this.pos.z, heading: this.heading };
    const o = this.other[next] ?? { x: -232, z: 550, heading: 0 };
    delete this.other[next];
    this.hero = next;
    this.pos.set(o.x, this.game.groundY(o.x, o.z), o.z);
    this.heading = o.heading;
    this.sync();
    this.char.root.visible = true;
    return true;
  }

  // Missions belong to one protagonist: take over on the spot.
  setHero(id) {
    if (id === this.hero) return;
    const old = this.hero;
    this.char.root.visible = false;
    this.other[old] = this.other[id] ?? { x: -232, z: 550, heading: 0 };
    delete this.other[id];
    this.hero = id;
    this.char.root.visible = this.mode === 'foot';
    if (this.vehicle) {
      const v = this.vehicle;
      v.seat({ ...OUTFITS[id], ...(v.type === 'motor' ? { hat: 'helmet', hatColor: id === 'raka' ? 0x12a150 : 0xf2c14e } : {}) });
    } else this.sync();
  }

  teleport(x, z, heading = this.heading) {
    if (this.mode === 'vehicle') this.exit(true);
    this.pos.set(x, this.game.groundY(x, z), z);
    this.heading = heading;
    this.sync();
  }

  sync() {
    const r = this.char.root;
    r.position.copy(this.pos);
    r.rotation.y = this.heading;
  }

  nearestVehicle() {
    let best = null, bd = 1.7;
    for (const v of this.game.allVehicles()) {
      if (v.locked) continue;
      for (const c of v.circles()) {
        const d = Math.hypot(this.pos.x - c.x, this.pos.z - c.z) - c.r;
        if (d < bd) {
          bd = d;
          best = v;
        }
      }
    }
    return best;
  }

  enter(v) {
    const game = this.game;
    const car = game.traffic.cars.find((c) => c.v === v);
    if (car) {
      // Borrowing a moving vehicle: the driver hops out and complains.
      const side = v.heading + Math.PI / 2;
      const driver = v.riderOutfit;
      game.traffic.removeCar(car, true);
      if (driver) {
        game.traffic.addFleeing({ ...driver, hat: driver.hat === 'helmet' ? undefined : driver.hat }, v.pos.x + Math.sin(side) * (v.spec.wid / 2 + 0.8), v.pos.z + Math.cos(side) * (v.spec.wid / 2 + 0.8), side);
        game.ui.toast(v.type === 'motor' ? '“Woi! Motor gue, Bang!”' : '“Eh, eh! Mau dibawa ke mana?!”');
        game.addHeat(0.55);
      }
      game.vehicles.push(v);
    }
    v.unseat();
    v.seat({ ...OUTFITS[this.hero], ...(v.type === 'motor' ? { hat: 'helmet', hatColor: this.hero === 'raka' ? 0x12a150 : 0xf2c14e } : {}) });
    v.vx *= 0.3;
    v.vz *= 0.3;
    v.speedLimit = 0;
    this.vehicle = v;
    this.mode = 'vehicle';
    this.char.root.visible = false;
    game.audio.door();
    game.events.push({ type: 'enter', vehicle: v });
  }

  exit(force = false) {
    const v = this.vehicle;
    if (!v) return;
    if (!force && v.speed > 9) {
      this.game.ui.toast('Pelankan dulu sebelum turun!');
      return;
    }
    const off = v.spec.wid / 2 + 0.7;
    let spot = null;
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
      const d = Math.abs(a) === Math.PI / 2 ? off : v.spec.len / 2 + 0.8;
      const x = v.pos.x + Math.sin(v.heading + a) * d, z = v.pos.z + Math.cos(v.heading + a) * d;
      if (!this.game.colliders.solid(x, z, 0.5)) {
        spot = { x, z };
        break;
      }
    }
    spot ??= { x: v.pos.x, z: v.pos.z };
    v.unseat();
    v.vx = v.vz = 0;
    v.steer = 0;
    this.vehicle = null;
    this.mode = 'foot';
    this.pos.set(spot.x, this.game.groundY(spot.x, spot.z), spot.z);
    this.heading = v.heading;
    this.char.root.visible = true;
    this.sync();
    this.game.audio.door();
  }

  update(dt, input, time, camYaw) {
    const game = this.game;
    if (this.mode === 'vehicle') {
      const v = this.vehicle;
      const impact = v.drive(dt, {
        throttle: input.y,
        steer: input.x,
        handbrake: input.jump,
        boost: input.run && this.stamina > 0.05 ? 1.22 : 1,
      }, game.colliders);
      if (input.run && Math.abs(v.forwardSpeed) > 5) this.stamina = Math.max(0, this.stamina - dt * 0.11);
      else this.stamina = Math.min(1, this.stamina + dt * 0.08);
      if (impact > 5) game.onCrash(impact);
      v.sync(dt);
      this.pos.copy(v.pos);
      this.heading = v.heading;
      return;
    }
    // On foot: movement relative to the camera.
    let mx = input.x, my = input.y;
    const mag = Math.min(1, Math.hypot(mx, my));
    const sprint = input.run && mag > 0.1 && this.stamina > 0.02;
    const water = game.waterDepth(this.pos.x, this.pos.z);
    let target = mag * (sprint ? 7 : input.touch && mag > 0.95 ? 5 : 3.1);
    if (water > 0.2) target *= 0.55;
    this.moveSpeed = damp(this.moveSpeed, target, 12, dt);
    if (mag > 0.1) {
      const want = camYaw - Math.atan2(mx, my);
      this.heading = dampAngle(this.heading, want, 14, dt);
    }
    this.stamina = clamp(this.stamina + (sprint ? -0.09 : 0.14) * dt, 0, 1);
    this.pos.x += Math.sin(this.heading) * this.moveSpeed * dt;
    this.pos.z += Math.cos(this.heading) * this.moveSpeed * dt;
    const ground = game.groundY(this.pos.x, this.pos.z);
    if (input.jumpPressed && this.air === 0 && water < 0.3) {
      this.vy = 4.6;
      this.air = 0.001;
    }
    if (this.air > 0) {
      this.vy -= 13 * dt;
      this.air = Math.max(0, this.air + this.vy * dt);
    }
    const p = { x: this.pos.x, y: this.air, z: this.pos.z };
    game.colliders.resolve(p, 0.35);
    for (const v of game.allVehicles()) {
      if (dist2d(p.x, p.z, v.pos.x, v.pos.z) > v.spec.len) continue;
      for (const c of v.circles()) {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + 0.3;
        if (d < min && d > 1e-4) {
          p.x = c.x + (dx / d) * min;
          p.z = c.z + (dz / d) * min;
          if (v.speed > 6 && !this.hurtTimer) {
            this.hurtTimer = 1.5;
            this.health = Math.max(0, this.health - 0.2);
            game.audio.crash(v.speed);
            game.shake = 0.5;
          }
        }
      }
    }
    if (this.hurtTimer) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.pos.x = clamp(p.x, BOUNDS.x0, BOUNDS.x1);
    this.pos.z = clamp(p.z, BOUNDS.z0, BOUNDS.z1);
    this.pos.y = ground + this.air;
    this.health = Math.min(1, this.health + dt * 0.012);
    this.sync();
    const ch = this.char;
    const pose = this.air > 0.05 ? 'jump' : this.moveSpeed > 4 ? 'run' : this.moveSpeed > 0.3 ? 'walk' : 'idle';
    animate(ch, pose, dt, this.moveSpeed, time);
    for (const [id, o] of Object.entries(this.other)) {
      const c = this.chars[id];
      c.root.position.set(o.x, game.groundY(o.x, o.z), o.z);
      c.root.rotation.y = o.heading;
      animate(c, 'idle', dt, 0, time);
    }
  }
}

export class CameraRig {
  constructor(camera, game) {
    this.camera = camera;
    this.game = game;
    this.yaw = Math.PI;
    this.pitch = 0.2;
    this.zoom = 1;
    this.idle = 9;
    this.dist = 5;
    this.look = new THREE.Vector3();
    this.first = true;
  }

  rotate(dx, dy) {
    this.yaw -= dx;
    this.pitch = clamp(this.pitch + dy, -0.35, 1.25);
    this.idle = 0;
  }

  update(dt) {
    const p = this.game.player;
    this.idle += dt;
    let dist = 4.6, height = 1.5;
    let portrait = this.camera.aspect < 1 ? 1.25 : 1;
    if (p.mode === 'vehicle') {
      const v = p.vehicle;
      [dist, height] = v.spec.cam;
      if (this.idle > 1.4 && v.speed > 1) {
        const behind = v.forwardSpeed < -2 ? v.heading + Math.PI : v.heading;
        this.yaw = dampAngle(this.yaw, behind, 3.2, dt);
        this.pitch = damp(this.pitch, 0.14, 1.5, dt);
      }
      dist *= 1 + clamp(v.speed / 60, 0, 0.35);
    }
    this.yaw = wrapAngle(this.yaw);
    dist *= this.zoom * portrait;
    const target = new THREE.Vector3(p.pos.x, p.pos.y + height, p.pos.z);
    if (this.first) this.look.copy(target);
    this.look.x = damp(this.look.x, target.x, 18, dt);
    this.look.y = damp(this.look.y, target.y, 10, dt);
    this.look.z = damp(this.look.z, target.z, 18, dt);
    if (this.look.distanceTo(target) > 8) this.look.copy(target);
    const dx = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const dz = -Math.cos(this.yaw) * Math.cos(this.pitch);
    const dy = Math.sin(this.pitch);
    // Pull the camera in front of walls.
    let free = dist;
    for (let s = 0.8; s <= dist; s += 0.35) {
      if (this.game.colliders.solid(this.look.x + dx * s, this.look.z + dz * s, this.look.y + dy * s)) {
        free = Math.max(1.2, s - 0.5);
        break;
      }
    }
    this.dist = free < this.dist ? free : damp(this.dist, free, 4, dt);
    const pos = this.camera.position;
    pos.set(this.look.x + dx * this.dist, Math.max(this.game.groundY(this.look.x, this.look.z) + 0.35, this.look.y + dy * this.dist), this.look.z + dz * this.dist);
    const shake = this.game.shake;
    if (shake > 0) {
      pos.x += (Math.random() - 0.5) * shake * 0.3;
      pos.y += (Math.random() - 0.5) * shake * 0.3;
    }
    this.camera.lookAt(this.look.x, this.look.y + 0.15, this.look.z);
    const fov = 62 + (p.mode === 'vehicle' ? clamp(p.vehicle.speed / 36, 0, 1) * 14 : 0);
    this.camera.fov = damp(this.camera.fov, fov, 4, dt);
    this.camera.updateProjectionMatrix();
    this.first = false;
  }
}
