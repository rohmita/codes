import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

import { Batcher, Colliders, G, matrix } from './geo.js';
import { createMaterials } from './materials.js';
import { roads, blocks, streetside, WALK } from './city.js';
import { landmarks } from './landmarks.js';
import { createSignals, Traffic } from './traffic.js';
import { Vehicle, vehicleMaterials, collideVehicles } from './vehicles.js';
import { createCharacter, animate, characterMaterial, randomOutfit } from './characters.js';
import { Player, CameraRig, HEROES } from './player.js';
import { Environment } from './environment.js';
import { Police } from './police.js';
import { Sound, STATIONS } from './audio.js';
import { UI } from './ui.js';
import { Mission, MISSIONS, available } from './missions.js';
import { PLACES, HALTES, BOUNDS } from './mapdata.js';
import { radial } from './textures.js';
import { clamp, dist2d, rng, rupiah } from './util.js';

const $ = (id) => document.getElementById(id);
const SAVE = 'halo-jakarta-save';

const QUALITY = {
  low: { pixel: 1, shadow: 1024, post: false, traffic: 18, peds: 16, lights: 2, rain: 500 },
  medium: { pixel: 1.25, shadow: 2048, post: true, traffic: 28, peds: 28, lights: 4, rain: 900 },
  high: { pixel: 1.75, shadow: 2048, post: true, traffic: 36, peds: 40, lights: 6, rain: 1500 },
};

const storage = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(SAVE) || '{}');
    } catch {
      return {};
    }
  },
  set(v) {
    try {
      localStorage.setItem(SAVE, JSON.stringify(v));
    } catch {
      /* private mode: progress just isn't kept */
    }
  },
};

