// Panggung 3D: kamera jelajah dan meja rakit, sinkronisasi komponen, penunjuk, dan pemilihan petak.
import * as THREE from 'three';
import { buildAtlas, textSprite } from './textures.js';
import { Terrain } from './terrain.js';
import { createDevice, wireArms, animateShared } from './devices.js';
import { Effects } from './effects.js';
import { Sky } from './sky.js';
import { createTechnician, createRobot } from './actors.js';
import { parseKey } from '../logic/sim.js';
import { COMPONENTS, DX, DZ } from '../logic/components.js';
import { ALL_QUESTS, COMP_Y, questById, boardCellKey, solutionPieces } from '../logic/missions.js';
import { idx, isSolid, isPlant } from '../logic/worldgen.js';
import { EYE } from '../game/player.js';
import { isDaytime } from './daytime.js';

const TALL = { lamp: 1.25, door: 2, source: 0.75, lever: 0.6, light: 0.95, water: 1.05, shape: 1.05, color: 1.05, pump: 0.8, arm: 0.6 };
export const heightOf = (t) => TALL[t] || (COMPONENTS[t].kind === 'gate' ? 0.3 : 0.22);
const BUILD_PITCH = 1.22; // radian dari mendatar

export class View {
  constructor(container, game, player) {
    this.container = container;
    this.game = game;
    this.player = player;
    this.lite = game.progress.settings.lite;
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.lite, powerPreference: 'high-performance' });
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.prepend(this.renderer.domElement);
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'scene';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.1, 220);
    this.mode = 'walk';
    this.buildId = null;
    this.zoom = 1;
    this.pan = { x: 0, z: 0 };
    this.sky = new Sky(this.scene);
    this.terrain = new Terrain(game.world.data, buildAtlas());
    this.terrain.lite = this.lite;
    if (this.lite) this.terrain.rebuildAll();
    this.scene.add(this.terrain.group);
    this.effects = new Effects(this.scene);
    this.devices = new Map(); // papan -> Map(key -> {device, sig})
    this.deviceGroup = new THREE.Group();
    this.scene.add(this.deviceGroup);
    for (const q of ALL_QUESTS) this.syncBoard(q.id);
    this.syncBoard('free');

    this.avatar = createTechnician();
    this.robot = createRobot();
    this.scene.add(this.avatar.group, this.robot.group);
    this.robot.group.position.set(player.x + 1, player.y + 1.6, player.z - 2);

    this.cursor = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    this.cursor.visible = false;
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3), new THREE.MeshBasicMaterial({ color: 0xffd35a, depthTest: false }));
    this.arrow.renderOrder = 10;
    this.arrow.visible = false;
    this.scene.add(this.cursor, this.arrow);

    this.ghosts = new THREE.Group();
    this.scene.add(this.ghosts);
    this.marker = this.makeMarker();
    this.scene.add(this.marker);
    this.markerQuest = null;
    this.raycaster = new THREE.Raycaster();
    this.applyQuality();
    this.resize();
  }

  makeMarker() {
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 14, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 7;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color: 0xffc94a }));
    gem.position.y = 4.2;
    g.add(beam, gem);
    g.userData.gem = gem;
    return g;
  }

  applyQuality() {
    const lite = this.game.progress.settings.lite;
    this.lite = lite;
    this.renderer.shadowMap.enabled = !lite;
    this.sky.sun.castShadow = !lite;
    this.renderer.setPixelRatio(lite ? Math.min(1, devicePixelRatio) * 0.85 : Math.min(2, devicePixelRatio));
    this.terrain.lite = lite;
    this.terrain.rebuildAll();
    this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    this.resize();
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.mode === 'build') this.fitBuild();
  }

  // ---------- komponen ----------
  syncBoard(id) {
    const board = this.game.board(id);
    let map = this.devices.get(id);
    if (!map) this.devices.set(id, (map = new Map()));
    const q = id === 'free' ? null : questById(id);
    const labels = q ? Object.fromEntries(q.ports.map((p) => [p.id, p])) : {};
    for (const [key, entry] of map) if (!board.cells.has(key)) {
      this.deviceGroup.remove(entry.root);
      map.delete(key);
    }
    for (const [key, comp] of board.cells) {
      const [x, y, z] = parseKey(key);
      const arms = comp.t === 'wire' ? wireArms(board.cells, comp, x, y, z) : [];
      const sig = `${comp.t}|${comp.d}|${comp.k}|${comp.m}|${arms.join('')}`;
      const old = map.get(key);
      if (old?.sig === sig) { old.comp = comp; continue; }
      if (old) this.deviceGroup.remove(old.root);
      const device = createDevice(comp, { arms, alarm: id === 'm3' });
      const root = new THREE.Group();
      root.position.set(x + 0.5, y, z + 0.5);
      root.add(device.group);
      if (comp.id && labels[comp.id]) {
        const short = comp.id.startsWith('b') ? comp.id.slice(1) : comp.id.startsWith('l') && comp.id.length === 2 ? comp.id.slice(1) : comp.id;
        const sprite = textSprite(short, { bg: '#f2a900', fg: '#0f2e2a', scale: 0.36 });
        sprite.position.y = heightOf(comp.t) + 0.32;
        root.add(sprite);
      }
      this.deviceGroup.add(root);
      map.set(key, { root, device, sig, comp });
    }
  }

  updateDevices(time, dt) {
    const far = this.lite ? 22 : 30;
    for (const [id, map] of this.devices) {
      const sim = this.game.board(id).sim;
      // meja yang jauh tidak digambar
      let near = true;
      if (id !== 'free') {
        const b = questById(id).board;
        const center = this.mode === 'build' ? this.fitCenter : this.player;
        near = Math.hypot(b.x + b.w / 2 - center.x, b.z + b.h / 2 - center.z) < far + b.w / 2;
      }
      for (const [key, e] of map) {
        e.root.visible = near;
        if (!near) continue;
        const t = e.comp.t;
        let state;
        if (t === 'cross') state = { h: sim.wireState(key, 'h'), v: sim.wireState(key, 'v') };
        else if (t === 'wire') state = sim.wireState(key);
        else state = { value: sim.value(key) };
        e.device.update(state, time, dt);
      }
    }
  }

  // ---------- contoh sebagian (petunjuk tingkat 3) ----------
  showGhosts(questId, count) {
    this.ghosts.clear();
    if (!questId || !count) return;
    const q = questById(questId);
    const have = this.game.board(questId).cells;
    const pieces = solutionPieces(q).slice(0, count);
    const full = new Map(solutionPieces(q).map((c) => [boardCellKey(q, c.x, c.z), c]));
    for (const [k, c] of have) if (!full.has(k)) full.set(k, c);
    for (const c of pieces) {
      const key = boardCellKey(q, c.x, c.z);
      if (have.get(key)?.t === c.t && have.get(key)?.d === c.d) continue;
      const [x, y, z] = parseKey(key);
      const arms = c.t === 'wire' ? wireArms(full, c, x, y, z) : [];
      const dev = createDevice(c, { arms });
      dev.group.position.set(x + 0.5, y + 0.02, z + 0.5);
      const ghostMat = new THREE.MeshBasicMaterial({ color: 0x8ff3ff, transparent: true, opacity: 0.5, depthWrite: false });
      dev.group.traverse((o) => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } });
      this.ghosts.add(dev.group);
    }
  }

  // ---------- kamera ----------
  setBuild(questId) {
    this.mode = 'build';
    this.buildId = questId;
    this.zoom = 1;
    this.pan = { x: 0, z: 0 };
    this.camera.fov = 32;
    this.camera.updateProjectionMatrix();
    this.fitBuild();
  }

  setWalk() {
    this.mode = 'walk';
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
  }

  /** Daerah yang harus terlihat di meja rakit. */
  buildArea() {
    if (this.buildId === 'free' || !this.buildId) {
      return { x0: Math.floor(this.player.x) - 6, z0: Math.floor(this.player.z) - 5, x1: Math.floor(this.player.x) + 7, z1: Math.floor(this.player.z) + 6 };
    }
    const b = questById(this.buildId).board;
    return { x0: b.x, z0: b.z, x1: b.x + b.w, z1: b.z + b.h };
  }

  fitBuild() {
    const a = this.buildArea();
    const center = new THREE.Vector3((a.x0 + a.x1) / 2, COMP_Y, (a.z0 + a.z1) / 2);
    const corners = [];
    for (const x of [a.x0 - 0.25, a.x1 + 0.25]) for (const z of [a.z0 - 0.25, a.z1 + 0.25]) for (const y of [COMP_Y, COMP_Y + 1.3]) corners.push(new THREE.Vector3(x, y, z));
    const dir = new THREE.Vector3(0, Math.sin(BUILD_PITCH), Math.cos(BUILD_PITCH));
    const place = (d, c) => {
      this.camera.position.copy(c).addScaledVector(dir, d);
      this.camera.lookAt(c);
      this.camera.updateMatrixWorld();
    };
    let lo = 4;
    let hi = 160;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      place(mid, center);
      const ok = corners.every((p) => {
        const q = p.clone().project(this.camera);
        return Math.abs(q.x) <= 0.97 && Math.abs(q.y) <= 0.95;
      });
      if (ok) hi = mid;
      else lo = mid;
    }
    this.fitDistance = hi;
    this.fitCenter = center;
    this.placeBuild();
  }

  placeBuild() {
    const dir = new THREE.Vector3(0, Math.sin(BUILD_PITCH), Math.cos(BUILD_PITCH));
    const c = this.fitCenter.clone();
    c.x += this.pan.x;
    c.z += this.pan.z;
    this.camera.position.copy(c).addScaledVector(dir, this.fitDistance / this.zoom);
    this.camera.lookAt(c);
    this.camera.updateMatrixWorld();
  }

  /** Posisi layar (piksel kanvas) sebuah titik dunia. */
  project(x, y, z) {
    const p = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height, visible: p.z < 1 && p.z > -1 };
  }

  // ---------- memilih petak ----------
  pick(px, py) {
    const ndc = new THREE.Vector2((px / this.width) * 2 - 1, -(py / this.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const { origin, direction } = this.raycaster.ray;
    if (this.mode === 'build') {
      const t = (COMP_Y + 0.15 - origin.y) / direction.y;
      if (t <= 0) return null;
      const x = Math.floor(origin.x + direction.x * t);
      const z = Math.floor(origin.z + direction.z * t);
      // permukaan teratas pada kolom itu (untuk mode bebas di luar meja)
      let y = COMP_Y;
      if (!this.game.questAt(x, z)) {
        y = 13;
        while (y > 1 && !this.game.compAt(x, y, z) && !isSolid(this.game.block(x, y - 1, z))) y--;
      }
      if (x < 0 || z < 0 || x >= 64 || z >= 64) return null;
      return { x, y, z, comp: this.game.compAt(x, y, z), place: { x, y, z }, block: { x, y: y - 1, z } };
    }
    return this.walk(origin, direction, 7.5);
  }

  walk(o, d, reach) {
    let x = Math.floor(o.x);
    let y = Math.floor(o.y);
    let z = Math.floor(o.z);
    const step = [Math.sign(d.x) || 1, Math.sign(d.y) || 1, Math.sign(d.z) || 1];
    const delta = [Math.abs(1 / d.x), Math.abs(1 / d.y), Math.abs(1 / d.z)];
    const next = [
      (d.x > 0 ? x + 1 - o.x : o.x - x) * delta[0],
      (d.y > 0 ? y + 1 - o.y : o.y - y) * delta[1],
      (d.z > 0 ? z + 1 - o.z : o.z - z) * delta[2],
    ];
    let prev = null;
    const box = new THREE.Box3();
    const hitPoint = new THREE.Vector3();
    const ray = new THREE.Ray(o.clone(), d.clone());
    for (let i = 0; i < 40; i++) {
      for (const cy of [y, y - 1]) {
        const comp = this.game.compAt(x, cy, z);
        if (!comp) continue;
        box.min.set(x, cy, z);
        box.max.set(x + 1, cy + heightOf(comp.comp.t), z + 1);
        if (ray.intersectBox(box, hitPoint)) return { x, y: cy, z, comp, place: null, block: null };
      }
      const id = this.game.block(x, y, z);
      if (id && (isSolid(id) || isPlant(id))) {
        const place = isPlant(id) ? { x, y, z } : prev;
        const comp = place ? this.game.compAt(place.x, place.y, place.z) : null;
        if (comp) return { ...place, comp, place: null, block: null };
        return { x, y, z, comp: null, place, block: { x, y, z } };
      }
      prev = { x, y, z };
      const a = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
      if (next[a] > reach) break;
      next[a] += delta[a];
      if (a === 0) x += step[0];
      else if (a === 1) y += step[1];
      else z += step[2];
    }
    return null;
  }

  setCursor(target, dir, showArrow) {
    if (!target) {
      this.cursor.visible = this.arrow.visible = false;
      return;
    }
    const cell = target.comp ? target : target.place || target.block;
    const h = target.comp ? heightOf(target.comp.comp.t) : 0.06;
    this.cursor.visible = true;
    this.cursor.scale.set(1, h, 1);
    this.cursor.position.set(cell.x + 0.5, cell.y + h / 2, cell.z + 0.5);
    this.arrow.visible = Boolean(showArrow && !target.comp);
    if (this.arrow.visible) {
      this.arrow.position.set(cell.x + 0.5 + DX[dir] * 0.28, cell.y + 0.12, cell.z + 0.5 + DZ[dir] * 0.28);
      this.arrow.rotation.set(0, 0, 0);
      this.arrow.rotation.order = 'YXZ';
      this.arrow.rotation.y = Math.atan2(DX[dir], DZ[dir]);
      this.arrow.rotation.x = Math.PI / 2;
    }
  }

  // ---------- bingkai ----------
  render(dt, time, ui) {
    const p = this.player;
    const game = this.game;
    animateShared(dt);
    if (this.mode === 'walk') {
      this.camera.position.set(p.x, p.y + EYE, p.z);
      this.camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
    } else this.placeBuild();
    // di meja rakit, tokoh hanya digambar bila benar-benar berada di area yang terlihat
    const area = this.mode === 'build' ? this.buildArea() : null;
    this.avatar.group.visible = Boolean(area) && p.x > area.x0 && p.x < area.x1 && p.z > area.z0 && p.z < area.z1;
    this.avatar.group.position.set(p.x, p.y, p.z);
    this.avatar.group.rotation.y = p.yaw;
    this.avatar.update(p.walking, time);

    // Kunang mengikuti pemain, atau hinggap di pelat yang ia duduki
    const target = new THREE.Vector3();
    let perch = null;
    for (const [id, board] of game.boards) for (const [key, c] of board.cells) {
      if (c.t === 'plate' && (c.on || game.overrides.get(`${id}:${c.id}`) === 1)) perch ||= key;
    }
    if (perch) {
      const [x, y, z] = parseKey(perch);
      target.set(x + 0.5, y + 0.38, z + 0.5);
    } else if (this.mode === 'build') {
      const a = this.buildArea();
      target.set(a.x1 - 0.4, COMP_Y + 2 + Math.sin(time * 2) * 0.12, a.z0 + 0.4);
    } else {
      const fx = -Math.sin(p.yaw);
      const fz = -Math.cos(p.yaw);
      target.set(p.x + fx * 2.4 - fz * 1.5, p.y + 1.7 + Math.sin(time * 2) * 0.12, p.z + fz * 2.4 + fx * 1.5);
    }
    this.robot.group.position.lerp(target, Math.min(1, dt * 3));
    this.robot.group.rotation.y += (p.yaw + Math.PI - this.robot.group.rotation.y) * Math.min(1, dt * 4);
    this.robot.update(time);

    this.updateDevices(time, dt);
    this.effects.update({
      value: (q, port) => game.value(q, port),
      done: new Set(Object.keys(game.progress.done)),
      water: game.water,
      belt: game.belt,
      lastDest: game.lastDest,
      time,
    }, dt);

    this.marker.visible = false;
    if (this.markerQuest) {
      const b = questById(this.markerQuest).board;
      // tiang penanda hanya terlihat dari jauh supaya tidak menghalangi meja
      this.marker.visible = this.mode === 'walk' && Math.hypot(b.x + b.w / 2 - p.x, b.z + b.h / 2 - p.z) > Math.max(b.w, b.h) / 2 + 5;
      this.marker.position.set(b.x + b.w / 2, COMP_Y, b.z + b.h / 2);
      this.marker.userData.gem.rotation.y = time * 2;
      this.marker.userData.gem.position.y = 4.2 + Math.sin(time * 2.4) * 0.25;
    }
    const focus = this.mode === 'build' ? this.fitCenter : new THREE.Vector3(p.x, p.y, p.z);
    this.sky.update(game.time, focus, this.mode === 'build' ? 400 : this.lite ? 38 : 68, this.mode === 'build');
    this.night = !isDaytime(game.time);
    this.renderer.render(this.scene, this.camera);
  }

  onBlock(op) {
    this.terrain.set(op.x, op.y, op.z, this.game.world.data[idx(op.x, op.y, op.z)]);
  }

  onWorld() {
    this.terrain.rebuildAll();
  }
}

