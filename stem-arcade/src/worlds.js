import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { patch, fadeMat } from './shaders.js';

const { sin, cos, PI, abs, min, max, hypot } = Math;
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const pick = a => a[Math.floor(rnd(0, a.length))];

/* ---------- model kit ---------- */
const matte = patch(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .86 }));
const leafy = patch(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 }), { sway: .012 });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0);
const cone = (r, h, n = 7) => cyl(0, r, h, n);
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const tube = (pts, r, seg = 14, n = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, n);
/** Roughen a shape so it reads as cut foam rather than a primitive. */
const rough = (g, amt, f = 2.3) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amt * (sin(x * f * 3.1 + z * 5.3) * cos(y * f * 2.7 + x * 3.9) + .5 * sin(z * f * 4.1 + y * 7));
    p.setXYZ(i, x * k, y * k, z * k);
  }
  return g;
};

/** Collects coloured parts and bakes them into one mesh. */
class Kit {
  constructor() { this.parts = []; }
  add(geo, color, x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, s = 1 } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), sc));
    const n = g.attributes.position.count, c = new Float32Array(n * 3), p = g.attributes.position, col = new THREE.Color();
    for (let i = 0; i < n; i += 3) {
      if (typeof color === 'function') col.set(color((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3));
      else col.set(color);
      for (let j = 0; j < 3; j++) col.toArray(c, (i + j) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.parts.push(g); return this;
  }
  geo() { const g = mergeGeometries(this.parts); g.computeVertexNormals(); return g; }
  mesh(mat = matte, cast = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = cast; return m; }
}
const kit = f => { const k = new Kit(); f(k); return k; };
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

/** Slab with a sculpted top: heights and colours come from functions of x and z. */
function terrain(size, seg, base, height, color, side) {
  const k = new Kit(), g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  k.add(g, color);
  const h = size / 2, st = size / seg;
  for (let e = 0; e < 4; e++) for (let i = 0; i < seg; i++) {
    const a = -h + i * st, b = a + st, P = [[a, h], [h, -a], [-a, -h], [-h, a]][e], Q = [[b, h], [h, -b], [-b, -h], [-h, b]][e];
    const v = new THREE.BufferGeometry(), yp = height(...P), yq = height(...Q);
    v.setAttribute('position', new THREE.BufferAttribute(new Float32Array([P[0], base, P[1], Q[0], base, Q[1], Q[0], yq, Q[1], P[0], base, P[1], Q[0], yq, Q[1], P[0], yp, P[1]]), 3));
    k.add(v, side);
  }
  return k;
}
export const wave = (x, z, t) => .11 * sin(x * 1.5 + t * 1.1) + .08 * sin(z * 2.1 - t * 1.4 + x * .7) + .04 * sin((x + z) * 3.6 + t * 2);

const waterMat = (color, opacity, top) => {
  const m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, flatShading: true, roughness: .22, depthWrite: false });
  m.userData.crest = { value: 0 };
  return patch(m, { wave: top });
};
function waterBlock(size, h, color, op, waves) {
  const g = new THREE.BoxGeometry(size, h, size, waves ? 22 : 1, 1, waves ? 22 : 1).translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, waves ? waterMat(color, op, h) : patch(new THREE.MeshStandardMaterial({ color, transparent: true, opacity: op, roughness: .3, depthWrite: false })));
  m.renderOrder = waves ? 4 : 2; m.receiveShadow = !!waves; m.userData.top = h;
  if (!waves) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#9fe6dd', transparent: true, opacity: .5 })));
  return m;
}
const layer = (h, ...kids) => { const g = new THREE.Group(); g.userData.h = h; g.add(...kids); return g; };