const GRADE = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.14);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
      c *= mix(vec3(0.97, 0.99, 1.05), vec3(1.05, 1.0, 0.95), smoothstep(0.15, 0.85, l));
      vec2 d = vUv - 0.5;
      c *= 1.0 - dot(d, d) * 0.42;
      c += (fract(sin(dot(vUv + fract(time), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

class Game {
  constructor(qualityName) {
    this.qualityName = qualityName;
    const quality = (this.quality = QUALITY[qualityName]);
    const canvas = $('view');
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !quality.post, powerPreference: 'high-performance' }));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixel));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 1800);

    this.M = createMaterials();
    this.M.maxAniso = renderer.capabilities.getMaxAnisotropy();
    this.vmats = vehicleMaterials(this.M.signMap);
    characterMaterial();
    this.colliders = new Colliders();
    this.audio = new Sound();
    this.money = 25000;
    this.done = new Set();
    this.paused = false;
    this.playing = false;
    this.time = 0;
    this.shake = 0;
    this.vehicles = [];
    this.npcs = [];
    this.events = [];
    this.lamps = [];
    this.target = null;
    this.waypoint = null;
    this.mission = null;
    this.focus = new THREE.Vector3();

    this.buildWorld();
    this.env = new Environment(this, this.M);
    this.player = new Player(this);
    this.rig = new CameraRig(this.camera, this);
    this.police = new Police(this);
    this.traffic = new Traffic(this);
    this.ui = new UI(this);
    this.addCards();
    this.addStreetLife();
    this.parkVehicles();
    this.load();
    this.refreshStarts();
    this.setupPost();
    window.addEventListener('resize', () => this.resize());
  }

  buildWorld() {
    const dot = radial('rgba(255,255,255,1)');
    const ctx = {
      B: new Batcher(), M: this.M, col: this.colliders, R: rng(2024), scene: this.scene, dot,
      lamps: this.lamps, wires: [], interact: [], pavements: [], updaters: [], waters: [],
    };
    roads(ctx);
    blocks(ctx);
    streetside(ctx);
    landmarks(ctx);
    this.signals = createSignals(ctx);
    ctx.B.build(this.scene);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ctx.wires, 3));
    this.scene.add(new THREE.LineSegments(g, this.M.wire));
    this.interact = ctx.interact;
    this.pavements = ctx.pavements;
    this.updaters = ctx.updaters;
    this.waterNormal = ctx.waterMat.normalMap;
  }

  setupPost() {
    if (!this.quality.post) return;
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    const c = (this.composer = new EffectComposer(this.renderer, rt));
    c.setPixelRatio(this.renderer.getPixelRatio());
    c.setSize(window.innerWidth, window.innerHeight);
    c.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.45, 0.92);
    c.addPass(this.bloom);
    c.addPass(new OutputPass());
    this.grade = new ShaderPass(GRADE);
    c.addPass(this.grade);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
  }

  // ---- world queries ----
  groundY(x, z) {
    for (const r of this.pavements) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return WALK;
    return 0;
  }
  waterDepth(x, z) {
    return this.env ? this.env.depth(x, z) : 0;
  }
  allVehicles() {
    return [...this.vehicles, ...this.traffic.cars.map((c) => c.v)];
  }

  // ---- spawning ----
  spawnVehicle(type, x, z, heading, opts) {
    for (const car of [...this.traffic.cars]) if (!car.keep && dist2d(x, z, car.v.pos.x, car.v.pos.z) < 7) this.traffic.removeCar(car);
    const v = new Vehicle(this, type, x, z, heading, opts);
    this.vehicles.push(v);
    return v;
  }
  removeVehicle(v) {
    const i = this.vehicles.indexOf(v);
    if (i < 0) return;
    this.vehicles.splice(i, 1);
    v.dispose();
  }

  addNPC(outfit, x, z, heading = 0, pose = 'idle') {
    const ch = createCharacter(outfit);
    this.scene.add(ch.root);
    const npc = {
      x, z, heading, pose, outfit, speed: 2,
      tick: (time, dt) => {
        ch.root.position.set(npc.x, this.groundY(npc.x, npc.z), npc.z);
        ch.root.rotation.y = npc.heading;
        const d = dist2d(npc.x, npc.z, this.focus.x, this.focus.z);
        ch.root.visible = d < 170;
        if (d < 90) animate(ch, npc.pose, dt, npc.speed, time);
      },
      remove: () => {
        const i = this.npcs.indexOf(npc);
        if (i < 0) return;
        this.npcs.splice(i, 1);
        this.scene.remove(ch.root);
        ch.mesh.skeleton.dispose();
      },
    };
    this.npcs.push(npc);
    npc.tick(0, 0.016);
    return npc;
  }

  addMarker(x, z, color = 0xffd23f) {
    const group = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 14, 24, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    );
    beam.position.y = 7;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color, fog: false }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.3;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color, fog: false }));
    group.add(beam, ring, gem);
    group.position.set(x, 0, z);
    this.scene.add(group);
    const marker = {
      group, gem,
      move: (nx, nz) => group.position.set(nx, 0, nz),
      remove: () => {
        this.scene.remove(group);
        this.markers.delete(marker);
      },
    };
    (this.markers ||= new Set()).add(marker);
    return marker;
  }

  // Eight collectible postcards.
  addCards() {
    const spots = [[0, -30], [-60, -520], [-168, -340], [236, -98], [214, 34], [-160, 566], [-200, -590], [465, 320]];
    const tex = document.createElement('canvas');
    tex.width = 128;
    tex.height = 88;
    const g = tex.getContext('2d');
    g.fillStyle = '#fff6dc';
    g.fillRect(0, 0, 128, 88);
    g.fillStyle = '#ffb703';
    g.fillRect(8, 8, 112, 50);
    g.fillStyle = '#7c2d12';
    g.fillRect(58, 16, 8, 42);
    g.beginPath();
    g.arc(62, 14, 8, 0, 7);
    g.fill();
    g.fillRect(36, 52, 52, 8);
    g.font = '800 18px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    g.fillText('JAKARTA', 64, 78);
    const map = new THREE.CanvasTexture(tex);
    map.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) });
    this.cards = spots.map(([x, z], i) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), mat);
      mesh.position.set(x, 1.6, z);
      this.scene.add(mesh);
      return { x, z, i, mesh, taken: false };
    });
  }

  // Vendors and locals who stay put.
  addStreetLife() {
    const cap = { skin: 0xa87048, shirt: [0xe5e7eb, 'white'], pants: [0x374151, 'white'], face: 'faceM', hat: 'caping' };
    const spots = [
      [cap, -261, 545.6, 0], [cap, 30, -35.2, 0], [cap, -30, -35.2, 0], [cap, -84.7, -483, -Math.PI / 2],
      [{ ...cap, hat: 'cap', hatColor: 0x1d4ed8, shirt: [0xffffff, 'batikRed'] }, -339, 12, Math.PI / 2],
    ];
    for (const [o, x, z, h] of spots) this.addNPC(o, x, z, h, 'idle');
    const stroll = rng(808);
    for (let i = 0; i < 16; i++) {
      this.addNPC(randomOutfit(stroll), stroll.range(-90, 90), stroll.range(-505, -462), stroll.range(0, 6.28), i % 7 === 0 ? 'wave' : 'idle');
    }
    this.addNPC({ skin: 0x956039, shirt: [0x141418, 'white'], pants: [0x141418, 'white'], face: 'faceBabe', hat: 'peci', belt: 0x1f8a4c, sarong: true, longSleeve: true }, -224, 548.5, 0.2, 'idle');
  }

  parkVehicles() {
    const list = [
      ['motor', -233, 552, Math.PI / 2, 0x1d4ed8], ['mpv', -205, 555.2, Math.PI / 2, 0xc9ced4], ['bajaj', -322, 140, Math.PI, 0x1e63c8],
      ['sedan', 14, -244, Math.PI, 0x991b1b], ['suv', -164.5, -360, 0, 0x1c1917], ['motor', -325.5, 14, 0, 0xc1121f], ['boat', 489, 262, 0, 0xf97316],
      ['motor', 168, -100, 0, 0x111827], ['motor', -20, -468, 0, 0xf97316],
    ];
    for (const [t, x, z, h, color] of list) {
      const v = this.spawnVehicle(t, x, z, h, { color });
      v.parked = true;
      if (t === 'boat') v.mesh.visible = false;
    }
  }

  // ---- progress ----
  load() {
    const s = storage.get();
    this.money = s.money ?? 25000;
    this.done = new Set(s.done ?? []);
    for (const i of s.cards ?? []) {
      const c = this.cards[i];
      if (c) (c.taken = true), (c.mesh.visible = false);
    }
  }
  save() {
    storage.set({ money: this.money, done: [...this.done], cards: this.cards.filter((c) => c.taken).map((c) => c.i), quality: this.qualityName });
  }
  addMoney(n) {
    this.money = Math.max(0, this.money + n);
    this.save();
  }
  addHeat(n) {
    this.police.add(n);
  }
  setTarget(t) {
    this.target = t;
    this.ui.pathTimer = 0;
  }
  setWaypoint(x, z) {
    this.waypoint = { x: clamp(x, BOUNDS.x0, BOUNDS.x1), z: clamp(z, BOUNDS.z0, BOUNDS.z1) };
    this.ui.pathTimer = 0;
    this.ui.updatePath(1);
  }

  // ---- events ----
  onCrash(impact) {
    this.audio.crash(impact);
    this.shake = Math.min(0.8, impact / 24);
    if (this.mission) {
      this.mission.crashes++;
      this.mission.onCrash?.(impact);
    }
    if (impact > 12) this.player.health = Math.max(0.1, this.player.health - impact * 0.006);
  }
  onVehicleHit(a, b, impact) {
    this.mission?.onHit?.(a, b, impact);
    if (a !== this.player.vehicle) return;
    this.onCrash(impact);
    if (impact > 7 && !this.mission?.onHit) this.addHeat(0.3);
  }
  onPedHit(v) {
    if (v !== this.player.vehicle) return;
    this.audio.crash(6);
    this.shake = 0.4;
    this.ui.toast('“Aduh! Liat-liat dong, Bang!”');
    this.addHeat(0.7);
    if (this.mission) this.mission.crashes++;
  }

  // ---- missions ----
  refreshStarts() {
    this.starts?.forEach((s) => s.marker.remove());
    this.starts = [];
    if (this.mission) return;
    for (const def of MISSIONS) {
      if (!available(def, this.done)) continue;
      const marker = this.addMarker(def.at.x, def.at.z, def.hero === 'sari' ? 0xff8fab : 0x7ae582);
      this.starts.push({ def, marker });
    }
  }

  startMission(def) {
    if (this.mission) return;
    this.police.clear();
    this.player.setHero(def.hero);
    this.mission = new Mission(this, def);
    this.refreshStarts();
    this.ui.big(def.title.toUpperCase());
    this.ui.toast(`Sebagai ${HEROES[def.hero].name} · ${def.brief}`);
  }

  endMission(result) {
    const m = this.mission;
    if (!m) return;
    this.mission = null;
    m.cleanup();
    m.after?.();
    if (result === true) {
      this.done.add(m.def.id);
      const pay = m.def.reward + (m.bonus ?? 0);
      this.addMoney(pay);
      this.audio.success();
      this.ui.big('MISI BERES!');
      this.ui.toast(`${m.def.title} · +${rupiah(pay)}`);
    } else {
      this.audio.fail();
      this.ui.big('MISI GAGAL');
      this.ui.toast(result || 'Coba lagi kapan saja.');
    }
    this.refreshStarts();
    this.save();
  }

  // ---- interaction ----
  nearbyAction() {
    const p = this.player;
    const reach = p.mode === 'vehicle' ? 4 : 2.8;
    if (!this.mission) {
      for (const s of this.starts) {
        if (dist2d(p.pos.x, p.pos.z, s.def.at.x, s.def.at.z) < reach + 1) return { label: `Mulai misi: ${s.def.title}`, run: () => this.startMission(s.def) };
      }
    }
    if (p.mode === 'vehicle') return null;
    for (const it of this.interact) {
      if (dist2d(p.pos.x, p.pos.z, it.x, it.z) > it.r) continue;
      if (it.type === 'food') return { label: it.label, run: () => this.eat(it) };
      if (it.type === 'monas') return { label: this.towerView ? 'Turun dari puncak Monas' : it.label, run: () => this.climb() };
      if (it.type === 'halte' && !this.mission) return { label: it.label, run: () => this.travel(it.halte) };
    }
    if (this.towerView) return { label: 'Turun dari puncak Monas', run: () => this.climb() };
    return null;
  }

  eat(it) {
    if (this.money < it.price) return this.ui.toast('Uangnya kurang.');
    this.addMoney(-it.price);
    this.player.health = 1;
    this.player.stamina = 1;
    this.audio.coin();
    this.ui.toast(`${it.food} hangat. Tenaga pulih!`);
  }

  climb() {
    if (!this.towerView) {
      if (this.money < 8000) return this.ui.toast('Uangnya kurang.');
      this.addMoney(-8000);
    }
    this.ui.fade(() => {
      this.towerView = !this.towerView;
      this.rig.yaw = 0;
      this.rig.pitch = 0.12;
    });
  }

  travel(from) {
    this.ui.menu(
      'Naik TransKota (Rp 3.500)',
      HALTES.filter((h) => h !== from).map((h) => [
        h.name,
        () => {
          if (this.money < 3500) return this.ui.toast('Uangnya kurang.');
          this.addMoney(-3500);
          this.police.clear();
          this.ui.fade(() => {
            this.player.teleport(h.px, h.pz);
            this.env.hour = (this.env.hour + 0.25) % 24;
            this.traffic.clear();
            this.traffic.filled = false;
          });
        },
      ]),
    );
  }

  switchHero() {
    if (this.mission) return this.ui.toast('Selesaikan misi dulu.');
    if (this.player.mode !== 'foot') return this.ui.toast('Turun dari kendaraan dulu.');
    this.ui.fade(() => {
      if (this.player.switchHero()) {
        this.rig.first = true;
        this.traffic.clear();
        this.traffic.filled = false;
        this.ui.toast(`Sekarang: ${HEROES[this.player.hero].name} — ${HEROES[this.player.hero].title}`);
      }
    });
  }

  releasePointer() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  // ---- frame ----
  update(dt, input) {
    this.time += dt;
    const player = this.player;
    if (input.enterPressed && !this.ui.dialogOpen && !this.towerView) {
      if (player.mode === 'vehicle') player.exit();
      else {
        const v = player.nearestVehicle();
        if (v) {
          v.parked = false;
          player.enter(v);
        }
      }
    }
    const action = this.nearbyAction();
    if (input.actionPressed) {
      if (this.ui.dialogOpen) this.ui.advance();
      else action?.run();
    }
    if (input.hornPressed && player.vehicle) this.audio.horn(player.vehicle.type, 0);
    if (input.switchPressed) this.switchHero();
    if (input.radioPressed) this.ui.toast('📻 ' + this.audio.cycleStation());
    this.ui.prompt(!this.ui.dialogOpen && action ? action.label : null);

    if (this.mission) {
      const r = this.mission.step(dt);
      if (r.done) this.endMission(r.value);
    }
    // While talking, the player stands still.
    const frozen = this.ui.dialogOpen || this.towerView;
    player.update(dt, frozen ? { x: 0, y: 0, jump: true } : input, this.time, this.rig.yaw);

    // Parked or abandoned vehicles coast to a stop.
    for (const v of this.vehicles) {
      if (v === player.vehicle || v.locked) continue;
      if (v.speed > 0.05) {
        v.drive(dt, { handbrake: true }, this.colliders);
        v.sync(dt);
      }
      if (v.type === 'boat') {
        v.mesh.visible = this.env.flood > 0.2 || v === player.vehicle;
        v.sync(dt);
      }
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const impact = collideVehicles(this.vehicles[i], this.vehicles[j]);
        if (impact > 3 && (this.vehicles[i] === player.vehicle || this.vehicles[j] === player.vehicle)) this.onCrash(impact);
      }
    }

    this.focus.copy(player.pos);
    this.traffic.update(dt, this.time);
    this.police.update(dt);
    for (const n of this.npcs) n.tick(this.time, dt);
    for (const f of this.updaters) f(this.time, dt);
    this.signals(this.time, dt);

    for (const c of this.cards) {
      if (c.taken) continue;
      c.mesh.rotation.y += dt * 1.8;
      c.mesh.position.y = 1.6 + Math.sin(this.time * 2 + c.i) * 0.2;
      if (dist2d(player.pos.x, player.pos.z, c.x, c.z) < 2.2) {
        c.taken = true;
        c.mesh.visible = false;
        this.addMoney(20000);
        this.audio.coin();
        const n = this.cards.filter((x) => x.taken).length;
        this.ui.toast(n === 8 ? '🏆 Semua 8 kartu pos terkumpul!' : `Kartu pos Jakarta ${n}/8 · +Rp 20.000`);
      }
    }
    for (const m of this.markers ?? []) {
      m.gem.rotation.y += dt * 2;
      m.gem.position.y = 3.4 + Math.sin(this.time * 3) * 0.35;
    }

    this.shake = Math.max(0, this.shake - dt * 1.8);
    if (this.towerView) {
      // Panorama from the observation deck.
      this.rig.idle += dt;
      this.camera.position.set(-Math.sin(this.rig.yaw) * -7, 121, -80 - Math.cos(this.rig.yaw) * -7);
      this.camera.lookAt(this.camera.position.x + Math.sin(this.rig.yaw) * 10, 121 - Math.tan(this.rig.pitch * 0.8) * 10, this.camera.position.z + Math.cos(this.rig.yaw) * 10);
      this.camera.fov = 68;
      this.camera.updateProjectionMatrix();
    } else this.rig.update(dt);
    this.env.update(dt, this.camera, this.focus);
    this.audio.update({ vehicle: player.vehicle, rain: this.env.rain, paused: false });
    this.ui.update(dt);
  }

  // Slow cinematic orbit behind the title screen.
  attract(dt) {
    this.time += dt;
    this.focus.set(0, 0, -20);
    this.traffic.update(dt, this.time);
    for (const n of this.npcs) n.tick(this.time, dt);
    for (const f of this.updaters) f(this.time, dt);
    this.signals(this.time, dt);
    const a = this.time * 0.04 + 0.45;
    this.camera.position.set(Math.sin(a) * 138, 40, -80 + Math.cos(a) * 138);
    // Look a little to the left of Monas so it stands clear of the title.
    this.camera.lookAt(-Math.cos(a) * 42, 58, -80 + Math.sin(a) * 42);
    this.env.update(dt, this.camera, this.focus);
  }

  render() {
    if (this.composer) {
      this.grade.uniforms.time.value = this.time;
      this.bloom.strength = 0.22 + this.env.night * 0.22;
      this.bloom.threshold = 0.95 - this.env.night * 0.1;
      this.composer.render();
    } else this.renderer.render(this.scene, this.camera);
  }
}

