import * as THREE from 'three';
import { clamp, damp, angleDiff, fmtTime, store } from './util.js';
import { Track } from './track.js';
import { buildWorld, THEMES } from './world.js';
import { Race } from './race.js';
import { CARS } from './vehicles.js';
import { Particles, Skids, Streaks, makeComposer } from './fx.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { encodeGhost, decodeGhost, ghostAt, ghostTimeAt } from './ghost.js';

const $ = (id) => document.getElementById(id);

/* ---------- daftar lintasan ---------- */
const today = new Date();
const dayNum = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
const dailyTheme = ['jakarta', 'bromo', 'bali'][dayNum % 3];
const TRACKS = [
  { id: 'jakarta', theme: 'jakarta', name: 'Jakarta Malam', blurb: 'Neon, hujan, jalanan licin', seed: 1707, hill: 7, dot: '#ff3df0' },
  { id: 'bromo', theme: 'bromo', name: 'Bromo Fajar', blurb: 'Naik turun di kaki kawah', seed: 2392, hill: 22, dot: '#ff8f5a' },
  { id: 'bali', theme: 'bali', name: 'Bali Senja', blurb: 'Pesisir, kelapa, gapura', seed: 815, hill: 12, dot: '#13b5a3' },
  { id: 'harian', theme: dailyTheme, name: 'Lintasan Harian', blurb: `Baru tiap hari (${today.getDate()}/${today.getMonth() + 1})`, seed: dayNum, hill: 15, wild: 0.65, dot: '#ffc914' },
];
const defFor = (id, seed) => {
  const def = TRACKS.find((t) => t.id === id) || TRACKS[0];
  if (id !== 'harian' || !seed || seed === def.seed) return def;
  // tantangan dari lintasan harian tanggal lain
  return { ...def, seed, theme: ['jakarta', 'bromo', 'bali'][seed % 3], name: 'Harian teman' };
};

/* ---------- renderer ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('muat').textContent = 'Peramban ini tidak bisa menampilkan grafis 3D (WebGL). Coba Chrome, Edge, Firefox, atau Safari terbaru.';
  throw e;
}
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
let pixelRatio = Math.min(devicePixelRatio || 1, isTouch ? 1.4 : 1.75);
renderer.setPixelRatio(pixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.3, 2200);
scene.add(camera);
const { composer, bloom, speed: fxU } = makeComposer(renderer, scene, camera);
const sparks = new Particles(scene, 900, true);
const smoke = new Particles(scene, 420, false);
const skids = new Skids(scene);
const windLines = new Streaks(camera, 110, 0xcfe8ff, { minR: 4, spread: 9, len: 0.055 });
const rain = new Streaks(camera, 420, 0x8fa8ff, { minR: 0.5, spread: 16, len: 0.035 });
const pmrem = new THREE.PMREMGenerator(renderer);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const scale = (h * pixelRatio) / 1.3;
  sparks.mat.uniforms.scale.value = scale;
  smoke.mat.uniforms.scale.value = scale;
}
addEventListener('resize', resize);

/* ---------- keadaan ---------- */
const sel = Object.assign({ track: 'jakarta', car: 'kancil', mode: 'balapan' }, store.get('pilihan', {}));
const stars = store.get('bintang', {});
const totalStars = () => Object.values(stars).reduce((a, b) => a + b, 0);
let state = 'menu';
let track, world, race, envRT, def;
let worldKey = '';
let challenge = null; // { meta, data }
let camMode = 0;
let lastResult = null;
const sound = new Sound();
sound.musicOn = store.get('musik', true);

const input = new Input(action);
input.autoGas = store.get('autogas', true);