/* ---------- City ---------- */
function city() {
  const road = '#4c5762', pave = '#cfd3d2', amber = '#ffb02e', stone = ['#e8e2d6', '#b9c3ca', '#8fa0ad', '#f0d9b0', '#d7dde0', '#c9785a'];
  // Bedrock and metro
  const rock = kit(k => {
    k.add(box(6, .28, 6), '#4a4f57');
    for (const z of [-1.9, 1.9]) {
      k.add(box(6, .5, 2.2), '#8a6f5a', 0, .28, z); k.add(box(6, .32, 2.2), '#a98c70', 0, .78, z);
      for (let i = 0; i < 9; i++) k.add(rough(ball(rnd(.1, .2), 0), .1), '#6d5747', rnd(-2.8, 2.8), rnd(.4, .85), z + (z > 0 ? 1.08 : -1.08));
    }
    k.add(box(6, .04, .08), '#d5dade', 0, .28, -.22); k.add(box(6, .04, .08), '#d5dade', 0, .28, .22);
    for (let x = -2.8; x < 3; x += .35) k.add(box(.1, .03, .7), '#2f353c', x, .28, 0);
    for (const x of [-2.5, -.85, .85, 2.5]) for (const z of [-.72, .72]) k.add(box(.14, .82, .14), '#c9ced1', x, .28, z);
  }).mesh();
  const train = new THREE.Group();
  for (let i = 0; i < 3; i++) train.add(at(kit(k => {
    k.add(box(1.02, .46, .52), '#f3efe6', 0, .06); k.add(box(1.03, .1, .53), amber, 0, .12); k.add(box(.86, .16, .54), '#23303a', 0, .28);
  }).mesh(), i * 1.1 - 1.1, .32, 0));
  // Streets
  const streets = kit(k => {
    k.add(box(6, .2, 6), road);
    for (const c of [-1.125, 1.125]) for (let i = 0; i < 20; i++) {
      const s = -2.85 + i * .3; if (abs(abs(s) - 1.125) < .5) continue;
      k.add(box(.14, .012, .025), '#f2efe4', s, .2, c); k.add(box(.025, .012, .14), '#f2efe4', c, .2, s);
    }
    for (const a of [-1.125, 1.125]) for (const b of [-1.125, 1.125]) for (let j = -3; j <= 3; j++) for (const s of [-.47, .47]) {
      k.add(box(.05, .012, .12), '#fff', a + j * .1, .2, b + s); k.add(box(.12, .012, .05), '#fff', a + s, .2, b + j * .1);
    }
  }).mesh();
  const lines = kit(k => { for (const c of [-1.51, -.74, .74, 1.51]) { k.add(box(6, .014, .022), amber, 0, .2, c); k.add(box(.022, .014, 6), amber, c, .2, 0); } }).mesh(glow, false);
  const bulbs = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#f44' })), lights = [];
  for (const a of [-1.125, 1.125]) for (const b of [-1.125, 1.125]) for (const [dx, dz, ax] of [[.44, .44, 0], [-.44, .44, 1]]) {
    lights.push(at(kit(k => { k.add(cyl(.016, .016, .42, 5), '#23292f'); k.add(box(.09, .15, .09), '#23292f', 0, .4); }).mesh(), a + dx, .2, b + dz));
    const bl = new THREE.Mesh(ball(.055, 0), bulbs[ax]); bl.position.set(a + dx, .8, b + dz); lights.push(bl);
  }
  const lanes = []; const carGeo = kit(k => { k.add(box(.34, .09, .17), '#fff', 0, .03); k.add(box(.18, .08, .15), '#27333d', -.02, .12); k.add(box(.17, .02, .14), '#fff', -.02, .2); }).geo();
  for (const ax of [0, 1]) for (const c of [-1.125, 1.125]) for (const d of [-1, 1]) lanes.push({ ax, c, d, cars: [0, 1, 2].map(i => ({ s: -2.8 + i * 1.95 + rnd(0, .6), v: .8 })) });
  const cars = new THREE.InstancedMesh(carGeo, matte, 24); cars.castShadow = true;
  for (let i = 0; i < 24; i++) cars.setColorAt(i, new THREE.Color(pick(['#ff6a3d', '#ffb02e', '#f6f2e9', '#4fa3c7', '#f6f2e9', '#7f8f9b'])));
  cars.frustumCulled = false;
  // Blocks
  const blocks = kit(k => {
    const tower = (x, z, w, d, h, col) => {
      k.add(box(w, h, d), col, x, .1, z); k.add(box(w + .05, .05, d + .05), '#f4f1ea', x, .1 + h, z);
      k.add(box(w * .4, .12, d * .35), '#6e7b86', x + w * .12, .15 + h, z);
      const n = max(2, Math.round(w / .19)), m = max(2, Math.round(d / .19));
      for (let y = .3; y < h - .05; y += .24) {
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.add(box(w / n * .56, .13, .012), rnd() < .3 ? '#ffc65c' : '#34444f', x - w / 2 + (i + .5) * w / n, y, z + s * (d / 2 + .003));
        for (let i = 0; i < m; i++) for (const s of [-1, 1]) k.add(box(.012, .13, d / m * .56), rnd() < .3 ? '#ffc65c' : '#34444f', x + s * (w / 2 + .003), y, z - d / 2 + (i + .5) * d / m);
      }
    };
    for (const x of [-2.25, 0, 2.25]) for (const z of [-2.25, 0, 2.25]) k.add(box(1.46, .1, 1.46), pave, x, 0, z);
    tower(-2.4, -2.4, .85, .85, 2.7, stone[2]); tower(-1.85, -1.85, .5, .5, 1.3, stone[3]);
    tower(0, -2.3, 1.1, .8, 1.9, stone[0]); tower(2.3, -2.3, .7, 1.1, 2.3, stone[5]);
    tower(-2.35, 0, .8, 1.1, 1.5, stone[1]); tower(2.45, .1, .7, .7, 1.7, stone[4]); tower(2, -.35, .4, .5, .9, stone[3]);
    tower(-2.4, 2.35, .7, .7, .95, stone[5]); tower(-1.9, 2.4, .35, .6, .6, stone[0]);
    tower(2.35, 2.3, .9, .7, .75, stone[1]);
    // Park
    k.add(box(1.3, .04, 1.3), '#7fa35f', 0, .1, 2.25); k.add(cyl(.28, .3, .05, 10), '#8fd0dc', .2, .14, 2.3);
    for (const [x, z] of [[-.42, 1.85], [-.45, 2.6], [.45, 1.8], [.1, 2.75], [.5, 2.7]]) { k.add(cyl(.025, .03, .2, 5), '#6d4b35', x, .12, z); k.add(rough(ball(.19), .08), '#5d8f4c', x, .42, z); }
    k.add(box(1.2, .22, 1.2), '#a7afb5', 0, .1, 0);
  }).mesh();
  // Crane and steel frame
  const steel = kit(k => {
    k.add(box(1.16, .06, 1.16), '#d9dcda');
    for (const x of [-.45, .15]) for (const z of [-.45, .45]) k.add(box(.07, 1.7, .07), '#c9543a', x, .06, z);
    for (let y = .55; y < 1.8; y += .55) { for (const z of [-.45, .45]) k.add(box(.67, .06, .06), '#c9543a', -.15, y, z); for (const x of [-.45, .15]) k.add(box(.06, .06, .96), '#c9543a', x, y, 0); if (y < 1.5) k.add(box(.6, .03, .9), '#e7e3d8', -.15, y + .06, 0); }
    for (const x of [-.09, .09]) for (const z of [-.09, .09]) k.add(box(.035, 2.7, .035), amber, .42 + x, .06, z);
    for (let y = .2; y < 2.7; y += .22) { k.add(box(.2, .022, .022), amber, .42, y, .09, { rz: .75 }); k.add(box(.2, .022, .022), amber, .42, y, -.09, { rz: -.75 }); k.add(box(.022, .022, .2), amber, .51, y, 0, { rx: .75 }); k.add(box(.022, .022, .2), amber, .33, y, 0, { rx: -.75 }); }
  }).mesh();
  const jib = new THREE.Group(); at(jib, .42, 2.78, 0);
  jib.add(kit(k => {
    k.add(box(.3, .26, .24), '#f3efe6', .02, -.02); k.add(box(.05, .6, .05), amber, 0, .22);
    for (const z of [-.07, .07]) k.add(box(3.3, .04, .04), amber, .85, .2, z); k.add(box(3.1, .035, .035), amber, .85, .38, 0);
    for (let x = -.7; x < 2.4; x += .2) k.add(box(.24, .02, .02), amber, x, .3, 0, { rz: (Math.round(x / .2) % 2) ? .9 : -.9 });
    k.add(box(.42, .42, .3), '#59636c', -.72, -.1); k.add(tube([[0, .8, 0], [1.1, .6, 0], [2.3, .4, 0]], .009, 6, 3), '#333', 0, 0, 0); k.add(tube([[0, .8, 0], [-.7, .4, 0]], .009, 3, 3), '#333');
  }).mesh());
  const hook = kit(k => { k.add(box(.012, 1.05, .012), '#222', 0, -1.05); k.add(box(.62, .08, .08), '#c9543a', 0, -1.16); k.add(box(.12, .08, .14), '#333', 0, 0); }).mesh(); hook.position.set(1.7, .2, 0); jib.add(hook);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const update = (t, dt) => {
    train.position.x = (((t * 1.5) % 14) - 7); train.children.forEach(c => { c.visible = abs(train.position.x + c.position.x) < 2.55; });
    const ph = t % 9, go = [ph < 3.6, ph > 4.5 && ph < 8.1];
    bulbs.forEach((b, i) => b.color.set(go[i] ? '#4dffa0' : '#ff4a3a'));
    let n = 0;
    for (const L of lanes) for (const c of L.cars) {
      let gap = 6; for (const o of L.cars) if (o !== c) gap = min(gap, ((o.s - c.s) % 6 + 6) % 6);
      let free = gap - .5;
      if (!go[L.ax]) for (const x of [-1.125, 1.125]) { const g = x - .62 - c.s; if (g > -.06) free = min(free, max(0, g)); }
      const vt = min(1.35, max(0, free) * 2.6); c.v += (vt - c.v) * min(1, dt * (vt < c.v ? 9 : 2.2)); c.s += c.v * dt; if (c.s > 3) c.s -= 6;
      const p = c.s * L.d, k = min(1, max(.001, (3 - abs(c.s)) * 3.4)), off = .18 * L.d;
      Q.setFromAxisAngle(Y, L.ax ? (L.d > 0 ? -PI / 2 : PI / 2) : (L.d > 0 ? 0 : PI));
      M.compose(L.ax ? new THREE.Vector3(L.c - off, .2, p) : new THREE.Vector3(p, .2, L.c + off), Q, new THREE.Vector3(k, k, k)); cars.setMatrixAt(n++, M);
    }
    cars.instanceMatrix.needsUpdate = true;
    jib.rotation.y = .5 + sin(t * .22) * 1.1; hook.position.x = 1.55 + sin(t * .37) * .5; hook.rotation.z = sin(t * 1.4) * .05;
  };
  return { layers: [layer(1.1, rock, train), layer(.2, streets, lines, cars, ...lights), layer(.32, blocks), layer(3.2, steel, jib)], update };
}

