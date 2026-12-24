import * as THREE from 'three';
import { analyze } from './brain.js';
import { NPCS, ENDINGS, newWorld, buildState, react, ideas, objective, missionList } from './story.js';
import { RIDDLES, CLUES, extraQuestions, missionsDone } from './missions.js';
import { SPOTS, buildWorld, makeCharacter, animateCharacter, setGesture } from './world3d.js';

const CONFIG = window.JEV_CONFIG;
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

/* ---------- 3D ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
const env = buildWorld(scene);

const player = makeCharacter({ shirt: 0x3f7fc4, pants: 0x33364a, kind: 'player' });
const lantern = new THREE.PointLight(0xffd28a, 3.5, 7, 1.5);
lantern.position.set(0.8, 1.6, 0.7);
player.root.add(lantern);
const npcs = {
  bram: makeCharacter({ shirt: 0x8a3b32, hair: 0x2a211c, scale: 1.15, kind: 'bram' }),
  ratna: makeCharacter({ shirt: 0x5b7f5f, hair: 0x9a9690, kind: 'ratna' }),
  tito: makeCharacter({ shirt: 0xd39b35, skin: 0xc68e66, scale: 0.72, kind: 'tito' }),
  karso: makeCharacter({ shirt: 0x6d5a8c, hair: 0xd8d4cc, scale: 0.95, kind: 'karso' }),
  sari: makeCharacter({ shirt: 0xb9566f, skin: 0xc99470, kind: 'sari' }),
  jaka: makeCharacter({ shirt: 0x3d7a6a, scale: 1.05, kind: 'jaka' }),
};
scene.add(player.root);
for (const [id, c] of Object.entries(npcs)) {
  c.root.position.set(SPOTS[id][0], 0, SPOTS[id][1]);
  scene.add(c.root);
}

/* ---------- Keadaan ---------- */
let world, talking = null, busy = false, target = null, pendingTalk = null, playing = false;
let yaw = 0, zoom = 1, lift = 0;
const keys = new Set();
const stats = { jev: 0, local: 0, latency: 0 };
const bubbles = {};
let warned = false;

function reset() {
  world = newWorld();
  talking = null; target = null; pendingTalk = null; busy = false;
  Object.assign(stats, { jev: 0, local: 0, latency: 0 });
  player.root.position.set(SPOTS.start[0], 0, SPOTS.start[1]);
  player.root.rotation.y = Math.PI;
  player.gestureT = 0;
  for (const [id, c] of Object.entries(npcs)) {
    c.gestureT = 0;
    c.root.position.set(SPOTS[id][0], 0, SPOTS[id][1]);
    c.root.rotation.y = 0;
  }
  env.cat.position.set(SPOTS.cat[0], 0, SPOTS.cat[1]);
  env.kentongan.visible = false;
  syncItems();
  env.gate.opening = false;
  env.herb.visible = false;
  yaw = 0;
  Object.values(bubbles).forEach((b) => (b.until = 0));
  $('#chat').hidden = true;
  $('#end').hidden = true;
  $('#mindBody').textContent = 'Bicaralah dengan seseorang. Di sini terlihat bagaimana JEV membaca ucapanmu.';
  updateHud();
}

/* ---------- Suara ---------- */
let audio = null, muted = false;
function tone(freq, dur = 0.09, type = 'triangle', gain = 0.05, delay = 0) {
  if (muted || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + dur);
}
const voice = { bram: 150, ratna: 330, tito: 520, karso: 190, sari: 300, jaka: 240 };
function babble(id, text) {
  for (let i = 0; i < Math.min(9, Math.ceil(text.length / 8)); i++) tone(voice[id] * (1 + (i % 3) * 0.08), 0.06, 'square', 0.018, i * 0.085);
}
const chime = (notes) => notes.forEach((f, i) => tone(f, 0.35, 'sine', 0.07, i * 0.13));

/* ---------- Balon ucapan dan nama ---------- */
for (const id of Object.keys(npcs)) {
  const tag = el('div', 'tag');
  tag.append(el('b', '', NPCS[id].name), el('i'));
  tag.lastChild.append(el('s'));
  const bubble = el('div', 'bubble');
  $('#labels').append(tag, bubble);
  bubbles[id] = { tag, bubble, until: 0 };
}
function say(id, text, seconds = Math.max(3.5, text.length / 14)) {
  const b = bubbles[id];
  b.bubble.textContent = text;
  b.until = performance.now() + seconds * 1000;
}
const v = new THREE.Vector3();
function place(node, c, height, show) {
  v.set(c.root.position.x, height * c.root.scale.y, c.root.position.z).project(camera);
  const visible = show && v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
  node.style.display = visible ? '' : 'none';
  if (!visible) return;
  const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
  const half = node.offsetWidth / 2 + 8;
  node.style.left = `${Math.max(half, Math.min(w - half, (v.x * 0.5 + 0.5) * w))}px`;
  node.style.top = `${Math.max(node.offsetHeight + 8, (-v.y * 0.5 + 0.5) * h)}px`;
}

