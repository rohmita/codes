import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildCity } from './world/city.js';
import { createSky } from './world/sky.js';
import { PLACES, gpsPath, sightDistance, resolveCircle } from './world/layout.js';
import { makeMarker, box, glow, textSprite } from './world/models.js';
import { Player, Vehicle, Lights, Traffic, Pedestrians, Wanted, buildSpeedCameras } from './game/actors.js';
import { createInput } from './game/input.js';
import { state, load, save, rank } from './game/state.js';
import { initAudio, setEngine, setSiren, setStation, STATIONS, sfx } from './game/audio.js';
import * as UI from './ui/ui.js';
import { renderBaseMap, drawMinimap } from './ui/map.js';
import { openPhone, openMap, openReport, helpHtml } from './ui/phone.js';
import { STORY, unlocked, lockReason } from './missions/story.js';
import { SIDE, CARDS, runGraffiti } from './missions/side.js';
import * as L from './edu/logic.js';

const $ = (s) => document.querySelector(s);
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);

async function main(hot) {
  load(hot);
  try { await document.fonts.ready; await document.fonts.load('700 40px "Chakra Petch"'); } catch { /* pakai fallback */ }

  const canvas = $('#view');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch, powerPreference: 'high-performance' });
  } catch {
    $('#title').innerHTML = '<div class="titlebox"><h1>Nalar City</h1><p>Perangkat ini tidak bisa menampilkan grafis 3D (WebGL). Coba Chrome atau Firefox terbaru, atau aktifkan akselerasi perangkat keras.</p></div>';
    return;
  }
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 1800);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.45, 0.35, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const sky = createSky(scene);
  const city = buildCity(scene);
  const lights = new Lights(scene);
  const cameras = buildSpeedCameras(scene);
  const traffic = new Traffic(scene, lights, touch ? 14 : 24);
  const peds = new Pedestrians(scene, touch ? 20 : 40);
  const wanted = new Wanted(scene);
  const player = new Player(scene);
  player.setAvatar(state.avatar);
  const car = new Vehicle(scene, state.color, 'sport');
  car.place(-45, -3.8, Math.PI / 2);
  const input = createInput(canvas, $('#touch'));

  let quality = state.settings.quality ?? (touch ? 'ringan' : 'tinggi');
  function resize() {
    const w = innerWidth, h = innerHeight, pr = quality === 'tinggi' ? Math.min(devicePixelRatio, 1.5) : 1;
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w < h ? 74 : 62;
    camera.updateProjectionMatrix();
  }
  function setQuality(q) {
    quality = q;
    renderer.shadowMap.enabled = sky.sun.castShadow = q === 'tinggi';
    scene.traverse((o) => o.material && (o.material.needsUpdate = true));
    resize();
  }
  setQuality(quality);
  addEventListener('resize', resize);

  // ---------- keadaan permainan ----------
  let playing = false, clock = 0, saveTimer = 0, mission = null, waypoint = null, cine = null;
  let camYaw = 0, camPitch = 0.34, camDist = 1, lastDrag = 9;
  let dark = [false, false, false, false];
  let busting = false;
  const waiters = [];
  const fireworks = [];
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

  class Abort extends Error {}

  const G = {
    state,
    get speedoHidden() { return this._hide; },
    set speedoHidden(v) { this._hide = v; },
    chasing: false,
    trafficOn: true,
    baseMap: renderBaseMap(),
    quality: () => quality,
    setQuality,
    playerPos: () => (player.car ? player.car.pos : player.pos),
    playerHeading: () => (player.car ? player.car.heading : player.heading),
    speed: () => (player.car ? Math.abs(player.car.speed) : player.speed),
    setHour: (h) => (state.hour = h),
    setBlackout: (d) => (dark = [...d]),
    setTraffic(on) {
      this.trafficOn = on;
      for (const c of traffic.cars) c.v.mesh.visible = on;
    },
    boardCarAt(x, z, heading) {
      wanted.clear(); // tugas resmi: polisi tidak mengejar saat misi dimulai
      car.place(x, z, heading);
      enterCar();
      camYaw = heading;
    },
    setWaypoint: (p) => (waypoint = { x: p.x, z: p.z }),
    route: () => (waypoint ? gpsPath(G.playerPos(), waypoint) : null),
    ride(p) {
      if (mission) { UI.toast('Selesaikan atau batalkan misi dulu.', 'warn'); return; }
      if (wanted.stars) { UI.toast('Ojek tidak mau mengangkut buronan.', 'warn'); return; }
      state.money = Math.max(0, state.money - 5000);
      if (player.car) exitCar();
      player.pos.set(p.x - 1, 0.3, p.z + 2);
      resolveCircle(player.pos, 0.6);
      car.place(p.x + 4, p.z + 9, Math.PI / 2);
      resolveCircle(car.pos, 2.4);
      waypoint = null;
      UI.toast('Sudah sampai. Ongkos ojek Rp5.000.', 'ok');
    },
    blips(all = false) {
      const list = spots.filter((s) => s.visible()).map((s) => ({ x: s.x, z: s.z, color: s.color, label: s.label, small: s.small }));
      if (mission) for (const o of mission.markers) if (o.visible) list.push({ x: o.position.x, z: o.position.z, color: o.userData.color, pin: true });
      if (waypoint) list.push({ x: waypoint.x, z: waypoint.z, color: 0xffb547, label: '●', pin: true });
      if (!all) list.push({ x: car.pos.x, z: car.pos.z, color: state.color, small: true });
      CARDS.forEach((c, i) => !all && !state.cards.includes(i) && list.push({ x: c[0], z: c[1], color: 0x8ef2ff, small: true }));
      return list;
    },
    refresh() {},
    restart() { location.reload(); },
    fireworks(x, z) {
      for (let k = 0; k < 7; k++) {
        const color = [0xff5d73, 0xffb547, 0x35d0ba, 0x7c6cff][k % 4], mat = glow(color, 3);
        const origin = new THREE.Vector3(x + (Math.random() - 0.5) * 60, 45 + Math.random() * 25, z + (Math.random() - 0.5) * 40);
        for (let i = 0; i < 40; i++) {
          const m = box(0.8, 0.8, 0.8, mat, origin.x, origin.y, origin.z, scene);
          m.visible = false;
          const a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1), s = 9 + Math.random() * 6;
          fireworks.push({ m, t: -k * 0.4, v: new THREE.Vector3(Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s) });
        }
      }
    },
  };

  // ---------- titik interaksi ----------
  const spots = [];
  function addSpot({ x, z, color, label, name, visible, action, small, text }) {
    const marker = makeMarker(color, text);
    marker.position.set(x, 0.2, z);
    scene.add(marker);
    spots.push({ x, z, color, label, name, visible, action, small, marker });
  }
  for (const q of STORY) {
    const p = PLACES[q.place];
    addSpot({
      x: p.x, z: p.z, color: q.color, label: String(q.n), text: `${q.n}. ${q.title}`,
      name: () => (unlocked(q, state) ? `${state.done[q.id] ? 'Ulangi' : 'Mulai'}: ${q.title} (${q.giver})` : `🔒 ${q.title} — ${lockReason(q)}`),
      visible: () => !mission,
      action: () => (unlocked(q, state) ? startMission(q, true) : UI.toast(lockReason(q) + ' dulu.', 'warn')),
    });
  }
  for (const q of SIDE) {
    const p = PLACES[q.place];
    const letter = { taksi: 'T', kecepatan: 'K', pasar: 'P', hanoi: 'H' }[q.id];
    addSpot({ x: p.x, z: p.z, color: q.color, label: letter, text: q.title, name: () => `Side quest: ${q.title}`, visible: () => !mission, action: () => startMission(q, false) });
  }
  city.graffiti.forEach(([x, z, ry], i) => {
    const q = { id: `grafiti${i}`, title: 'Sandi Grafiti', concept: 'Sandi Caesar', skill: 'Komputasional', run: (m) => runGraffiti(m, i) };
    addSpot({ x: x + Math.sin(ry) * 3, z: z + Math.cos(ry) * 3, color: 0xff4fd8, label: '?', small: true, name: () => 'Baca sandi di tembok', visible: () => !mission && !state.graffiti.includes(i), action: () => startMission(q, false) });
  });
  addSpot({ x: PLACES.garage.x, z: PLACES.garage.z, color: 0xff8a3d, label: 'B', text: 'Bengkel', name: () => 'Masuk Bengkel Bang Jago', visible: () => !mission, action: openGarage });
  addSpot({ x: PLACES.hq.x, z: PLACES.hq.z, color: 0x35d0ba, label: '★', text: 'Bu Sekar', name: () => 'Bicara dengan Bu Sekar', visible: () => !mission, action: talkMentor });

  const cardMeshes = CARDS.map(([x, z], i) => {
    const g = new THREE.Group();
    box(1.1, 1.5, 0.14, glow(0x8ef2ff, 1.5), 0, 0, 0, g);
    const s = textSprite('?', { scale: 0.6, color: '#8ef2ff' });
    s.position.y = 1.5;
    g.add(s);
    g.position.set(x, 1.7, z);
    g.visible = !state.cards.includes(i);
    scene.add(g);
    return g;
  });

  async function talkMentor() {
    const next = STORY.find((q) => !state.done[q.id] && unlocked(q, state));
    if (!next) { await UI.say('Bu Sekar', ['Semua misi utama sudah beres. Masih ada side quest, sandi grafiti, dan Kartu Ilmu yang menunggu.'], '#7c6cff'); return; }
    await UI.say('Bu Sekar', [`Tugas berikutnya: <b>${next.title}</b>. Temui ${next.giver} di ${PLACES[next.place].name}.`, 'Jalur GPS sudah kupasang di minimap-mu.'], '#7c6cff');
    G.setWaypoint(PLACES[next.place]);
  }

  async function openGarage() {
    const items = [
      { id: 'turbo', name: 'Turbo', desc: 'Tahan Shift saat mengemudi: kecepatan puncak 130 km/j', price: 150000 },
      { id: 'ban', name: 'Ban Pro', desc: 'Belok lebih lincah', price: 100000 },
    ];
    const paints = [[0xff5d73, 'Koral'], [0x35d0ba, 'Toska'], [0xffb547, 'Jingga'], [0x7c6cff, 'Ungu'], [0xf2f4ff, 'Putih']];
    await UI.modal({
      kicker: 'Bang Jago', title: 'Bengkel', dismissible: true,
      html: '<div id="shop"></div>',
      onMount(body) {
        const draw = () => {
          body.querySelector('#shop').innerHTML = `<p>Dompet: <b>${L.rupiah(state.money)}</b></p><ul class="list">${items.map((it) => `<li class="mission"><div><b>${it.name}</b><small>${it.desc}</small></div><button class="btn" data-buy="${it.id}" ${state.upgrades[it.id] || state.money < it.price ? 'disabled' : ''}>${state.upgrades[it.id] ? 'Terpasang' : L.rupiah(it.price)}</button></li>`).join('')}</ul><h3>Cat mobil · Rp25.000</h3><div class="row">${paints.map(([c, n]) => `<button class="swatch" data-paint="${c}" style="--c:#${c.toString(16).padStart(6, '0')}" ${state.color === c || state.money < 25000 ? 'disabled' : ''}>${n}</button>`).join('')}</div>`;
          body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
            const it = items.find((x) => x.id === b.dataset.buy);
            state.money -= it.price; state.upgrades[it.id] = true; sfx('coin'); save(); draw();
          }));
          body.querySelectorAll('[data-paint]').forEach((b) => (b.onclick = () => {
            state.money -= 25000; state.color = Number(b.dataset.paint); car.mesh.userData.paint.color.setHex(state.color); sfx('coin'); save(); draw();
          }));
        };
        draw();
      },
    });
  }

  // ---------- pelaksana misi ----------
  async function startMission(q, isStory) {
    if (mission) return;
    const stats = { mistakes: 0, hints: 0 };
    const added = [], cleanups = [], markers = [];
    const m = (mission = { q, markers, aborted: false });
    const abort = () => { throw new Abort(); };
    Object.assign(m, {
      G, stats, level: state.level, abort,
      say: (who, lines, color) => UI.say(who, lines, color),
      objective: (text) => UI.hudObjective(q.title, text),
      timer: (s) => UI.hudTimer(s),
      waypoint: (p) => (waypoint = p ? { x: p.x, z: p.z } : null),
      camera(pos, look) { cine = pos ? { pos, look } : null; UI.dock(!!cine); },
      add(o) { scene.add(o); added.push(o); return o; },
      marker(x, z, color, label) {
        const o = makeMarker(color, label);
        o.position.set(x, 0.2, z); o.userData.color = color;
        markers.push(o);
        return m.add(o);
      },
      onCleanup: (fn) => cleanups.push(fn),
      hideActors() {
        player.mesh.visible = car.mesh.visible = false;
        cleanups.push(() => { car.mesh.visible = true; player.mesh.visible = !player.car; });
      },
      near: (p, r) => Math.hypot(G.playerPos().x - p.x, G.playerPos().z - p.z) < r,
      until: (fn) => new Promise((resolve, reject) => waiters.push({ fn, resolve, reject, cine: !!cine })),
      wait: (s) => { let t = 0; return m.until((dt) => (t += dt) >= s); },
      async askNumber(o) {
        const v = await UI.askNumber({ ...o, stats });
        if (v === null) abort();
        return v;
      },
      async askChoice(o) {
        const v = await UI.askChoice({ ...o, stats });
        if (v === null) abort();
        return v;
      },
    });
    UI.hudObjective(q.title, q.concept);
    $('#abort').hidden = false;
    waypoint = null;
    const home = { x: player.pos.x, z: player.pos.z };
    let result = null;
    try {
      result = await q.run(m);
    } catch (e) {
      if (!(e instanceof Abort)) { console.error(e); UI.toast('Misi terhenti karena galat. Coba lagi.', 'warn'); }
      else UI.toast('Misi ditunda. Kamu bisa memulainya lagi kapan saja.');
    }
    for (const fn of cleanups) fn();
    for (const o of added) scene.remove(o);
    cine = null; waypoint = null; mission = null;
    UI.dock(false);
    UI.hudObjective(''); UI.hudTimer(''); $('#abort').hidden = true;
    if (!player.car && !result) { player.pos.x = home.x; player.pos.z = home.z; }
    if (result) await complete(q, isStory, stats, result);
    save();
  }

  async function complete(q, isStory, stats, result) {
    const stars = L.starsFor(stats.mistakes, stats.hints);
    const prev = state.done[q.id];
    let money = result.money ?? 0, xp = result.xp ?? 0;
    if (isStory) {
      [money, xp] = q.reward;
      const factor = [0, 0.6, 0.8, 1][stars] * (prev ? 0.25 : 1);
      money = Math.round((money * factor) / 1000) * 1000;
      xp = Math.round(xp * factor);
    }
    const before = rank(state.xp);
    state.money += money; state.xp += xp;
    state.done[q.id] = { stars: Math.max(stars, prev?.stars ?? 0), mistakes: (prev?.mistakes ?? 0) + stats.mistakes, hints: (prev?.hints ?? 0) + stats.hints, plays: (prev?.plays ?? 0) + 1 };
    save();
    sfx('win');
    const up = rank(state.xp) !== before ? `<p class="big">Naik pangkat: <b>${rank(state.xp)}</b></p>` : '';
    await UI.modal({
      kicker: isStory ? 'Misi selesai' : 'Side quest selesai', title: q.title,
      html: `<p class="starsbig" aria-label="${stars} dari 3 bintang">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></p><p class="readout">+${L.rupiah(money)} · +${xp} XP · ${stats.mistakes} salah · ${stats.hints} petunjuk</p>${up}${result.learned ? `<h3>Pembahasan</h3>${result.learned}` : ''}`,
      actions: [{ label: 'Lanjut', value: true, primary: true }],
    });
    if (result.final) openReport();
    else if (isStory) {
      const next = STORY.find((x) => !state.done[x.id] && unlocked(x, state));
      if (next) { waypoint = { x: PLACES[next.place].x, z: PLACES[next.place].z }; UI.toast(`GPS menuju misi ${next.n}: ${next.title}`, 'ok'); }
    }
  }

  function abortMission() {
    if (!mission || UI.isBlocking() || !waiters.length) return;
    for (const w of waiters.splice(0)) w.reject(new Abort());
  }

  // ---------- mobil ----------
  function enterCar() {
    player.car = car;
    player.mesh.visible = false;
  }
  function exitCar() {
    const h = car.heading;
    player.pos.set(car.pos.x + Math.cos(h) * 2.4, 0.3, car.pos.z - Math.sin(h) * 2.4);
    resolveCircle(player.pos, 0.6);
    car.speed = 0;
    car.sync(0);
    player.car = null;
    player.mesh.visible = true;
  }

  // ---------- hukum lalu lintas ----------
  const camCool = new Map(), lightSide = new Map();
  function offence(reason, lesson) {
    if (!wanted.add()) return;
    state.offences++;
    sfx('alert');
    UI.toast(`<b>${reason}</b><br>${lesson}`, 'bad', 5200);
  }
  function lawCheck(dt) {
    if (!player.car || G.chasing || !G.trafficOn) return;
    const v = car, kmh = Math.abs(v.speed) * 3.6;
    for (const c of cameras) {
      camCool.set(c, (camCool.get(c) ?? 0) - dt);
      if (camCool.get(c) <= 0 && Math.hypot(v.pos.x - c.x, v.pos.z - c.z) < 8 && kmh > c.limit + 4) {
        camCool.set(c, 8);
        const m = Math.abs(v.speed);
        offence(`Kamera: ${Math.round(kmh)} km/j di zona ${c.limit}`, `Pada laju ${Math.round(m)} m/s, jarak rem sekitar ${Math.round((m * m) / 10)} m.`);
      }
    }
    for (const l of lights.list) {
      const dx = v.pos.x - l.x, dz = v.pos.z - l.z;
      const axis = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z';
      const along = Math.abs(axis === 'x' ? dx : dz), side = Math.abs(axis === 'x' ? dz : dx);
      const prev = lightSide.get(l);
      lightSide.set(l, along);
      if (prev > 10.5 && along <= 10.5 && side < 8 && l.state[axis] === 'red' && Math.abs(v.speed) > 4) {
        offence('Menerobos lampu merah', 'Lampu kuning 2 detik: di 15 m/s mobil masih melaju 30 m.');
      }
    }
  }
  async function busted() {
    busting = true;
    sfx('alert');
    car.speed = 0;
    const level = state.level;
    const q = L.brakingQuestion(level);
    const stats = { mistakes: 0, hints: 0 };
    const v = await UI.askNumber({
      kicker: 'Tertangkap · Sidang tilang', title: level === 'SMP' ? 'Berapa jarak pengeremanmu?' : 'Berapa jarak total sampai berhenti?', unit: 'm', stats, submit: 'Jawab', cancel: 'Bayar denda penuh',
      html: `<p>“Kalau melaju <b>${q.kmh} km/j</b> (${q.v} m/s) dan rem memberi perlambatan <b>${q.a} m/s²</b>${level === 'SMA' ? ', dengan waktu reaksi <b>1 detik</b> sebelum rem diinjak' : ''}, berapa meter sampai mobil berhenti?”</p><p class="formula">${level === 'SMP' ? 's = v² / 2a' : 's = v·t + v² / 2a'}</p><p>Jawaban benar: denda ringan.</p>`,
    });
    const ok = v !== null && Math.abs(v - q.answer) < 0.6;
    const fine = ok ? 10000 : 30000;
    state.money = Math.max(0, state.money - fine);
    wanted.clear();
    await UI.note(ok ? 'Benar. Denda diringankan' : 'Denda penuh', `<p>Jarak ${level === 'SMP' ? 'pengereman' : 'total'} = <b>${L.fmt(q.answer, 1)} m</b>. Kecepatan 2× membuat jarak rem <b>4×</b>.</p><p>Denda: ${L.rupiah(fine)}.</p>`);
    save();
    busting = false;
  }

  // ---------- kamera ----------
  function updateCamera(dt) {
    const p = G.playerPos();
    lastDrag = input.look.dx || input.look.dy ? 0 : lastDrag + dt;
    camYaw -= input.look.dx * 0.006;
    camPitch = Math.max(0.06, Math.min(1.25, camPitch + input.look.dy * 0.004));
    camDist = Math.max(0.55, Math.min(2.6, camDist + input.look.zoom * 0.12));
    if (player.car && lastDrag > 1.2 && Math.abs(car.speed) > 2) {
      const want = car.heading + (car.speed < -3 ? Math.PI : 0);
      camYaw += Math.atan2(Math.sin(want - camYaw), Math.cos(want - camYaw)) * Math.min(1, dt * 3.2);
    }
    let pos, look;
    if (cine) {
      pos = cine.pos; look = cine.look;
      if (camera.aspect < 1) pos = look.clone().add(cine.pos.clone().sub(look).multiplyScalar(1 / Math.max(0.55, camera.aspect)));
    } else {
      const dist = (player.car ? 11 + Math.abs(car.speed) * 0.09 : 8) * camDist;
      const flat = Math.cos(camPitch) * dist, h = 2 + Math.sin(camPitch) * dist;
      let x = p.x - Math.sin(camYaw) * flat, z = p.z - Math.cos(camYaw) * flat;
      const k = sightDistance(p.x, p.z, x, z, 4);
      if (k < 1) { x = p.x + (x - p.x) * k * 0.92; z = p.z + (z - p.z) * k * 0.92; }
      pos = new THREE.Vector3(x, p.y + h + (1 - k) * 4, z);
      look = new THREE.Vector3(p.x, p.y + 2.1, p.z);
    }
    const a = 1 - Math.exp(-dt * (cine ? 3.5 : 12));
    camPos.lerp(pos, a); camLook.lerp(look, a);
    if (camPos.distanceTo(pos) > 120 && !cine) { camPos.copy(pos); camLook.copy(look); }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  // Geser titik pusat gambar menjauhi panel samping.
  let shift = '';
  function frameAroundPanel() {
    const card = document.querySelector('.scrim.side .card');
    const w = innerWidth, h = innerHeight;
    const dx = card && w > 760 ? card.offsetWidth / 2 : 0, dy = card && w <= 760 ? card.offsetHeight / 2 : 0;
    const key = `${w},${h},${dx},${dy}`;
    if (key === shift) return;
    shift = key;
    if (dx || dy) camera.setViewOffset(w, h, dx, dy, w, h); else camera.clearViewOffset();
  }

  // ---------- interaksi ----------
  let nearSpot = null;
  function interact() {
    if (nearSpot && !UI.isBlocking()) nearSpot.action();
  }
  function toggleCar() {
    if (mission && cine) return;
    if (player.car) { if (Math.abs(car.speed) < 6) exitCar(); else UI.toast('Pelankan dulu sebelum turun.', 'warn'); }
    else if (Math.hypot(player.pos.x - car.pos.x, player.pos.z - car.pos.z) < 5) enterCar();
    else {
      // panggil mobil bila jauh
      const h = player.heading;
      car.place(player.pos.x + Math.cos(h) * 3.2, player.pos.z - Math.sin(h) * 3.2, h);
      resolveCircle(car.pos, 2.4);
      UI.toast('Mobilmu dipanggil. Tekan lagi untuk naik.');
    }
    sfx('click');
  }
  $('#prompt').onclick = interact;
  $('#abort').onclick = abortMission;
  $('#btn-phone').onclick = () => !UI.isBlocking() && openPhone(G);
  $('#btn-map').onclick = () => !UI.isBlocking() && openMap(G);
  $('#minimap').onclick = () => !UI.isBlocking() && openMap(G);
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && playing && !UI.dismissTop() && !UI.isBlocking()) openPhone(G);
  });

  function step(dt) {
    clock += dt;
    state.hour = (state.hour + dt / 40) % 24;
    saveTimer += dt;
    if (saveTimer > 15) { saveTimer = 0; save(); }

    if (input.hit('KeyP')) openPhone(G);
    if (input.hit('KeyM')) openMap(G);
    if (input.hit('KeyR')) {
      state.settings.station = (state.settings.station + 1) % STATIONS.length;
      setStation(state.settings.station);
      UI.toast(`Radio: ${STATIONS[state.settings.station]?.name ?? 'mati'}`);
    }
    if (input.hit('KeyF')) toggleCar();

    const locked = !!cine;
    car.maxSpeed = state.upgrades.turbo && input.down('ShiftLeft', 'ShiftRight') ? 36 : 28;
    car.grip = state.upgrades.ban ? 1.25 : 1;
    const others = G.trafficOn ? traffic.cars : [];
    let impact = 0;
    if (player.car) {
      impact = car.drive(dt, locked ? 0 : input.axisY(), locked ? 0 : input.axisX(), locked || input.down('Space'), others);
      player.pos.copy(car.pos);
    } else {
      car.speed = 0;
      player.update(dt, locked ? { axisX: () => 0, axisY: () => 0, down: () => false, hit: () => false } : input, camYaw);
    }
    if (impact > 6) { sfx('crash'); if (others.some((o) => o.pos.distanceTo(car.pos) < 6) && !G.chasing) offence('Menabrak kendaraan lain', `Energi tabrakan sebanding dengan kuadrat kecepatan (½mv²).`); }

    lights.update(clock);
    if (G.trafficOn) traffic.update(dt, player);
    peds.update(dt, player.car, () => G.trafficOn && !G.chasing && offence('Membahayakan pejalan kaki', 'Di dekat trotoar, pelankan kendaraan.'));
    lawCheck(dt);

    // Polisi menunggu saat pemain sedang menonton adegan misi.
    const law = cine ? { dist: Infinity } : wanted.update(dt, player);
    if (law.escaped) { sfx('ok'); UI.toast('Kamu lolos dari kejaran. Lebih aman tidak melanggar.', 'ok'); }
    if (law.busted && !busting) busted();
    setSiren(wanted.stars ? Math.max(0.1, 1 - law.dist / 200) : 0);

    // kartu ilmu
    const p = G.playerPos();
    cardMeshes.forEach((c, i) => {
      if (!c.visible) return;
      c.rotation.y += dt * 2;
      c.position.y = 1.7 + Math.sin(clock * 2 + i) * 0.25;
      if (Math.hypot(p.x - c.position.x, p.z - c.position.z) < 3.2) {
        c.visible = false;
        state.cards.push(i); state.xp += 20; state.money += 5000; save();
        sfx('coin');
        UI.note(CARDS[i][2], `<p>${CARDS[i][3]}</p><p class="readout">+20 XP · +Rp5.000 · ${state.cards.length}/${CARDS.length}</p>`, { kicker: 'Kartu Ilmu ditemukan', ok: 'Simpan' });
      }
    });

    // titik terdekat
    nearSpot = null;
    if (!mission) for (const s of spots) if (s.visible() && Math.hypot(p.x - s.x, p.z - s.z) < (player.car ? 6.5 : 4.6) && G.speed() < 7) { nearSpot = s; break; }
    if (input.hit('KeyE', 'Enter') && !UI.isBlocking()) interact();
    if (waypoint && !mission && Math.hypot(p.x - waypoint.x, p.z - waypoint.z) < 7) waypoint = null;
  }

  function runWaiters(dt) {
    for (const w of waiters.slice()) {
      if (w.fn(dt)) { waiters.splice(waiters.indexOf(w), 1); w.resolve(); }
    }
  }

  // ---------- loop ----------
  let last = performance.now(), slow = 0, frames = 0, hudTick = 0;
  const gps = { path: null, t: 0 };
  renderer.setAnimationLoop((now) => {
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(0.05, raw);
    const paused = UI.isBlocking();

    if (!playing) {
      clock += dt;
      lights.update(clock);
      traffic.update(dt, player);
      peds.update(dt, null, () => {});
      const a = clock * 0.045;
      camera.position.set(Math.sin(a) * 190, 85, 45 + Math.cos(a) * 190);
      camera.lookAt(0, 0, 0);
    } else {
      if (!paused) { step(dt); runWaiters(dt); }
      updateCamera(dt);
      frameAroundPanel();
      setEngine(player.car ? car.speed : 0, !!player.car && !paused && !cine);
      if (paused) setSiren(0);
      hudTick += dt;
      if (hudTick > 0.066) {
        hudTick = 0;
        UI.hudStats(state.hour, wanted.stars, wanted.escape > 0);
        const near = player.car ? cameras.find((c) => Math.hypot(car.pos.x - c.x, car.pos.z - c.z) < 45) : null;
        UI.hudSpeed(player.car && !G.speedoHidden && !cine ? car.speed : null, near?.limit);
        UI.hudPrompt(nearSpot && !paused ? `<kbd>E</kbd> ${nearSpot.name()}` : '');
        gps.t += 1;
        if (gps.t % 5 === 0 || !waypoint) gps.path = G.route();
        drawMinimap($('#minimap'), G.baseMap, { pos: G.playerPos(), yaw: camYaw, heading: G.playerHeading(), blips: G.blips(), route: gps.path, police: wanted.units });
      }
    }
    input.endFrame();

    for (const s of spots) {
      s.marker.visible = s.visible() && playing;
      if (s.marker.visible) {
        s.marker.userData.ring.scale.setScalar(1 + Math.sin(clock * 3) * 0.08);
        const locked = s.name().startsWith('🔒');
        // pilar disembunyikan bila kamera berada di dalamnya
        const away = Math.hypot(camera.position.x - s.x, camera.position.z - s.z);
        s.marker.userData.beam.visible = !locked && away > 9;
        const tag = s.marker.userData.tag;
        if (tag) tag.visible = away > 20;
      }
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.t += dt;
      if (f.t < 0) continue;
      f.m.visible = true;
      f.v.y -= 6 * dt;
      f.m.position.addScaledVector(f.v, dt);
      f.m.scale.setScalar(Math.max(0.01, 0.8 * (1 - f.t / 2)));
      if (f.t > 2) { scene.remove(f.m); fireworks.splice(i, 1); }
    }

    city.update(clock);
    const night = sky.update(playing ? state.hour : 17.4, G.playerPos(), camera.position);
    city.setNight(night, dark);
    bloom.strength = 0.22 + night * 0.4;
    if (quality === 'tinggi') composer.render(); else renderer.render(scene, camera);

    // turunkan kualitas otomatis bila lambat
    if (playing && quality === 'tinggi' && !state.settings.quality && !document.hidden) {
      frames++; slow += raw > 0.04 ? 1 : 0;
      if (frames > 240) {
        if (slow > 150) { setQuality('ringan'); UI.toast('Grafis diturunkan ke mode Ringan agar lancar.'); }
        frames = 0; slow = 0;
      }
    }
  });

  // ---------- layar judul ----------
  const title = $('#title');
  const form = $('#start-form');
  $('#name').value = state.started ? state.name : '';
  form.querySelector(`input[name="level"][value="${state.level}"]`).checked = true;
  form.querySelector(`input[name="avatar"][value="${state.avatar}"]`).checked = true;
  $('#go').textContent = state.started ? 'Lanjutkan' : 'Mulai bermain';
  $('#go').disabled = false;

  async function begin() {
    const fresh = !state.started;
    state.name = $('#name').value.trim().slice(0, 24) || 'Agen';
    state.level = form.querySelector('input[name="level"]:checked').value;
    state.avatar = Number(form.querySelector('input[name="avatar"]:checked').value);
    state.started = true;
    player.setAvatar(state.avatar);
    player.mesh.visible = !player.car;
    initAudio(state.settings);
    title.hidden = true;
    $('#hud').hidden = false;
    playing = true;
    camPos.set(player.pos.x, 30, player.pos.z - 40);
    camLook.copy(player.pos);
    document.activeElement?.blur();
    save();
    if (fresh) {
      await UI.say('Bu Sekar', [
        `Selamat datang di Arunika, <b>${UI.esc(state.name)}</b>. Kota ini dulu serba pintar.`,
        'Lalu muncul <b>Si Glitch</b>. Rute kacau, listrik padam, air macet.',
        'Kami butuh orang yang bisa <b>berpikir jernih</b>, bukan yang asal menebak. Itu kamu.',
        'Mobil merah di jalan depan milikmu. Patuhi lampu dan rambu, atau polisi mengejarmu.',
      ], '#7c6cff');
      await UI.note('Cara bermain', helpHtml, { ok: 'Ayo mulai' });
      waypoint = { x: PLACES.rs.x, z: PLACES.rs.z };
      UI.toast('Misi pertama: ikuti garis kuning ke Rumah Sakit (angka 1).', 'ok', 7000);
    }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); begin(); });

  window.claude?.hot?.snapshot(() => ({ state }));
  if (location.hash === '#uji') window.__nalar = { resolveCircle, CARDS, PLACES, G, state, player, car, wanted, spots, STORY, SIDE, startMission, begin, abortMission, busted, waiters, scene, renderer, cine: () => cine, waypoint: () => waypoint };
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(main); else main(hot?.data ?? {});