// ---------------- input ----------------
function createInput(getGame) {
  const keys = new Set();
  const pressed = new Set();
  const touch = { x: 0, y: 0, jump: false, run: false };
  const typing = () => getGame()?.playing;
  window.addEventListener('keydown', (e) => {
    if (!typing()) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  const canvas = $('view');
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    const g = getGame();
    if (!g?.playing) return;
    g.audio.start();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (e.pointerType === 'mouse') canvas.requestPointerLock?.()?.catch?.(() => {});
  });
  window.addEventListener('pointermove', (e) => {
    const g = getGame();
    if (!g?.playing || g.paused) return;
    if (document.pointerLockElement === canvas) g.rig.rotate(e.movementX * 0.0024, e.movementY * 0.002);
    else if (drag && e.pointerId === drag.id) {
      g.rig.rotate((e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.004);
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
  });
  const end = (e) => drag && e.pointerId === drag.id && (drag = null);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => {
    const g = getGame();
    if (g) g.rig.zoom = clamp(g.rig.zoom + Math.sign(e.deltaY) * 0.1, 0.6, 1.8);
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Touch: joystick and buttons.
  const stick = $('stick'), knob = $('knob');
  let stickId = null;
  const moveStick = (e) => {
    const r = stick.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const l = Math.hypot(x, y);
    if (l > 1) (x /= l), (y /= l);
    touch.x = Math.abs(x) < 0.12 ? 0 : x;
    touch.y = Math.abs(y) < 0.12 ? 0 : -y;
    knob.style.transform = `translate(${x * 36}px, ${y * 36}px)`;
  };
  stick.addEventListener('pointerdown', (e) => {
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    getGame()?.audio.start();
    moveStick(e);
  });
  stick.addEventListener('pointermove', (e) => e.pointerId === stickId && moveStick(e));
  const release = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    touch.x = touch.y = 0;
    knob.style.transform = '';
  };
  stick.addEventListener('pointerup', release);
  stick.addEventListener('pointercancel', release);
  for (const b of document.querySelectorAll('[data-key]')) {
    const code = b.dataset.key;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      getGame()?.audio.start();
      pressed.add(code);
      keys.add(code);
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => keys.delete(code));
  }

  const has = (...c) => c.some((k) => keys.has(k));
  const hit = (...c) => c.some((k) => pressed.has(k));
  return {
    pressed,
    hit,
    read() {
      const x = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0) || touch.x;
      const y = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0) || touch.y;
      const state = {
        x, y, touch: !!(touch.x || touch.y),
        run: has('ShiftLeft', 'ShiftRight'),
        jump: has('Space'),
        jumpPressed: hit('Space'),
        enterPressed: hit('KeyF'),
        actionPressed: hit('KeyE', 'Enter'),
        hornPressed: hit('KeyH'),
        switchPressed: hit('KeyQ'),
        radioPressed: hit('KeyR'),
      };
      pressed.clear();
      return state;
    },
  };
}

