// Dasar semua wilayah: tabrakan (kisi spasial), tinggi tanah, titik aksi, peta.
import * as THREE from 'three';
import { Batch, M, signMat, bundle, Box, Cyl, Cone, Sph, mat } from '../gfx/builder.js';
import * as tex from '../gfx/textures.js';
import { instanced, human } from '../models.js';
import { FACTS } from '../data.js';

const CELL = 12;

export class Region {
  constructor(id, game) {
    this.id = id;
    this.game = game;
    this.group = new THREE.Group();
    this.batch = new Batch(160);
    this.grid = new Map();
    this.actions = [];
    this.pois = [];
    this.parking = [];
    this.lampPoints = [];
    this.mapOps = [];
    this.animators = [];
    this.photoSpots = [];
    this.cards = [];
    this.bounds = { minX: -150, maxX: 150, minZ: -150, maxZ: 150 };
    this.spawn = { x: 0, z: 0, yaw: 0 };
    this.groundColor = '#6f8a48';
  }

  // ---- tabrakan ----
  insert(c, x0, z0, x1, z1) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const k = i + ',' + j;
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(c);
      }
    }
    return c;
  }
  solidBox(x0, z0, x1, z1, top = 50) {
    return this.insert({ box: true, x0, z0, x1, z1, top }, x0, z0, x1, z1);
  }
  solidCircle(x, z, r, top = 50) {
    return this.insert({ box: false, x, z, r, top }, x - r, z - r, x + r, z + r);
  }
  near(x, z, rad = 2) {
    const out = new Set();
    for (let i = Math.floor((x - rad) / CELL); i <= Math.floor((x + rad) / CELL); i++) {
      for (let j = Math.floor((z - rad) / CELL); j <= Math.floor((z + rad) / CELL); j++) {
        const a = this.grid.get(i + ',' + j);
        if (a) for (const c of a) out.add(c);
      }
    }
    return out;
  }
  // Dorong lingkaran keluar dari penghalang. Mengembalikan normal tabrakan terakhir atau null.
  collide(p, r, y = 0) {
    let hit = null;
    for (const c of this.near(p.x, p.z, r + 1)) {
      if (y > c.top - 0.3) continue;
      if (c.box) {
        const nx = Math.max(c.x0, Math.min(p.x, c.x1));
        const nz = Math.max(c.z0, Math.min(p.z, c.z1));
        let dx = p.x - nx, dz = p.z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          dx /= d; dz /= d;
          p.x += dx * (r - d);
          p.z += dz * (r - d);
        } else {
          const l = p.x - c.x0, rr = c.x1 - p.x, t = p.z - c.z0, b = c.z1 - p.z;
          const m = Math.min(l, rr, t, b);
          dx = 0; dz = 0;
          if (m === l) { p.x = c.x0 - r; dx = -1; }
          else if (m === rr) { p.x = c.x1 + r; dx = 1; }
          else if (m === t) { p.z = c.z0 - r; dz = -1; }
          else { p.z = c.z1 + r; dz = 1; }
        }
        hit = { x: dx, z: dz, c };
      } else {
        let dx = p.x - c.x, dz = p.z - c.z;
        const d = Math.hypot(dx, dz), min = r + c.r;
        if (d >= min) continue;
        if (d < 1e-4) { dx = 1; dz = 0; } else { dx /= d; dz /= d; }
        p.x = c.x + dx * min;
        p.z = c.z + dz * min;
        hit = { x: dx, z: dz, c };
      }
    }
    const b = this.bounds;
    if (p.x < b.minX) { p.x = b.minX; hit = { x: 1, z: 0 }; }
    if (p.x > b.maxX) { p.x = b.maxX; hit = { x: -1, z: 0 }; }
    if (p.z < b.minZ) { p.z = b.minZ; hit = { x: 0, z: 1 }; }
    if (p.z > b.maxZ) { p.z = b.maxZ; hit = { x: 0, z: -1 }; }
    return hit;
  }
  // Apakah garis pandang terhalang bangunan tinggi?
  blocked(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3);
    for (let i = 1; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      for (const c of this.near(x, z, 0.1)) {
        if (c.top < 2) continue;
        if (c.box ? x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 : Math.hypot(x - c.x, z - c.z) < c.r) return true;
      }
    }
    return false;
  }

  heightAt() { return 0; }

  // ---- aksi & peta ----
  action(a) {
    // kembalikan objek yang benar-benar disimpan agar bisa dihapus lagi
    const full = { r: 2.5, y: null, when: () => true, ...a };
    this.actions.push(full);
    return full;
  }
  poi(id, name, x, z, color = '#f0c23c', icon = '●') {
    this.pois.push({ id, name, x, z, color, icon });
  }
  mapRect(x0, z0, x1, z1, color) { this.mapOps.push(['r', x0, z0, x1, z1, color]); }
  mapCircle(x, z, r, color) { this.mapOps.push(['c', x, z, r, color]); }

  drawMap() {
    const b = this.bounds, s = 2;
    const c = document.createElement('canvas');
    c.width = (b.maxX - b.minX) * s;
    c.height = (b.maxZ - b.minZ) * s;
    const g = c.getContext('2d');
    g.fillStyle = this.mapBg || '#2f4a3a';
    g.fillRect(0, 0, c.width, c.height);
    for (const [t, ...a] of this.mapOps) {
      if (t === 'r') {
        g.fillStyle = a[4];
        g.fillRect((a[0] - b.minX) * s, (a[1] - b.minZ) * s, (a[2] - a[0]) * s, (a[3] - a[1]) * s);
      } else {
        g.fillStyle = a[3];
        g.beginPath();
        g.arc((a[0] - b.minX) * s, (a[1] - b.minZ) * s, a[2] * s, 0, 7);
        g.fill();
      }
    }
    this.mapCanvas = c;
    this.mapScale = s;
  }

  // ---- properti bersama ----
  sign(text, x, y, z, ry, w, h, opts) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(text, opts));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    this.group.add(m);
    return m;
  }

  lamps(points) {
    const y = (x, z) => this.heightAt(x, z);
    const pole = bundle([
      [Cyl(0.07, 0.11, 4.6, 6), '#2f3a34', 0, 2.3, 0],
      [Box(0.5, 0.08, 0.08), '#2f3a34', 0.22, 4.55, 0],
    ]).geometry;
    const tr = points.map(([x, z, ry = 0]) => [x, y(x, z), z, ry]);
    instanced(this.group, pole, M.flat, tr);
    const head = Box(0.36, 0.22, 0.36);
    head.translate(0.46, 4.42, 0);
    instanced(this.group, head, M.lamp, tr, { cast: false });
    const glowPos = [], pool = [];
    for (const [x, gy, z, ry] of tr) {
      const gx = x + Math.cos(ry) * 0.46, gz = z - Math.sin(ry) * 0.46;
      glowPos.push(gx, gy + 4.35, gz);
      pool.push([gx, gy + 0.09, gz]);
      this.lampPoints.push(new THREE.Vector3(gx, gy + 4.1, gz));
      this.solidCircle(x, z, 0.15);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3));
    this.glowMat = mat('lampGlow', () => new THREE.PointsMaterial({ map: tex.glow(), color: 0xffb860, size: 3.4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.group.add(new THREE.Points(g, this.glowMat));
    const disc = new THREE.PlaneGeometry(9, 9);
    disc.rotateX(-Math.PI / 2);
    const poolMat = mat('lampPool', () => new THREE.MeshBasicMaterial({ map: tex.glow(), color: 0xff9c3c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }));
    instanced(this.group, disc, poolMat, pool, { cast: false });
  }

  // Halte Bus Wisata
  halte(x, z, ry = 0) {
    const y = this.heightAt(x, z);
    const g = new THREE.Group();
    g.add(bundle([
      [Box(5, 0.12, 2.2), '#1f7a5c', 0, 2.8, 0],
      [Box(4.6, 0.1, 0.1), '#f0c23c', 0, 2.68, 1.05],
      [Cyl(0.07, 0.07, 2.8), '#d8d2c4', -2.3, 1.4, -0.9],
      [Cyl(0.07, 0.07, 2.8), '#d8d2c4', 2.3, 1.4, -0.9],
      [Box(3.6, 0.1, 0.5), '#7a5236', 0, 0.5, -0.6],
      [Box(4.8, 1.2, 0.08), '#2a5a4a', 0, 1.6, -1.0],
    ]));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), signMat('HALTE BUS WISATA', { bg: '#1f7a5c', fg: '#fff5dc' }));
    s.position.set(0, 2.35, 1.1);
    g.add(s);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this.group.add(g);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    this.solidCircle(x - fx, z - fz, 0.6);
    this.halteSpot = { x: x + fx * 1.8, z: z + fz * 1.8, yaw: ry };
    this.action({ id: 'halte', x: this.halteSpot.x, z: this.halteSpot.z, r: 3.2, label: 'Naik Bus Wisata', use: () => this.game.openTravel() });
    this.poi('halte', 'Halte Bus Wisata', x, z, '#35c28f', 'B');
  }

  // Papan informasi: membuka fakta di Buku Jejak.
  board(x, z, ry, factKey) {
    const y = this.heightAt(x, z);
    const [title] = FACTS[factKey];
    this.batch.cyl(M.flat, x - Math.cos(ry) * 0.8, y + 0.8, z + Math.sin(ry) * 0.8, 0.06, 0.06, 1.6, '#4a3320');
    this.batch.cyl(M.flat, x + Math.cos(ry) * 0.8, y + 0.8, z - Math.sin(ry) * 0.8, 0.06, 0.06, 1.6, '#4a3320');
    this.sign(title, x, y + 1.55, z, ry, 2, 1, { bg: '#4a3320', fg: '#f5e6c4', w: 256, h: 128, sub: 'INFO SEJARAH' });
    this.sign(title, x, y + 1.55, z, ry + Math.PI, 2, 1, { bg: '#4a3320', fg: '#f5e6c4', w: 256, h: 128, sub: 'INFO SEJARAH' });
    this.solidCircle(x, z, 0.5, y + 2);
    this.action({ x, z, r: 2.6, label: 'Baca: ' + title, use: () => this.game.readFact(factKey), id: 'board:' + factKey });
  }

  // Gerobak jajanan dengan penjual.
  stall(x, z, ry, item, price, factKey) {
    const y = this.heightAt(x, z);
    const g = new THREE.Group();
    g.add(bundle([
      [Box(2.4, 0.9, 1.0), '#2f6b5e', 0, 0.75, 0],
      [Box(2.5, 0.08, 1.1), '#d9b26a', 0, 1.22, 0],
      [Cyl(0.35, 0.35, 0.12, 12), '#17171a', -0.9, 0.35, 0.55, 0, Math.PI / 2],
      [Cyl(0.35, 0.35, 0.12, 12), '#17171a', 0.9, 0.35, 0.55, 0, Math.PI / 2],
      [Cyl(0.04, 0.04, 1.3), '#555', -1.15, 1.8, 0],
      [Cyl(0.04, 0.04, 1.3), '#555', 1.15, 1.8, 0],
      [Box(2.9, 0.08, 1.7), '#b9472f', 0, 2.45, 0.1, 0, 0.12],
      [Sph(0.22, 10), '#c9ccd0', -0.5, 1.4, 0],
      [Cyl(0.18, 0.2, 0.3), '#8a5a2c', 0.4, 1.4, 0.1],
    ]));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.55), signMat(item.toUpperCase(), { bg: '#f5e6c4', fg: '#7a2318' }));
    s.position.set(0, 0.8, 0.52);
    g.add(s);
    const seller = human({ shirt: '#e8e2d4', head: 'peci' });
    seller.position.set(0, 0, -0.95);
    g.add(seller);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this.group.add(g);
    this.solidCircle(x, z, 1.3, y + 2.5);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    this.action({ x: x + fx * 1.9, z: z + fz * 1.9, r: 2.2, label: `Jajan ${item} (Rp${price.toLocaleString('id-ID')})`, use: () => this.game.eat(item, price, factKey) });
    this.poi('jajan', item, x, z, '#ff8f5a', '🍲');
  }

  card(id, x, z, factKey, y = null) {
    this.cards.push({ id: `${this.id}:${id}`, x, z, factKey, y: y ?? this.heightAt(x, z) });
  }

  // Siapkan mesh gabungan dan peta.
  finish() {
    this.batch.build(this.group);
    this.drawMap();
    this.group.traverse((o) => {
      if (o.isMesh && !o.isInstancedMesh) {
        o.updateMatrix();
      }
    });
  }

  update(dt, t) {
    for (const f of this.animators) f(dt, t);
  }
}
