// Fisika pemain: kotak 0,6 x 1,6 balok, gravitasi, lompat, dan naik undakan kecil.
import { SX, SY, SZ, B, isSolid, BASIN } from '../logic/worldgen.js';
import { keyOf } from '../logic/sim.js';

const HALF = 0.3;
const HEIGHT = 1.6;
export const EYE = 1.45;
const GRAVITY = 22;
const JUMP = 7.6; // cukup untuk naik satu balok
const STEP = 0.35;

export class Player {
  constructor(game, extraSolid) {
    this.game = game;
    this.extraSolid = extraSolid; // () => kotak tambahan (jembatan ingatan)
    this.vy = 0;
    this.grounded = false;
    this.teleport(game.progress.player || game.respawnPoint());
    this.pitch = -0.15;
  }

  teleport({ x, y, z, yaw }) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.yaw = yaw ?? this.yaw ?? 0;
    this.vy = 0;
  }

  boxesNear(x0, y0, z0, x1, y1, z1) {
    const out = [];
    const g = this.game;
    for (let y = Math.floor(y0); y <= Math.floor(y1); y++) for (let z = Math.floor(z0); z <= Math.floor(z1); z++) for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
      if (isSolid(g.block(x, y, z))) out.push([x, y, z, x + 1, y + 1, z + 1]);
      // pintu tertutup menghalangi, jembatan terbentang menopang
      for (const dy of [0, 1]) {
        const hit = g.compAt(x, y - dy, z);
        if (!hit) continue;
        const cy = y - dy;
        if (hit.comp.t === 'door' && !g.board(hit.board).sim.value(hit.key)) out.push([x, cy, z + 0.3, x + 1, cy + 2, z + 0.7]);
        if (dy === 0 && hit.comp.t === 'bridge' && g.board(hit.board).sim.value(hit.key)) out.push([x, cy - 0.1, z, x + 1, cy + 0.12, z + 1]);
      }
    }
    for (const b of this.extraSolid?.() || []) out.push(b);
    return out;
  }

  collides(x, y, z) {
    if (x - HALF < 0 || z - HALF < 0 || x + HALF > SX || z + HALF > SZ || y < 1 || y > SY + 4) return true;
    const e = 1e-4;
    return this.boxesNear(x - HALF, y - 0.2, z - HALF, x + HALF, y + HEIGHT, z + HALF)
      .find((b) => x + HALF > b[0] + e && x - HALF < b[3] - e && y + HEIGHT > b[1] + e && y < b[4] - e && z + HALF > b[2] + e && z - HALF < b[5] - e) || false;
  }

  moveAxis(axis, d) {
    if (!d) return;
    const next = { x: this.x, y: this.y, z: this.z };
    next[axis] += d;
    const hit = this.collides(next.x, next.y, next.z);
    if (!hit) {
      this[axis] = next[axis];
      return;
    }
    if (axis !== 'y' && this.grounded && hit !== true) {
      const up = hit[4] - this.y;
      if (up > 0 && up <= STEP && !this.collides(next.x, hit[4] + 1e-3, next.z)) {
        this[axis] = next[axis];
        this.y = hit[4] + 1e-3;
      }
    }
  }

  inWater() {
    const basin = this.x >= BASIN.x0 && this.x < BASIN.x1 + 1 && this.z >= BASIN.z0 && this.z < BASIN.z1 + 1 && this.y < 5;
    return basin || this.game.block(Math.floor(this.x), Math.floor(this.y + 0.2), Math.floor(this.z)) === B.water;
  }

  update(dt, input) {
    const speed = (input.sprint ? 6.4 : 4.3) * (this.inWater() ? 0.6 : 1);
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    let mx = input.strafe;
    let mz = input.forward;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const vx = (cos * mx - sin * mz) * speed;
    const vz = (-sin * mx - cos * mz) * speed;
    const steps = Math.ceil(dt / 0.016);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      if (input.jump && (this.grounded || this.inWater())) {
        this.vy = this.inWater() ? 6 : JUMP;
        this.grounded = false;
      }
      this.vy = Math.max(-18, this.vy - GRAVITY * h);
      this.moveAxis('x', vx * h);
      this.moveAxis('z', vz * h);
      const dy = this.vy * h;
      const hit = this.collides(this.x, this.y + dy, this.z);
      if (!hit) {
        this.y += dy;
        this.grounded = false;
      } else {
        if (dy < 0) {
          this.grounded = true;
          if (hit !== true) this.y = hit[4] + 1e-4;
        }
        this.vy = 0;
      }
    }
    // ban berjalan mendorong pemain
    const under = this.game.compAt(Math.floor(this.x), Math.floor(this.y + 0.05), Math.floor(this.z));
    if (under?.comp.t === 'conveyor' && this.game.board(under.board).sim.value(under.key)) {
      const d = under.comp.d ?? 1;
      this.moveAxis('x', [0, 1, 0, -1][d] * dt * 2);
      this.moveAxis('z', [-1, 0, 1, 0][d] * dt * 2);
    }
    if (this.y < 1.5 || this.collidesDeep()) this.unstuck();
    this.walking = len > 0.1;
    this.game.playerKey = keyOf(Math.floor(this.x), Math.floor(this.y + 0.05), Math.floor(this.z));
  }

  collidesDeep() {
    return isSolid(this.game.block(Math.floor(this.x), Math.floor(this.y + 0.9), Math.floor(this.z)));
  }

  unstuck() {
    for (let y = Math.max(2, Math.floor(this.y)); y < SY + 2; y++) {
      if (!this.collides(this.x, y + 0.01, this.z)) {
        this.y = y + 0.01;
        this.vy = 0;
        return;
      }
    }
    this.teleport(this.game.respawnPoint());
  }
}