function loadWorld(d) {
  const key = d.id + ':' + d.seed;
  if (key === worldKey) return;
  worldKey = key;
  race?.dispose();
  race = null;
  world?.dispose();
  track = new Track(d);
  world = buildWorld(scene, track, d.theme, d.seed);
  const t = THEMES[d.theme];
  renderer.toneMappingExposure = t.exposure;
  bloom.strength = t.bloom;
  // pantulan lingkungan dari langit + beberapa bidang terang
  const envScene = new THREE.Scene();
  const skyCopy = world.sky.clone();
  envScene.add(skyCopy);
  for (const [color, x, z] of [[t.rail, -30, 10], [t.rail2, 30, -10], [t.sun, 0, 35]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(x, 8, z);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  }
  envRT?.dispose();
  envRT = pmrem.fromScene(envScene, 0.03, 0.5, 1200);
  scene.environment = envRT.texture;
  drawMapBase();
}

function newRace({ quick = false } = {}) {
  race?.dispose();
  sparks.clear();
  smoke.clear();
  skids.clear();
  let ghost = null, laps = 0, mode = sel.mode;
  if (challenge && challenge.meta.track === def.id && challenge.meta.seed === def.seed) {
    ghost = challenge;
    mode = 'hantu';
    laps = challenge.meta.laps === 2 ? 2 : 1;
  } else if (mode === 'hantu') {
    ghost = store.get(ghostKey(), null);
  }
  race = new Race({ scene, track, carId: sel.car, mode, seed: def.seed, ghost, laps, emit: onEvent, quick });
  camYaw = track.frame(race.player.s).theta;
  camY = race.player.model.root.position.y + 3;
}
const ghostKey = () => `hantu.${def.id}.${def.seed}`;

function prepare(opts) {
  def = challenge ? defFor(challenge.meta.track, challenge.meta.seed) : defFor(sel.track);
  loadWorld(def);
  newRace(opts);
}

/* ---------- menu ---------- */
function stat(label, v) { return `${label}<span><i style="width:${Math.round(clamp(v, 0.08, 1) * 100)}%"></i></span>`; }
function renderMenu() {
  const active = challenge ? challenge.meta.track : sel.track;
  $('daftar-lintas').innerHTML = TRACKS.map((t) => {
    const n = stars[t.id] || 0;
    return `<button class="pick lintas" style="--c:${t.dot}" data-track="${t.id}" aria-pressed="${t.id === active}"><b>${t.name}</b><small>${t.blurb}</small><div class="bintang">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</div></button>`;
  }).join('');
  const have = totalStars();
  $('daftar-mobil').innerHTML = CARS.map((c) => {
    const locked = have < c.stars;
    return `<button class="pick ${locked ? 'kunci' : ''}" data-car="${c.id}" aria-pressed="${c.id === sel.car}" aria-disabled="${locked}"><b>${c.name}</b><small>${locked ? `Terbuka di ${c.stars} bintang (kamu ${have})` : c.blurb}</small><div class="stats">${stat('Cepat', (c.top - 58) / 18)}${stat('Tarikan', (c.acc - 18) / 22)}${stat('Belok', (c.turn - 1.3) / 1)}${stat('Nitro', (c.nitro - 0.6) / 0.9)}</div></button>`;
  }).join('');
  for (const b of $('daftar-mode').children) b.setAttribute('aria-pressed', String(b.dataset.mode === (challenge ? 'hantu' : sel.mode)));
  $('mulai').textContent = challenge ? `Tantang hantu ${fmtTime(challenge.meta.time)}` : 'Gas!';
}
function choose(patch) {
  Object.assign(sel, patch);
  store.set('pilihan', sel);
  if (patch.track || patch.mode) challenge = null;
  prepare();
  renderMenu();
}
$('daftar-lintas').addEventListener('click', (e) => { const b = e.target.closest('[data-track]'); if (b) { sound.unlock(); choose({ track: b.dataset.track }); } });
$('daftar-mobil').addEventListener('click', (e) => {
  const b = e.target.closest('[data-car]');
  if (!b || b.getAttribute('aria-disabled') === 'true') return;
  sound.unlock();
  choose({ car: b.dataset.car });
});
$('daftar-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { sound.unlock(); choose({ mode: b.dataset.mode }); } });
$('pakai-kode').addEventListener('click', async () => {
  try {
    const g = await decodeGhost($('kode').value);
    challenge = g;
    prepare();
    renderMenu();
    $('kode-pesan').textContent = `Hantu siap: ${defFor(g.meta.track, g.meta.seed).name}, waktu ${fmtTime(g.meta.time)}. Tekan tombol kuning.`;
  } catch (err) {
    $('kode-pesan').textContent = err.message.startsWith('Kode') || err.message.startsWith('Peramban') ? err.message : 'Kode rusak atau terpotong. Salin ulang seluruhnya.';
  }
});
$('auto-gas').checked = input.autoGas;
$('auto-gas').addEventListener('change', (e) => { input.autoGas = e.target.checked; store.set('autogas', input.autoGas); });
$('musik').checked = sound.musicOn;
$('musik').addEventListener('change', () => toggleMusic());
function toggleMusic() {
  const on = sound.toggleMusic();
  $('musik').checked = on;
  store.set('musik', on);
}
$('vol').addEventListener('click', () => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  $('vol').textContent = sound.muted ? 'Suara mati' : 'Suara nyala';
  $('vol').setAttribute('aria-pressed', String(sound.muted));
  $('vol').blur();
});

function show(next) {
  state = next;
  $('menu').hidden = next !== 'menu';
  $('hud').hidden = next === 'menu' || next === 'result';
  $('jeda').hidden = next !== 'paused';
  $('hasil').hidden = next !== 'result';
  $('sentuh').hidden = !(isTouch && next === 'race');
  $('vol').hidden = next === 'race';
  document.body.classList.toggle('sentuh', isTouch);
}
function start(quick = false) {
  sound.unlock();
  prepare({ quick });
  document.activeElement?.blur?.();
  $('feed').textContent = '';
  $('big').textContent = '';
  $('delta').textContent = '';
  $('petunjuk').style.opacity = isTouch ? 0 : 1;
  $('petunjuk').hidden = isTouch;
  clearTimeout(resultTimer);
  introT = quick ? 1 : 0;
  show('race');
}
function toMenu() {
  clearTimeout(resultTimer);
  show('menu');
  renderMenu();
  prepare();
}
$('mulai').addEventListener('click', () => start());
$('lanjut').addEventListener('click', () => { show('race'); document.activeElement?.blur?.(); });
$('ulang-jeda').addEventListener('click', () => start(true));
$('menu-jeda').addEventListener('click', toMenu);
$('lagi').addEventListener('click', () => start(true));
$('menu-hasil').addEventListener('click', toMenu);
$('jeda-btn').addEventListener('click', () => action('pause'));
addEventListener('visibilitychange', () => { if (document.hidden && state === 'race') show('paused'); });

function action(a) {
  if (a === 'isDriving') return state === 'race';
  if (a === 'restart' && state !== 'menu') start(true);
  else if (a === 'pause') {
    if (state === 'race' && race.state !== 'finished') show('paused');
    else if (state === 'paused') show('race');
  } else if (a === 'camera') camMode = (camMode + 1) % 3;
  else if (a === 'horn' && state === 'race') race.horn();
  else if (a === 'music') toggleMusic();
}
for (const [id, name] of [['t-left', 'left'], ['t-right', 'right'], ['t-drift', 'drift'], ['t-nitro', 'nitro'], ['t-brake', 'brake']]) input.bindTouch($(id), name);
$('t-horn').addEventListener('pointerdown', (e) => { e.preventDefault(); action('horn'); });

/* ---------- kejadian balapan ---------- */
let shake = 0, resultTimer = 0, introT = 0, hornCool = 0, draftToast = -99;
function big(text) {
  const el = $('big');
  el.textContent = text;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}
function toast(html, cls = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + cls;
  el.innerHTML = html;
  $('feed').prepend(el);
  while ($('feed').children.length > 3) $('feed').lastChild.remove();
  el.addEventListener('animationend', () => el.remove());
}
function flash(r, g, b, a) { fxU.flash.value.set(r, g, b, a); }
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* tidak didukung */ } };

