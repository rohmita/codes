import * as THREE from 'three';
import { U, backdrop, particles } from './shaders.js';
import { buildWorlds, WORLDS } from './worlds.js';

const $ = id => document.getElementById(id);
const GAMES = JSON.parse($('data').textContent);
const IDS = Object.keys(WORLDS);
const SUBJECTS = [...new Set(GAMES.map(g => g.subject))];
const { sin, cos, PI, max, min, abs, tan } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const backOut = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- state ---------- */
let world = IDS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'city';
let fWorld = 'all', fSubject = 'all', shown = GAMES.slice(), explore = false;

/* ---------- renderer ---------- */
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { document.documentElement.classList.add('nogl'); }

/* ---------- DOM built from data ---------- */
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const key = (text, on) => el('button', { className: 'key', textContent: text, type: 'button', onclick: on });
const dockKeys = IDS.map(id => key(WORLDS[id].name, () => setWorld(id)));
$('dock').append(...dockKeys);
const wKeys = ['all', ...IDS].map(id => Object.assign(key(id === 'all' ? 'All worlds' : WORLDS[id].name, () => setFilter(id, fSubject)), { v: id }));
const sKeys = ['all', ...SUBJECTS].map(s => Object.assign(key(s === 'all' ? 'All subjects' : s, () => setFilter(fWorld, s)), { v: s }));
$('fw').append(...wKeys); $('fs').append(...sKeys);
const labs = [0, 1, 2, 3].map(i => el('div', { className: 'lab ' + (i % 2 ? 'r' : 'l') }, el('h3'), el('p')));
$('labs').append(...labs);
$('wires').innerHTML = labs.map(() => '<path/><circle r="4.500"/>').join('');
const wires = [...$('wires').querySelectorAll('path')], dots = [...$('wires').querySelectorAll('circle')];
const gameBtn = g => el('button', { type: 'button', className: 'key', textContent: `Play ${g.title}, ${g.subject}, grades ${g.grades}`, onclick: () => openGame(g) });
$('fail').querySelector('ul').append(...GAMES.map(gameBtn).map(b => el('li', {}, b)));

/* ---------- launch window ---------- */
const dlg = $('dlg');
function openGame(g) {
  const w = WORLDS[g.world];
  if (renderer && world !== g.world) setWorld(g.world);
  $('gt').textContent = g.title; $('gb').textContent = g.blurb;
  const pic = shots.get(g.id); if (pic) { $('pic').src = pic.toDataURL('image/jpeg', .9); $('pic').alt = `${w.name} diorama`; } else $('pic').removeAttribute('src');
  $('gm').replaceChildren(...[['Subject', g.subject], ['Grades', g.grades], ['Players', g.players], ['Time', `${g.minutes} min`]].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))),
    Object.assign(el('div', {}, el('dt', { textContent: 'You practice' }), el('dd', { textContent: g.learn.join(', ') })), { style: 'grid-column:1/-1' }));
  $('gc').replaceChildren(...g.controls.map(c => el('div', {}, el('dt', {}, ...c.keys.map(k => el('kbd', { textContent: k }))), el('dd', { textContent: c.action }))));
  const { shot, ...pub } = g; $('gj').textContent = JSON.stringify(pub, null, 2);
  const linked = /^https?:\/\//.test(g.url), s = $('start');
  s.textContent = linked ? `Launch ${g.title}` : `Explore the ${w.name.toLowerCase()} world`;
  s.href = linked ? g.url : '#worlds'; if (linked) { s.target = '_blank'; s.rel = 'noopener'; } else s.removeAttribute('target');
  s.onclick = linked ? null : e => { e.preventDefault(); dlg.close(); setExplore(true); };
  $('note').textContent = linked ? '' : 'This game’s build is not linked yet, so you can look around its world instead.';
  $('note').hidden = linked; $('start').hidden = !linked && !renderer;
  dlg.querySelector('details').open = false; dlg.showModal(); dlg.scrollTop = 0;
}
$('close').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const shots = new Map();

function setExplore(on) {
  explore = on; $('leave').classList.toggle('off', !on);
  if (on) { scrollTo({ top: 0, behavior: 'instant' }); $('leave').focus({ preventScroll: true }); }
  else { zoom = 1; $('games').scrollIntoView(); }
}
$('leave').onclick = () => setExplore(false);