/* ---------- HUD ---------- */
function toast(text) {
  const t = el('div', 'toast', text);
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 3600);
}
function updateHud() {
  $('#objective').textContent = objective(world);
  $('#night').style.width = `${Math.max(0, 100 - (world.turns / world.maxTurns) * 100)}%`;
  $('#turns').textContent = `${world.maxTurns - world.turns} ucapan sebelum fajar`;
  const f = world.flags;
  const inv = [f.hasDaun && 'Daun sambiloto', f.hasSurat && 'Surat tabib', f.hasCat && 'Si Belang', f.hasWedang && 'Wedang jahe', f.badge && 'Lencana dongeng'].filter(Boolean);
  $('#missions').textContent = '';
  missionList(world).forEach((m) => $('#missions').append(el('li', m.done ? 'done' : '', m.text)));
  $('#inventory').textContent = inv.length ? inv.join(' · ') : 'Tas kosong';
  for (const id of Object.keys(npcs)) {
    const bar = bubbles[id].tag.querySelector('s');
    const trust = world.npc[id].trust;
    bar.style.width = `${trust}%`;
    bar.style.background = trust < 30 ? '#f06a5a' : trust < 55 ? '#f2b84b' : '#6fd08c';
  }
}
const NIAT = { sapa: 'Menyapa', cerita: 'Bercerita', tanya: 'Bertanya', minta: 'Meminta', janji: 'Berjanji', puji: 'Memuji', maaf: 'Minta maaf', suap: 'Menyuap', ancam: 'Mengancam', hina: 'Menghina', pamit: 'Pamit' };
function showMind(id, a, delta) {
  const body = $('#mindBody');
  body.textContent = '';
  const row = (label, value, pct) => {
    const r = el('div', 'mrow');
    r.append(el('span', '', label), el('b', '', value));
    body.append(r);
    if (pct !== undefined) {
      const m = el('div', 'meter');
      const f = el('div');
      f.style.width = `${Math.max(3, Math.min(100, pct))}%`;
      m.append(f);
      body.append(m);
    }
  };
  row('Niat terbaca', `${NIAT[a.niat] || a.niat} (${Math.round(a.niatConf)}%)`, a.niatConf);
  row('Ketulusan', `${a.tulus.toFixed(1)} / 3`, (a.tulus / 3) * 100);
  row('Topik', a.topik);
  const flags = [a.sakit && 'ada yang sakit', a.gejala && 'menyebut gejala', a.klaimPalsu && 'klaim palsu', !a.bermakna && 'tidak bermakna'].filter(Boolean);
  row('Catatan', flags.join(', ') || '-');
  if (a.jawabanBenar !== undefined) row('Jawaban teka-teki', a.jawabanBenar ? 'benar' : 'belum');
  if (a.empati !== undefined) row('Empati', `${a.empati.toFixed(1)} / 3`, (a.empati / 3) * 100);
  if (a.tertuduh && a.tertuduh !== 'tidak_menuduh') row('Tuduhan', `${a.tertuduh}${a.adaBukti ? ', dengan alasan' : ', tanpa alasan'}`);
  row(`Kepercayaan ${NPCS[id].name}`, `${world.npc[id].trust} (${delta >= 0 ? '+' : ''}${delta})`, world.npc[id].trust);
  row('Sumber', a.source === 'jev' ? `JEV · ${(a.latency / 1000).toFixed(1)} dtk` : 'Otak cadangan (JEV tak terjangkau)');
}