function onEvent(type, v) {
  if (state === 'menu') return;
  switch (type) {
    case 'count': big(String(v)); sound.beep(false); break;
    case 'go': big('Gas!'); sound.beep(true); setTimeout(() => ($('petunjuk').style.opacity = 0), 7000); break;
    case 'style': {
      const combo = v.combo > 1 ? ` x${Math.min(v.combo, 8)}` : '';
      toast(`${v.label}<em>+${v.points}${combo}</em>`, v.label.startsWith('"') ? 'bak' : '');
      sound.pling(v.combo - 1);
      break;
    }
    case 'boost': sound.boost(v); flash(0.3, 0.8, 1, 0.35); shake = Math.max(shake, 0.25); break;
    case 'nitro': sound.boost(1); break;
    case 'driftLevel': sound.pling(v); buzz(15); break;
    case 'near': sound.whoosh(); flash(1, 0.85, 0.3, 0.22); break;
    case 'horn':
      if (hornCool <= 0) { sound.telolet(v === 'bus' ? 0.07 : 0.11); hornCool = 1; }
      break;
    case 'crash': sound.crash(Math.min(1, v)); shake = Math.max(shake, v * 0.9); flash(1, 0.15, 0.1, Math.min(0.6, v * 0.5)); buzz(60); break;
    case 'jump': sound.whoosh(); break;
    case 'land': if (v > 0.3) { shake = Math.max(shake, 0.35); sound.burst(0.2, 300, 0.35); } break;
    case 'draft': if (clock - draftToast > 8) { draftToast = clock; toast('Nempel!<em>angin belakang</em>'); } break;
    case 'lap': big('Putaran akhir'); sound.fanfare(); break;
    case 'finish': finish(v); break;
  }
}