/* ---------- Ocean ---------- */
function ocean() {
  const bed = (x, z) => .5 + .16 * sin(x * 1.1 + 1) * cos(z * .9) + .1 * sin(x * 2.7 + z * 1.9) + (hypot(x + 1.9, z + 1.8) < 1.3 ? (1.3 - hypot(x + 1.9, z + 1.8)) * .75 : 0);
  const floor = terrain(6, 20, 0, bed, (x, y, z) => y > .95 ? '#8a8f86' : y > .68 ? '#cdb98a' : pick(['#e6cf9a', '#dfc58c', '#e9d6a8']), '#b99a68');
  const reef = ['#ff7352', '#ff9a5b', '#f45d86', '#ffd05e', '#b06fd0'];
  const onBed = (g, c, x, z, o) => floor.add(g, c, x, bed(x, z) - .03, z, o);
  for (let i = 0; i < 26; i++) {
    const a = rnd(0, 6.28), r = rnd(.3, 1.5), x = max(-2.7, min(2.7, 1.5 + cos(a) * r)), z = max(-2.7, min(2.7, 1.3 + sin(a) * r)), c = pick(reef), t = i % 4;
    if (t === 0) for (let j = 0; j < 6; j++) onBed(cyl(.028, .055, rnd(.3, .62), 5), c, x + rnd(-.05, .05), z + rnd(-.05, .05), { rx: rnd(-.6, .6), rz: rnd(-.6, .6) });
    else if (t === 1) onBed(rough(ball(rnd(.14, .24)), .09), c, x, z, { s: [1, .75, 1] });
    else if (t === 2) { onBed(cyl(.04, .06, .2, 6), c, x, z); floor.add(cyl(.26, .06, .1, 9), c, x, bed(x, z) + .16, z); }
    else for (let j = 0; j < 4; j++) onBed(cyl(.05, .04, rnd(.18, .4), 7), c, x + rnd(-.12, .12), z + rnd(-.12, .12));
  }
  for (let i = 0; i < 9; i++) onBed(rough(ball(rnd(.12, .32), 0), .12), pick(['#73827f', '#8b9890', '#5f7071']), rnd(-2.6, .6), rnd(-.4, 2.6));
  for (const [x, z, h] of [[-1.9, -1.8, .55], [-1.55, -2.1, .4], [-2.3, -1.5, .35]]) onBed(cyl(.09, .2, h, 7), '#4d5458', x, z);
  // Fallen anchor
  onBed(tube([[-.35, .32, 0], [0, .08, .02], [.35, .32, 0]], .05, 8), '#3b5560', -.6, 1.5, { ry: .7, rx: -.3 }); onBed(box(.08, .85, .08), '#3b5560', -.6, 1.5, { rx: -.3, ry: .7 });
  const kelp = kit(k => { for (let i = 0; i < 12; i++) { const x = rnd(-2.7, -1.2), z = rnd(.8, 2.6), h = rnd(.7, 1.5); k.add(tube([[0, 0, 0], [.09, h * .35, .04], [-.06, h * .7, 0], [.05, h, .05]], .035, 7, 4), pick(['#4f9a5d', '#79b45a', '#2f7d62']), x, bed(x, z) - .05, z); } }).mesh(leafy);

  // Submarine and sonar
  const sub = new THREE.Group();
  sub.add(kit(k => {
    k.add(new THREE.CapsuleGeometry(.3, .95, 4, 9).rotateZ(PI / 2), '#ffc53a'); k.add(box(.36, .3, .24), '#ffc53a', -.04, .24); k.add(box(.24, .06, .3), '#e39a1f', -.04, .52);
    k.add(tube([[-.05, .5, 0], [-.05, .78, 0], [.08, .82, 0]], .025, 8), '#e39a1f');
    for (const x of [-.32, 0, .32]) for (const s of [-1, 1]) { k.add(cyl(.09, .09, .04, 9), '#fff4da', x, 0, s * .27, { rx: s * PI / 2 }); k.add(cyl(.06, .06, .05, 9), '#1d5d70', x, 0, s * .28, { rx: s * PI / 2 }); }
    k.add(box(.2, .5, .05), '#e39a1f', -.72, -.25); k.add(box(.2, .05, .5), '#e39a1f', -.72, -.02);
  }).mesh());
  const prop = kit(k => { k.add(box(.04, .42, .09), '#6b4a1c', 0, -.21); k.add(box(.04, .09, .42), '#6b4a1c', 0, -.045); }).mesh(); prop.position.x = -.86; sub.add(prop);
  const pings = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .022, 6, 40).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#c8fff0', transparent: true, depthWrite: false })); m.renderOrder = 3; return m; });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(.85, 1.25, 28, 1, true).translate(0, -.62, 0), fadeMat('#b8fff0', .5, 'y', 1.2)); beam.renderOrder = 3;
  const deep = waterBlock(5.96, 1.4, '#3aa6ab', .13);
  // Mid water
  const fishGeo = kit(k => { k.add(ball(.13, 0), '#fff', 0, 0, 0, { s: [1.5, .8, .5] }); k.add(cone(.09, .16, 4), '#fff', -.29, 0, 0, { rz: -PI / 2, s: [1, 1, .35] }); }).geo();
  const N = 34, fish = new THREE.InstancedMesh(fishGeo, matte, N); fish.castShadow = true; fish.frustumCulled = false;
  const fp = Array.from({ length: N }, (_, i) => ({ r: rnd(1.1, 2.1), h: rnd(.25, 1), o: rnd(0, 1.9) + (i % 3) * 2.1, s: rnd(.75, 1.25) }));
  fp.forEach((_, i) => fish.setColorAt(i, new THREE.Color(pick(['#ff8a5c', '#ffd05e', '#f7f3e6', '#ff8a5c']))));
  const whale = kit(k => {
    k.add(ball(.55, 1), (x, y) => y < -.1 ? '#dfe9e6' : '#6aa0c4', 0, 0, 0, { s: [1.75, .85, .8] }); k.add(ball(.3, 1), '#6aa0c4', -.85, .05, 0, { s: [1.6, .55, .5] });
    for (const s of [-1, 1]) { k.add(box(.32, .05, .42), '#5688ab', -1.32, .06, s * .2, { ry: s * .5 }); k.add(box(.24, .05, .5), '#5688ab', .3, -.2, s * .6, { ry: s * -.5, rx: s * .35 }); k.add(ball(.035, 0), '#0f2430', .72, .02, s * .27); }
  }).mesh();
  const mid = waterBlock(5.96, 1.25, '#52c0bb', .13);
  // Surface
  const top = waterBlock(5.98, .62, '#36b5ad', .6, true);
  const ship = kit(k => {
    const hull = new THREE.BoxGeometry(2.1, .5, .74, 4, 1, 1), p = hull.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); let z = p.getZ(i); if (p.getY(i) < 0) z *= .68; if (x > 1) { z *= .06; if (p.getY(i) > 0) p.setX(i, 1.25); } else if (x > .5) z *= .8; p.setZ(i, z); }
    k.add(hull, (x, y) => y < -.02 ? '#e2553d' : '#f7f1e3', 0, .08); k.add(box(1.9, .05, .6), '#c98b55', -.05, .31);
    k.add(box(.42, .5, .5), '#f7f1e3', -.68, .34); k.add(box(.44, .13, .52), '#1f5465', -.68, .6); k.add(box(.5, .05, .58), '#e2553d', -.68, .84); k.add(cyl(.07, .08, .3, 8), '#ffc53a', -.76, .88);
    const cc = ['#ffc53a', '#3f8fa8', '#f4714f', '#e9e2cf', '#79b45a'];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let l = 0; l < (i === 1 ? 2 : 1); l++) k.add(box(.36, .2, .25), cc[(i * 2 + j + l * 3) % 5], -.2 + i * .39, .36 + l * .205, -.14 + j * .28);
  }).mesh();
  const buoy = kit(k => { k.add(cyl(.2, .24, .16, 9), '#e2553d', 0, -.06); k.add(cyl(.04, .13, .46, 6), '#f7f1e3', 0, .1); k.add(ball(.07, 0), '#ffc53a', 0, .6); }).mesh();
  const berg = kit(k => { k.add(rough(new THREE.DodecahedronGeometry(.55, 0), .2), (x, y) => y > .05 ? '#f4fbfb' : '#a8dde2', 0, 0, 0, { s: [1, 1, .9] }); k.add(rough(new THREE.DodecahedronGeometry(.34, 0), .2), (x, y) => y > .05 ? '#f4fbfb' : '#a8dde2', .42, -.05, .15); }).mesh();
  const M = new THREE.Matrix4(), O = new THREE.Object3D();
  const float = (o, x, z, y, t, k = 1) => { const h = wave(x, z, t); o.position.set(x, .62 + h * k + y, z); o.rotation.z = (wave(x + .4, z, t) - wave(x - .4, z, t)) * .9 * k; o.rotation.x = -(wave(x, z + .4, t) - wave(x, z - .4, t)) * .7 * k; };
  const update = t => {
    const a = t * .16; sub.position.set(cos(a) * 1.2, .8 + sin(t * .7) * .05, sin(a) * 1.1 - .1); sub.rotation.y = -a - PI / 2; prop.rotation.x = t * 9;
    beam.position.copy(sub.position); beam.position.y -= .25;
    pings.forEach((p, i) => { const k = (t * .42 + i / 4) % 1; p.position.set(sub.position.x, sub.position.y - .2 - k * 1.15, sub.position.z); p.scale.setScalar(.1 + k * .78); p.scale.y = 1; p.material.opacity = (1 - k) * .95; });
    fp.forEach((f, i) => { const q = t * .34 / f.s + f.o; O.position.set(cos(q) * f.r, f.h + sin(t + i) * .05, sin(q) * f.r); O.rotation.set(0, -q - PI / 2, 0); O.scale.setScalar(f.s); O.updateMatrix(); fish.setMatrixAt(i, O.matrix); }); fish.instanceMatrix.needsUpdate = true;
    whale.position.set(-.1 + sin(t * .2) * .2, .62 + sin(t * .5) * .08, -.1); whale.rotation.set(0, .5 + sin(t * .2) * .2, sin(t * .5) * .05);
    float(ship, .35, .75, .02, t); ship.rotation.y = .32; float(buoy, -2, 1.75, 0, t, 1.3); float(berg, -1.3, -1.6, -.02, t, .5);
  };
  return { layers: [layer(1, floor.mesh(), kelp), layer(1.4, deep, sub, beam, ...pings), layer(1.25, mid, fish, whale), layer(1.6, top, ship, buoy, berg)], update, water: [top] };
}