/* ---------- Percakapan ---------- */
function line(who, text, cls) {
  const d = el('div', `line ${cls}`);
  d.append(el('b', '', who), el('span', '', text));
  $('#log').append(d);
  $('#log').scrollTop = $('#log').scrollHeight;
  return d;
}
function renderIdeas() {
  $('#ideas').textContent = '';
  if (!talking) return;
  ideas(world, talking).forEach((t) => {
    const b = el('button', 'chip', t);
    b.type = 'button';
    b.onclick = () => { $('#text').value = t; $('#text').focus(); };
    $('#ideas').append(b);
  });
}
function openChat(id) {
  if (world.ending) return;
  talking = id;
  target = null;
  keys.clear();
  const c = npcs[id];
  c.root.lookAt(player.root.position.x, 0, player.root.position.z);
  player.root.lookAt(c.root.position.x, 0, c.root.position.z);
  $('#who').textContent = `${NPCS[id].name} · ${NPCS[id].role}`;
  $('#log').textContent = '';
  const past = world.history[id];
  if (past.length) {
    past.forEach((h) => {
      const i = h.indexOf(': ');
      line(h.slice(0, i), h.slice(i + 2), h.startsWith('Pemain') ? 'me' : 'them');
    });
  } else {
    line(NPCS[id].name, NPCS[id].opening, 'them');
    say(id, NPCS[id].opening);
    babble(id, NPCS[id].opening);
    c.talking = 1.5;
    setGesture(c, id === 'tito' ? 'think' : 'nod', 1.2);
  }
  $('#chat').hidden = false;
  renderIdeas();
  if (matchMedia('(pointer: fine)').matches) $('#text').focus();
}
function closeChat() {
  talking = null;
  $('#chat').hidden = true;
  $('#text').blur();
}

async function send(text) {
  const id = talking;
  if (!id || busy || !text || world.ending) return;
  busy = true;
  $('#send').disabled = true;
  $('#text').value = '';
  line('Kamu', text, 'me');
  const c = npcs[id];
  setGesture(c, 'think', 30);
  say(id, '…', 30);
  const pending = line(NPCS[id].name, 'sedang menimbang…', 'them pending');
  const current = world;
  const a = await analyze({
    url: CONFIG.url, token: CONFIG.token, state: buildState(world, id, text),
    extra: extraQuestions(world, id), accepted: id === 'karso' ? RIDDLES[world.riddle]?.words : undefined,
  });
  pending.remove();
  if (world !== current) return; // permainan sudah diulang
  if (a.source === 'jev') { stats.jev++; stats.latency += a.latency; } else {
    stats.local++;
    if (!warned) { toast('JEV tidak terjangkau, memakai otak cadangan'); warned = true; }
  }
  const r = react(world, id, a, text);
  setGesture(c, r.gesture, 2.6);
  c.talking = Math.min(3, r.line.length / 30);
  say(id, r.line);
  babble(id, r.line);
  if (talking === id) line(NPCS[id].name, r.line, 'them');
  showMind(id, a, r.delta);
  if (r.delta >= 8) chime([660, 880]);
  if (r.delta <= -8) chime([220, 160]);
  if (r.toast) { toast(r.toast); chime([523, 659, 784]); }
  syncItems();
  updateHud();
  renderIdeas();
  busy = false;
  $('#send').disabled = false;
  if (world.ending) finish();
}

function finish() {
  const good = !['ditahan', 'terlambat'].includes(world.ending);
  if (good) {
    env.gate.opening = true;
    // Warga yang dibantu ikut berkumpul di gerbang.
    const helpers = [world.flags.badge && 'karso', world.flags.catDone && 'sari', world.flags.caseSolved && 'jaka'].filter(Boolean);
    helpers.forEach((id, i) => {
      npcs[id].root.position.set([-2.4, -3.6, 4][i], 0, -6.8);
      npcs[id].root.rotation.y = 0;
      setGesture(npcs[id], 'happy', 8);
    });
    setGesture(player, 'happy', 6);
    chime([523, 659, 784, 1047]);
  }
  const current = world;
  setTimeout(() => {
    if (world !== current) return;
    closeChat();
    const [title, text] = ENDINGS[world.ending];
    $('#endTitle').textContent = title;
    $('#endText').textContent = text;
    const avg = stats.jev ? (stats.latency / stats.jev / 1000).toFixed(1) : '-';
    $('#endStats').textContent = `${missionsDone(world)} dari 3 misi warga · ${world.turns} ucapan · ${stats.jev} dibaca JEV (rata-rata ${avg} dtk) · ${stats.local} otak cadangan`;
    $('#end').hidden = false;
  }, good ? 4200 : 2600);
}