function finish({ time, position, style }) {
  const solo = race.mode !== 'balapan';
  const L = track.length * race.laps;
  let earned = 0, title, note = '';
  const bestKey = `rekor.${def.id}.${def.seed}.${race.mode}.${race.laps}`;
  const best = store.get(bestKey, null);
  const record = best == null || time < best;
  if (record) store.set(bestKey, +time.toFixed(3));
  if (!solo) {
    earned = position === 1 ? (style >= 5000 ? 3 : 2) : position <= 3 ? 1 : 0;
    title = position === 1 ? 'Juara satu!' : position <= 3 ? `Podium ${position}!` : `Posisi ${position}`;
    if (position > 3) note = 'Masuk 3 besar untuk dapat bintang.';
    else if (position === 1 && earned < 3) note = 'Kumpulkan 5000 poin gaya untuk bintang ketiga.';
  } else {
    const medals = [L / 66, L / 61, L / 53];
    earned = time <= medals[0] ? 3 : time <= medals[1] ? 2 : time <= medals[2] ? 1 : 0;
    title = ['Finis!', 'Medali perunggu', 'Medali perak', 'Medali emas!'][earned];
    if (race.ghost) {
      const diff = time - race.ghost.meta.time;
      const own = !challenge;
      title = diff < 0 ? (own ? 'Rekor baru!' : 'Hantu kalah!') : (own ? title : 'Hantu menang');
      note = `${diff < 0 ? 'Lebih cepat' : 'Lebih lambat'} ${Math.abs(diff).toFixed(2)} detik dari hantu. `;
    }
    if (earned < 3) note += `Target ${['perunggu', 'perak', 'emas'][earned]}: ${fmtTime(medals[2 - earned])}`;
  }
  if (record && best != null && !solo) note = `Waktu terbaik baru! ${note}`;
  stars[def.id] = Math.max(stars[def.id] || 0, earned);
  const before = totalStars();
  store.set('bintang', stars);

  const meta = { v: 1, track: def.id, seed: def.seed, car: race.player.spec.id, time: +time.toFixed(3), laps: race.laps };
  const data = race.recorder.data.slice();
  if (solo && !challenge) {
    const old = store.get(ghostKey(), null);
    if (!old || time < old.meta.time) store.set(ghostKey(), { meta, data });
  }
  lastResult = { meta, data, name: def.name };
  const unlocked = CARS.filter((c) => c.stars > 0 && c.stars <= before && c.stars > (store.get('terbuka', 0)));
  if (unlocked.length) {
    store.set('terbuka', Math.max(...unlocked.map((c) => c.stars)));
    note = `Kendaraan baru terbuka: ${unlocked.map((c) => c.name).join(' dan ')}! ${note}`;
  }

  big('Finis!');
  sound.fanfare();
  fireworksT = 4;
  const finished = race;
  resultTimer = setTimeout(() => {
    if (race !== finished || state !== 'race') return;
    $('judul-hasil').textContent = title;
    $('bintang-hasil').textContent = '★'.repeat(earned) + '☆'.repeat(3 - earned);
    $('waktu-hasil').textContent = fmtTime(time);
    $('catatan').textContent = note.trim();
    $('h-gaya').textContent = style.toLocaleString('id-ID');
    $('h-nyaris').textContent = race.nearMisses;
    $('h-combo').textContent = 'x' + race.bestCombo;
    $('bagikan-pesan').textContent = '';
    $('kode-hasil').hidden = true;
    show('result');
  }, 2200);
}

