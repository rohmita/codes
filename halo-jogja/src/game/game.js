// Inti permainan: menyatukan wilayah, pemain, kamera, misi, dan antarmuka.
import * as THREE from 'three';
import { Input } from '../core/input.js';
import { Audio, STATIONS } from '../core/audio.js';
import { Hud } from '../ui/hud.js';
import { drawMinimap, openBigMap, openTravel, busRide, openJournal, controlsHelp } from '../ui/map.js';
import { gamelanGame, batikGame } from '../ui/minigames.js';
import { Sky } from '../gfx/sky.js';
import { Post, PRESETS } from '../gfx/post.js';
import { setAniso } from '../gfx/textures.js';
import { human } from '../models.js';
import { buildCity } from '../world/city.js';
import { buildBorobudur } from '../world/borobudur.js';
import { buildPrambanan } from '../world/prambanan.js';
import { buildMerapi } from '../world/merapi.js';
import { buildParangtritis } from '../world/parangtritis.js';
import { Veh, Ped, Traffic, Police, populate, sidewalkPath } from '../sim/actors.js';
import { MISSIONS, Run, MissionFail, MissionAbort } from './missions.js';
import { setupCity, startOjek, stopOjek, updateOjek, cardMeshes, updatePickups, photoTargets, snap, startMasangin, updateMasangin } from './side.js';
import { PLACES, FACTS, CREATOR, PHOTO_SPOTS } from '../data.js';
import { clamp, damp, dampAngle, dist, rupiah, el } from '../util.js';

const BUILDERS = { city: buildCity, borobudur: buildBorobudur, prambanan: buildPrambanan, merapi: buildMerapi, paris: buildParangtritis };
const TOTAL_CARDS = 24;
const SAVE_KEY = 'haloJogja2';

const freshSave = () => ({
  v: 1, money: 20000, mission: 0, cards: [], visited: ['city'], facts: [], photos: [],
  stats: { quiz: 0, ojek: 0, gamelan: 0, batik: 0, masangin: false, litter: false, time: 0 },
  quality: matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700 ? 'hemat' : 'tinggi',
  muted: false,
});

function loadSave(hot) {
  const base = freshSave();
  let data = hot?.save;
  if (!data) {
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { /* simpanan opsional */ }
  }
  if (!data || data.v !== 1) return base;
  return { ...base, ...data, stats: { ...base.stats, ...data.stats } };
}