/* ---------- Sky ---------- */
const cloudMat = patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), { puff: .03 });
function cloud(w, seedN = 0) {
  const n = 5 + (seedN % 3), parts = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) * 2 - 1, r = w * (.2 + .16 * (1 - u * u) + rnd(-.02, .04));
    const g = rough(new THREE.IcosahedronGeometry(r, 3), .035); g.deleteAttribute('uv');
    const p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < -r * .35) p.setY(j, -r * .35 + (p.getY(j) + r * .35) * .15);
    parts.push(g.translate(u * w * .42, r * .35, rnd(-.1, .1) * w));
  }
  const g = mergeGeometries(parts); g.computeVertexNormals();
  const m = new THREE.Mesh(g, cloudMat); m.castShadow = true; m.receiveShadow = true; return m;
}
function sky() {
  const hills = (x, z) => { const e = max(0, 1 - max(abs(x), abs(z)) / 3); return 1.02 + (.34 * sin(x * .9 + .6) * cos(z * .8 - .4) + .2) * min(1, e * 3) * (abs(z - 1.35) < .55 ? .12 : 1); };
  const fields = ['#a9c46c', '#8db45f', '#d9c874', '#c2d083', '#7fa85a', '#e2b867'];
  const land = terrain(6, 16, .72, hills, (x, y, z) => fields[(Math.floor((x + 9) / 1.1) * 3 + Math.floor((z + 9) / .95) * 5) % 6], '#9a7654');
  // Floating underside
  const rock = new THREE.CylinderGeometry(4.24, .9, 1.35, 4, 4).rotateY(PI / 4), rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) { const y = rp.getY(i); if (y < .6 && y > -.6) { const k = 1 + .16 * sin(i * 2.4); rp.setX(i, rp.getX(i) * k); rp.setZ(i, rp.getZ(i) * (1 + .16 * cos(i * 3.1))); } }
  land.add(rock, (x, y) => y > .35 ? '#8d6a4d' : pick(['#76808a', '#8a939b', '#69737d']), 0, .05, 0);
  land.add(box(4.6, .03, .62), '#59626b', -.1, 1.05, 1.35); for (let i = 0; i < 7; i++) land.add(box(.3, .012, .05), '#fff', -1.9 + i * .6, 1.08, 1.35);
  land.add(box(.5, .3, .4), '#d9573f', 1.7, 1.1, .3); land.add(cyl(.32, .36, .2, 4), '#f4efe4', 1.7, 1.4, .3, { ry: PI / 4 }); land.add(cyl(.09, .11, .7, 7), '#f4efe4', 2.2, 1.1, .4); land.add(cyl(.2, .15, .18, 7), '#2f5f78', 2.2, 1.78, .4);
  for (let i = 0; i < 22; i++) { const x = rnd(-2.7, 2.7), z = rnd(-2.7, .1); land.add(cone(rnd(.1, .17), rnd(.3, .52), 6), pick(['#4d8052', '#5f9457']), x, hills(x, z) - .02, z); }
  const mills = [[-1.9, -1.1], [-.6, -1.9], [.8, -1.2]].map(([x, z]) => {
    const g = at(kit(k => { k.add(cyl(.03, .055, 1.15, 7), '#fbfaf6'); k.add(box(.1, .1, .22), '#fbfaf6', 0, 1.1, .03); }).mesh(), x, hills(x, z) - .03, z, .5);
    const r = kit(k => { for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; k.add(box(.06, .52, .015), '#fbfaf6', -sin(a) * .02, 0, 0, { rz: a }); } k.add(ball(.05, 0), '#e4573d'); }).mesh(); r.position.set(0, 1.15, .17); g.add(r); return { g, r };
  });
  // Cloud deck
  const deck = [[-1.5, .3, -1.4, 2.5, .2], [1.6, .15, -1.9, 1.9, -.3], [2, .35, .9, 1.7, .5], [-2, .1, 1.5, 1.8, .1], [.1, .5, .2, 1.3, .9]].map(([x, y, z, w, r], i) => ({ m: at(cloud(w, i), x, y, z, r), x }));
  const rain = kit(k => { for (let i = 0; i < 26; i++) k.add(box(.014, .16, .014), '#4f97bd', rnd(-2.5, -.6), rnd(-.8, .05), rnd(-1.9, -.9)); }).mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false);
  // Aircraft
  const plane = (body, trim) => {
    const g = kit(k => {
      k.add(new THREE.CapsuleGeometry(.17, 1.15, 5, 10).rotateZ(PI / 2), (x, y) => y < -.07 ? trim : body); k.add(cone(.17, .5, 9), body, -.7, .02, 0, { rz: PI / 2, s: [1, 1, .9] });
      const wing = s => { const sh = new THREE.Shape(); sh.moveTo(.28, 0); sh.lineTo(-.18, s * 1.15); sh.lineTo(-.42, s * 1.15); sh.lineTo(-.24, 0); return new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false }).rotateX(PI / 2); };
      for (const s of [-1, 1]) { k.add(wing(s), trim, .05, -.03, 0); k.add(wing(s), trim, -.86, .1, 0, { s: [.5, .8, .38] }); k.add(cyl(.075, .06, .32, 8), '#dfe5e8', .1, -.14, s * .48, { rz: PI / 2 }); }
      const fin = new THREE.Shape(); fin.moveTo(.12, 0); fin.lineTo(-.24, .46); fin.lineTo(-.4, .46); fin.lineTo(-.28, 0); k.add(new THREE.ExtrudeGeometry(fin, { depth: .05, bevelEnabled: false }), trim, -.72, .08, -.025);
      k.add(box(.13, .08, .22), '#21485c', .58, .07); for (let i = 0; i < 6; i++) k.add(box(.07, .06, .345), '#21485c', .32 - i * .14, .03);
    }).mesh();
    return g;
  };
  const trail = (R, len, r) => { const g = new THREE.TorusGeometry(R, r, 7, 60, len), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = 1 + (uv.getX(i)) * 2.2, a = uv.getX(i) * len, cx = cos(a) * R, cy = sin(a) * R; p.setXYZ(i, cx + (p.getX(i) - cx) * k, cy + (p.getY(i) - cy) * k, p.getZ(i) * k); uv.setX(i, 1 - uv.getX(i)); } const m = new THREE.Mesh(g.rotateX(PI / 2), fadeMat('#ffffff', .95)); m.renderOrder = 3; return m; };
  const flight = (R, body, trim, s) => { const g = new THREE.Group(), p = plane(body, trim); p.scale.setScalar(s); p.position.x = R; p.rotation.order = 'YXZ'; p.rotation.y = PI / 2; p.rotation.x = -.38; g.add(p); for (const o of [-.48, .48]) { const m = trail(R + o * s, 3.3, .042 * s); m.rotation.y = -.42 * s * 1.0 / R; m.position.y = -.14 * s + (o > 0 ? 1 : -1) * .16 * s; g.add(m); } return g; };
  const jet = flight(1.95, '#fffaf0', '#e4573d', 1.12), glider = flight(1.05, '#ffd35c', '#2f6f92', .55); jet.position.y = .75; glider.position.y = .1;
  // Balloons
  const balloon = (c1, c2, s) => { const g = kit(k => {
    const b = new THREE.SphereGeometry(.62, 12, 10), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const q = 1 + y * .62; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); p.setY(i, y * 1.3); } }
    k.add(b, (x, y, z) => Math.floor((Math.atan2(z, x) + PI) / (PI / 6) + .001) % 2 ? c1 : c2, 0, 1.35, 0); k.add(box(.24, .19, .24), '#a8713f', 0, 0, 0); for (const x of [-.1, .1]) for (const z of [-.1, .1]) k.add(box(.012, .42, .012), '#5d4630', x, .18, z);
  }).mesh(); g.scale.setScalar(s); return g; };
  const b1 = balloon('#ffd35c', '#e4573d', 1), b2 = balloon('#fffaf0', '#2f86ad', .72), b3 = balloon('#f28cb1', '#fffaf0', .5), high = cloud(1.2, 2);
  const update = t => {
    mills.forEach((m, i) => { m.r.rotation.z = -t * (1.5 + i * .2); });
    deck.forEach((d, i) => { d.m.position.x = d.x + sin(t * .16 + i * 2) * .22; });
    rain.position.y = -((t * 1.1) % .3);
    jet.rotation.y = t * .3; glider.rotation.y = t * .42 + 2;
    b1.position.set(-1.3, .15 + sin(t * .5) * .12, .5); b2.position.set(1.5, .55 + sin(t * .6 + 2) * .12, -1.1); b3.position.set(-.2, 1.2 + sin(t * .7 + 4) * .1, -2); b1.rotation.y = t * .12; b2.rotation.y = -t * .1;
    high.position.set(1.7 + sin(t * .13) * .2, .25, 1.3);
  };
  return { layers: [layer(1.55, land.mesh(), ...mills.map(m => m.g)), layer(1, ...deck.map(d => d.m), rain), layer(.95, jet, glider), layer(2.6, b1, b2, b3, high)], update, lift: .75 };
}