$('bagikan').addEventListener('click', async () => {
  if (!lastResult) return;
  const code = await encodeGhost(lastResult.meta, lastResult.data);
  const text = `Aku finis ${lastResult.name} dalam ${fmtTime(lastResult.meta.time)} di Nusa Kilat. Berani lawan hantuku? Tempel kode ini di game:\n${code}`;
  try {
    await navigator.clipboard.writeText(text);
    $('bagikan-pesan').textContent = 'Tersalin. Kirim ke temanmu lewat chat.';
  } catch {
    $('kode-hasil').hidden = false;
    $('kode-hasil').value = text;
    $('kode-hasil').select();
    $('bagikan-pesan').textContent = 'Salin teks di atas, lalu kirim ke temanmu.';
  }
});

/* ---------- peta mini ---------- */
const mapC = $('map'), mapG = mapC.getContext('2d');
const mapBase = document.createElement('canvas');
let mapXf;
function drawMapBase() {
  mapBase.width = mapBase.height = 296;
  const g = mapBase.getContext('2d');
  const xs = track.pos.map((p) => p.x), zs = track.pos.map((p) => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const k = 260 / Math.max(maxX - minX, maxZ - minZ);
  // x dicerminkan agar belok kanan di layar juga belok kanan di peta
  mapXf = (p) => [148 - (p.x - (minX + maxX) / 2) * k, 148 - (p.z - (minZ + maxZ) / 2) * k];
  for (const [w, c] of [[16, 'rgba(0,0,0,.55)'], [7, '#f7f5ee']]) {
    g.lineWidth = w;
    g.strokeStyle = c;
    g.lineJoin = 'round';
    g.beginPath();
    track.pos.forEach((p, i) => (i ? g.lineTo(...mapXf(p)) : g.moveTo(...mapXf(p))));
    g.closePath();
    g.stroke();
  }
  const [x, y] = mapXf(track.pos[0]);
  g.fillStyle = '#e63b2e';
  g.fillRect(x - 8, y - 8, 16, 16);
}
const tmpV = new THREE.Vector3();
function drawMap() {
  mapG.clearRect(0, 0, 296, 296);
  mapG.drawImage(mapBase, 0, 0);
  const dot = (s, color, r) => {
    const [x, y] = mapXf(track.point(s, 0, 0, tmpV));
    mapG.fillStyle = color;
    mapG.beginPath();
    mapG.arc(x, y, r, 0, 7);
    mapG.fill();
  };
  for (const r of race.rivals) dot(r.s, '#' + r.model.root.userData.color, 8);
  if (race.ghostState) dot(race.ghostState.s, '#66e8ff', 9);
  dot(race.player.s, '#13141f', 14);
  dot(race.player.s, '#ffc914', 10);
}

/* ---------- efek per frame ---------- */
const col = (h) => new THREE.Color(h);
const C = { flame: col(0xff8a1f).multiplyScalar(2.2), blue: col(0x3dc8ff).multiplyScalar(2.4), spark: col(0xffc34d).multiplyScalar(2.5), smoke: col(0xc9c9d8), dust: col(0xb08a6a), spray: col(0x9db4ff), level: [col(0xffffff), col(0x3dc8ff).multiplyScalar(2.5), col(0xff9a1f).multiplyScalar(2.5), col(0xff3df0).multiplyScalar(2.8)] };
const FIRE = [0xffc914, 0xe63b2e, 0x13b5a3, 0x3dfcff, 0xff3df0].map((h) => col(h).multiplyScalar(2.4));
let fireworksT = 0, fireNext = 0;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const rand = (a) => (Math.random() - 0.5) * a;

function effects(dt) {
  const p = race.player;
  const root = p.model.root;
  root.updateMatrixWorld();
  const fwd = v3.set(0, 0, 1).applyQuaternion(root.quaternion);
  const carVel = fwd.clone().multiplyScalar(p.v);
  const local = (x, y, z) => v1.set(x, y, z).applyMatrix4(root.matrixWorld);

  if (p.boosting) {
    for (const [x, y, z] of p.model.exhaust) {
      for (let i = 0; i < 2; i++) {
        v2.copy(carVel).addScaledVector(fwd, -14 - Math.random() * 8);
        v2.x += rand(2); v2.y += rand(2); v2.z += rand(2);
        sparks.emit(local(x, y, z - i * 0.3), v2, { color: p.nitroOn ? C.blue : C.flame, life: 0.11, size: 0.55, grow: -0.3 });
      }
    }
  }
  const rearZ = -p.len * 0.34, rearX = p.wid * 0.42;
  if (p.driftDir && !p.h) {
    [-1, 1].forEach((side, w) => {
      const at = local(side * rearX, 0.04, rearZ);
      skids.add(w, at, track.frame(p.s, frameTmp).right);
      at.y += 0.2;
      if (Math.random() < 0.7) smoke.emit(at, v2.set(rand(3), 1 + Math.random(), rand(3)), { color: C.smoke, life: 0.7, size: 0.6, grow: 2.4, alpha: 0.28, drag: 2 });
      if (p.level) for (let i = 0; i < 2; i++) {
        v2.copy(carVel).multiplyScalar(0.75);
        v2.x += rand(9); v2.y += Math.random() * 5; v2.z += rand(9);
        sparks.emit(at, v2, { color: C.level[p.level], life: 0.25, size: 0.22, gravity: 14 });
      }
    });
  } else skids.lift();
  if (p.scraping && p.v > 8) for (let i = 0; i < 3; i++) {
    v2.copy(carVel).multiplyScalar(0.6);
    v2.x += rand(8); v2.y += Math.random() * 6; v2.z += rand(8);
    sparks.emit(local(-p.scraping * p.wid * 0.5, 0.6, rand(2)), v2, { color: C.spark, life: 0.3, size: 0.2, gravity: 18 });
  }
  // debu pasir / cipratan air
  if (!p.h && p.v > 25 && def.theme !== 'bali' && Math.random() < 0.6) {
    v2.copy(carVel).multiplyScalar(0.35);
    v2.y = 1.5;
    smoke.emit(local(rand(1.6), 0.25, -p.len * 0.55), v2, { color: def.theme === 'bromo' ? C.dust : C.spray, life: 0.5, size: 0.4, grow: 1.8, alpha: 0.14, drag: 3 });
  }
  // kembang api finis
  if (fireworksT > 0) {
    fireworksT -= dt;
    if ((fireNext -= dt) <= 0) {
      fireNext = 0.18;
      track.point(p.s + 45 + rand(40), rand(40), 14 + Math.random() * 14, v1);
      const color = FIRE[Math.floor(Math.random() * FIRE.length)];
      for (let i = 0; i < 70; i++) {
        v2.set(rand(1), rand(1), rand(1)).normalize().multiplyScalar(12 + Math.random() * 8);
        sparks.emit(v1, v2, { color, life: 1.1, size: 0.75, gravity: 7, drag: 1.4 });
      }
      sound.burst(0.3, 1200, 0.12);
    }
  }
}
const frameTmp = {};

/* ---------- kamera ---------- */
let camYaw = 0, camY = 4, fov = 65, orbit = 0;
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
function updateCamera(dt) {
  const p = race.player;
  const car = p.model.root.position;
  const f = track.frame(p.s, frameTmp);
  const heading = f.theta - p.psi * 0.55 - p.slide * 0.25;
  camYaw += angleDiff(heading, camYaw) * (1 - Math.exp(-9 * dt));
  const fast = clamp(p.v / 75, 0, 1.3);
  const portrait = camera.aspect < 0.8;
  const [dist, height, ahead] = [[7.2, 2.9, 9], [10.5, 4.4, 9], [-(p.len / 2 + 0.25), 1.3, 16]][camMode];
  const d = dist * (portrait && camMode !== 2 ? 1.35 : 1) + (camMode === 2 ? 0 : p.boosting ? 0.9 : 0);
  camY = damp(camY, car.y + height, 14, dt);
  camPos.set(car.x - Math.sin(camYaw) * d, camY, car.z - Math.cos(camYaw) * d);
  look.set(car.x + Math.sin(camYaw) * ahead, car.y + 1.3 + f.tan.y * ahead * 0.6, car.z + Math.cos(camYaw) * ahead);
  let targetFov = 62 + fast * 14 + (p.boosting ? 11 : 0) + (portrait ? 10 : 0);

  if (state === 'menu') {
    orbit += dt * 0.22;
    const a = f.theta + 0.75 + Math.sin(orbit) * 0.7;
    camPos.set(car.x + Math.sin(a) * 8.6, car.y + 2.4, car.z + Math.cos(a) * 8.6);
    look.set(car.x, car.y + 0.7, car.z);
    targetFov = portrait ? 62 : 46;
  } else if (introT < 1) {
    // sapuan sinematik dari depan mobil ke belakang selama hitungan mundur
    introT = Math.min(1, introT + dt / 2.6);
    const e = 1 - (1 - introT) ** 3;
    const a = f.theta + (1 - e) * 3.6 + Math.PI;
    const r = d + (1 - e) * 3;
    camPos.set(car.x + Math.sin(a) * r, car.y + 1.2 + (height - 1.2) * e, car.z + Math.cos(a) * r);
    look.lerpVectors(v1.set(car.x, car.y + 0.8, car.z), look.clone(), e);
  }
  camera.position.copy(camPos);
  if (shake > 0.005 || p.boosting) {
    const s = shake * 0.35 + (p.boosting ? 0.035 : 0);
    camera.position.x += rand(s);
    camera.position.y += rand(s);
    camera.position.z += rand(s);
  }
  shake = damp(shake, 0, 5, dt);
  camera.lookAt(look);
  camera.rotateZ(-(p.steer || 0) * 0.018 * fast - p.driftDir * 0.02);
  // di menu desktop, geser mobil ke kanan agar tidak tertutup panel
  const w = innerWidth, h = innerHeight;
  if (state === 'menu' && w > 760) camera.setViewOffset(w, h, -Math.min(470, w) / 2, 0, w, h);
  else if (state === 'menu') camera.setViewOffset(w, h, 0, h * 0.3, w, h);
  else camera.clearViewOffset();
  fov = damp(fov, targetFov, 5, dt);
  camera.fov = fov;
  camera.updateProjectionMatrix();
}

/* ---------- HUD ---------- */
let hudT = 0;
function updateHud(dt) {
  if ((hudT -= dt) > 0) return;
  hudT = 0.05;
  const p = race.player;
  const solo = race.mode !== 'balapan';
  $('posisi').textContent = solo ? '' : race.position;
  $('dari').textContent = solo ? '' : '/' + (race.rivals.length + 1);
  $('lap').textContent = `Putaran ${clamp(Math.floor(Math.max(0, p.s) / track.length) + 1, 1, race.laps)}/${race.laps}`;
  $('waktu').textContent = fmtTime(p.finish || race.time);
  $('kmh').textContent = Math.round(p.v * 3.6);
  $('nitro').style.width = `${p.nitro * 100}%`;
  $('gaya').firstChild.textContent = Math.round(race.style).toLocaleString('id-ID') + ' ';
  $('drift').hidden = !p.driftDir;
  if (p.driftDir) {
    $('drift-isi').style.width = `${clamp(p.charge / 2.3, 0, 1) * 100}%`;
    $('drift').style.setProperty('--c', ['#f7f5ee', '#3dc8ff', '#ff9a1f', '#ff3df0'][p.level]);
  }
  if (race.ghost && race.state === 'racing' && p.s > 30) {
    const t = ghostTimeAt(race.ghost.data, p.s);
    if (t != null) {
      const diff = race.time - t;
      $('delta').textContent = `${diff <= 0 ? '−' : '+'}${Math.abs(diff).toFixed(2)}`;
      $('delta').style.color = diff <= 0 ? '#5dffb0' : '#ff6b5e';
    }
  }
  drawMap();
}

/* ---------- loop utama ---------- */
const STEP = 1 / 120;
let acc = 0, last = performance.now(), clock = 0, frames = 0, fpsT = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(raw, 0.1);
  if (state !== 'paused') {
    clock += dt;
    hornCool -= dt;
    if (state !== 'menu') {
      const ctl = input.read();
      acc += dt;
      while (acc >= STEP) {
        race.ghostState = race.ghost && race.state !== 'countdown' ? ghostAt(race.ghost.data, race.time) : race.ghost ? ghostAt(race.ghost.data, 0) : null;
        race.update(STEP, ctl);
        acc -= STEP;
      }
      effects(dt);
    }
    const p = race.player;
    // di menu hanya mobilmu yang dipajang
    for (const o of [...race.traffic, ...race.rivals]) o.model.root.visible = state !== 'menu';
    updateCamera(dt);
    world.update(clock, camera, dt);
    sparks.update(dt);
    smoke.update(dt);
    const racing = state === 'race';
    windLines.update(dt, p.v * 1.5 + 10, racing && camMode !== 2 ? clamp((p.v - 50) / 90, 0, 0.2) + (p.boosting ? 0.28 : 0) : 0);
    rain.update(dt, 14 + p.v * 0.7, def.theme === 'jakarta' ? 0.3 : 0, 16);
    fxU.blur.value = damp(fxU.blur.value, racing ? clamp((p.v - 45) / 900, 0, 0.03) + (p.boosting ? 0.055 : 0) : 0, 6, dt);
    fxU.chroma.value = damp(fxU.chroma.value, p.boosting && racing ? 0.022 : 0.003, 6, dt);
    fxU.flash.value.w = damp(fxU.flash.value.w, 0, 6, dt);
    if (state !== 'menu') updateHud(dt);
    sound.drive({ speed: p.v, throttle: race.state === 'racing' ? 1 : 0.2, drift: p.driftDir && !p.h ? 1 : p.scraping ? 0.6 : 0, boost: p.boosting ? 1 : 0, active: state === 'race' });
  } else sound.drive({ active: false });
  composer.render();

  // turunkan kualitas bila perangkat kewalahan
  frames++;
  fpsT += raw;
  if (fpsT > 3) {
    const fps = frames / fpsT;
    if (fps < 40 && !document.hidden) {
      slow++;
      if (slow === 1 && pixelRatio > 1) { pixelRatio = 1; renderer.setPixelRatio(1); resize(); }
      else if (slow === 2) { pixelRatio = 0.75; renderer.setPixelRatio(pixelRatio); resize(); }
      else if (slow === 3) bloom.enabled = false;
    }
    frames = 0;
    fpsT = 0;
  }
}

async function boot(hotData) {
  if (hotData?.sel) Object.assign(sel, hotData.sel);
  // tulisan di papan 3D memakai font ini, jadi tunggu dulu
  try { await Promise.all(['40px Bungee', '800 italic 40px "Barlow Condensed"'].map((f) => document.fonts.load(f))); } catch { /* pakai font cadangan */ }
  prepare();
  renderMenu();
  show('menu');
  resize();
  $('muat').hidden = true;
  requestAnimationFrame((t) => { last = t; frame(t); });
  window.__nk = { get race() { return race; }, get state() { return state; }, get track() { return track; }, input, renderer };
}
window.claude?.hot?.snapshot?.(() => ({ sel }));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