/* ---------- Masukan ---------- */
function nearest() {
  let best = null, dist = 2.8;
  for (const [id, c] of Object.entries(npcs)) {
    const d = c.root.position.distanceTo(player.root.position);
    if (d < dist) { best = id; dist = d; }
  }
  return best;
}
const found = (clue) => () => {
  world.clues[clue] = true;
  toast(`Bukti: ${CLUES[clue]}`);
};
const ITEMS = [
  { node: env.herb, label: 'Petik daun sambiloto', ready: () => env.herb.visible, take: () => { world.flags.hasDaun = true; toast('Kamu memetik daun sambiloto'); } },
  { node: env.cat, label: 'Gendong si Belang', ready: () => env.cat.visible && !world.flags.hasCat, take: () => { world.flags.hasCat = true; toast('Belang ikut bersamamu. Antar ke Bu Sari'); } },
  { node: env.jejak, label: 'Periksa jejak', ready: () => world.flags.caseOn && !world.clues.jejak, take: found('jejak') },
  { node: env.tali, label: 'Periksa tali', ready: () => env.tali.visible && !world.clues.tali, take: found('tali') },
  { node: env.goat, label: 'Perhatikan kambing', ready: () => world.flags.caseOn && !world.clues.kambing, take: found('kambing') },
];
const itemNear = () => ITEMS.find((i) => i.ready() && i.node.position.distanceTo(player.root.position) < 1.8);
function syncItems() {
  const f = world.flags;
  env.herb.visible = f.daunKnown && !f.hasDaun && !f.suratGiven;
  env.cat.visible = f.catAsked && !f.catDone;
  env.tali.visible = f.caseOn && !f.caseSolved;
  env.kentongan.visible = f.caseSolved;
}
function act() {
  if (!playing || talking || world.ending) return;
  const item = itemNear();
  if (item) {
    item.take();
    setGesture(player, 'give', 1);
    chime([587, 880]);
    syncItems();
    updateHud();
    return;
  }
  const id = nearest();
  if (id) openChat(id);
}
const typing = () => document.activeElement === $('#text');
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && talking) return closeChat();
  if (typing() || !playing) return;
  if (e.key.toLowerCase() === 'e') { e.preventDefault(); act(); }
  else keys.add(e.key.toLowerCase());
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

const ray = new THREE.Raycaster();
let drag = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, moved: false }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.hypot(dx, e.clientY - drag.y) > 8) drag.moved = true;
  if (drag.moved) yaw = drag.yaw - dx * 0.006;
});
canvas.addEventListener('pointercancel', () => (drag = null));
canvas.addEventListener('pointerup', (e) => {
  const tap = drag && !drag.moved;
  drag = null;
  if (!tap || !playing || world.ending) return;
  const rect = canvas.getBoundingClientRect();
  ray.setFromCamera({ x: ((e.clientX - rect.left) / rect.width) * 2 - 1, y: -((e.clientY - rect.top) / rect.height) * 2 + 1 }, camera);
  if (talking) closeChat();
  for (const [id, c] of Object.entries(npcs)) {
    if (ray.intersectObject(c.root, true).length) {
      pendingTalk = id;
      const dir = player.root.position.clone().sub(c.root.position).setY(0).normalize();
      target = c.root.position.clone().addScaledVector(dir, 1.7);
      return;
    }
  }
  const hit = ray.intersectObjects(scene.children, false).find((h) => h.object.name === 'ground');
  if (hit) { target = hit.point.clone().setY(0); pendingTalk = null; }
});
canvas.addEventListener('wheel', (e) => { zoom = Math.max(0.6, Math.min(1.5, zoom + e.deltaY * 0.001)); }, { passive: true });

$('#form').addEventListener('submit', (e) => { e.preventDefault(); send($('#text').value.trim()); });
$('#close').onclick = closeChat;
$('#prompt').onclick = act;
$('#mindBtn').onclick = () => $('#mind').classList.toggle('open');
$('#muteBtn').onclick = () => { muted = !muted; $('#muteBtn').textContent = muted ? 'Suara: mati' : 'Suara: hidup'; };
$('#startBtn').onclick = () => {
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  $('#intro').hidden = true;
  $('#hud').hidden = false;
  playing = true;
};
$('#againBtn').onclick = reset;