/* ---------- Jungle ---------- */
function jungle() {
  const river = z => .55 * sin(z * .9 + .4) + .1;
  const soil = kit(k => {
    k.add(box(6, .34, 6), '#4b3527'); k.add(box(6, .4, 6), '#6b4a30', 0, .34); k.add(box(6, .2, 6), '#83603b', 0, .74);
    for (let i = 0; i < 46; i++) { const e = i % 4, u = rnd(-2.8, 2.8), y = rnd(.1, .75), g = rough(ball(rnd(.06, .19), 0), .12), c = pick(['#a39a86', '#8b8272', '#c0a983']); k.add(g, c, ...(e === 0 ? [u, y, 3] : e === 1 ? [3, y, u] : e === 2 ? [u, y, -3] : [-3, y, u])); }
    for (const [x, z] of [[-2, -1.8], [1.9, -1.9], [-1.9, 1.7], [2, 1.5]]) for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, r = rnd(.7, 1.25); k.add(tube([[0, 1.0, 0], [cos(a) * r * .4, .97, sin(a) * r * .4], [cos(a) * r, .9, sin(a) * r]], .05, 8, 5), '#c59a68', x, 0, z); }
    for (const e of [0, 1, 2, 3]) for (let i = 0; i < 5; i++) { const u = -2.4 + i * 1.2, pts = [[u, .92, 3.01], [u + rnd(-.2, .2), .6, 3.03], [u + rnd(-.4, .4), rnd(.15, .35), 3.01]]; k.add(tube(pts, .04, 8, 5), '#c59a68', 0, 0, 0, { ry: e * PI / 2 }); k.add(tube([pts[1], [u + .3, .42, 3.02]], .024, 5, 4), '#c59a68', 0, 0, 0, { ry: e * PI / 2 }); }
  }).mesh();
  const myc = kit(k => { for (const e of [0, 1, 2, 3]) for (let i = 0; i < 11; i++) { const u = -2.7 + i * .54; k.add(ball(rnd(.025, .05), 0), '#ffe9a0', 0, 0, 0, { ry: 0 }); k.parts.at(-1).translate(u, rnd(.2, .8), 3.03).rotateY(e * PI / 2); } for (let i = 0; i < 30; i++) k.add(ball(rnd(.03, .06), 0), '#ffe9a0', rnd(-2.7, 2.7), .95, rnd(-2.7, 2.7)); }).mesh(glow, false);
  // Forest floor
  const g0 = (x, z) => { const d = abs(x - river(z)); return d < .42 ? .06 : .26 + .1 * sin(x * 1.7 + 2) * cos(z * 1.5) + min(.12, (d - .42) * .3); };
  const ground = terrain(6, 26, 0, g0, (x, y, z) => y < .16 ? '#8d6b45' : pick(['#4f9a4d', '#5aa653', '#458c48', '#68b058']), '#6d8f3c');
  const og = (g, c, x, z, o) => ground.add(g, c, x, g0(x, z) - .02, z, o);
  for (let i = 0; i < 44; i++) { const x = rnd(-2.8, 2.8), z = rnd(-2.8, 2.8); if (abs(x - river(z)) < .62) continue; const c = pick(['#2f7d44', '#79bf58', '#3d9150']); for (let j = 0; j < 6; j++) { const a = j * 1.05 + i; ground.add(cone(.055, .42, 4), c, x + cos(a) * .1, g0(x, z), z + sin(a) * .1, { rz: -cos(a) * .85, rx: sin(a) * .85, s: [1, 1, .6] }); } }
  for (const [x, z, s, c] of [[-1.3, 2.3, 1, '#e8503f'], [-1.05, 2.5, .7, '#e8503f'], [1.6, .3, .9, '#f39a3c'], [1.35, .5, .6, '#f39a3c'], [-2.5, .1, .8, '#f28cb1']]) { og(cyl(.05, .07, .26 * s, 7), '#fbf1dc', x, z); ground.add(new THREE.SphereGeometry(.18 * s, 9, 5, 0, PI * 2, 0, PI / 2), c, x, g0(x, z) + .22 * s, z); }
  for (let i = 0; i < 7; i++) { const z = -2.6 + i * .85; og(rough(ball(rnd(.1, .18), 0), .1), '#9aa39a', river(z) + (i % 2 ? .48 : -.48), z); }
  const jag = kit(k => { k.add(ball(.24, 1), '#f0a03c', 0, .36, 0, { s: [1.7, .82, .8] }); k.add(ball(.16, 1), '#f0a03c', .47, .47, 0); k.add(box(.12, .08, .13), '#fbe6bd', .6, .39, 0); for (const s of [-1, 1]) { k.add(cone(.05, .1, 4), '#f0a03c', .43, .59, s * .09); k.add(ball(.022, 0), '#1c1c14', .6, .5, s * .07); for (const x of [-.27, .25]) k.add(cyl(.05, .045, .32, 6), '#f0a03c', x, 0, s * .12); } k.add(tube([[-.38, .42, 0], [-.6, .4, .05], [-.74, .62, .08]], .032, 8), '#f0a03c'); for (let i = 0; i < 16; i++) { const a = rnd(-1.2, 1.2), x = rnd(-.3, .3); k.add(ball(.032, 0), '#5b3417', x, .36 + cos(a) * .19, sin(a) * .185); } }).mesh(); at(jag, 1.55, g0(1.6, 2.1) - .02, 2.05, .5);
  const water = new THREE.PlaneGeometry(1, 6, 3, 30).rotateX(-PI / 2), wp = water.attributes.position; for (let i = 0; i < wp.count; i++) wp.setX(i, wp.getX(i) * .88 + river(wp.getZ(i)));
  const wmat = waterMat('#4fd0c0', .82, 0), stream = new THREE.Mesh(water, wmat); stream.position.y = .1; stream.scale.y = .25; stream.receiveShadow = true; stream.renderOrder = 2; stream.userData.top = 0;
  // Trunks and falls
  const trees = [[-2, -1.8, 2.2, .24], [1.9, -1.9, 2.5, .27], [-1.9, 1.7, 1.9, .2], [2, 1.5, 1.7, .18], [-1.05, -.2, 1.6, .13], [2.45, -.2, 1.5, .13]];
  const trunks = kit(k => {
    for (const [x, z, h, r] of trees) { k.add(cyl(r * .62, r, h, 7), pick(['#7a5134', '#8a5f3c', '#6e4a33']), x, 0, z); for (let j = 0; j < 5; j++) { const a = j * 1.26; k.add(cone(r * .5, .6, 4), '#7a5134', x + cos(a) * r * .9, 0, z + sin(a) * r * .9, { rz: cos(a) * .35, rx: -sin(a) * .35 }); } for (let j = 0; j < 2; j++) { const a = rnd(0, 6); k.add(tube([[0, 0, 0], [cos(a) * .3, .22, sin(a) * .3], [cos(a) * .55, .5, sin(a) * .55]], r * .26, 6, 5), '#7a5134', x, h * .62, z); } }
    k.add(tube([[-1.95, 1.7, -1.7], [-.5, 1.0, -.9], [.6, 1.0, -1], [1.9, 1.9, -1.8]], .028, 22, 5), '#4d8b3e'); k.add(tube([[-1.9, 1.5, 1.6], [-1.6, .8, .7], [-1.1, 1.3, -.2]], .024, 14, 5), '#4d8b3e');
    for (const [x, y, z, s] of [[-.35, 0, -2.45, .7], [.35, 0, -2.6, .75], [0, .45, -2.55, .62], [-.6, 0, -2.6, .5], [.75, 0, -2.45, .5]]) k.add(rough(new THREE.DodecahedronGeometry(s, 0), .13), (a, b) => b > .85 ? '#5aa653' : pick(['#7d8a84', '#8c9891']), x, y + s * .5, z, { s: [1, 1.15, .7] });
  }).mesh();
  const fallMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;vec3 p=position;p.z+=.03*sin(uv.x*14.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform float uTime;varying vec2 v;float h(float n){return fract(sin(n)*43758.5);}void main(){float c=floor(v.x*9.);float s=fract(v.y*1.6+uTime*(.9+h(c)*.5)+h(c+3.));float k=smoothstep(.0,.5,s)*smoothstep(1.,.6,s);gl_FragColor=vec4(mix(vec3(.45,.85,.82),vec3(.97,1.,1.),k*.8+smoothstep(.25,0.,v.y)),.92);\n#include <colorspace_fragment>\n}' });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.45, 9, 1), fallMat); fall.position.set(.08, .62, -1.98); fall.rotation.x = -.14;
  // Canopy
  const canopy = kit(k => {
    const green = ['#2f8a4b', '#3fa055', '#58b45c', '#8ccf5e', '#247645'];
    const clump = (x, y, z, r) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, q = i ? r * .72 : 0; k.add(rough(ball(i ? r * rnd(.5, .68) : r * .85, 1), .07), (px, py) => py > y + r * .45 ? pick(['#8ccf5e', '#74c25c']) : pick(green), x + cos(a) * q, y + (i ? rnd(-.15, .1) : .15) * r, z + sin(a) * q, { s: [1, .72, 1] }); } };
    clump(-2, .55, -1.8, .98); clump(1.9, .85, -1.9, 1.05); clump(-1.9, .25, 1.7, .8); clump(2, .1, 1.5, .72); clump(-1.05, -.1, -.2, .5); clump(2.45, -.15, -.2, .46);
    for (let i = 0; i < 18; i++) { const [x, z] = pick(trees), a = rnd(0, 6.28); k.add(ball(.065, 0), pick(['#f28cb1', '#ffd35c', '#f28cb1']), x + cos(a) * .75, rnd(.5, .95), z + sin(a) * .75); }
  }).mesh(leafy);
  const toucan = kit(k => { k.add(ball(.2, 1), (x) => x > .1 ? '#fff3cf' : '#20262b', 0, .2, 0, { s: [.85, 1.25, .8], rz: -.2 }); k.add(ball(.13, 1), '#20262b', .06, .5, 0); k.add(cone(.09, .42, 6), '#ff9d2e', .14, .5, 0, { rz: -1.75, s: [1, 1, .6] }); k.add(box(.09, .34, .1), '#20262b', -.14, -.18, 0, { rz: -.4 }); for (const s of [-1, 1]) k.add(ball(.035, 0), '#5cc3e8', .11, .54, s * .1); }).mesh(); toucan.scale.setScalar(1.25); at(toucan, -1.75, .82, 1.95, -.6);
  const shafts = [[-.4, .3, .5], [.7, .9, .42], [.2, -1, .36]].map(([x, z, r]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .7, r, 3, 18, 1, true).translate(0, .1, 0), fadeMat('#ffeaa0', .34, 'y', 1.1, .55)); m.position.set(x, 0, z); m.rotation.z = -.28; m.renderOrder = 4; return m; });
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .06, .2, 0, .16, .17, 0, -.02, 0, 0, .04, .15, 0, -.02, .1, 0, -.16]), 3)); wing.computeVertexNormals();
  const flies = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: ['#4fc3f0', '#f28cb1', '#ffd35c'][i % 3], side: THREE.DoubleSide, roughness: .7 }); const a = new THREE.Mesh(wing, m), b = new THREE.Mesh(wing, m); b.scale.x = -1; g.add(a, b); g.userData = { a, b, o: rnd(0, 9), r: rnd(.6, 1.5) }; return g; });
  const update = t => {
    fallMat.uniforms.uTime.value = t; jag.rotation.y = .5 + sin(t * .4) * .06;
    toucan.rotation.z = sin(t * 1.1) * .05; toucan.rotation.y = -.6 + sin(t * .5) * .3;
    flies.forEach(g => { const u = g.userData, q = t * .4 + u.o; g.position.set(cos(q) * u.r + .3, .1 + sin(q * 2.3) * .3 - .5, sin(q * 1.1) * u.r + .6); g.rotation.y = -q; const f = sin(t * 11 + u.o) * .95; u.a.rotation.z = f; u.b.rotation.z = -f; });
  };
  return { layers: [layer(.94, soil, myc), layer(.36, ground.mesh(), stream, jag), layer(1.95, trunks, fall), layer(1.6, canopy, toucan, ...shafts, ...flies)], update, water: [stream] };
}