export class Game {
  constructor(root, hot) {
    this.root = root;
    this.save = loadSave(hot);
    this.album = {};
    try { this.album = JSON.parse(localStorage.getItem(SAVE_KEY + ':album')) || {}; } catch { /* opsional */ }

    const canvas = root.querySelector('#view');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    setAniso(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 1600);
    this.sky = new Sky(this.scene, this.renderer);
    this.post = new Post(this.renderer, this.scene, this.camera);

    const ui = root.querySelector('#ui');
    this.input = new Input(canvas, ui);
    this.audio = new Audio();
    this.audio.muted = this.save.muted;
    this.hud = new Hud(this, ui);
    this.police = new Police(this);

    this.missionDefs = MISSIONS;
    this.totalCards = TOTAL_CARDS;
    this.regions = {};
    this.state = {};
    this.blips = [];
    this.marker = null;
    this.run = null;
    this.fails = 0;
    this.health = 100;
    this.hurtAt = 0;
    this.impact = 0;
    this.shakeAmt = 0;
    this.camYaw = Math.PI;
    this.camPitch = 0.26;
    this.camZoom = 1;
    this.lookIdle = 9;
    this.clock = 0;
    this.sky.time = 15.3;
    this.weatherT = 90;

    this.makePlayer();
    this.makeBeacon();
    this.flashEl = el('div', 'flash');
    ui.append(this.flashEl);
    this.lights = [0, 1, 2, 3].map(() => {
      const l = new THREE.PointLight(0xffa850, 0, 22, 1.6);
      this.scene.add(l);
      return l;
    });

    this.regionId = null;
    this.enterRegion('city');
    this.post.apply(this.save.quality, this.sky.sun);
    addEventListener('resize', () => {
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
      this.post.resize();
    });
    addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.persist();
        this.audio.ctx?.suspend().catch(() => {});
      } else this.audio.ctx?.resume().catch(() => {});
    });
    this.showTitle();
    this.last = performance.now();
    this.renderer.setAnimationLoop((t) => this.frame(t));
  }

  // ---------------- wilayah ----------------
  getRegion(id) {
    if (this.regions[id]) return this.regions[id];
    const R = BUILDERS[id](this);
    this.regions[id] = R;
    if (id === 'city') setupCity(this, R);
    photoTargets(this, R);
    cardMeshes(this, R);
    const st = (this.state[id] = { vehicles: [], peds: [], traffic: null });
    for (const spec of R.parking) st.vehicles.push(new Veh(R, spec));
    if (id === 'city') {
      st.peds = populate(R, 46, sidewalkPath);
      st.traffic = new Traffic(R, 22);
    } else {
      const around = {
        borobudur: (r) => { const x = r.range(40, 80), z = r.pick([-1, 1]) * r.range(8, 30); return [[x, z], [x - r.range(0, 8), z + r.range(-14, 14)]]; },
        prambanan: (r) => { const x = r.range(56, 82), z = r.range(-30, 30); return [[x, z], [x + r.range(-10, 10), z + r.range(-16, 16)]]; },
        merapi: (r) => { const x = r.range(-44, -24), z = r.range(96, 104); return [[x, z], [x + r.range(-6, 6), z + r.range(-4, 4)]]; },
        paris: (r) => { const x = r.range(-20, 90), z = r.range(2, 44); return [[x, z], [x + r.range(-18, 18), z + r.range(-8, 8)]]; },
      };
      st.peds = populate(R, id === 'merapi' ? 5 : 14, around[id]);
    }
    return R;
  }

  enterRegion(id, at) {
    this.police.clear();
    if (this.region) this.scene.remove(this.region.group);
    if (this.player.vehicle) this.exitVehicle(true);
    const R = this.getRegion(id);
    this.regionId = id;
    this.region = R;
    this.scene.add(R.group);
    R.group.add(this.player.mesh);
    const s = at || (this.started ? R.halteSpot : null) || R.spawn;
    this.place(s.x, s.z, s.yaw);
    this.sky.ash = 0;
    this.refreshGiver();
  }

  place(x, z, yaw = this.player.yaw) {
    const p = this.player;
    Object.assign(p, { x, z, yaw, vy: 0, speed: 0 });
    p.y = this.region.heightAt(x, z);
    p.mesh.position.set(x, p.y, z);
    p.mesh.rotation.y = yaw;
    this.camYaw = yaw;
  }
  teleport(x, z, yaw) {
    if (this.player.vehicle) this.exitVehicle(true);
    this.place(x, z, yaw);
  }

  // ---------------- pelaku ----------------
  vehicles(id = this.regionId) { this.getRegion(id); return this.state[id].vehicles; }
  spawnVeh(id, spec) {
    const R = this.getRegion(id);
    const v = new Veh(R, spec);
    this.state[id].vehicles.push(v);
    return v;
  }
  removeVeh(id, v) {
    if (this.player.vehicle === v) this.exitVehicle(true);
    v.remove();
    const a = this.state[id].vehicles;
    const i = a.indexOf(v);
    if (i >= 0) a.splice(i, 1);
  }
  addActor(id, p) { this.getRegion(id); this.state[id].peds.push(p); }
  removeActor(id, p) {
    p.remove();
    const a = this.state[id].peds;
    const i = a.indexOf(p);
    if (i >= 0) a.splice(i, 1);
  }

  makePlayer() {
    const mesh = human({ shirt: '#27405c', pants: '#2f2a26', head: 'hair', skin: '#b9825a', batikKind: 'parang' });
    this.player = { x: 0, y: 0, z: 0, yaw: 0, vy: 0, speed: 0, vehicle: null, mesh };
  }
  playerPos() {
    const v = this.player.vehicle;
    return v ? { x: v.x, y: v.y, z: v.z } : this.player;
  }
  playerSpeed() { return this.player.vehicle ? Math.abs(this.player.vehicle.speed) : this.player.speed; }

  enterVehicle(v) {
    const p = this.player;
    p.vehicle = v;
    v.driver = 'player';
    v.speed = 0;
    if (v.spec.seat) {
      v.mesh.add(p.mesh);
      const [x, y, z] = v.spec.seat;
      p.mesh.position.set(x, v.spec.pose === 'sit' ? y - 0.3 : y - 0.02, z);
      p.mesh.rotation.set(0, 0, 0);
      p.mesh.visible = true;
    } else p.mesh.visible = false;
    this.camYaw = v.yaw;
    this.audio.sfx('door');
  }
  exitVehicle(force) {
    const p = this.player, v = p.vehicle;
    if (!v) return;
    if (!force && Math.abs(v.speed) > 6) return this.hud.toast('Pelankan dulu sebelum turun.');
    const R = v.region;
    let x = v.x, z = v.z;
    for (const side of [1, -1, 0]) {
      const d = v.radius + 0.7;
      const q = { x: v.x + Math.cos(v.yaw) * d * side - (side ? 0 : v.fx * (v.spec.len + 1)), z: v.z - Math.sin(v.yaw) * d * side - (side ? 0 : v.fz * (v.spec.len + 1)) };
      x = q.x;
      z = q.z;
      if (!R.collide({ ...q }, 0.4, v.y) && Math.abs(R.heightAt(q.x, q.z) - v.y) < 1) break;
    }
    p.vehicle = null;
    v.driver = null;
    v.speed = 0;
    this.region.group.add(p.mesh);
    p.mesh.visible = true;
    this.place(x, z, v.yaw);
    this.audio.sfx('door');
  }
  nearestVehicle() {
    const p = this.player;
    let best = null, bd = 1e9;
    for (const v of this.state[this.regionId].vehicles) {
      if (v.driver || !v.mesh.visible) continue;
      const d = dist(p.x, p.z, v.x, v.z) - v.spec.len;
      if (d < 1.9 && d < bd && Math.abs(p.y - v.y) < 2) { best = v; bd = d; }
    }
    return best;
  }

  // ---------------- kejadian ----------------
  earn(n, quiet) {
    this.save.money = Math.max(0, this.save.money + n);
    if (!quiet && n > 0) this.audio.sfx('coin');
  }
  unlockFact(key) {
    if (!FACTS[key] || this.save.facts.includes(key)) return;
    this.save.facts.push(key);
    this.hud.toast(`Buku Jejak: "${FACTS[key][0]}" terbuka (J)`);
    this.persist();
  }
  readFact(key) {
    this.unlockFact(key);
    this.hud.fact(key);
  }
  eat(item, price, fact) {
    if (this.save.money < price) return this.hud.toast('Uangmu kurang. Selesaikan misi atau ngojek dulu.', 'bad');
    this.save.money -= price;
    this.health = Math.min(100, this.health + 45);
    this.audio.sfx('coin');
    this.hud.toast(`Nikmat! ${item} memulihkan tenaga.`, 'good');
    this.unlockFact(fact);
  }
  hurt(n, reason) {
    if (this.health <= 0) return;
    this.health -= n;
    this.hurtAt = this.clock;
    this.flashEl.className = 'flash red';
    clearTimeout(this.flashT);
    this.flashT = setTimeout(() => { this.flashEl.className = 'flash'; }, 140);
    if (this.health > 0) return;
    this.health = 100;
    this.audio.sfx('fail');
    if (this.run) this.run.fail(reason);
    else {
      this.police.clear();
      this.teleport(this.region.spawn.x, this.region.spawn.z, this.region.spawn.yaw);
      this.hud.toast(`${reason} Kamu dibantu warga dan sudah pulih.`, 'bad');
    }
  }
  flash() {
    this.flashEl.className = 'flash white';
    clearTimeout(this.flashT);
    this.flashT = setTimeout(() => { this.flashEl.className = 'flash'; }, 110);
  }
  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); }
  takeImpact() {
    const i = this.impact;
    this.impact = 0;
    return i;
  }
  vandal() {
    this.hud.toast('Jangan panjat atau sentuh stupa! Batu berumur 1.200 tahun bisa aus dan rusak.', 'bad');
    this.police.add(2, 'Melanggar aturan cagar budaya!');
    this.unlockFact('restorasi');
  }
  busted() {
    const fine = Math.min(this.save.money, this.police.stars * 10000);
    this.save.money -= fine;
    this.police.clear();
    this.audio.sfx('fail');
    if (this.ojek) stopOjek(this);
    if (this.regionId !== 'city') this.enterRegion('city');
    const s = this.region.policeStation;
    this.teleport(s.x, s.z, s.yaw);
    this.hud.banner('DITANGKAP', fine ? `Denda ${rupiah(fine)}. Tertib di jalan, ya.` : 'Kali ini cukup teguran.', 'bad');
    this.run?.fail('Kamu ditangkap polisi.');
    this.persist();
  }
  punch() {
    if (this.player.vehicle || this.clock < (this.punchAt || 0)) return;
    this.punchAt = this.clock + 0.38;
    const p = this.player;
    p.mesh.userData.punch();
    this.audio.sfx('punch');
    const facing = (o, max) => dist(p.x, p.z, o.x, o.z) < max && Math.cos(Math.atan2(o.x - p.x, o.z - p.z) - p.yaw) > 0.2;
    if (this.brawl && this.punchTargets) {
      // bidik otomatis ke lawan terdekat
      const t = this.punchTargets.filter((o) => o.hp > 0 && dist(p.x, p.z, o.x, o.z) < 2.6).sort((a, b) => dist(p.x, p.z, a.x, a.z) - dist(p.x, p.z, b.x, b.z))[0];
      if (!t) return;
      p.yaw = Math.atan2(t.x - p.x, t.z - p.z);
      t.hp--;
      t.stun = 0.55;
      t.x += Math.sin(p.yaw) * 0.6;
      t.z += Math.cos(p.yaw) * 0.6;
      this.audio.sfx('hit');
      this.shake(0.2);
      return;
    }
    for (const o of this.state[this.regionId].peds) {
      if (o.fall > 0 || !o.path || !facing(o, 1.8)) continue;
      o.knock(Math.sin(p.yaw) * 4, Math.cos(p.yaw) * 4);
      this.police.add(1, 'Memukul warga!');
      return;
    }
    if (this.police.units.some((u) => facing(u, 2.2))) this.police.add(1, 'Melawan petugas!');
  }

  // ---------------- perjalanan ----------------
  openTravel() { openTravel(this); }
  async travelTo(id, mode) {
    if (id === this.regionId || this.traveling) return;
    this.traveling = true;
    if (this.ojek) stopOjek(this);
    if (this.player.vehicle) this.exitVehicle(true);
    if (mode === 'bus') await busRide(this, this.regionId, id);
    this.enterRegion(id);
    if (!this.save.visited.includes(id)) this.save.visited.push(id);
    this.traveling = false;
    this.hud.banner(PLACES[id].name.toUpperCase(), PLACES[id].km ? `± ${PLACES[id].km} km dari pusat kota` : 'Sugeng rawuh');
    this.persist();
  }

  // ---------------- kegiatan ----------------
  async playGamelan() {
    const score = await gamelanGame(this);
    if (score >= 55) {
      const pay = this.save.stats.gamelan ? 5000 : 20000;
      this.earn(pay);
      this.hud.toast(`Penampilan ${score}% · honor ${rupiah(pay)}`, 'good');
    } else if (score) this.hud.toast(`Ketepatan ${score}%. Butuh 55% untuk honor.`);
    this.save.stats.gamelan = Math.max(this.save.stats.gamelan, score);
    this.unlockFact('gamelan');
    this.persist();
  }
  async playBatik() {
    const score = await batikGame(this);
    if (score >= 55) {
      const pay = this.save.stats.batik ? 5000 : 25000;
      this.earn(pay);
      this.hud.toast(`Kainmu bernilai ${score}% · terjual ${rupiah(pay)}`, 'good');
    } else if (score) this.hud.toast(`Nilai ${score}%. Coba rapikan lagi (butuh 55%).`);
    this.save.stats.batik = Math.max(this.save.stats.batik, score);
    this.unlockFact('batik');
    if (score) await this.hud.quiz('batik', 5000);
    this.persist();
  }
  startMasangin() { startMasangin(this); }

  // ---------------- misi ----------------
  setMarker(m) { this.marker = m; }
  get mission() { return MISSIONS[this.save.mission]; }
  get busy() { return !!(this.hud.talk || this.hud.modalOpen || this.traveling || this.onTitle); }
  get noTravel() { return this._noTravel; }
  set noTravel(v) { this._noTravel = v; }

  refreshGiver() {
    if (this.giver) {
      this.removeActor(this.giver.region, this.giver.ped);
      this.giver.remove();
      this.giver = null;
    }
    const def = this.mission;
    if (!def || this.run || def.giver.region !== this.regionId) return;
    const g = def.giver, R = this.region;
    const ped = new Ped(R, human(g.look), g.x, g.z, g.yaw);
    this.addActor(R.id, ped);
    const action = R.action({ x: g.x, z: g.z, r: 3.4, priority: 2, label: `Bicara dengan ${g.name}`, when: () => !this.run && !this.ojek, use: () => this.startMission() });
    this.giver = { region: R.id, ped, remove: () => { const i = R.actions.indexOf(action); if (i >= 0) R.actions.splice(i, 1); } };
  }

  async startMission(retry = false) {
    const def = this.mission;
    if (!def || this.run) return;
    for (const id of Object.keys(this.state)) {
      for (const v of this.state[id].vehicles) {
        if (v.tag && v !== this.player.vehicle) { v.x = v.home.x; v.z = v.home.z; v.yaw = v.home.yaw; v.speed = 0; v.y = v.region.heightAt(v.x, v.z); v.sync(); }
      }
    }
    const run = (this.run = new Run(this, def, this.fails >= 2, retry));
    this.refreshGiver();
    if (run.assist) this.hud.toast('Bantuan aktif: tantangan sedikit diringankan.', 'good');
    this.hud.banner(def.title.toUpperCase(), def.brief);
    try {
      await def.run(run);
      run.alive();
      run.end();
      this.run = null;
      this.fails = 0;
      this.save.mission++;
      this.earn(def.reward, true);
      this.audio.sfx('win');
      this.health = 100;
      this.hud.banner('MISI SELESAI', `${def.title} · +${rupiah(def.reward)}`, 'good');
      this.persist();
      this.refreshGiver();
      if (!this.mission) setTimeout(() => this.showEnding(), 4200);
    } catch (e) {
      if (e instanceof MissionAbort) return;
      run.end();
      this.run = null;
      if (!(e instanceof MissionFail)) {
        console.error(e);
        this.hud.toast('Misi terhenti karena galat.', 'bad');
        return this.refreshGiver();
      }
      this.fails++;
      this.audio.sfx('fail');
      this.hud.close();
      const pick = await this.hud.choose('Misi gagal', e.message, ['Coba lagi', 'Nanti saja']);
      this.health = 100;
      this.police.clear();
      if (pick === 0) {
        this.restartAtGiver();
        this.startMission(true);
      } else this.refreshGiver();
    }
  }
  restartAtGiver() {
    const g = this.mission.giver;
    if (g.region !== this.regionId) this.enterRegion(g.region);
    this.teleport(g.x + Math.sin(g.yaw) * 2, g.z + Math.cos(g.yaw) * 2, g.yaw + Math.PI);
  }
  abortMission() {
    if (!this.run) return;
    this.run.end();
    this.run = null;
    this.refreshGiver();
    this.hud.toast('Misi dibatalkan. Temui pemberi misi untuk mengulang.');
  }

  // Penanda tujuan di wilayah ini (atau halte bila tujuan di wilayah lain).
  markerHere() {
    let m = this.marker;
    if (!m && !this.run && !this.ojek && this.mission) m = { region: this.mission.giver.region, x: this.mission.giver.x, z: this.mission.giver.z };
    if (!m) return null;
    if (m.region === this.regionId) return m;
    const h = this.region.halteSpot;
    return { region: this.regionId, x: h.x, z: h.z, remote: m.region };
  }

  makeBeacon() {
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 26, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    beam.position.y = 13;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.09, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffd21f' }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 4), new THREE.MeshBasicMaterial({ color: '#ffd21f' }));
    arrow.rotation.x = Math.PI;
    g.add(beam, ring, arrow);
    g.userData = { arrow, ring };
    this.beacon = g;
    this.scene.add(g);
  }

  persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
      localStorage.setItem(SAVE_KEY + ':album', JSON.stringify(this.album));
    } catch { /* simpanan opsional */ }
  }

  // ---------------- layar ----------------
  showTitle() {
    this.onTitle = true;
    this.hud.show(false);
    this.sky.time = 18.45;
    const cont = this.save.mission > 0 || this.save.cards.length > 0;
    const t = el('div', 'title', `
      <div class="wrap">
        <h1>Halo,<br>Jogja! <em>2</em></h1>
        <h3>Jejak Warisan</h3>
        <p>Arca hilang satu per satu. Raka, kurir warung gudeg, menyusurinya dari Malioboro ke Borobudur, Prambanan, Merapi, sampai pantai selatan.</p>
        <div class="row">
          <button class="btn play">${cont ? 'Lanjutkan' : 'Main'}</button>
          <div class="seg">${Object.keys(PRESETS).map((k) => `<button data-q="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
          <button class="btn ghost help">Cara main</button>
          ${cont ? '<button class="btn ghost new">Mulai baru</button>' : ''}
        </div>
      </div>
      <span class="credit">karya ${CREATOR}</span>`);
    this.hud.root.append(t);
    const sync = () => t.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.q === this.save.quality));
    sync();
    t.querySelector('.seg').onclick = (e) => {
      const q = e.target.dataset.q;
      if (!q) return;
      this.save.quality = q;
      this.post.apply(q, this.sky.sun);
      sync();
      this.persist();
    };
    t.querySelector('.help').onclick = () => {
      this.hud.open(`<h2>Cara main</h2>${controlsHelp()}<button class="btn" data-close>Tutup</button>`, { cls: 'wide' }).querySelector('[data-close]').onclick = () => this.hud.close();
    };
    const begin = () => {
      t.remove();
      this.onTitle = false;
      this.started = true;
      this.audio.start();
      this.hud.show(true);
      this.sky.time = 15.3;
      this.place(this.region.spawn.x, this.region.spawn.z, this.region.spawn.yaw);
      if (this.save.mission === 0) {
        this.hud.dialog('Raka', ['Pulang. Tabungan tinggal receh, tapi Bu Lastri masih mau menampung.', 'Ikuti tanda ! di minimap. Temui Bu Lastri di warung.']);
      }
    };
    t.querySelector('.play').onclick = begin;
    t.querySelector('.new')?.addEventListener('click', async () => {
      const pick = await this.hud.choose('Mulai baru?', 'Semua kemajuan yang tersimpan akan dihapus.', ['Batal', 'Hapus & mulai']);
      if (pick !== 1) return;
      const q = this.save.quality;
      this.save = { ...freshSave(), quality: q };
      this.album = {};
      for (const R of Object.values(this.regions)) R.cardMeshes?.forEach((m) => { m.visible = true; });
      this.persist();
      this.refreshGiver();
      begin();
    });
    this.titleEl = t;
  }

  showPause() {
    const p = this.hud.open(`<h2>Jeda</h2>
      <div class="opts col">
        <button class="btn" data-a="resume">Lanjut main</button>
        <button class="btn ghost" data-a="help">Cara main</button>
        <button class="btn ghost" data-a="sound">Suara: ${this.save.muted ? 'mati' : 'nyala'}</button>
        ${this.run ? '<button class="btn ghost" data-a="restart">Ulangi misi</button><button class="btn ghost" data-a="abort">Batalkan misi</button>' : ''}
        <button class="btn ghost" data-a="stuck">Lepaskan dari macet</button>
      </div>
      <div class="seg">${Object.keys(PRESETS).map((k) => `<button data-q="${k}" class="${k === this.save.quality ? 'on' : ''}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
      <p class="credit">Halo, Jogja! 2 · karya ${CREATOR} · cerita fiksi, peta tafsir bebas</p>`);
    p.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { a, q } = b.dataset;
      if (q) {
        this.save.quality = q;
        this.post.apply(q, this.sky.sun);
        this.persist();
        return this.showPause();
      }
      p.onclick = null;
      this.hud.close();
      if (a === 'help') this.hud.open(`<h2>Cara main</h2>${controlsHelp()}<button class="btn" data-close>Tutup</button>`, { cls: 'wide' }).querySelector('[data-close]').onclick = () => this.hud.close();
      if (a === 'sound') { this.save.muted = !this.save.muted; this.audio.setMuted(this.save.muted); this.persist(); }
      if (a === 'restart') { this.abortMission(); this.restartAtGiver(); this.startMission(true); }
      if (a === 'abort') this.abortMission();
      if (a === 'stuck') {
        const s = this.region.halteSpot;
        this.teleport(s.x, s.z, s.yaw);
        this.police.clear();
      }
    };
  }

  showEnding() {
    this.audio.sfx('win');
    this.fireworks(10);
    const s = this.save, m = Math.round(s.stats.time / 60);
    this.hud.open(`<small>Tamat</small><h2>Topeng Panji pulang</h2>
      <p>Raka menuntaskan sepuluh misi dalam ${m} menit. Kota masih terbuka: kumpulkan Kartu Budaya, lengkapi album foto, dan ngojek.</p>
      <ul><li>Uang: <b>${rupiah(s.money)}</b></li><li>Catatan sejarah & budaya: <b>${s.facts.length}/${Object.keys(FACTS).length}</b></li><li>Kartu Budaya: <b>${s.cards.length}/${TOTAL_CARDS}</b></li><li>Foto: <b>${s.photos.length}/${PHOTO_SPOTS.length}</b></li><li>Jawaban kuis benar: <b>${s.stats.quiz}</b></li></ul>
      <p class="credit">Halo, Jogja! 2 · Jejak Warisan · karya ${CREATOR}</p><button class="btn" data-close>Jelajah bebas</button>`).querySelector('[data-close]').onclick = () => this.hud.close();
  }

  togglePhoto(on = !this.photo) {
    if (on === !!this.photo) return;
    if (!on) {
      this.photo.el.remove();
      this.photo = null;
      this.hud.show(true);
      this.player.mesh.visible = !this.player.vehicle || !!this.player.vehicle.spec.seat;
      this.camera.fov = 62;
      this.camera.updateProjectionMatrix();
      return;
    }
    const e = el('div', 'viewfinder', '<i></i><p>Geser untuk membidik · roda untuk zoom</p><div><button class="btn snap">Jepret (E)</button><button class="btn ghost quit">Keluar (P)</button></div>');
    this.hud.root.append(e);
    e.querySelector('.snap').onclick = () => this.input.hit.add('use');
    e.querySelector('.quit').onclick = () => this.input.hit.add('photo');
    this.hud.show(false);
    this.photo = { el: e, yaw: this.camYaw, pitch: 0.08, fov: 55 };
    this.player.mesh.visible = false;
  }

  fireworks(n) {
    const colors = ['#ff4d6d', '#ffd21f', '#35e0ff', '#8cff6a', '#ff8a3c'];
    const base = this.playerPos();
    for (let k = 0; k < n; k++) {
      setTimeout(() => {
        const N = 120, pos = new Float32Array(N * 3), vel = [];
        const c = new THREE.Vector3(base.x + (Math.random() - 0.5) * 40, 16 + Math.random() * 14, base.z + (Math.random() - 0.5) * 40);
        for (let i = 0; i < N; i++) {
          c.toArray(pos, i * 3);
          vel.push(new THREE.Vector3().randomDirection().multiplyScalar(6 + Math.random() * 5));
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const m = new THREE.PointsMaterial({ color: new THREE.Color(colors[k % 5]).multiplyScalar(2.5), size: 0.45, transparent: true, depthWrite: false });
        const pts = new THREE.Points(g, m);
        this.scene.add(pts);
        this.audio.sfx('firework');
        (this.sparks ||= []).push({ pts, vel, life: 1.9 });
      }, k * 380);
    }
  }

  // ---------------- putaran ----------------
  frame(now) {
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    this.tick(dt);
    this.post.render(this.sky.night);
  }

  tick(dt) {
    const input = this.input;
    input.poll(dt);
    if (this.onTitle) return this.titleTick(dt);
    const hud = this.hud;
    hud.typing(dt);

    // tombol saat panel / dialog terbuka
    if (hud.modalOpen) {
      if ((input.take('pause') || input.take('map') || input.take('journal')) && !hud.locked) hud.close();
      input.endFrame();
      return;
    }
    if (this.traveling) return input.endFrame();
    if (hud.talk) {
      if (input.take('use') || input.take('jump')) hud.advance();
      input.take('punch');
    }
    if (!hud.talk) {
      if (input.take('pause')) { if (this.photo) this.togglePhoto(false); else this.showPause(); }
      if (input.take('map') && !this.photo && !this.masangin) openBigMap(this);
      if (input.take('journal') && !this.photo && !this.masangin) openJournal(this);
      if (input.take('photo') && !this.masangin) this.togglePhoto();
      if (input.take('radio')) hud.toast('📻 ' + this.audio.cycleStation());
    }

    this.clock += dt;
    this.save.stats.time += dt;
    const R = this.region, st = this.state[this.regionId], sky = this.sky;
    sky.time = this.timeLock ?? (sky.time + dt / 40) % 24;
    this.weather(dt);

    const frozen = !!hud.talk;
    if (this.photo) this.photoTick(dt);
    else if (!updateMasangin(this, dt)) this.control(dt, frozen);

    // dunia
    const p = this.playerPos();
    const obstacles = st.vehicles.concat(st.traffic ? st.traffic.cars : [], this.police.units, this.player.vehicle ? [] : [this.player]);
    st.traffic?.update(dt, obstacles, p);
    for (const q of st.peds) {
      const far = Math.abs(q.x - p.x) > 95 || Math.abs(q.z - p.z) > 95;
      q.mesh.visible = !far && !q.hidden;
      if (!far) q.update(dt, this.clock);
    }
    this.collisions(dt);
    if (!frozen) this.police.update(dt);
    R.update(dt, this.clock);
    this.run?.update(dt);
    if (!frozen) updateOjek(this, dt);
    updatePickups(this);
    if (this.health < 100 && this.clock - this.hurtAt > 6) this.health = Math.min(100, this.health + dt * 3);

    if (!this.photo) this.updateCamera(dt);
    this.effects(dt);
    this.updateHud(dt);
    this.saveT = (this.saveT || 0) + dt;
    if (this.saveT > 8) { this.saveT = 0; this.persist(); }
    input.endFrame();
  }

  titleTick(dt) {
    this.clock += dt;
    const R = this.region, st = this.state.city;
    const a = Math.sin(this.clock * 0.06) * 0.16;
    this.camera.position.set(5.5 + a * 14, 4.2, -144 + Math.sin(this.clock * 0.045) * 4);
    this.camera.lookAt(-5 - (innerWidth < 700 ? -4 : 3), 6.2, -180);
    st.traffic.update(dt, st.traffic.cars, this.camera.position);
    for (const q of st.peds) if (Math.abs(q.z + 160) < 70) q.update(dt, this.clock);
    R.update(dt, this.clock);
    this.sky.update(dt, new THREE.Vector3(0, 0, -160), this.camera, R.backdrop);
    this.streetLights(new THREE.Vector3(0, 0, -168));
    this.beacon.visible = false;
    if (this.hud.modalOpen && this.input.take('pause') && !this.hud.locked) this.hud.close();
    this.input.endFrame();
  }

  weather(dt) {
    this.weatherT -= dt;
    if (this.weatherT > 0) return;
    const raining = this.sky.rainTarget > 0;
    if (raining || this.run || this.regionId === 'merapi') {
      this.sky.rainTarget = 0;
      this.weatherT = 140 + Math.random() * 160;
    } else {
      this.sky.rainTarget = 0.85;
      this.weatherT = 45 + Math.random() * 30;
      this.hud.toast('Hujan turun. Jalan licin, lampu kota terpantul.');
    }
  }

  control(dt, frozen) {
    const input = this.input, p = this.player, R = this.region;
    const ax = frozen ? { x: 0, y: 0 } : input.axis();
    if (Math.abs(input.lookX) + Math.abs(input.lookY) > 1) this.lookIdle = 0;
    else this.lookIdle += dt;
    this.camYaw -= input.lookX * 0.0052;
    this.camPitch = clamp(this.camPitch + input.lookY * 0.0032, -0.12, 1.15);
    this.camZoom = clamp(this.camZoom + input.zoom * 0.1, 0.6, 2.1);

    // aksi terdekat
    let action = null, best = 1e9;
    const pos = this.playerPos();
    if (!frozen) {
      for (const a of R.actions) {
        const d = dist(pos.x, pos.z, a.x, a.z) - (a.priority || 0) * 10;
        if (d < best && dist(pos.x, pos.z, a.x, a.z) < a.r + (p.vehicle ? 1.5 : 0) && (a.y === null || Math.abs(pos.y - a.y) < 1.6) && a.when()) { action = a; best = d; }
      }
    }
    const near = !p.vehicle && !frozen ? this.nearestVehicle() : null;
    if (action) this.hud.prompt(action.label);
    else if (near) this.hud.prompt(`Naik ${near.spec.name}`, 'F', 'car');
    else if (p.vehicle && Math.abs(p.vehicle.speed) < 1) this.hud.prompt('Turun', 'F', 'car');
    else this.hud.prompt(null);

    if (!frozen) {
      if (input.take('use')) {
        if (action) { this.audio.sfx('click'); action.use(); }
        else if (near) this.enterVehicle(near);
      }
      if (input.take('car')) {
        if (p.vehicle) this.exitVehicle();
        else if (near) this.enterVehicle(near);
        else if (action) action.use();
      }
      if (input.take('punch')) this.punch();
      if (input.take('horn') && p.vehicle) this.audio.sfx('horn');
    }

    const v = p.vehicle;
    if (v) {
      const hb = !frozen && input.down('jump');
      v.drive(dt, ax.y, -ax.x, hb || frozen, input.down('run'));
      const impact = v.move(dt);
      if (impact > 3) {
        this.impact = Math.max(this.impact, impact);
        if (impact > 6) {
          this.audio.sfx('hit');
          this.shake(Math.min(0.6, impact * 0.03));
          if (impact > 14) this.hurt(Math.min(20, impact), 'Kecelakaan.');
        }
      }
      p.x = v.x;
      p.z = v.z;
      p.y = v.y;
      p.yaw = v.yaw;
      p.mesh.userData.animate(dt, 0, v.spec.pose || 'sit');
      if (v.type === 'becak' || v.type === 'gowes') {
        // kayuhan
        this.pedal = (this.pedal || 0) + v.speed * dt * 2;
        const legs = p.mesh.children[0].children;
        legs[legs.length - 2].rotation.x = -1.2 + Math.sin(this.pedal) * 0.35;
        legs[legs.length - 1].rotation.x = -1.2 - Math.sin(this.pedal) * 0.35;
      }
      return;
    }

    // jalan kaki
    const len = Math.hypot(ax.x, ax.y);
    const speed = len > 0.1 ? (input.down('run') ? 8.6 : 4.8) * Math.min(1, len) : 0;
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw);
    const inSea = R.id === 'paris' && p.z > 58;
    let dx = 0, dz = 0;
    if (speed) {
      dx = (fx * ax.y - fz * ax.x) / len;
      dz = (fz * ax.y + fx * ax.x) / len;
      p.yaw = dampAngle(p.yaw, Math.atan2(dx, dz), 14, dt);
      if (this.lookIdle > 1.2 && ax.y > -0.2) this.camYaw = dampAngle(this.camYaw, p.yaw, 1.1, dt);
    }
    const sp = speed * (inSea ? 0.45 : 1);
    p.speed = damp(p.speed, sp, 14, dt);
    const next = { x: p.x + dx * p.speed * dt, z: p.z + dz * p.speed * dt };
    if (inSea && p.x > -24 && p.x < 6 && p.z > 62) {
      // arus balik menyeret ke tengah; keluar dengan bergerak sejajar pantai
      next.z += dt * 3.6;
      if (this.clock > (this.ripT || 0)) {
        this.ripT = this.clock + 4;
        this.hud.toast('Arus balik! Jangan lawan ke pantai. Berenang SEJAJAR pantai (ke kiri/kanan).', 'bad');
        this.unlockFact('rip');
      }
      next.z = Math.max(next.z, p.z + 0.6 * dt);
    }
    R.collide(next, 0.4, p.y);
    const can = (x, z) => {
      const h = R.heightAt(x, z);
      return h - p.y < 0.62 && (p.y - h < 1.25 || inSea);
    };
    if (can(next.x, next.z)) { p.x = next.x; p.z = next.z; }
    else if (can(next.x, p.z)) p.x = next.x;
    else if (can(p.x, next.z)) p.z = next.z;
    let ground = R.heightAt(p.x, p.z);
    if (R.id === 'paris') ground = Math.max(ground, -0.95);
    const onGround = p.y <= ground + 0.05;
    if (!frozen && input.take('jump') && onGround) p.vy = 5.2;
    p.vy -= 14 * dt;
    p.y += p.vy * dt;
    if (p.y <= ground || (onGround && p.vy <= 0 && p.y - ground < 0.7)) {
      p.y = ground;
      p.vy = 0;
    }
    p.mesh.position.set(p.x, p.y, p.z);
    p.mesh.rotation.y = p.yaw;
    p.mesh.userData.animate(dt, p.speed, 'walk');
    if (p.speed > 1 && onGround) {
      this.stepT = (this.stepT || 0) + p.speed * dt;
      if (this.stepT > 1.9) {
        this.stepT = 0;
        this.audio.noise({ dur: 0.05, vol: 0.05, freq: inSea ? 2200 : 500 });
      }
    }
  }

  collisions(dt) {
    const st = this.state[this.regionId], pv = this.player.vehicle, p = this.player;
    const movers = st.vehicles.concat(st.traffic ? st.traffic.cars : [], this.police.units.filter((u) => u instanceof Veh));
    if (pv) {
      const speed = Math.abs(pv.speed);
      for (const o of movers) {
        if (o === pv || o.ghost || !o.mesh.visible) continue;
        const dx = pv.x - o.x, dz = pv.z - o.z, d = Math.hypot(dx, dz);
        const min = (pv.radius + pv.spec.len + o.radius + o.spec.len) * 0.55;
        if (d >= min || d < 0.01) continue;
        const hitDir = Math.sign(pv.speed);
        pv.x += (dx / d) * (min - d);
        pv.z += (dz / d) * (min - d);
        if (speed > 3) {
          this.impact = Math.max(this.impact, speed * 0.7);
          this.audio.sfx('hit');
          this.shake(Math.min(0.5, speed * 0.02));
          if (o.driver === 'ai') {
            // kendaraan lain tersenggol ke pinggir, pemain tetap melaju pelan
            const push = dx * o.fz - dz * o.fx > 0 ? -1 : 1;
            o.x += o.fz * push * (this.chase ? 2 : 0.8);
            o.z -= o.fx * push * (this.chase ? 2 : 0.8);
            o.speed = 0;
            pv.speed *= this.chase ? 0.8 : 0.35;
          } else pv.speed *= -0.2;
          // hanya dianggap menabrak bila pemain yang menghantam dengan kencang
          if (o.driver === 'police') { if (speed > 8 && -(dx * pv.fx + dz * pv.fz) * hitDir > 0) this.police.add(1, 'Menabrak polisi!'); }
          else if (speed > 11 && o.driver === 'ai') this.police.add(1, 'Tabrak lari!');
        }
      }
      for (const q of st.peds) {
        // warga menyingkir bila melihat kendaraan datang
        if (q.path && !q.sees && q.fall <= 0 && speed > 2) {
          const dx = q.x - pv.x, dz = q.z - pv.z;
          const along = (dx * pv.fx + dz * pv.fz) * Math.sign(pv.speed);
          const side = dx * pv.fz - dz * pv.fx;
          const room = pv.radius + 1;
          if (along > 0 && along < 3 + speed * 0.55 && Math.abs(side) < room) {
            const step = (side < 0 ? -1 : 1) * 4.2 * dt;
            const next = { x: q.x + pv.fz * step, z: q.z - pv.fx * step };
            this.region.collide(next, 0.3, q.y);
            q.x = next.x;
            q.z = next.z;
            q.sync();
          }
        }
        if (q.fall > 0 || !q.path || !q.mesh.visible || dist(q.x, q.z, pv.x, pv.z) > pv.radius + 0.55 + pv.spec.len * 0.4 || Math.abs(q.y - pv.y) > 2) continue;
        if (speed > 5.5) {
          q.knock(pv.fx * speed * 0.6, pv.fz * speed * 0.6);
          pv.speed *= 0.7;
          this.audio.sfx('hit');
          this.police.add(1, 'Menabrak warga!');
        } else {
          q.x += (q.x - pv.x) * 0.1;
          q.z += (q.z - pv.z) * 0.1;
        }
      }
    } else {
      for (const o of movers) {
        if (!o.mesh.visible) continue;
        const dx = p.x - o.x, dz = p.z - o.z;
        const along = dx * o.fx + dz * o.fz, side = dx * o.fz - dz * o.fx;
        const hw = o.spec.wid + 0.35, hl = o.spec.len + 0.35;
        if (Math.abs(along) > hl || Math.abs(side) > hw || Math.abs(p.y - o.y) > 1.6) continue;
        if (o.driver === 'ai' && Math.abs(o.speed) > 5) {
          this.hurt(14, 'Tertabrak kendaraan.');
          this.shake(0.4);
          this.audio.sfx('hit');
          o.speed = 0;
        }
        const push = (hw - Math.abs(side)) * (side < 0 ? -1 : 1);
        p.x += o.fz * push;
        p.z -= o.fx * push;
      }
    }
  }

  updateCamera(dt) {
    const v = this.player.vehicle, p = this.playerPos(), cam = this.camera, R = this.region;
    if (v && this.lookIdle > 1.4) {
      const want = v.speed < -1.5 ? v.yaw + Math.PI : v.yaw;
      this.camYaw = dampAngle(this.camYaw, want, 3.2, dt);
    }
    const base = v ? 5.4 + v.spec.len * 1.3 : 5.2;
    const d = base * this.camZoom * (innerWidth < innerHeight ? 1.25 : 1);
    const ty = p.y + (v ? 1.7 : 1.55);
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw);
    const hd = Math.cos(this.camPitch) * d;
    const wy = ty + Math.sin(this.camPitch) * d + 0.3;
    // tarik kamera bila terhalang
    let k = 1;
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      const x = p.x - fx * hd * t, z = p.z - fz * hd * t, y = ty + (wy - ty) * t;
      let hit = R.heightAt(x, z) > y - 0.2;
      if (!hit) {
        for (const c of R.near(x, z, 0.3)) {
          if (c.top < y - 0.1) continue;
          if (c.box ? x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3 : c.r > 0.7 && Math.hypot(x - c.x, z - c.z) < c.r) { hit = true; break; }
        }
      }
      if (hit) { k = Math.max(0.16, (i - 1) / 14); break; }
    }
    this.camK = this.camK === undefined ? k : damp(this.camK, k, k < this.camK ? 20 : 3, dt);
    const x = p.x - fx * hd * this.camK, z = p.z - fz * hd * this.camK;
    let y = ty + (wy - ty) * this.camK + (1 - this.camK) * 1.2;
    y = Math.max(y, R.heightAt(x, z) + 0.4);
    cam.position.set(x, y, z);
    if (this.shakeAmt > 0.01) {
      cam.position.x += (Math.random() - 0.5) * this.shakeAmt;
      cam.position.y += (Math.random() - 0.5) * this.shakeAmt;
      this.shakeAmt *= Math.exp(-5 * dt);
    }
    cam.lookAt(p.x, ty + 0.25, p.z);
    const fov = 62 + (v ? clamp((Math.abs(v.speed) - 12) * 0.8, 0, 10) : 0);
    if (Math.abs(cam.fov - fov) > 0.1) {
      cam.fov = damp(cam.fov, fov, 5, dt);
      cam.updateProjectionMatrix();
    }
  }

  photoTick(dt) {
    const input = this.input, ph = this.photo, p = this.playerPos();
    const ax = input.axis();
    ph.yaw -= input.lookX * 0.0035 + ax.x * dt * 1.2;
    ph.pitch = clamp(ph.pitch - input.lookY * 0.003 + ax.y * dt * 0.8, -0.6, 1.2);
    ph.fov = clamp(ph.fov + input.zoom * 5, 20, 70);
    if (this.player.vehicle) this.player.vehicle.speed = 0;
    this.camera.position.set(p.x, p.y + 2, p.z);
    const c = Math.cos(ph.pitch);
    this.camera.lookAt(p.x + Math.sin(ph.yaw) * c * 10, p.y + 2 + Math.sin(ph.pitch) * 10, p.z + Math.cos(ph.yaw) * c * 10);
    if (this.camera.fov !== ph.fov) {
      this.camera.fov = ph.fov;
      this.camera.updateProjectionMatrix();
    }
    if (input.take('use') || input.take('punch')) snap(this);
  }

  streetLights(focus) {
    const pts = this.region.lampPoints, night = this.sky.night;
    this.lightT = (this.lightT || 0) - 1;
    if (this.lightT <= 0) {
      this.lightT = 20;
      this.nearLamps = [...pts].sort((a, b) => a.distanceToSquared(focus) - b.distanceToSquared(focus)).slice(0, this.lights.length);
    }
    this.lights.forEach((l, i) => {
      const q = this.nearLamps?.[i];
      l.intensity = q ? night * 26 : 0;
      if (q) l.position.copy(q);
    });
  }

  effects(dt) {
    const p = this.playerPos();
    const focus = new THREE.Vector3(p.x, p.y, p.z);
    this.sky.update(dt, focus, this.camera, this.region.backdrop);
    this.streetLights(focus);
    const m = this.markerHere(), b = this.beacon;
    b.visible = !!m && !this.photo;
    if (m) {
      const y = this.region.heightAt(m.x, m.z);
      b.position.set(m.x, y, m.z);
      b.userData.arrow.position.y = 3.4 + Math.sin(this.clock * 3) * 0.25;
      b.userData.arrow.rotation.y = this.clock * 2;
      b.userData.ring.scale.setScalar(1 + Math.sin(this.clock * 4) * 0.08);
      b.visible = b.visible && dist(p.x, p.z, m.x, m.z) > 1.5;
    }
    if (this.sparks) {
      for (const s of this.sparks) {
        s.life -= dt;
        const a = s.pts.geometry.attributes.position;
        s.vel.forEach((v, i) => {
          v.y -= 4 * dt;
          v.multiplyScalar(1 - 0.9 * dt);
          a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt);
        });
        a.needsUpdate = true;
        s.pts.material.opacity = clamp(s.life, 0, 1);
        if (s.life <= 0) { this.scene.remove(s.pts); s.pts.geometry.dispose(); s.pts.material.dispose(); }
      }
      this.sparks = this.sparks.filter((s) => s.life > 0);
    }
    const v = this.player.vehicle;
    this.audio.update({
      engine: v && !['becak', 'gowes', 'andong'].includes(v.type) ? { speed: Math.abs(v.speed) } : null,
      siren: this.police.units.some((u) => u instanceof Veh),
      rain: this.sky.rain > 0.2,
      sea: this.regionId === 'paris' ? clamp((p.z + 30) / 90, 0, 1) * 0.16 : 0,
    });
  }

  updateHud() {
    const h = Math.floor(this.sky.time), m = Math.floor((this.sky.time % 1) * 60);
    const v = this.player.vehicle;
    this.hud.stats({
      money: this.save.money, stars: this.police.stars, evading: this.police.evading, hp: this.health,
      clock: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, where: PLACES[this.regionId].short,
      speed: v ? Math.abs(v.speed) : null,
    });
    if (!this.run && !this.ojek) {
      const def = this.mission;
      if (def) {
        const gr = def.giver.region;
        this.hud.objective(`Misi berikutnya · ${def.title}`, gr === this.regionId ? `Temui ${def.giver.name} (tanda !)` : `Temui ${def.giver.name} di ${PLACES[gr].name}. Naik Bus Wisata di halte.`);
      } else this.hud.objective('Jelajah bebas', `Kartu Budaya ${this.save.cards.length}/${TOTAL_CARDS} · Foto ${this.save.photos.length}/${PHOTO_SPOTS.length}`);
      this.hud.progress(null);
    }
    this.mapT = (this.mapT || 0) + 1;
    if (this.mapT % 2 === 0) drawMinimap(this, this.hud.el.minimap);
  }
}