// ---------------- boot ----------------
async function boot() {
  try {
    await Promise.all([document.fonts.load('800 32px "Plus Jakarta Sans"'), document.fonts.load('32px "Bungee"')]);
  } catch {
    /* fall back to system fonts */
  }
  const saved = storage.get();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const hash = new URLSearchParams(location.hash.slice(1));
  const qualityName = hash.get('q') || saved.quality || (coarse ? 'low' : 'high');
  document.body.classList.toggle('touch', coarse);
  $('quality').value = qualityName;

  let game = null;
  const input = createInput(() => game);
  try {
    game = new Game(QUALITY[qualityName] ? qualityName : 'medium');
  } catch (err) {
    console.error(err);
    $('loading').textContent = 'Gagal memulai grafis 3D. Pakai browser terbaru dengan WebGL 2 aktif.';
    return;
  }
  $('loading').classList.add('hidden');
  $('start').classList.remove('hidden');
  if (game.done.size) $('start').textContent = 'Lanjutkan';
  $('reset').classList.toggle('hidden', !game.done.size);

  const start = () => {
    if (game.playing) return;
    game.audio.start();
    game.playing = true;
    game.traffic.clear();
    game.traffic.filled = false;
    game.rig.first = true;
    $('title').classList.add('hidden');
    $('hud').classList.remove('hidden');
    if (!game.done.has('pulang')) game.startMission(MISSIONS[0]);
    else game.ui.hint('Datangi penanda hijau (Raka) atau merah muda (Sari) untuk misi. M: peta.');
  };
  $('start').onclick = start;
  $('quality').onchange = (e) => {
    storage.set({ ...storage.get(), quality: e.target.value });
    location.hash = 'q=' + e.target.value;
    location.reload();
  };
  $('reset').onclick = () => {
    storage.set({ quality: qualityName });
    location.reload();
  };

  const overlay = (id) => !$(id).classList.contains('hidden');
  const toggleMap = () => {
    const open = !overlay('mapscreen');
    $('mapscreen').classList.toggle('hidden', !open);
    game.paused = open;
    if (open) {
      game.releasePointer();
      game.ui.drawBigMap();
    }
  };
  const togglePause = () => {
    const open = !overlay('pause');
    if (overlay('mapscreen')) return toggleMap();
    if (overlay('menu')) {
      $('menu').classList.add('hidden');
      game.paused = false;
      return;
    }
    $('pause').classList.toggle('hidden', !open);
    game.paused = open;
    if (open) {
      game.releasePointer();
      $('abort').classList.toggle('hidden', !game.mission);
      $('mission-list').innerHTML = '';
      for (const def of MISSIONS) {
        const li = document.createElement('li');
        const state = game.done.has(def.id) ? '✔' : available(def, game.done) ? '●' : '🔒';
        li.textContent = `${state} ${def.title} (${HEROES[def.hero].name})`;
        li.className = game.done.has(def.id) ? 'done' : '';
        $('mission-list').appendChild(li);
      }
    }
    game.audio.update({ vehicle: null, rain: 0, paused: open });
  };
  $('resume').onclick = togglePause;
  $('abort').onclick = () => {
    togglePause();
    game.endMission('Misi dibatalkan.');
  };
  $('unstuck').onclick = () => {
    togglePause();
    game.police.clear();
    game.player.teleport(PLACES.home.x, PLACES.home.z + 2, 0);
  };
  $('volume').oninput = (e) => game.audio.setVolume(+e.target.value);
  $('music').oninput = (e) => game.audio.setMusic(+e.target.value);
  $('station').innerHTML = STATIONS.map((s, i) => `<option value="${i}">${s.name}</option>`).join('');
  $('station').value = game.audio.station;
  $('station').onchange = (e) => (game.audio.station = +e.target.value);
  $('closemap').onclick = toggleMap;
  $('btn-map').onclick = toggleMap;
  $('btn-pause').onclick = togglePause;
  window.addEventListener('keydown', (e) => {
    if (!game.playing || e.repeat) return;
    if (e.code === 'KeyM') toggleMap();
    else if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.playing && !game.paused) togglePause();
  });

  let last = performance.now();
  let manual = false;
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (manual) return;
    if (!game.playing) game.attract(dt);
    else if (!game.paused) game.update(dt, input.read());
    else input.pressed.clear();
    game.render();
  };
  requestAnimationFrame(frame);

  // Hooks for automated testing.
  window.HJ = {
    game,
    start,
    manual: (on) => (manual = on),
    step(n = 1, dt = 1 / 30, keys = {}) {
      for (let i = 0; i < n; i++) game.update(dt, { x: 0, y: 0, ...keys });
    },
    render: () => game.render(),
  };
}

boot();
export { rupiah, G, matrix };