export const buildWorlds = () => ({ city: city(), ocean: ocean(), sky: sky(), jungle: jungle() });

/* ---------- Mood and concept copy ---------- */
export const WORLDS = {
  city: {
    name: 'City', topic: 'Urban mechanics and traffic flow',
    ui: { ink: '#ffffff', key: '#ffb02e', keyInk: '#22282e', panel: '#46525e', card: '#4d5a66' },
    mood: { wall: '#74828f', fog: '#6b7985', letter: '#ffb02e', accent: '#ffb02e', sun: '#fff1da', sunI: 2.7, sky: '#e8e8e8', ground: '#8a8178', hemi: 1.75, near: 26, far: 62, grid: 1, caustic: 0, cloud: 0, dapple: 0, p: '#ffc561', px: .12, py: .3, pz: 0, size: 5, wob: .1, ring: 0, wisp: 0, pa: .9, sx: 7, sy: 11, sz: 8 },
    layers: [['Bedrock and metro', 'One full train replaces hundreds of cars.'], ['Traffic flow', 'Timed greens let cars move as a wave.'], ['Loads', 'Every floor pushes its weight to the ground.'], ['Levers', 'A counterweight balances the long arm.']],
  },
  ocean: {
    name: 'Ocean', topic: 'Buoyancy and sonar',
    ui: { ink: '#ffffff', key: '#ff7a59', keyInk: '#2a0f08', panel: '#07484f', card: '#0b5a61' },
    mood: { wall: '#17626b', fog: '#0f5159', letter: '#ff7a59', accent: '#7ff0dc', sun: '#fbfff8', sunI: 2.6, sky: '#e6f0ee', ground: '#8aa3a0', hemi: 1.7, near: 22, far: 52, grid: 0, caustic: 1, cloud: 0, dapple: 0, p: '#d6fff6', px: 0, py: .75, pz: 0, size: 8, wob: .25, ring: 1, wisp: 0, pa: .8, sx: 4, sy: 13, sz: 6 },
    layers: [['Seabed echo', 'Rock bounces sound back up.'], ['Sonar', 'Speed × half the echo time = depth.'], ['Pressure', 'It grows by one atmosphere every 10 m.'], ['Buoyancy', 'A hull floats by pushing water aside.']],
  },
  sky: {
    name: 'Sky', topic: 'Aerodynamics and lift',
    ui: { ink: '#12384c', key: '#e4573d', keyInk: '#ffffff', panel: '#d9eef7', card: '#2f7fa6' },
    mood: { wall: '#a9d6ea', fog: '#b4dcee', letter: '#ffffff', accent: '#ffffff', sun: '#fff6e6', sunI: 2.9, sky: '#f3f8fb', ground: '#b9c9cc', hemi: 1.75, near: 28, far: 75, grid: 0, caustic: 0, cloud: 1, dapple: 0, p: '#ffffff', px: 1.5, py: .02, pz: 0, size: 13, wob: .1, ring: 0, wisp: 1, pa: .65, sx: 8, sy: 12, sz: 7 },
    layers: [['Rising air', 'Sun-warmed ground lifts the air above it.'], ['Condensation', 'Rising vapor cools into cloud.'], ['Lift', 'Wings push air down, so air pushes up.'], ['Density', 'Hot air weighs less, so balloons climb.']],
  },
  jungle: {
    name: 'Jungle', topic: 'Ecosystems and photosynthesis',
    ui: { ink: '#ffffff', key: '#f58fb4', keyInk: '#36101f', panel: '#1d5237', card: '#23653f' },
    mood: { wall: '#4a8c72', fog: '#33705a', letter: '#f58fb4', accent: '#ffe27a', sun: '#fff3d6', sunI: 3, sky: '#e2efe4', ground: '#6b7a62', hemi: 1.55, near: 24, far: 56, grid: 0, caustic: 0, cloud: 0, dapple: 1, p: '#ffe98a', px: .1, py: .1, pz: .08, size: 7, wob: .8, ring: 0, wisp: 0, pa: 1, sx: 6, sy: 12, sz: 7 },
    layers: [['Decomposers', 'Fungi feed old leaves back to the roots.'], ['Food web', 'Energy passes from plant to hunter.'], ['Water cycle', 'Trees drink rain and breathe out vapor.'], ['Photosynthesis', 'Leaves turn light, water and CO₂ into sugar.']],
  },
};