/* ---------- world and filters ---------- */
let mood = {}, goal = {};
function readMood(id) { return Object.fromEntries(Object.entries(WORLDS[id].mood).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v])); }
function setWorld(id) {
  world = id; goal = readMood(id);
  const w = WORLDS[id], r = document.documentElement.style;
  for (const k of ['ink', 'key', 'keyInk', 'panel']) r.setProperty('--' + k, w.ui[k]);
  r.setProperty('--wall', w.mood.wall);
  dockKeys.forEach((b, i) => b.setAttribute('aria-pressed', IDS[i] === id));
  $('topic').textContent = w.topic;
  labs.forEach((l, i) => { l.children[0].textContent = w.layers[i][0]; l.children[1].textContent = w.layers[i][1]; });
}
function setFilter(w, s) {
  fWorld = w; fSubject = s;
  wKeys.forEach(b => b.setAttribute('aria-pressed', b.v === w)); sKeys.forEach(b => b.setAttribute('aria-pressed', b.v === s));
  shown = GAMES.filter(g => (w === 'all' || g.world === w) && (s === 'all' || g.subject === s));
  if (w !== 'all' && w !== world) setWorld(w);
  $('none').hidden = shown.length > 0; $('prev').hidden = $('next').hidden = shown.length < 2;
  $('list').replaceChildren(...shown.map((g, i) => { const b = gameBtn(g); b.onfocus = () => faceCard(i); return el('li', {}, b); }));
  $('live').textContent = `${shown.length} ${shown.length === 1 ? 'game' : 'games'}`;
  if (renderer) layoutRing();
}
$('reset').onclick = () => setFilter('all', 'all');

