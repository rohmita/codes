// Panggung 3D
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)');
export function createView(cv, on) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: false }), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 8000);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1; R.localClippingEnabled = true;
  cam.up.set(0, 0, 1); cam.position.set(180, -260, 210);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5; scene.environmentRotation.x = Math.PI / 2;
  const sun = new T.DirectionalLight('#fff', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .4; scene.add(sun, sun.target);
  const orb = new OrbitControls(cam, cv); orb.enableDamping = !calm.matches; orb.dampingFactor = .12; orb.maxPolarAngle = Math.PI * .97; orb.addEventListener('change', () => dirty = 3);
  const ground = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: .3 })); ground.receiveShadow = true; ground.position.z = -.05; scene.add(ground);
  const grid = new T.Group(), model = new T.Group(), marks = new T.Group(), dims = new T.Group(); scene.add(grid, model, marks, dims);
  const plane = new T.Plane(new T.Vector3(1, 0, 0), 0), geos = new Map(), mats = new Map();
  let dirty = 3, S = null, anim = 0, animT = 0, ghost = null, box = new T.Box3(), ex = 0, exT = 0;

  function geo(m) { let g = geos.get(m); if (!g) { g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(m.P, 3)); g.setAttribute('normal', new T.BufferAttribute(m.N, 3)); const l = new T.BufferGeometry(); l.setAttribute('position', new T.BufferAttribute(m.L, 3)); g.computeBoundingSphere(); geos.set(m, g = { g, l }); } return g; }
  function mat(col, v) {
    const k = col + v.xray + v.cut; let m = mats.get(k); if (m) return m; const cp = v.cut ? [plane] : null, c = new T.Color(col);
    m = { f: new T.MeshStandardMaterial({ color: c, roughness: .42, clippingPlanes: cp, transparent: v.xray, opacity: v.xray ? .28 : 1, depthWrite: !v.xray, side: v.xray ? T.DoubleSide : T.FrontSide, clipShadows: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), b: v.cut && !v.xray ? new T.MeshBasicMaterial({ color: c.clone().multiplyScalar(.55), side: T.BackSide, clippingPlanes: cp }) : null, l: new T.LineBasicMaterial({ color: c.clone().multiplyScalar(.25), transparent: true, opacity: v.xray ? .75 : .45, clippingPlanes: cp }) };
    mats.set(k, m); return m;
  }
  function item(mesh, col, v) {
    const { g, l } = geo(mesh), m = mat(col, v), o = new T.Group(), a = new T.Mesh(g, m.f); a.castShadow = !v.xray; a.receiveShadow = true; o.add(a);
    if (m.b) o.add(new T.Mesh(g, m.b)); o.add(new T.LineSegments(l, m.l)); o.userData.pick = a; return o;
  }
  // list: {mesh,color,x,y,z,r,lvl,ord,tile}
  function show(list, v) {
    model.clear(); const live = new Set(list.map(i => i.mesh)); for (const [k, g] of geos) if (!live.has(k)) { g.g.dispose(); g.l.dispose(); geos.delete(k); }
    S = { list, v }; box.makeEmpty();
    for (const i of list) { const o = item(i.mesh, i.color, v); o.rotation.z = i.r * Math.PI / 180; o.userData.i = i; o.userData.pick.userData.tile = i.tile; model.add(o); }
    exT = v.explode; if (calm.matches || !anim) ex = exT; pose(); measure(); setCut(v); drawGrid(v); drawDims(v); dirty = 3;
  }
  const ease = t => 1 - (1 - t) ** 3;
  function pose() {
    for (const o of model.children) {
      const i = o.userData.i; let dz = 0, vis = true;
      if (anim) { const t = (animT - i.ord * .28) / .75; vis = t > 0; if (t < 1) dz = (1 - ease(Math.max(0, t))) * (S.v.H * 1.7); }
      o.visible = vis; o.position.set(i.x * (1 + ex * .5), i.y * (1 + ex * .5), i.z + i.lvl * ex * S.v.H * .75 + dz);
    }
  }
  function measure() { box.makeEmpty(); for (const o of model.children) { const p = o.userData.i.mesh.pos, c = Math.cos(o.rotation.z), s = Math.sin(o.rotation.z), q = o.position; for (let k = 0; k < p.length; k += 3) { const x = q.x + p[k] * c - p[k + 1] * s, y = q.y + p[k] * s + p[k + 1] * c, z = q.z + p[k + 2]; if (x < box.min.x) box.min.x = x; if (x > box.max.x) box.max.x = x; if (y < box.min.y) box.min.y = y; if (y > box.max.y) box.max.y = y; if (z < box.min.z) box.min.z = z; if (z > box.max.z) box.max.z = z; } } }
  function setCut(v) { const a = 'xyz'.indexOf(v.axis), n = [0, 0, 0]; n[a] = -1; const lo = box.min.getComponent(a), hi = box.max.getComponent(a); plane.set(new T.Vector3(...n), lo + (hi - lo) * v.cutAt - .013); dirty = 3; }
  const gm = [new T.LineBasicMaterial({ color: '#fff', transparent: true, opacity: .1 }), new T.LineBasicMaterial({ color: '#fff', transparent: true, opacity: .28 }), new T.LineBasicMaterial({ color: '#ffc933' })];
  function drawGrid(v) {
    for (const c of grid.children) c.geometry.dispose(); grid.clear();
    const seg = (a, m) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); grid.add(new T.LineSegments(g, m)); };
    const lines = (x0, y0, x1, y1) => { const A = [], B = []; for (let x = x0; x <= x1 + .1; x += 10) (Math.round(x - x0) % 50 ? A : B).push(x, y0, 0, x, y1, 0); for (let y = y0; y <= y1 + .1; y += 10) (Math.round(y - y0) % 50 ? A : B).push(x0, y, 0, x1, y, 0); seg(A, gm[0]); seg(B, gm[1]); };
    if (v.beds) for (let b = 0; b < v.beds; b++) { const x = b * (v.bed[0] + 25); lines(x, 0, x + v.bed[0], v.bed[1]); const [w, h] = v.bed; seg([x, 0, 0, x + w, 0, 0, x + w, 0, 0, x + w, h, 0, x + w, h, 0, x, h, 0, x, h, 0, x, 0, 0], gm[2]); }
    else { const r = Math.ceil((Math.max(-box.min.x, box.max.x, -box.min.y, box.max.y, 60) + 50) / 50) * 50; lines(-r, -r, r, r); }
    const c = box.getCenter(new T.Vector3()), k = Math.max(100, box.getSize(new T.Vector3()).length());
    grid.position.z = -.06; ground.scale.set(k * 6, k * 6, 1); ground.position.x = c.x; ground.position.y = c.y;
    sun.position.set(c.x - k * .55, c.y - k * .75, k * 1.5); sun.target.position.copy(c); const q = sun.shadow.camera; q.left = q.bottom = -k * .75; q.right = q.top = k * .75; q.near = 1; q.far = k * 4; q.updateProjectionMatrix();
  }
  const dm = new T.LineBasicMaterial({ color: '#fff', depthTest: false }); let lab = null;
  function drawDims(v) {
    for (const c of dims.children) c.geometry.dispose(); dims.clear(); lab = null; for (const k of ['lx', 'ly', 'lz']) $(k).style.display = 'none';
    if (!v.dims || v.beds) return; const { min: a, max: b } = box, o = 12, p = 3.5, s = b.clone().sub(a), y = a.y - o, x = b.x + o, z = .2;
    const P = [a.x, y, z, b.x, y, z, a.x, y - p, z, a.x, y + p, z, b.x, y - p, z, b.x, y + p, z, x, a.y, z, x, b.y, z, x - p, a.y, z, x + p, a.y, z, x - p, b.y, z, x + p, b.y, z, x, a.y, a.z, x, a.y, b.z, x - p, a.y, b.z, x + p, a.y, b.z];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const l = new T.LineSegments(g, dm); l.renderOrder = 9; dims.add(l);
    const f = n => n.toFixed(1).replace('.', ',') + ' mm'; lab = [['lx', new T.Vector3((a.x + b.x) / 2, y, z), f(s.x)], ['ly', new T.Vector3(x, (a.y + b.y) / 2, z), f(s.y)], ['lz', new T.Vector3(x, a.y, (a.z + b.z) / 2), f(s.z)]];
    for (const [k, , t] of lab) { $(k).textContent = t; $(k).style.display = 'block'; }
  }
  function fit(dir) {
    if (box.isEmpty()) return; const c = box.getCenter(new T.Vector3()), full = box.clone(); if (S.v.beds) { full.expandByPoint(new T.Vector3(0, 0, 0)); full.expandByPoint(new T.Vector3((S.v.beds - 1) * (S.v.bed[0] + 25) + S.v.bed[0], S.v.bed[1], 0)); full.getCenter(c); }
    const d = dir ? new T.Vector3(...dir).normalize() : cam.position.clone().sub(orb.target).normalize(), up = new T.Vector3(0, 0, 1), rt = new T.Vector3().crossVectors(up, d).normalize(), u = new T.Vector3().crossVectors(d, rt), ty = Math.tan(cam.fov * Math.PI / 360) * .8, tx = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * .94; let L = 60;
    for (let k = 0; k < 8; k++) { const p = new T.Vector3(k & 1 ? full.max.x : full.min.x, k & 2 ? full.max.y : full.min.y, k & 4 ? full.max.z : full.min.z).sub(c), z = p.dot(d); L = Math.max(L, Math.abs(p.dot(rt)) / tx + z, Math.abs(p.dot(u)) / ty + z); }
    orb.target.copy(c); cam.position.copy(c).addScaledVector(d, L); cam.near = L / 50; cam.far = L * 12; cam.updateProjectionMatrix(); orb.update(); dirty = 3;
  }
  // penanda sisi terbuka
  const mg = new T.CircleGeometry(1, 32), pg = (() => { const s = new T.Shape(); const a = .18, b = .6; [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return new T.ShapeGeometry(s); })();
  const mw = new T.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true }), mo = new T.MeshBasicMaterial({ color: '#ff6b2c', depthTest: false, transparent: true }), mi = new T.MeshBasicMaterial({ color: '#0e1238', depthTest: false, transparent: true });
  function markers(list, r) { marks.clear(); unghost(); for (const o of list) { const g = new T.Group(), a = new T.Mesh(mg, mw), b = new T.Mesh(pg, mi); a.renderOrder = 10; b.renderOrder = 11; b.position.z = .01; a.scale.setScalar(r); b.scale.setScalar(r); g.add(a, b); g.position.set(o.x, o.y, o.z); a.userData.mark = o; g.userData.a = a; marks.add(g); } dirty = 3; }
  function unghost() { if (ghost) { scene.remove(ghost); ghost = null; dirty = 3; } }
  function setGhost(mesh, t, col) { unghost(); if (!mesh) return; ghost = item(mesh, col, { xray: true, cut: false }); ghost.position.set(t.x, t.y, t.z); ghost.rotation.z = t.r * Math.PI / 180; scene.add(ghost); dirty = 3; }
  function select(i) { for (const o of model.children) { const p = o.userData.pick, s = i != null && o.userData.i.tile === i; if (s) { p.material = p.material.clone(); p.material.emissive.set('#ff6b2c'); p.material.emissiveIntensity = .45; } } dirty = 3; }
  const ray = new T.Raycaster(), hit = (e, l) => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); return ray.intersectObjects(l, false)[0]; };
  let dn = null, hov = null;
  cv.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; });
  cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch' || !marks.children.length) return; const h = hit(e, marks.children.map(m => m.userData.a)), m = h?.object || null; if (m === hov) return; if (hov) hov.material = mw; hov = m; if (m) m.material = mo; cv.style.cursor = m ? 'pointer' : ''; on.hover(m?.userData.mark || null); dirty = 3; });
  cv.addEventListener('pointerup', e => { if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return; dn = null; const m = hit(e, marks.children.map(m => m.userData.a)); hov = null; if (m) return on.mark(m.object.userData.mark); const h = hit(e, model.children.filter(o => o.visible).map(o => o.userData.pick)); on.pick(h ? h.object.userData.tile : null); });
  const v3 = new T.Vector3();
  function size() { const r = cv.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(r.width, r.height, false); const was = cam.aspect; cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); dirty = 3; if (S && Math.abs(was - cam.aspect) > .05) fit(); }
  const ro = new ResizeObserver(size); ro.observe(cv.parentElement); size();
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; orb.update();
    if (anim) { animT += dt; if (animT > anim) { anim = 0; on.animEnd?.(); } pose(); dirty = 3; }
    if (Math.abs(ex - exT) > .001) { ex += (exT - ex) * Math.min(1, dt * 12); pose(); dirty = 3; }
    if (!dirty) return; dirty--;
    for (const m of marks.children) m.quaternion.copy(cam.quaternion);
    R.render(scene, cam);
    if (lab) { const r = cv.getBoundingClientRect(); for (const [k, p] of lab) { v3.copy(p).project(cam); $(k).style.left = (v3.x + 1) / 2 * r.width + 'px'; $(k).style.top = (1 - v3.y) / 2 * r.height + 'px'; } }
  }
  requestAnimationFrame(frame);
  return {
    show, fit, markers, setGhost, unghost, select, setCut: v => { Object.assign(S.v, v); setCut(S.v); }, explode(x) { exT = x; S.v.explode = x; if (calm.matches) { ex = x; pose(); } dirty = 3; },
    play() { if (calm.matches || !S) return false; anim = Math.max(...S.list.map(i => i.ord)) * .28 + 1; animT = 0; return true; },
    bg(c) { scene.background = new T.Color(c); dirty = 3; }, box: () => box,
    png() { const r = R.getPixelRatio(); marks.visible = false; R.setPixelRatio(Math.max(2, r)); R.render(scene, cam); return new Promise(ok => cv.toBlob(b => { R.setPixelRatio(r); marks.visible = true; size(); ok(b); }, 'image/png')); },
    glb(list) { const s = new T.Scene(), rt = new T.Group(); rt.rotation.x = -Math.PI / 2; rt.scale.setScalar(.001); s.add(rt); const gs = new Map(); for (const i of list) { let g = gs.get(i.mesh); if (!g) { g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(i.mesh.P, 3)); g.setAttribute('normal', new T.BufferAttribute(i.mesh.N, 3)); gs.set(i.mesh, g); } const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: i.color, roughness: .45 })); m.position.set(i.x, i.y, i.z); m.rotation.z = i.r * Math.PI / 180; m.name = i.name || 'modul'; rt.add(m); } return new GLTFExporter().parseAsync(s, { binary: true }); },
  };
}