/* ---------- Loop ---------- */
function move(dt) {
  if (!playing || talking || world.ending) return false;
  const k = (...names) => names.some((n) => keys.has(n));
  const ix = (k('d', 'arrowright') ? 1 : 0) - (k('a', 'arrowleft') ? 1 : 0);
  const iz = (k('s', 'arrowdown') ? 1 : 0) - (k('w', 'arrowup') ? 1 : 0);
  const pos = player.root.position;
  let dx = 0, dz = 0;
  if (ix || iz) {
    target = null; pendingTalk = null;
    dx = ix * Math.cos(yaw) + iz * Math.sin(yaw);
    dz = -ix * Math.sin(yaw) + iz * Math.cos(yaw);
  } else if (target) {
    dx = target.x - pos.x;
    dz = target.z - pos.z;
    if (Math.hypot(dx, dz) < 0.2) { target = null; dx = dz = 0; }
  }
  const len = Math.hypot(dx, dz);
  if (!len) {
    if (pendingTalk && npcs[pendingTalk].root.position.distanceTo(pos) < 2.8) { const id = pendingTalk; pendingTalk = null; openChat(id); }
    return false;
  }
  const step = 4.2 * dt;
  const bx = pos.x, bz = pos.z;
  pos.x = Math.max(-14, Math.min(14, pos.x + (dx / len) * step));
  pos.z = Math.max(-8.9, Math.min(13, pos.z + (dz / len) * step));
  const blockers = env.obstacles.concat(Object.values(npcs).map((c) => [c.root.position.x, c.root.position.z, 0.45]));
  for (const [ox, oz, r] of blockers) {
    const ex = pos.x - ox, ez = pos.z - oz, d = Math.hypot(ex, ez), min = r + 0.35;
    if (d < min && d > 0) { pos.x = ox + (ex / d) * min; pos.z = oz + (ez / d) * min; }
  }
  if (target && Math.hypot(pos.x - bx, pos.z - bz) < step * 0.2) target = null;
  player.root.rotation.y = Math.atan2(dx, dz);
  return true;
}

const camPos = new THREE.Vector3(0, 9, 19), look = new THREE.Vector3(0, 1, 2);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000;
  last = now;
  const moving = move(dt);
  animateCharacter(player, t, dt, moving);
  Object.values(npcs).forEach((c) => animateCharacter(c, t, dt, false));
  env.update(t, dt);
  if (world.flags.hasCat) {
    // Belang mengikuti di belakang pemain.
    const heading = player.root.rotation.y;
    v.set(player.root.position.x - Math.sin(heading) * 0.9, 0, player.root.position.z - Math.cos(heading) * 0.9);
    env.cat.position.lerp(v, 1 - Math.exp(-dt * 5));
    env.cat.rotation.y = heading;
  }

  const w = canvas.clientWidth, h = canvas.clientHeight;
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const wide = camera.aspect < 0.8 ? 1.35 : 1;
  let wantPos, wantLook;
  const p = player.root.position;
  if (world.ending && env.gate.opening) {
    wantLook = new THREE.Vector3(0, 1.8, -10);
    wantPos = new THREE.Vector3(0, 4.5, 1);
  } else if (talking) {
    const n = npcs[talking].root.position;
    const mid = p.clone().add(n).multiplyScalar(0.5);
    const side = new THREE.Vector3(n.z - p.z, 0, p.x - n.x).normalize();
    if (side.z < 0) side.negate();
    wantPos = mid.clone().addScaledVector(side, 6.2 * wide).add(new THREE.Vector3(0, 2.2, 0));
    wantLook = mid.add(new THREE.Vector3(0, 1.1, 0));
  } else {
    wantLook = new THREE.Vector3(p.x, 1, p.z - 1.5);
    wantPos = new THREE.Vector3(p.x + Math.sin(yaw) * 9.5 * zoom * wide, 6.8 * zoom * wide, p.z + Math.cos(yaw) * 9.5 * zoom * wide);
  }
  const ease = 1 - Math.exp(-dt * 4);
  camPos.lerp(wantPos, ease);
  look.lerp(wantLook, ease);
  camera.position.copy(camPos);
  camera.lookAt(look);
  // Geser gambar ke atas selama panel percakapan terbuka.
  lift += ((talking ? $('#chat').offsetHeight * 0.45 : 0) - lift) * ease;
  camera.setViewOffset(w, h, 0, lift, w, h);
  camera.updateMatrixWorld();

  for (const [id, c] of Object.entries(npcs)) {
    place(bubbles[id].tag, c, 2.35, playing && (!talking || talking === id));
    place(bubbles[id].bubble, c, 2.75, playing && talking !== id && now < bubbles[id].until);
  }
  const near = playing && !talking && !world.ending ? (itemNear()?.label ?? (nearest() && `Bicara dengan ${NPCS[nearest()].name}`)) : null;
  $('#prompt').hidden = !near;
  if (near) $('#prompt').textContent = `${near}  (E)`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

reset();
requestAnimationFrame(frame);