/* ---------- ring state ---------- */
const CARD = { w: 2.5, h: 3.5 };
let ringA = 0, ringGoal = null, ringV = 0, idleAt = 0, step = PI / 6, full = true;
const wrap = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
function layoutRing() {
  const n = shown.length; full = n >= 7; step = full ? 2 * PI / n : min(.72, 2 * PI / 7);
  ringGoal = null; ringA = full ? wrap(ringA) : -(n - 1) / 2 * step; ringV = 0; if (n % 2 === 0 && !full) ringA += step / 2;
}
const frontIndex = () => { let b = 0, d = 9; shown.forEach((_, i) => { const a = abs(wrap(ringA + i * step)); if (a < d) { d = a; b = i; } }); return b; };
function faceCard(i, hold = 9000) { ringGoal = ringA + wrap(-i * step - ringA); ringV = 0; idleAt = performance.now() + hold; $('live').textContent = `${shown[i].title}, ${i + 1} of ${shown.length}`; }
const turn = d => { const n = shown.length, i = ringGoal === null ? frontIndex() : shown.findIndex((_, j) => abs(wrap(ringGoal + j * step)) < .01); faceCard(full ? (i + d + n) % n : clamp(i + d, 0, n - 1)); };
$('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1);
let zoom = 1;

if (renderer) start(); else { setWorld(world); setFilter('all', 'all'); }

function start() {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#888', 20, 60);
  const cam = new THREE.PerspectiveCamera(28, 1, .5, 140);
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -9, near: 1, far: 50 });
  const rim = new THREE.DirectionalLight('#fff', .5); rim.position.set(-9, 5, 6);
  scene.add(hemi, sun, sun.target, rim, backdrop()); sun.target.position.set(0, 2, -1);
  const dust = particles(); scene.add(dust); const pu = dust.material.uniforms;

  /* wordmark: solid letters hung on cords */
  const lm = new THREE.MeshStandardMaterial({ roughness: .55, emissiveIntensity: .16 }), cordM = new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: .9 });
  const LH = 4.75, letters = [...'STEM'].map(ch => {
    const G = __GLYPHS__[ch], sp = new THREE.ShapePath();
    for (const [c, ...a] of G.cmds) c === 'M' ? sp.moveTo(...a) : c === 'L' ? sp.lineTo(...a) : c === 'Q' ? sp.quadraticCurveTo(...a) : c === 'C' ? sp.bezierCurveTo(...a) : sp.currentPath.closePath();
    const g = new THREE.ExtrudeGeometry(sp.toShapes(), { depth: .11, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 10 });
    g.computeBoundingBox(); const b = g.boundingBox, k = LH / (b.max.y - b.min.y), w = (b.max.x - b.min.x) * k;
    g.translate(-(b.max.x + b.min.x) / 2, -b.max.y, -.05).scale(k, k, k);
    const m = new THREE.Mesh(g, lm); m.castShadow = m.receiveShadow = true;
    const piv = new THREE.Group(), L = 12; m.position.y = -L; piv.add(m);
    for (const s of [-.3, .3]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, L + .5, 6), cordM); c.position.set(s * w, -L / 2 - .1, 0); c.castShadow = true; piv.add(c); }
    scene.add(piv); return { piv, w, L };
  });

  /* worlds */
  const built = buildWorlds(), rig = new THREE.Group(); scene.add(rig);
  for (const id of IDS) {
    const b = built[id]; b.group = new THREE.Group(); b.vis = id === world ? (calm.matches ? 1 : 0) : 0; b.spin = 0;
    let y = 0; b.layers.forEach(l => { l.userData.y = y; y += l.userData.h; b.group.add(l); }); b.h = y; rig.add(b.group); b.group.visible = false;
  }

  /* cards */
  const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -PI / 2, 0); s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, PI / 2); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, PI / 2, PI); s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, PI, PI * 1.5); return s; };
  const slab = new THREE.ExtrudeGeometry(rr(CARD.w, CARD.h, .2), { depth: .08, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -.04);
  const faceG = new THREE.ShapeGeometry(rr(CARD.w, CARD.h, .2), 8), fp = faceG.attributes.position, fu = faceG.attributes.uv;
  for (let i = 0; i < fp.count; i++) fu.setXY(i, fp.getX(i) / CARD.w + .5, fp.getY(i) / CARD.h + .5);
  const TW = 750, TH = 1050;
  const paint = (g, back) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), W = WORLDS[g.world]; c.width = TW; c.height = TH;
    x.fillStyle = W.ui.card; x.fillRect(0, 0, TW, TH);
    const clip = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
    if (back) {
      x.fillStyle = W.ui.key; clip(40, 40, TW - 80, TH - 80, 40); x.fill();
      x.fillStyle = W.ui.card; x.textAlign = 'center'; x.font = '150px "Gasoek One"'; x.fillText(W.name, TW / 2, TH / 2 + 50, TW - 140); return c;
    }
    const pic = shots.get(g.id); x.save(); clip(36, 36, TW - 72, 560, 34); x.clip(); x.fillStyle = W.mood.wall; x.fillRect(0, 0, TW, 640); if (pic) x.drawImage(pic, 36, 36, TW - 72, 560); x.restore();
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; let f = 92; do x.font = `${f -= 2}px "Gasoek One"`; while (x.measureText(g.title).width > TW - 90); x.fillText(g.title, 44, 712);
    x.font = '700 42px "Wix Madefor Text"'; const w = x.measureText(g.subject).width; x.fillStyle = '#fff'; clip(44, 756, w + 48, 72, 20); x.fill(); x.fillStyle = W.ui.card; x.fillText(g.subject, 68, 807);
    x.fillStyle = '#fff'; x.font = '600 42px "Wix Madefor Text"'; x.fillText(`Grades ${g.grades}`, 44, 948);
    // Play trigger, drawn as the same pressable key used in the interface
    x.fillStyle = '#0004'; clip(TW - 324, 882, 280, 120, 32); x.fill(); x.fillStyle = W.ui.key; clip(TW - 324, 870, 280, 116, 32); x.fill();
    x.fillStyle = W.ui.keyInk; x.beginPath(); x.moveTo(TW - 280, 898); x.lineTo(TW - 280, 958); x.lineTo(TW - 230, 928); x.fill(); x.font = '800 52px "Wix Madefor Text"'; x.fillText('Play', TW - 204, 947);
    return c;
  };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const ring = new THREE.Group(); scene.add(ring);
  const backs = Object.fromEntries(IDS.map(id => [id, new THREE.MeshStandardMaterial({ roughness: .8 })]));
  const cards = GAMES.map((g, i) => {
    const grp = new THREE.Group(), body = new THREE.Mesh(slab, new THREE.MeshStandardMaterial({ color: WORLDS[g.world].ui.card, roughness: .7 }));
    const fm = new THREE.MeshStandardMaterial({ roughness: .75, emissive: '#fff', emissiveIntensity: .62 }), face = new THREE.Mesh(faceG, fm), back = new THREE.Mesh(faceG, backs[g.world]);
    face.position.z = .068; back.position.z = -.068; back.rotation.y = PI; body.castShadow = true; face.receiveShadow = back.receiveShadow = true;
    grp.add(body, face, back); grp.userData = { g, face, fm, k: 0, a: 0, lift: 0 }; face.userData.card = grp; ring.add(grp); return grp;
  });
  const dress = c => { const { g, fm } = c.userData, t = tex(paint(g)); t.needsUpdate = true; fm.map?.dispose(); fm.map = fm.emissiveMap = t; fm.color.set('#a8a8a8'); fm.needsUpdate = true; };

  /* sizing */
  let W, H, asp, dpr = min(devicePixelRatio, 2), unit = 1, narrow = false, R = 5.4, gap = 2;
  const fit = (h, w) => max(h / 2, w / 2 / asp) / tan(cam.fov * PI / 360);
  function resize() {
    W = innerWidth; H = innerHeight; asp = W / H; narrow = asp < .8; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    cam.aspect = asp; cam.updateProjectionMatrix(); unit = $('track').offsetHeight / 5.6; R = narrow ? 3.7 : 5.4; gap = narrow ? 3.1 : 1.95;
    $('layers-at').style.top = unit * 1.65 + 'px'; $('games').style.top = unit * 3.7 + 'px'; pu.uPx.value = dpr * H / 900;
    // STEM on one line, or two stacked lines on a tall screen
    const g = .28, rows = narrow ? [[0, 1], [2, 3]] : [[0, 1, 2, 3]];
    rows.forEach((row, r) => { const tw = row.reduce((s, i) => s + letters[i].w, 0) + g * (row.length - 1); let x = -tw / 2;
      for (const i of row) { const l = letters[i]; l.x = x + l.w / 2; l.y = narrow ? (r ? 6.6 : 12.1) : 7.3; x += l.w + g; } });
  }
  addEventListener('resize', resize); resize();
  let tall = 11;
  const views = () => ({
    hero: { y: narrow ? 4.4 : 3, d: narrow ? fit(16, 9.4) : fit(9.9, 13.5), p: .19 },
    open: { y: tall / 2 + (narrow ? .2 : 0), d: narrow ? fit(tall + 6, 10.8) : fit(tall + 3.4, 17), p: .16 },
    ring: { y: narrow ? 1.3 : .92, d: R + fit(narrow ? 6.9 : 7.6, narrow ? 3.5 : 6), p: narrow ? .2 : .25 },
  });

  /* pointer: drag turns the model, or spins the ring once the cards are out */
  let yaw = .62, yawV = 0, tilt = 0, tiltGoal = 0, drag = null, stageR = 0;
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  const pickCard = e => { if (stageR < .8) return null; pt.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(pt, cam); return ray.intersectObjects(ring.children.filter(c => c.visible && c.userData.k > .5).map(c => c.children[1]), false).find(h => h.face && h.object.getWorldDirection(new THREE.Vector3()).dot(ray.ray.direction) < 0) || null; };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, m: 0 }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); if (stageR > .5) { ringGoal = null; ringV = 0; } });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { if (e.pointerType === 'mouse') { const h = pickCard(e); hover = h?.object.userData.card || null; canvas.classList.toggle('hit', !!h); } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += abs(dx) + abs(dy);
    if (stageR > .5) { const k = dx / W * (narrow ? 2.4 : 3.2); ringA += k; ringV = k * 60; idleAt = performance.now() + 5000; }
    else { yaw += dx * .0075; yawV = dx * .0075 * 60; if (e.pointerType === 'mouse' || explore) tiltGoal = clamp(tiltGoal + dy * .004, -.17, .75); }
  });
  let hover = null;
  const up = e => {
    if (!drag) return; const click = e.type === 'pointerup' && drag.m < 7; drag = null; canvas.classList.remove('drag');
    if (!click) return; const h = pickCard(e); if (!h) return; const g = h.object.userData.card.userData.g, i = shown.indexOf(g);
    const play = h.uv.x > .55 && h.uv.y < .2; if (play || i === frontIndex()) openGame(g); if (i >= 0) faceCard(i);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); stageR > .5 ? turn(d) : (yawV = d * 2.2); } if (stageR > .5 && e.key === 'Enter' && shown.length) openGame(shown[frontIndex()]); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && explore && !dlg.open) setExplore(false); });
  addEventListener('wheel', e => { if (explore) { e.preventDefault(); zoom = clamp(zoom * (1 + e.deltaY * .001), .6, 1.25); } }, { passive: false });
  addEventListener('scroll', () => { if (explore && scrollY > unit * .3) { explore = false; zoom = 1; $('leave').classList.add('off'); } }, { passive: true });
  // Keyboard focus on a stage that is scrolled away brings that stage into view.
  $('ring').addEventListener('focusin', () => { if (scrollY < unit * 3.2 || scrollY > unit * 4.6) scrollTo({ top: unit * 3.7, behavior: 'instant' }); });
  $('dock').addEventListener('focusin', () => { if (scrollY > unit * 2.4) scrollTo({ top: 0, behavior: 'instant' }); });

  /* mood */
  const applyMood = m => {
    back0.color.copy(m.wall); scene.fog.color.copy(m.fog); scene.fog.near = m.near + fogPush; scene.fog.far = m.far + fogPush; lm.color.copy(m.letter); lm.emissive.copy(m.letter); U.uAccent.value.copy(m.accent);
    sun.color.copy(m.sun); sun.intensity = m.sunI; sun.position.set(m.sx, m.sy, m.sz).multiplyScalar(1.5); hemi.color.copy(m.sky); hemi.groundColor.copy(m.ground); hemi.intensity = m.hemi;
    U.uGrid.value = m.grid; U.uCaustic.value = m.caustic; U.uCloud.value = m.cloud; U.uDapple.value = m.dapple;
    pu.uCol.value.copy(m.p); pu.uSize.value = m.size; pu.uWob.value = m.wob; pu.uRing.value = m.ring; pu.uWisp.value = m.wisp; pu.uA.value = m.pa;
  };
  const back0 = scene.children.find(o => o.geometry?.type === 'PlaneGeometry').material; let fogPush = 0;
  setWorld(world); setFilter('all', 'all'); mood = readMood(world);

  /* pose the layers of one world; e = exploded amount */
  const v3 = new THREE.Vector3();
  const pose = (id, vis, e, t, dt) => {
    const b = built[id]; b.group.visible = vis > .001; if (!b.group.visible) return;
    b.layers.forEach((l, i) => {
      const k = backOut(clamp(vis * 1.75 - i * .25)); l.visible = k > .002; l.scale.setScalar(max(k, .002)); l.scale.y = max(k, .002);
      l.position.y = l.userData.y + i * gap * e + (1 - clamp(k)) * 1.6 * (i + 1) * .4; l.rotation.y = (1 - clamp(k)) * -1.1 * (i % 2 ? 1 : -1);
    });
    b.update(t, dt); for (const w of b.water || []) w.material.userData.crest.value = w.getWorldPosition(v3).y + w.userData.top * rig.scale.y;
  };

  /* card pictures: each is a real render of its world, taken off the same canvas before the frame is shown */
  const queue = GAMES.slice(); let fontsReady = false;
  document.fonts.ready.then(() => Promise.all(['40px "Gasoek One"', '700 40px "Wix Madefor Text"'].map(f => document.fonts.load(f)))).catch(() => {}).then(() => {
    fontsReady = true; for (const id of IDS) { const t = tex(paint({ world: id }, true)); backs[id].map = t; backs[id].needsUpdate = true; } cards.forEach(dress);
  });
  const sc = new THREE.PerspectiveCamera(26, 678 / 560, .5, 120);
  function snap(g) {
    const s = g.shot, w = min(W, 678), h = min(H, Math.round(w * 560 / 678)), keep = { m: mood, y: rig.rotation.y, s: rig.scale.x, p: rig.position.y };
    IDS.forEach(id => { built[id].group.visible = false; }); letters.forEach(l => { l.piv.visible = false; }); ring.visible = false;
    applyMood(readMood(g.world)); rig.rotation.y = s.yaw; rig.scale.setScalar(1); rig.position.y = built[g.world].lift || 0; pose(g.world, 1, 0, 8 + GAMES.indexOf(g), .016);
    const d = 21 * s.zoom, T = s.y + rig.position.y; sc.position.set(0, T + sin(s.pitch) * d, cos(s.pitch) * d); sc.lookAt(0, T, 0);
    renderer.setScissorTest(true); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.render(scene, sc);
    const c = document.createElement('canvas'); c.width = 678; c.height = 560; c.getContext('2d').drawImage(canvas, 0, canvas.height - h * dpr, w * dpr, h * dpr, 0, 0, 678, 560); shots.set(g.id, c);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
    letters.forEach(l => { l.piv.visible = true; }); ring.visible = true; IDS.forEach(id => { built[id].group.visible = false; });
    rig.rotation.y = keep.y; rig.scale.setScalar(keep.s); rig.position.y = keep.p; if (fontsReady) dress(cards[GAMES.indexOf(g)]);
  }

  /* loop */
  let last = performance.now(), T = 0, sPos = scrollY / unit, ex = 0, frames = 0, slow = 0; const proj = new THREE.Vector3(), camY = { y: 3, d: 30, p: .19 };
  const link = [...document.querySelectorAll('nav a:not(.brand)')];
  function frame(now) {
    const raw = (now - last) / 1000, dt = min(.05, raw); last = now; const still = calm.matches, ease = k => still ? 1 : 1 - Math.exp(-k * dt);
    if (!still) T += dt; U.uTime.value = T; frames++;
    // Drop pixel density when the device cannot keep up
    if (!queue.length && raw < .5 && (slow = lerp(slow, raw, .04)) > .034 && dpr > 1) { dpr = max(1, dpr - .5); slow = .016; resize(); }
    sPos = lerp(sPos, scrollY / unit, ease(9)); const s = sPos;
    const e = smooth(.2, 1.3, s) * (1 - smooth(2.1, 2.95, s)), r = smooth(2.45, 3.45, s); stageR = r; ex = lerp(ex, explore ? 1 : 0, ease(4));
    for (const k in goal) { const g = goal[k]; g.isColor ? mood[k].lerp(g, ease(2.8)) : (mood[k] = lerp(mood[k], g, ease(2.8))); }

    if (queue.length && frames > 3 && frames % 2 === 0) snap(queue.shift());

    // Outgoing world folds away before the next one builds
    const others = IDS.reduce((m, id) => id === world ? m : max(m, built[id].vis), 0);
    for (const id of IDS) { const b = built[id]; b.vis = still ? +(id === world) : clamp(b.vis + (id === world ? (others < .25 ? dt / .95 : 0) : -dt / .5)); }
    const lift = lerp(0, built[world].lift || 0, 1 - r);
    rig.position.y = lerp(rig.position.y, lift + r * (narrow ? 2.9 : 2.1), ease(6)); rig.scale.setScalar(lerp(1, narrow ? .44 : .56, r));
    if (!drag) { yaw += yawV * dt; yawV *= Math.exp(-3.2 * dt); if (!still && !explore) yaw += dt * lerp(.05, .22, r); if (!explore) tiltGoal *= Math.exp(-.25 * dt); }
    tilt = lerp(tilt, tiltGoal * (1 - r), ease(8)); rig.rotation.y = yaw + r * 1.2;
    for (const id of IDS) pose(id, built[id].vis, e, T, dt);

    // Cards leave the stacked layers and take their place on the ring
    if (!drag) { if (ringGoal !== null) { ringA = lerp(ringA, ringGoal, ease(6)); if (now > idleAt) ringGoal = null; } else { ringA += ringV * dt; ringV *= Math.exp(-2.6 * dt);
      if (full) { if (!still && now > idleAt && !hover && !dlg.open) ringA += dt * .11; } else { const n = shown.length, i = clamp(Math.round(-ringA / step), 0, max(0, n - 1)); if (abs(ringV) < .4) ringA = lerp(ringA, -i * step, ease(4)); } } }
    const fi = frontIndex();
    cards.forEach((c, n) => {
      const u = c.userData, i = shown.indexOf(u.g), on = i >= 0; u.k = lerp(u.k, on ? 1 : 0, ease(8)); if (on) u.a = u.k < .05 ? ringA + i * step : u.a + wrap(ringA + i * step - u.a) * (u.k > .97 ? 1 : ease(12));
      const q = backOut(clamp(r * 1.9 - (n % 12) * .075)), vis = q * u.k; c.visible = vis > .01; if (!c.visible) return;
      u.lift = lerp(u.lift, hover === c || (on && i === fi && r > .9) ? 1 : 0, ease(9));
      const RR = R * (.12 + .88 * clamp(q, 0, 1.05)) + u.lift * .28, y0 = 1 + (n % 4) * 1.1;
      c.position.set(sin(u.a) * RR, lerp(y0, 2.02, q) + u.lift * .1 + (still ? 0 : sin(T * .9 + n) * .035), cos(u.a) * RR); c.rotation.set((1 - q) * -1.45, u.a, 0, 'YXZ'); c.scale.setScalar(vis);
    });

    // Camera
    const B = built[world]; tall = lerp(tall, B.h + 3 * gap + (B.lift || 0), ease(3));
    const V = views(), mix = k => lerp(lerp(V.hero[k], V.open[k], e), V.ring[k], r);
    camY.y = lerp(mix('y'), 2.4, ex * .6); camY.d = mix('d') * lerp(1, .68 * zoom, ex); camY.p = mix('p') + tilt; 
    cam.position.set(0, max(.5, camY.y + sin(camY.p) * camY.d), cos(camY.p) * camY.d); cam.lookAt(0, camY.y, 0);
    const need = max(0, camY.d - 26); fogPush = need;
    letters.forEach((l, i) => { const up = e * 15 + ex * 14 + r * 15; l.piv.position.set(l.x, l.y + l.L + up, -5 + i * .001); l.piv.rotation.z = still ? 0 : sin(T * .55 + i * 1.3) * .006 - yawV * .004; l.piv.rotation.x = still ? 0 : sin(T * .7 + i) * .008; l.piv.visible = up < 14.5; });
    pu.uOff.value.add(proj.set(mood.px, mood.py, mood.pz).multiplyScalar(still ? 0 : dt)); applyMood(mood);
    renderer.render(scene, cam);

    // Page layers over the scene
    const past = clamp(1 - (s - 4.62) * 6), oh = (1 - smooth(.12, .5, s)) * (1 - ex), ol = smooth(.85, 1.2, s) * (1 - smooth(2.05, 2.35, s)), or = smooth(3.15, 3.5, s) * past;
    for (const [id, o] of [['hero', oh], ['layers', ol], ['ring', or]]) { const n = $(id); n.style.opacity = o; n.classList.toggle('on', o > .02); }
    $('dock').classList.toggle('off', s > 2.5 || explore);
    const cur = s < .85 ? 0 : s < 2.7 ? 1 : 2; link.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (ol > .01) {
      const b = built[world], half = 3 * (abs(cos(rig.rotation.y)) + abs(sin(rig.rotation.y))); 
      const vis = b.vis;
      labs.forEach((l, i) => {
        const L = b.layers[i], left = i % 2 === 0; proj.set((left ? -1 : 1) * half * .98, L.position.y + rig.position.y + min(.5, L.userData.h * .3), 0).project(cam);
        const x = (proj.x + 1) * W / 2, y = (1 - proj.y) * H / 2, o = clamp(vis * 3 - 1.5 - i * .1); l.style.opacity = wires[i].style.opacity = dots[i].style.opacity = o;
        if (narrow || W < 761) {
          proj.set(0, L.position.y + rig.position.y + (i < 3 ? b.layers[i].userData.h : b.layers[i].userData.h * .75), 0).project(cam); const top = (1 - proj.y) * H / 2;
          l.style.transform = `translate(16px,${clamp(top - l.offsetHeight - H * .035, 104, H - 140)}px)`; wires[i].setAttribute('d', ''); dots[i].setAttribute('r', 0);
        } else {
          const w = l.offsetWidth, m = max(20, W * .03), X = left ? max(m, x - 64 - w) : min(W - m - w, x + 64), edge = left ? X + w + 12 : X - 12;
          l.style.transform = `translate(${X}px,${y - 13}px)`; wires[i].setAttribute('d', `M${edge} ${y}H${x}`); dots[i].setAttribute('cx', x); dots[i].setAttribute('cy', y); dots[i].setAttribute('r', 4.5);
        }
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (IDS.includes(h)) setWorld(h); });
  window.__arcade = { state: () => ({ queue: queue.length, world, shown: shown.length, slow, dpr, info: renderer.info.render, ringA, front: shown[frontIndex()]?.title }) };
}
