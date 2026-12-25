// Dunia di dalam komputer kota: papan sirkuit di siang hari di atas laut data.
import * as T from 'three';
import { G, S, v3, clamp, lerp, damp, rnd, seeded, WARNA } from './core.js';
import { Batch, geo, MAT, sign, glowSprite, solid, round, textTex, mesh } from './kit.js';

export const TEMPAT = {
  gerbang: { nama: 'Gerbang Data', x: 0, z: 120, w: 60, d: 60, spawn: [0, 132, Math.PI], warna: '#4db8f0', sub: 'Pintu masuk komputer kota' },
  kota: { nama: 'Kota Sirkuit', x: 0, z: 0, w: 116, d: 116, spawn: [0, 40, Math.PI], warna: '#4cc98a', sub: 'Kota yang dibangun di atas papan sirkuit' },
  terminal: { nama: 'Jalan Raya Internet', x: 140, z: 0, w: 72, d: 84, spawn: [128, 6, Math.PI / 2], warna: '#7f8cff', sub: 'Terminal tempat paket data berangkat' },
  pabrik: { nama: 'Pabrik Gambar Piksel', x: 140, z: -140, w: 84, d: 84, spawn: [140, -112, Math.PI], warna: '#ff7fb2', sub: 'Tempat gambar dibuat dari titik warna' },
  ai: { nama: 'Ruang Belajar AI', x: -140, z: -140, w: 84, d: 84, spawn: [-140, -110, Math.PI], warna: '#a7d43c', sub: 'Sekolah bagi program yang belajar dari contoh' },
  perpus: { nama: 'Perpustakaan Memori', x: -140, z: 0, w: 76, d: 88, spawn: [-112, 6, -Math.PI / 2], warna: '#f5b32e', sub: 'Rumah semua data dan ingatan' },
  rumah: { nama: 'Rumah & Lab', x: 0, z: 600, w: 30, d: 22, spawn: [-6, 604, 2.2], warna: '#ff9124', sub: 'Dunia nyata' },
};
export const lokasi = p => { for (const k in TEMPAT) { const t = TEMPAT[k]; if (Math.abs(p.x - t.x) < t.w / 2 + 4 && Math.abs(p.z - t.z) < t.d / 2 + 4) return k; } return null; };
export const LAUT = -2.2;

/* ---------- langit, laut, cuaca ---------- */
export const env = { sky: 0, cur: 0, rain: 0, rainKind: 'data', rainbow: 0, aurora: 0, sat: .6, tint: null, night: 0 };
const LANGIT = [ // siang, senja, malam
  { a: '#3fa9f5', h: '#dff5ff', l: '#8fdcf5', sun: '#fff3d6', si: 2.5, hi: 1.25, gnd: '#cfe8d8' },
  { a: '#7a6fe0', h: '#ffc58f', l: '#f7a98a', sun: '#ffb36b', si: 2.1, hi: 1.0, gnd: '#e8c8c0' },
  { a: '#26357f', h: '#6f86d8', l: '#4c68c9', sun: '#b9c9ff', si: .95, hi: .95, gnd: '#6674b8' },
].map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? new T.Color(v) : v])));
let sky, sun, hemi, sea, seaTex, rain, bow, auro, clouds, stars;
export const SUN = v3(.55, .72, .42).normalize();
export function makeSky(scene) {
  sky = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, h: { value: new T.Color() }, s: { value: SUN }, sc: { value: new T.Color() }, n: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,h,s,sc;uniform float n;
      void main(){vec3 q=normalize(d);float y=max(q.y,0.);vec3 c=mix(h,a,pow(y,.55));float k=max(dot(q,s),0.);
      c+=sc*(pow(k,900.)*2.+pow(k,14.)*.18)*(1.-n*.55);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -5; scene.add(sky); scene.fog = new T.Fog('#dff5ff', 130, 460);
  hemi = new T.HemisphereLight('#fff', '#cfe8d8', 1.2); sun = new T.DirectionalLight('#fff', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { near: 10, far: 190, left: -42, right: 42, top: 42, bottom: -42 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.intensity = .72;
  scene.add(hemi, sun, sun.target);
  seaTex = textTex((x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e3f7fb'; x.lineWidth = 9; x.lineCap = 'round'; const r = seeded(9);
    for (let i = 0; i < 26; i++) { const a = r() * w, b = r() * h, l = 24 + r() * 50; for (const [u, v] of [[0, 0], [-w, 0], [0, -h]]) { x.beginPath(); x.moveTo(a + u, b + v); x.quadraticCurveTo(a + u + l / 2, b + v - 12, a + u + l, b + v); x.stroke(); } }
    x.fillStyle = '#d3f0f7'; x.font = '700 30px Unbounded'; for (let i = 0; i < 16; i++) x.fillText(r() > .5 ? '1' : '0', 20 + r() * (w - 60), 40 + r() * (h - 60));
  }, 512, 512); seaTex.wrapS = seaTex.wrapT = T.RepeatWrapping; seaTex.repeat.set(70, 70);
  sea = new T.Mesh(new T.PlaneGeometry(1800, 1800), new T.MeshStandardMaterial({ map: seaTex, roughness: .35, color: '#54cbe6' })); sea.rotation.x = -Math.PI / 2; sea.position.y = LAUT; scene.add(sea);
  const rg = new T.BufferGeometry(), n = 900, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rnd(-32, 32); a[i * 3 + 1] = rnd(0, 26); a[i * 3 + 2] = rnd(-32, 32); }
  rg.setAttribute('position', new T.BufferAttribute(a, 3));
  const dt = textTex((x) => { x.fillStyle = '#fff'; x.font = '700 58px Unbounded'; x.textAlign = 'center'; x.fillText('0', 32, 54); }, 64, 64);
  rain = new T.Points(rg, new T.PointsMaterial({ map: dt, color: '#1f6fe0', size: .5, transparent: true, alphaTest: .2, depthWrite: false })); rain.visible = false; rain.frustumCulled = false; scene.add(rain);
  bow = new T.Group(); ['#ef4056', '#ff9124', '#ffd02e', '#25b36b', '#2f7cf6', '#8a56ec'].forEach((c, i) => { const m = new T.Mesh(new T.TorusGeometry(210 - i * 5, 2.6, 6, 60, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false, depthWrite: false })); bow.add(m); }); scene.add(bow);
  auro = new T.Group(); for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.CylinderGeometry(380 + i * 26, 380 + i * 26, 130, 60, 1, true, i * .9, 1.9), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, o: { value: 0 }, c: { value: new T.Color(['#3ff0b0', '#5ad0ff', '#c78bff', '#7dff9a'][i]) } }, vertexShader: 'varying vec2 u;uniform float t;void main(){u=uv;vec3 p=position;p.xz*=1.+.05*sin(uv.x*22.+t);p.y+=8.*sin(uv.x*13.+t*.7);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 u;uniform float o,t;uniform vec3 c;void main(){float k=smoothstep(0.,.25,u.y)*pow(1.-u.y,1.6)*(.55+.45*sin(u.x*60.+t*1.5));gl_FragColor=vec4(c,k*o*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x));}' })); m.position.y = 150; auro.add(m); } scene.add(auro);
  const sg = new T.BufferGeometry(), sp = []; const r = seeded(4); for (let i = 0; i < 500; i++) { const th = r() * 6.283, y = .08 + r() * .9, q = Math.sqrt(1 - y * y); sp.push(Math.cos(th) * q * 800, y * 800, Math.sin(th) * q * 800); } sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  stars = new T.Points(sg, new T.PointsMaterial({ color: '#fff', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);
  // awan
  clouds = new T.Group(); const rr = seeded(77);
  for (let i = 0; i < 15; i++) { const b = new Batch(), n = 4 + rr() * 4 | 0; for (let j = 0; j < n; j++) b.put(geo.sph(1, 12), '#ffffff', (j - n / 2) * 7, rr() * 3, rr() * 6, { s: [7 + rr() * 5, 5 + rr() * 4, 7] }); const g = b.build(clouds, { cast: false }); g.position.set(rr() * 760 - 380, 74 + rr() * 50, rr() * 700 - 350); }
  scene.add(clouds);
}
const tc = new T.Color(), pale = new T.Color('#dfe5ee');
export function skyTick(dt, p) {
  env.cur = damp(env.cur, env.sky, 1.4, dt); env.night = clamp(env.cur - 1, 0, 1); env.sat = damp(env.sat, .5 + .5 * Math.min(1, S.mem.length / 18), 1, dt);
  const i = Math.min(1, Math.floor(env.cur)), k = env.cur - i, A = LANGIT[i], B = LANGIT[i + 1], c = (n, t) => t.copy(A[n]).lerp(B[n], k), f = n => lerp(A[n], B[n], k), dull = (1 - env.sat) * .6 * (1 - env.night);
  const u = sky.material.uniforms; c('a', u.a.value).lerp(pale, dull); c('h', u.h.value).lerp(pale, dull * .6); if (env.tint) { tc.set(env.tint); u.a.value.lerp(tc, .6); u.h.value.lerp(tc, .22); }
  c('sun', u.sc.value); u.n.value = env.night; 
  c('h', sky.parent.fog.color).lerp(pale, dull * .6); if (env.tint) sky.parent.fog.color.lerp(tc, .22);
  c('l', sea.material.color).lerp(pale, dull * .5); c('sun', sun.color); sun.intensity = f('si'); hemi.intensity = f('hi'); c('gnd', hemi.groundColor);
  SUN.set(.55, lerp(.72, .3, clamp(env.cur < 1 ? env.cur : 2 - env.cur, 0, 1)), .42).normalize();
  sky.position.set(p.x, 0, p.z); stars.position.copy(sky.position); stars.material.opacity = env.night * .9; auro.position.copy(sky.position); bow.position.set(p.x - SUN.x * 330, -30, p.z - SUN.z * 330); bow.lookAt(p.x, -30, p.z);
  const st = 84 / 2048; sun.target.position.set(Math.round(p.x / st) * st, p.y, Math.round(p.z / st) * st); sun.position.copy(sun.target.position).addScaledVector(SUN, 95);
  seaTex.offset.x += dt * .012; seaTex.offset.y += dt * .007; clouds.children.forEach((c, j) => { c.position.x += dt * (1 + j % 3 * .5); if (c.position.x > 420) c.position.x = -420; });
  env.rain = Math.max(0, env.rain - dt); env.rainbow = Math.max(0, env.rainbow - dt); env.aurora = Math.max(0, env.aurora - dt);
  rain.visible = env.rain > 0; if (rain.visible) { rain.position.set(p.x, p.y - 2, p.z); const a = rain.geometry.attributes.position, sn = env.rainKind === 'salju'; rain.material.color.set(sn ? '#ffffff' : '#1f6fe0'); for (let j = 0; j < a.count; j++) { let y = a.getY(j) - dt * (sn ? 3 : 15); if (y < 0) y += 26; a.setY(j, y); } a.needsUpdate = true; }
  bow.children.forEach(m => m.material.opacity = damp(m.material.opacity, env.rainbow > 0 ? .5 : 0, 2, dt)); bow.visible = bow.children[0].material.opacity > .01;
  auro.children.forEach(m => { m.material.uniforms.t.value += dt; m.material.uniforms.o.value = damp(m.material.uniforms.o.value, env.aurora > 0 ? .85 : 0, 1.5, dt); }); auro.visible = auro.children[0].material.uniforms.o.value > .01;
}
export const shadowOn = (r, on) => { sun.castShadow = on; r.shadowMap.enabled = on; };

/* ---------- komponen ---------- */
const TB = { putih: '#ffffff', tinta: '#26356e', perak: '#d8dee9', emas: '#f7b733' };
const top = { r: 0 };
function board(b, x, z, w, d, col, r = 10) { // papan berlapis, seperti PCB
  [[-.35, .35, col], [-1.1, .75, '#ffffff'], [-1.7, .6, '#ffb14a'], [-2.9, 1.2, '#5b7be0']].forEach(([y, h, c], i) => b.put(geo.slab(w - i * .25, d - i * .25, h, r), c, x, y, z));
  solid(x, z, w / 2, d / 2, -3, 0);
}
function road(b, x, z, w, d, col = '#5f6fae') {
  [[-.33, .32, col], [-1.1, .77, '#ffffff'], [-1.7, .6, '#ffb14a']].forEach(([y, h, c]) => b.put(geo.box(w, h, d, 0), c, x, y + h / 2, z));
  solid(x, z, w / 2, d / 2, -3, 0); const along = w > d, L = along ? w : d;
  for (let i = -L / 2 + 3; i < L / 2 - 1; i += 6) b.box(x + (along ? i : 0), .0, z + (along ? 0 : i), along ? 2.6 : .3, .02, along ? .3 : 2.6, '#ffffff', top);
  for (const s of [-1, 1]) b.box(x + (along ? 0 : s * (w / 2 - .25)), 0, z + (along ? s * (d / 2 - .25) : 0), along ? w : .5, .28, along ? .5 : d, s > 0 ? '#ffd02e' : '#ff8b6b', { r: 0 });
}
function trace(b, pts, col = TB.emas, w = .55) { // jalur tembaga
  for (let i = 1; i < pts.length; i++) { const [x, z] = pts[i - 1], [u, v] = pts[i], L = Math.hypot(u - x, v - z); b.put(geo.box(1, .03, 1, 0), col, (x + u) / 2, .015, (z + v) / 2, { ry: Math.atan2(x - u, z - v), s: [w, 1, L + w * .8] }); }
  for (const p of [pts[0], pts[pts.length - 1]]) { b.cyl(p[0], 0, p[1], w * 1.35, .04, col, { n: 14 }); b.cyl(p[0], .02, p[1], w * .6, .03, '#ffffff', { n: 12 }); }
}
function gedung(b, x, z, w, d, h, col, o = {}) { // gedung chip: badan, kaki perak, jendela
  b.box(x, .5, z, w, h, d, col, { r: .35, mat: 'g' }); solid(x, z, w / 2 + .1, d / 2 + .1, 0, h + .5);
  for (let i = -w / 2 + .9; i <= w / 2 - .8; i += 1.5) for (const s of [-1, 1]) { b.box(x + i, 0, z + s * (d / 2 + .28), .5, .16, .8, TB.perak, { r: 0, mat: 'k' }); b.box(x + i, 0, z + s * (d / 2 + .02), .5, 1.1, .16, TB.perak, { r: 0, mat: 'k' }); }
  const lt = o.win || '#eafaff', nf = Math.max(1, Math.floor((h - 1.6) / 2.1));
  for (let f = 0; f < nf; f++) {
    const y = 2.1 + f * 2.1;
    for (let i = -w / 2 + 1.3; i <= w / 2 - 1.1; i += 1.9) for (const s of [-1, 1]) b.box(x + i, y, z + s * d / 2, 1.05, 1.2, .16, (i * 7 + f * 3 | 0) % 4 ? lt : '#ffe48a', { r: 0, mat: 'g' });
    for (let i = -d / 2 + 1.3; i <= d / 2 - 1.1; i += 1.9) for (const s of [-1, 1]) b.box(x + s * w / 2, y, z + i, .16, 1.2, 1.05, (i * 5 + f | 0) % 4 ? lt : '#ffe48a', { r: 0, mat: 'g' });
  }
  b.box(x, h + .5, z, w - 1.2, .4, d - 1.2, '#ffffff', { r: .1 }); b.cyl(x - w / 2 + 1.5, h + .9, z - d / 2 + 1.5, .6, .12, col, { n: 16 });
  if (o.top === 'kipas') { b.box(x, h + .9, z, 3.4, .7, 3.4, '#3e4c86', { r: .2 }); b.cyl(x, h + 1.62, z, 1.4, .06, '#c5d2ff', { n: 24 }); for (let i = 0; i < 6; i++) b.put(geo.box(.4, .06, 1.2, 0), '#ffffff', x + Math.cos(i * 1.047) * .7, h + 1.72, z + Math.sin(i * 1.047) * .7, { ry: -i * 1.047 + 1.2 }); }
  if (o.top === 'sirip') for (let i = -w / 2 + 1.3; i < w / 2 - 1; i += .9) b.box(x + i, h + .9, z, .28, 1.5, d - 2, TB.perak, { r: 0, mat: 'k' });
  if (o.top === 'antena') { b.cyl(x, h + .9, z, .1, 3.4, TB.perak, { mat: 'k', n: 8 }); b.sph(x, h + 4.5, z, .35, '#ef4056', { mat: 'l' }); }
}
export function kapasitor(b, x, z, r, h, col) {
  b.cyl(x, 0, z, r * 1.06, .5, '#ffffff'); b.cyl(x, .5, z, r, h, col, { mat: 'g', n: 28 }); b.cyl(x, h + .5, z, r * .93, .12, TB.perak, { mat: 'k', n: 28 });
  b.box(x, h + .6, z, r * 1.5, .05, .14, '#9aa7c4', { r: 0 }); b.box(x, h + .6, z, .14, .05, r * 1.5, '#9aa7c4', { r: 0 });
  for (let y = 1.4; y < h - .4; y += 1.7) b.put(geo.box(.9, .22, .2, 0), '#ffffff', x + Math.sin(.6) * r, y + .3, z + Math.cos(.6) * r, { ry: .6 });
  round(x, z, r, 0, h + .5);
}
function led(b, x, z, col, s = 1) { // pohon LED
  b.cyl(x - .22 * s, 0, z, .07 * s, 2.2 * s, TB.perak, { mat: 'k', n: 8 }); b.cyl(x + .22 * s, 0, z, .07 * s, 1.9 * s, TB.perak, { mat: 'k', n: 8 });
  b.cyl(x, 1.9 * s, z, 1.06 * s, .26 * s, col, { n: 22 }); b.cyl(x, 2.1 * s, z, .9 * s, .8 * s, col, { mat: 'g', n: 22 }); b.put(geo.dome(.9 * s, 22), col, x, 2.9 * s, z, { mat: 'g' });
  b.sph(x - .3 * s, 3.3 * s, z + .42 * s, .2 * s, '#ffffff', { n: 8, mat: 'l' }); round(x, z, .45 * s, 0, 4 * s);
}
function resistor(b, x, z, ry = 0, cols = ['#8a4b2a', '#26356e', '#ef4056', '#f7b733']) { // bangku resistor
  const c = Math.cos(ry), s = Math.sin(ry), P = u => [x + u * c, z - u * s];
  b.put(geo.cap(.42, 1.9), '#f3d9a8', x, .72, z, { rz: Math.PI / 2, ry }); cols.forEach((k, i) => { const [a, e] = P(-.75 + i * .5); b.put(geo.cyl(.435, .435, .2, 18), k, a, .72, e, { rz: Math.PI / 2, ry }); });
  for (const u of [-1.35, 1.35]) { const [a, e] = P(u); b.cyl(a, 0, e, .06, .7, TB.perak, { mat: 'k', n: 8 }); } round(x, z, .8, 0, 1.15);
}
export function keycap(b, x, y, z, s, col, ch, o = {}) {
  b.box(x, y, z, s, .5 * s, s, '#ffffff', { r: .12 * s }); b.put(geo.cyl(.52 * s, .66 * s, .42 * s, 4), col, x, y + .68 * s, z, { ry: Math.PI / 4 + (o.ry || 0), mat: 'g' });
  if (ch) b.glyph(ch, x, y + .9 * s, z, s * .55, o.fg || '#ffffff', { rx: -Math.PI / 2, ry: o.ry || 0 }); if (!o.ghost) solid(x, z, s * .5, s * .5, y, y + .88 * s);
}
function kata(b, str, x, z, s, cols, o = {}) { [...str].forEach((c, i) => c !== ' ' && keycap(b, x + (i - (str.length - 1) / 2) * s * 1.12, 0, z, s, cols[i % cols.length], c, o)); }
function tanda(p, text, x, z, ry, w = 6, bg = '#ffffff', fg = '#26356e', y = 3) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const h = w * (.3 + .16 * (text.split('\n').length - 1)), m = sign(text, w, h, bg, fg); m.position.set(0, y, .16); g.add(m);
  const back = sign('', w, h, bg, fg); back.rotation.y = Math.PI; back.position.set(0, y, -.02); g.add(back);
  for (const s of [-1, 1]) mesh(geo.cyl(.09, .09, y, 8), '#8d9ad0', s * w * .36, y / 2, 0, { p: g }); p.add(g); round(x, z, .5, 0, y); const ca = Math.abs(Math.cos(ry)), sa = Math.abs(Math.sin(ry)); solid(x, z, ca * w / 2 + sa * .2, sa * w / 2 + ca * .2, y - h / 2, y + h / 2); return m;
}

/* ---------- distrik ---------- */
export const NODE = {}; // benda bergerak yang dihias tiap bingkai
function gerbang(w) {
  const b = new Batch(), g = TEMPAT.gerbang; b.put(geo.cyl(30, 30, .35, 56), '#b9e6fb', 0, -.175, 120); [[29.8, .75, '#fff', -.72], [29.6, .6, '#ffb14a', -1.4], [29.4, 1.2, '#5b7be0', -2.3]].forEach(([r, h, c, y]) => b.put(geo.cyl(r, r, h, 56), c, 0, y, 120)); G.solids.push({ x: 0, z: 120, r: 30, hx: 30, hz: 30, y0: -3, y1: 0 });
  for (const [r, c] of [[26, '#8fd3f5'], [18, '#ffffff'], [17.2, '#a5ddf7'], [9, '#ffffff'], [8.4, '#ffd98a']]) b.put(geo.cyl(r, r, .03, 48), c, 0, .014 + (30 - r) * .0045, 120);
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + .196; if (Math.abs(Math.sin(a)) > .93) continue; const x = Math.cos(a) * 25, z = 120 + Math.sin(a) * 25; i % 2 ? led(b, x, z, ['#ff7fb2', '#ffd02e', '#4cc98a', '#7f8cff'][(i >> 1) % 4], 1.15) : resistor(b, x, z, -a + Math.PI / 2); }
  kata(b, 'HALO', 0, 138, 2.1, ['#ef4056', '#2f7cf6', '#ffb01f', '#25b36b'], {}); [...'DUNIA'].forEach((c, i) => keycap(b, -5.2 + i * 2.6, 0, 141.4, 2.1, ['#8a56ec', '#ff9124', '#14b8b0', '#fb6fa9', '#2f7cf6'][i], c));
  road(b, 0, 74, 12, 34); b.box(-9, 0, 96, 2.4, 1.6, 1.6, '#3e4c86', { solid: true }); b.box(-9, 1.6, 96, 2.2, .3, 1.4, '#ffd02e');
  b.put(geo.tor(5, .7, Math.PI * 2, 40), '#ffffff', 0, 4.6, 147.5); b.put(geo.tor(5, .4, Math.PI * 2, 40), '#ff9124', 0, 4.6, 147.9); solid(-5, 147.5, .8, .8, 0, 9); solid(5, 147.5, .8, .8, 0, 9);
  board(b, 0, 153, 18, 12, '#ffe3b0', 2); b.build(w);
  const po = new T.Mesh(new T.CircleGeometry(4.6, 40), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;void main(){float r=length(u),a=atan(u.y,u.x);float k=.5+.5*sin(a*3.+r*9.-t*2.4);gl_FragColor=vec4(mix(vec3(.35,.8,1.),vec3(1.,.95,.7),k*.8),.82);}' })); po.position.set(0, 4.6, 147.5); w.add(po); NODE.portal = po;
  tanda(w, 'Gerbang Data', 11, 106, -.5, 7, '#2f7cf6', '#ffffff');
}
function kota(w) {
  const b = new Batch(); board(b, 0, 0, 116, 116, '#8fe3b4', 12);
  const dot = textTex((x) => { x.fillStyle = '#96e6b9'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#7dd6a4'; x.beginPath(); x.arc(32, 32, 7, 0, 7); x.fill(); }, 64, 64); dot.wrapS = dot.wrapT = T.RepeatWrapping; dot.repeat.set(52, 52);
  const pl = new T.Mesh(new T.PlaneGeometry(104, 104), new T.MeshStandardMaterial({ map: dot, roughness: .85 })); pl.rotation.x = -Math.PI / 2; pl.position.y = .008; pl.receiveShadow = true; w.add(pl);
  // jalan silang dan lapangan
  for (const [x, z, W, D] of [[0, 27, 12, 62], [-32, 0, 52, 10], [32, 0, 52, 10]]) { b.box(x, 0, z, W, .025, D, '#6b7cc0', top); const al = W > D, L = al ? W : D; for (let i = -L / 2 + 3; i < L / 2 - 1; i += 6) b.box(x + (al ? i : 0), .02, z + (al ? 0 : i), al ? 2.6 : .3, .02, al ? .3 : 2.6, '#ffffff', top); }
  b.cyl(0, 0, -16, 19, .035, '#fff3cf', { n: 48 }); b.cyl(0, .02, -16, 17.6, .03, '#ffe2a0', { n: 48 });
  // jalur tembaga
  const J = [[[-14, -30], [-30, -46], [-52, -46]], [[14, -30], [30, -46], [52, -46]], [[-9, 12], [-20, 12], [-26, 18], [-26, 50]], [[9, 12], [18, 12], [22, 16], [22, 52]], [[-16, -20], [-40, -20], [-52, -32]], [[16, -20], [40, -20], [52, -32]], [[-12, 52], [-48, 52], [-52, 48], [-52, 12]], [[12, 52], [48, 52], [52, 48], [52, 12]], [[-52, -12], [-40, -12], [-34, -18]], [[52, -12], [44, -12], [38, -18]]];
  J.forEach(p => { trace(b, p); trace(b, p.map(([x, z]) => [x + 1.3, z + 1.3]), '#f39a3d', .3); });
  gedung(b, -40, -38, 14, 12, 16, '#5b8def', { top: 'kipas' }); gedung(b, -22, -44, 10, 10, 11, '#ff8f6b', { top: 'sirip' }); gedung(b, 24, -44, 12, 10, 14, '#8a6bf0', { top: 'antena' }); gedung(b, 42, -38, 12, 12, 9, '#ffb93d', { top: 'kipas' });
  gedung(b, -46, 16, 10, 12, 9, '#ff7fa8', { top: 'sirip' }); gedung(b, -46, 34, 12, 10, 13, '#3fbfb2', { top: 'antena' }); gedung(b, 50, 20, 9, 14, 10, '#4f9cf5', { top: 'sirip' }); gedung(b, 48, 42, 12, 10, 12, '#f26d8b', { top: 'kipas' }); gedung(b, -20, 47, 9, 9, 7, '#ffd34d', { top: 'sirip' }); gedung(b, 20, 48, 9, 9, 8, '#7ac74f', { top: 'antena' });
  kapasitor(b, -54, -20, 2.4, 9, '#2f7cf6'); kapasitor(b, 53, -20, 2.4, 11, '#ef4056'); kapasitor(b, -54, 48, 2, 7, '#8a56ec'); kapasitor(b, -31, -28, 1.7, 5, '#14b8b0'); kapasitor(b, 33, -27, 1.7, 6, '#ff9124');
  [[-10, 9], [10, 9], [-10, 24], [10, 24], [-10, 40], [10, 40]].forEach(([x, z], i) => led(b, x + (x > 0 ? 2.5 : -2.5), z, ['#ff7fb2', '#ffd02e', '#7f8cff', '#ff9d5c', '#63d0f5', '#c78bff'][i], 1));
  [[-20, -9, 0], [20, -9, 0], [-14, 32, 1.57], [14, 33, 1.57], [-26, 9, 0], [26, 9, 0]].forEach(a => resistor(b, ...a));
  // tuts bertingkat, bisa dipanjat
  'QWERTY'.split('').forEach((c, i) => { const y = Math.min(i, 5) * .75; if (y) b.box(-33 + i * 3, 0, 40, 2.4, y, 2.4, '#ffffff', { solid: true }); keycap(b, -33 + i * 3, y, 40, 2.4, ['#ef4056', '#ff9124', '#ffb01f', '#25b36b', '#2f7cf6', '#8a56ec'][i], c); });
  // lapangan robot
  b.box(34, 0, 26, 15.4, .06, 15.4, '#ffffff', { r: 0 }); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) b.box(28 + i * 2, .05, 20 + j * 2, 1.86, .06, 1.86, (i + j) % 2 ? '#ffe9b8' : '#ffd98a', { r: 0 });
  b.build(w); tanda(w, 'Kota Sirkuit', 9.5, 52, -.4, 7, '#25b36b', '#ffffff'); tanda(w, 'Lapangan Robot', 34, 36, 0, 6, '#ff9124', '#26356e', 2.4);
  menara(w);
}
export const LAMPION = [];
function menara(w) { // Menara Ingatan, 24 lampion, tempat lift biner
  const b = new Batch(), x = 0, z = -34; b.cyl(x, 0, z, 6, .25, '#ffffff', { n: 36 }); b.cyl(x, .25, z, 5, .2, '#ffb14a', { n: 36 }); round(x, z, 6, -1, .25); round(x, z, 5, -1, .45); b.cyl(x, .4, z, 3.4, 22.7, '#5b8def', { mat: 'g', n: 36 }); b.cyl(x, 23.1, z, 4.6, .5, '#ffffff', { n: 36 }); b.cyl(x, 23.6, z, 2, 1.2, '#ffd02e', { n: 24 }); b.cyl(x, 24.8, z, .14, 4, TB.perak, { mat: 'k', n: 8 }); b.sph(x, 29, z, .6, '#ef4056', { mat: 'l' });
  round(x, z, 3.5, 0, 23.1); round(x, z, 4.7, 23, 23.6); for (let i = 0; i <= 13; i++) { b.box(x + 1.75, .45 + i * 1.65, z + 3.05, .5, .1, .3, '#ffffff', { r: 0 }); const s = String(i); [...s].forEach((c, k) => b.glyph(c, x + 1.55 + (k - (s.length - 1) / 2) * .5, 1.0 + i * 1.65, z + 3.42, .62, '#ffffff', { ry: .42 })); }
  for (const s of [-1, 1]) b.box(x + s * 1.05, 0.4, z + 3.5, .16, 22.7, .16, TB.perak, { r: 0, mat: 'k' }); b.build(w);
  for (let i = 0; i < 24; i++) { const a = 1.05 + i / 23 * 4.2 * 1 + (i % 2) * .0, y = 3 + (i % 8) * 2.45, an = 1.1 + Math.floor(i / 8) * 1.75 + (i % 8) * .12; const m = mesh(geo.box(1.15, 1.15, 1.15, .2), '#cfd8ee', x + Math.sin(an) * 4, y, z + Math.cos(an) * 4, { rough: .3, noShadow: true, p: w }); m.rotation.y = an; LAMPION.push(m); }
}
const LC = ['#ef4056', '#ff9124', '#ffd02e', '#25b36b', '#14b8b0', '#2f7cf6', '#8a56ec', '#fb6fa9'];
export const lampion = () => LAMPION.forEach((m, i) => { const on = i < S.mem.length; m.material.color.set(on ? LC[i % 8] : '#cfd8ee'); m.material.emissive.set(on ? LC[i % 8] : '#000'); m.material.emissiveIntensity = on ? .55 : 0; });
function jalanan(w) {
  const b = new Batch(); road(b, 65.5, 0, 17, 10); road(b, 95, 0, 18, 10); road(b, 140, -70, 14, 56, '#6f6fd6'); road(b, 0, -140, 196, 14, '#6f6fd6'); road(b, -140, -71, 12, 54); road(b, -79.5, 0, 45, 10);
  for (const [x, z, al] of [[140, -62, 0], [140, -78, 0], [140, -92, 0], [70, -140, 1], [35, -140, 1], [0, -140, 1], [-35, -140, 1], [-70, -140, 1]]) { const i = Math.round(Math.abs(x + z)) % 4, c = ['#ffd02e', '#4db8f0', '#ff7fb2', '#4cc98a'][i]; b.put(geo.tor(8.4, .45, Math.PI, 30), c, x, 0, z, { ry: al ? Math.PI / 2 : 0 }); b.put(geo.tor(9.1, .16, Math.PI, 30), '#ffffff', x, 0, z, { ry: al ? Math.PI / 2 : 0 }); }
  b.build(w); tanda(w, 'Jalan Raya Internet', 62, 7.2, -.2, 7, '#7f8cff', '#ffffff');
}
function terminal(w) {
  const b = new Batch(); board(b, 140, 0, 72, 84, '#c9d2ff', 10); board(b, 181, 0, 12, 22, '#ffe3b0', 2);
  b.box(140, 0, 0, 62, .03, 10, '#8b93e6', top); b.box(140, 0, -24, 14, .035, 36, '#8b93e6', top); for (let i = -28; i < 30; i += 6) b.box(140 + i, .025, 0, 2.6, .02, .3, '#ffffff', top);
  // menara router
  for (const [x, z, c] of [[116, -28, '#2f7cf6'], [164, -30, '#ff7fb2'], [116, 34, '#25b36b']]) { b.box(x, 0, z, 9, 4, 7, '#ffffff', { r: .5, solid: true }); b.box(x, 1.2, z + 3.4, 7.4, 1.2, .4, c, { r: .1 }); for (let i = 0; i < 5; i++) b.sph(x - 2.8 + i * 1.4, 1.8, z + 3.7, .22, ['#ffffff', '#ffd02e', '#8cff9e'][i % 3], { mat: 'l', n: 8 }); for (const s of [-1, 0, 1]) { b.cyl(x + s * 3, 4, z - 2, .22, 6, '#3e4c86', { n: 10, rz: -s * .16 }); b.sph(x + s * 3 + s * .5, 10.2, z - 2, .4, c, { mat: 'l' }); } }
  gedung(b, 162, 36, 14, 8, 8, '#ffb93d', { top: 'antena' }); gedung(b, 134, 36, 12, 8, 6, '#63c7f2', { top: 'kipas' });
  const r = seeded(31); for (let i = 0; i < 16; i++) { const x = 122 + r() * 8, z = -14 - r() * 12, s = 1 + r() * 1.1; b.box(x, 0, z, s, s, s, ['#f0b87a', '#ffd08f', '#ffffff', '#8fc7ff'][i % 4], { r: .08, solid: true }); b.box(x, .01, z, s + .03, s, s * .22, ['#ef4056', '#2f7cf6', '#ffb01f', '#25b36b'][i % 4], { r: 0 }); }
  [[110, 12, '#ffd02e'], [110, -10, '#ff7fb2'], [150, 9, '#4cc98a'], [170, -10, '#ff9d5c']].forEach(a => led(b, ...a, 1)); resistor(b, 128, 9, 0); resistor(b, 156, -9, 0);
  // lintasan robot bersensor
  b.box(158, 0, 20, 16.4, .06, 16.4, '#ffffff', { r: 0 });
  b.build(w); tanda(w, 'Terminal Paket', 118, -8, .3, 7, '#ff9124', '#26356e');
}
function pabrik(w) {
  const b = new Batch(); board(b, 140, -140, 84, 84, '#ffd0e2', 8);
  const c = ['#ffe1ec', '#ffd0e2', '#ffeaf2']; for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) if ((i * 7 + j * 13 + i * j) % 3) b.box(140 - 39 + i * 3.12, 0, -140 - 39 + j * 3.12, 2.9, .012, 2.9, (i * 5 + j * 11) % 29 ? c[(i + j) % 3] : LC[(i + j) % 8], top);
  b.box(140, .01, -116, 14, .03, 36, '#8b93e6', top); b.box(112, .01, -140, 28, .03, 14, '#8b93e6', top);
  // bengkel piksel
  gedung(b, 170, -168, 16, 14, 13, '#ff6f91', { top: 'kipas' }); gedung(b, 110, -168, 14, 12, 10, '#6f8bff', { top: 'sirip' }); gedung(b, 171, -116, 12, 12, 8, '#3fc79a', { top: 'antena' });
  for (const [x, col] of [[116, '#ef4056'], [122, '#25b36b'], [128, '#2f7cf6']]) { b.cyl(x, 0, -156, 1.9, 2.6, '#ffffff'); b.cyl(x, 2.6, -156, 1.6, 2.2, col, { mat: 'g' }); round(x, -156, 1.9, 0, 4.8); b.cyl(x, 4.8, -156, 1.2, .1, col, { mat: 'l' }); }
  // pohon voksel
  for (const [x, z, k] of [[106, -112, '#25b36b'], [128, -106, '#8a56ec'], [154, -106, '#ff9124'], [176, -140, '#25b36b'], [104, -152, '#fb6fa9']]) { b.box(x, 0, z, .9, 2, .9, '#b8794a', { r: 0 }); [[0, 2, 0, 3], [0, 3.6, 0, 2.2], [1.2, 2.4, .8, 1.4], [-1.1, 2.8, -.8, 1.4], [0, 5, 0, 1.1]].forEach(([a, y, e, s]) => b.box(x + a, y, z + e, s, s * .8, s, k, { r: 0 })); round(x, z, .7, 0, 6); }
  // papan piksel 6x4: rangka
  b.box(140, 0, -174.6, 16, 1.6, 2.4, '#3e4c86', { solid: true }); b.box(140, 1.6, -175.1, 15.2, 10.6, .5, '#ffffff', { r: .2 }); for (const s of [-1, 1]) b.box(140 + s * 7.6, 1.6, -174.6, .5, 11.4, .8, '#ffb01f', { r: 0 }); b.box(140, 12.6, -174.6, 15.8, .5, .8, '#ffb01f', { r: 0 }); solid(140, -175, 8, 1, 0, 13);
  resistor(b, 132, -148, 0); resistor(b, 150, -148, 0); b.build(w); tanda(w, 'Pabrik Gambar\nPiksel', 150, -104, -.5, 7, '#fb6fa9', '#ffffff', 3.4);
}
function perpus(w) {
  const b = new Batch(); board(b, -140, 0, 76, 88, '#ffe39a', 10); board(b, -181, 0, 12, 22, '#ffe3b0', 2); b.box(-120, 0, 0, 36, .03, 10, '#fff6da', top); b.box(-140, 0, -24, 12, .035, 40, '#fff6da', top); b.cyl(-152, 0, 0, 13, .045, '#fff6da', { n: 44 }); b.cyl(-152, .02, 0, 11.6, .04, '#ffd06b', { n: 44 });
  const r = seeded(12), rak = (x, z, w2, h, ry) => { // rak buku raksasa
    const d = 3, W = ry ? d : w2, D = ry ? w2 : d; b.box(x, 0, z, W, .6, D, '#b86b3c', { solid: false }); solid(x, z, W / 2, D / 2, 0, h + .5); for (let y = 0; y < h - 1; y += 3.4) { b.box(x, y + 3.4, z, W, .3, D, '#c97b48', { r: 0 }); for (let u = -w2 / 2 + .7; u < w2 / 2 - .5;) { const t = .5 + r() * .6, bh = 2 + r() * .9, c = LC[r() * 8 | 0]; b.box(x + (ry ? 0 : u), y + .6, z + (ry ? u : 0), ry ? 2.4 : t, bh, ry ? t : 2.4, c, { r: 0 }); b.box(x + (ry ? 0 : u), y + 1, z + (ry ? u : 0), ry ? 2.44 : t + .02, .22, ry ? t + .02 : 2.44, '#ffffff', { r: 0 }); u += t + .06; } }
    for (const s of [-1, 1]) b.box(x + (ry ? 0 : s * w2 / 2), 0, z + (ry ? s * w2 / 2 : 0), ry ? 3 : .4, h + .6, ry ? .4 : 3, '#a85c30', { r: 0 });
  };
  rak(-124, -34, 22, 10.2); rak(-158, -34, 22, 13.6); rak(-124, 34, 22, 13.6); rak(-158, 34, 22, 10.2); rak(-172, -20, 14, 10.2, 1); rak(-172, 20, 14, 10.2, 1);
  // disket raksasa sebagai bangku meja
  for (const [x, z, c] of [[-118, 18, '#2f7cf6'], [-134, 20, '#ef4056'], [-118, -18, '#25b36b'], [-156, -20, '#8a56ec']]) { b.box(x, 0, z, 4.4, .7, 4.4, c, { r: .15, solid: true }); b.box(x, .7, z - 1.4, 2.4, .05, 1.3, TB.perak, { r: 0, mat: 'k' }); b.box(x, .7, z + .9, 3.2, .05, 1.9, '#ffffff', { r: 0 }); }
  [[-106, 12, '#ff7fb2'], [-106, -12, '#63d0f5'], [-166, 10, '#4cc98a'], [-166, -10, '#ff9d5c']].forEach(a => led(b, ...a, 1));
  // inti memori
  b.cyl(-152, 0, 0, 4.4, 1, '#ffffff', { n: 32 }); b.cyl(-152, 1, 0, 3.6, .5, '#ffb14a', { n: 32 }); round(-152, 0, 4.4, 0, 1); b.cyl(-152, 8.6, 0, 2.6, .5, '#ffffff', { n: 32 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; b.cyl(-152 + Math.cos(a) * 3, 1.4, Math.sin(a) * 3, .16, 7.4, TB.perak, { mat: 'k', n: 8 }); }
  b.build(w); tanda(w, 'Perpustakaan Memori', -108, 18, 1.2, 8, '#f5b32e', '#26356e');
  const inti = new T.Group(); inti.position.set(-152, 5, 0); for (let i = 0; i < 27; i++) { const m = mesh(geo.box(.9, .9, .9, .1), LC[i % 8], (i % 3 - 1) * 1.1, ((i / 3 | 0) % 3 - 1) * 1.1, ((i / 9 | 0) - 1) * 1.1, { rough: .2, noShadow: true, p: inti }); m.userData.i = i; } w.add(inti); NODE.inti = inti;
}
function kelas(w) {
  const b = new Batch(); board(b, -140, -140, 84, 84, '#e4f5b8', 8);
  const kertas = textTex(x => { x.fillStyle = '#fbfff0'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#bfe0f2'; x.lineWidth = 3; x.strokeRect(0, 0, 128, 128); }, 128, 128); kertas.wrapS = kertas.wrapT = T.RepeatWrapping; kertas.repeat.set(38, 38);
  const pl = new T.Mesh(new T.PlaneGeometry(76, 76), new T.MeshStandardMaterial({ map: kertas, roughness: .9 })); pl.rotation.x = -Math.PI / 2; pl.position.set(-140, .008, -140); pl.receiveShadow = true; w.add(pl);
  b.box(-112, .01, -140, 28, .03, 14, '#8b93e6', top); b.box(-140, .01, -112, 12, .03, 28, '#fff', top);
  // papan tulis dan bangku
  b.box(-146, 0, -174, 24, 1.2, 3, '#ffffff', { solid: true }); b.box(-146, 1.2, -174.4, 22, 9, .6, '#c97b48', { r: .2 }); b.box(-146, 1.7, -174, 21, 8, .4, '#2c8f6b', { r: .1 }); solid(-146, -174.4, 11, .6, 0, 10);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -153 + i * 7, z = -163 + j * 5; b.box(x, 1, z, 2.8, .25, 1.6, ['#ffd02e', '#ff9124', '#63c7f2'][i], { r: .08 }); for (const s of [-1, 1]) b.box(x + s * 1.1, 0, z, .2, 1, 1.2, '#ffffff', { r: 0 }); solid(x, z, 1.4, .8, 0, 1.25); }
  // pensil dan penghapus raksasa
  b.cyl(-172, 0, -166, 1.3, 9, '#ffb01f', { n: 6 }); b.cyl(-172, 9, -166, 1.3, 2.4, '#f3d9a8', { n: 6, top: .4 }); b.cyl(-172, 11.4, -166, .4, .9, '#26356e', { n: 6, top: .02 }); round(-172, -166, 1.4, 0, 10); b.box(-108, 0, -168, 6, 2.6, 4, '#fb6fa9', { r: .4, solid: true }); b.box(-108, .02, -168, 3, 2.62, 4.04, '#2f7cf6', { r: 0 });
  // jaringan saraf
  const lay = [[3, -170], [4, -164], [2, -158]]; const pos = lay.map(([n, x]) => [...Array(n)].map((_, i) => [x, 3 + (i - (n - 1) / 2) * 2.3 + 2.6, -126]));
  pos.forEach((l, i) => l.forEach(([x, y, z], k) => { b.sph(x, y, z, .75, ['#2f7cf6', '#ff9124', '#25b36b'][i], { mat: 'g' }); if (i) pos[i - 1].forEach(([u, v]) => { const L = Math.hypot(x - u, y - v); b.put(geo.cyl(.07, .07, 1, 6), '#8d9ad0', (x + u) / 2, (y + v) / 2, z, { rz: Math.atan2(u - x, y - v), s: [1, L, 1] }); }); })); b.box(-164, 0, -126, 14, .6, 3, '#ffffff', { solid: true });
  for (const [x, z, c, h] of [[-108, -112, '#ef4056', 'A'], [-104.6, -112, '#2f7cf6', 'B'], [-106.3, -112, '#ffb01f', 'C']]) { const y = h === 'C' ? 3 : 0, q = y ? 1.8 : 3; b.box(x, y, z, q, q, q, c, { r: .2, solid: true }); b.glyph(h, x, y + q / 2, z + q / 2 + .03, q * .62, '#ffffff'); }
  b.box(-110.6, 0, -112, 2, 1.5, 2, '#25b36b', { r: .2, solid: true });
  [[-124, -106, '#ff7fb2'], [-156, -106, '#ffd02e'], [-176, -146, '#7f8cff'], [-104, -152, '#ff9d5c']].forEach(a => led(b, ...a, 1.1)); resistor(b, -128, -156, 1.57); resistor(b, -134, -106, 0);
  // lantai robot penari
  b.box(-116, 0, -126, 11.4, .06, 11.4, '#ffffff', { r: 0 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) b.box(-120 + i * 2, .05, -130 + j * 2, 1.86, .06, 1.86, LC[(i * 2 + j * 3) % 8], { r: 0 });
  gedung(b, -170, -112, 10, 10, 8, '#7ac74f', { top: 'antena' }); b.build(w); tanda(w, 'Ruang Belajar AI', -150, -103, .3, 7, '#a7d43c', '#26356e');
  const t = textTex((x, W, H) => { x.fillStyle = '#fff'; x.font = '700 52px Unbounded'; x.textAlign = 'center'; x.fillText('contoh', 190, 150); x.fillText('pola', 512, 150); x.fillText('tebakan', 840, 150); x.font = '700 40px Atkinson'; x.fillText('lalu diperiksa manusia', 512, 300); x.strokeStyle = '#ffd98a'; x.lineWidth = 9; x.lineCap = 'round'; for (const a of [325, 610]) { x.beginPath(); x.moveTo(a, 132); x.lineTo(a + 70, 132); x.moveTo(a + 52, 116); x.lineTo(a + 70, 132); x.lineTo(a + 52, 148); x.stroke(); } }, 1024, 390);
  const pt = new T.Mesh(new T.PlaneGeometry(20, 7.6), new T.MeshStandardMaterial({ map: t, transparent: true })); pt.position.set(-146, 5.7, -173.75); w.add(pt);
}
function rumah(w) {
  const b = new Batch(), X = 0, Z = 600; b.cyl(X, -1.6, Z, 120, 1.55, '#a8e08a', { n: 60 }); solid(X, Z, 118, 118, -3, -.05);
  b.box(X, -.3, Z, 30, .3, 22, '#f4d3a6', { r: 0 }); solid(X, Z, 15, 11, -1, 0); for (let i = 0; i < 15; i++) b.box(X - 14 + i * 2, 0, Z, 1.92, .015, 21.6, i % 2 ? '#f0c891' : '#f6d8ad', top);
  const wall = (x, z, W, D, h = 4.4, c = '#fff4e2') => { b.box(x, 0, z, W, h, D, c, { r: 0, solid: true }); b.box(x, 0, z, W + .06, .5, D + .06, '#ff9124', { r: 0 }); };
  wall(X - 15, Z, .4, 22); wall(X + 15, Z, .4, 22); wall(X - 9.5, Z - 11, 11.4, .4); wall(X + 9.5, Z - 11, 11.4, .4); b.box(X, 0, Z - 11, 7.8, 1.1, .4, '#fff4e2', { r: 0, solid: true }); b.box(X, 3.8, Z - 11, 7.8, .6, .4, '#fff4e2', { r: 0 }); solid(X, Z - 11, 4, .2, 0, 4.4); b.box(X, 1.1, Z - 11, 7.6, 2.7, .08, '#d8f3ff', { r: 0, mat: 't' }); b.box(X, 1.1, Z - 11, .16, 2.7, .2, '#ffffff', { r: 0 });
  b.box(X - 8, 0, Z + 11, 14, 1.2, .4, '#fff4e2', { r: 0 }); b.box(X + 8, 0, Z + 11, 14, 1.2, .4, '#fff4e2', { r: 0 }); solid(X, Z + 11, 15, .3, 0, 4);
  // sudut rumah
  b.box(-11.6, .2, 592.6, 4.6, .7, 3, '#c97b48', { solid: true }); b.box(-11.6, .9, 592.6, 4.4, .45, 2.8, '#63c7f2', { r: .2 }); b.box(-13.2, 1.3, 592.6, 1.1, .3, 2, '#ffffff', { r: .12 }); b.box(-9, 0, 590, 1.6, 3.4, 1.2, '#ffb93d', { solid: true }); for (const y of [.8, 1.7, 2.6]) b.box(-9, y, 590.62, 1.3, .06, .06, '#ffffff', { r: 0 });
  b.cyl(-7, .015, 600, 3.6, .03, '#ff8f6b', { n: 36 }); b.cyl(-7, .03, 600, 2.8, .03, '#ffd9b0', { n: 36 }); b.box(-11.8, 0, 603, 1.8, .8, 4.4, '#8a6bf0', { r: .25, solid: true }); b.box(-12.8, .5, 603, .7, 1.4, 4.4, '#8a6bf0', { r: .25 });
  // meja lab dan alat
  b.box(4, 1.35, 591, 7, .22, 2, '#ffffff', { r: .05 }); for (const x of [.8, 7.2]) b.box(x, 0, 591, .3, 1.35, 1.7, '#5b8def', { r: 0 }); solid(4, 591, 3.5, 1, 0, 1.57); b.box(2, 1.57, 590.8, 1, .7, .8, '#ff9124', { r: .1 }); b.cyl(5.8, 1.57, 591, .3, .7, '#25b36b'); b.cyl(6.6, 1.57, 591.1, .22, .5, '#ef4056');
  b.box(11, 0, 591.4, 3.4, 3, 1.6, '#3fbfb2', { r: .1, solid: true }); for (let i = 0; i < 9; i++) b.box(10 + (i % 3), 2.3 - (i / 3 | 0) * .8, 592.24, .8, .6, .08, LC[i % 8], { r: 0 });
  // komputer kota
  b.box(9.6, 0, 603.5, 2, 1.2, 7, '#5b8def', { r: .2, solid: true }); b.box(10.4, 1.2, 603.5, .8, 5.2, 8.4, '#ffffff', { r: .3, solid: true }); [...'QWERTY'].forEach((c, i) => { b.box(8.95, 1.2, 601.4 + i * .85, .6, .2, .7, LC[i], { r: .05 }); });
  b.box(13, 0, 609, 2, 4.6, 2.4, '#8a6bf0', { r: .2, solid: true }); for (let i = 0; i < 7; i++) b.sph(11.96, .8 + i * .5, 608.4, .1, i % 2 ? '#ffd02e' : '#8cff9e', { mat: 'l', n: 8 });
  // dok Zetta
  b.cyl(-1, 0, 594.6, 1.7, .35, '#ffffff', { solid: true }); b.cyl(-1, .35, 594.6, 1.3, .1, '#ff9124');
  // kota nyata di luar
  const r = seeded(5); for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, R = 40 + r() * 62, x = Math.cos(a) * R, z = 600 + Math.sin(a) * R, h = 4 + r() * 13, s = 6 + r() * 4; b.box(x, -.1, z, s, h, s, ['#ffd9b0', '#ffb3a0', '#b8dcff', '#fff0c2', '#c8f0d0', '#e0ccff'][i % 6], { r: .15 }); b.box(x, h - .1, z, s + .6, .5, s + .6, ['#ef6f5a', '#5b8def', '#3fbfb2'][i % 3], { r: 0 }); for (let y = 1.6; y < h - 1; y += 2.4) b.box(x, y, z, s + .08, 1, s * .6, '#ffffff', { r: 0, mat: 'g' }); }
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, R = 22 + r() * 14, x = Math.cos(a) * R, z = 600 + Math.sin(a) * R; b.cyl(x, -.1, z, .25, 1.8, '#b8794a', { n: 8 }); b.sph(x, 2.8, z, 1.5 + r() * .5, r() > .5 ? '#5cc26a' : '#7fd66b', { n: 12 }); }
  b.build(w);
  const ly = textTex((x, W, H) => { x.fillStyle = '#1f6fe0'; x.fillRect(0, 0, W, H); }, 768, 460), m = new T.Mesh(new T.PlaneGeometry(7.6, 4.5), new T.MeshBasicMaterial({ map: ly, toneMapped: false })); m.rotation.y = -Math.PI / 2; m.position.set(9.98, 3.85, 603.5); w.add(m); NODE.layar = { tex: ly, t: 0 };
}
export function layarTick(t) { // layar komputer di lab
  if (t - NODE.layar.t < .25) return; NODE.layar.t = t;
  NODE.layar.tex.redraw((x, W, H) => {
    x.fillStyle = '#e8f7ff'; x.fillRect(0, 0, W, H); x.fillStyle = '#2f7cf6'; x.fillRect(0, 0, W, 64); x.fillStyle = '#fff'; x.font = '700 30px Unbounded'; x.fillText('Komputer Kota', 24, 43);
    const n = S.mem.length; x.fillStyle = '#26356e'; x.font = '700 34px Atkinson'; x.fillText('Ingatan Zetta', 40, 128); for (let i = 0; i < 24; i++) { x.fillStyle = i < n ? LC[i % 8] : Math.sin(t * 3 + i) > .93 ? '#ffc9c9' : '#cfdcee'; x.beginPath(); x.roundRect(40 + (i % 12) * 57, 152 + (i / 12 | 0) * 62, 48, 52, 9); x.fill(); }
    x.fillStyle = '#26356e'; x.font = '400 30px Atkinson'; x.fillText(S.tamat ? 'Semua cadangan aman.' : 'Berkas hilang satu per satu. Penyebab: belum diketahui', 40, 325); x.fillStyle = '#ff9124'; x.beginPath(); x.roundRect(40, 360, 300, 66, 16); x.fill(); x.fillStyle = '#26356e'; x.font = '700 30px Atkinson'; x.fillText('Masuk ke dalam', 78, 403);
  });
}

/* ---------- paket kecil yang berlarian di jalur ---------- */
let pak; const lintas = [];
function paket(w) {
  const add = (pts, n, v, y = .35, s = .5) => { let L = 0; const seg = pts.slice(1).map((p, i) => { const a = v3(...pts[i]), b = v3(...p), l = a.distanceTo(b); L += l; return { a, b, l }; }); for (let i = 0; i < n; i++) lintas.push({ seg, L, u: i / n * L, v, y, s }); };
  add([[-52, 0, -46], [-30, 0, -46], [-14, 0, -30], [-14, 0, -30], [-30, 0, -46], [-52, 0, -46]], 4, 4); add([[52, 0, -46], [30, 0, -46], [14, 0, -30], [30, 0, -46], [52, 0, -46]], 4, 4.5); add([[-26, 0, 50], [-26, 0, 18], [-20, 0, 12], [-9, 0, 12], [-20, 0, 12], [-26, 0, 18], [-26, 0, 50]], 5, 5); add([[22, 0, 52], [22, 0, 16], [18, 0, 12], [9, 0, 12], [18, 0, 12], [22, 0, 16], [22, 0, 52]], 4, 4);
  add([[96, 9.6, -140], [-96, 9.6, -140]], 14, 26, 0, .9); add([[-96, 10.6, -140], [96, 10.6, -140]], 14, 22, 0, .9); add([[140, 9.6, -100], [140, 9.6, -46]], 6, 20, 0, .9);
  pak = new T.InstancedMesh(geo.box(1, 1, 1, .12), new T.MeshStandardMaterial({ roughness: .4 }), lintas.length); lintas.forEach((q, i) => pak.setColorAt(i, new T.Color(LC[i % 8]))); pak.castShadow = true; pak.frustumCulled = false; w.add(pak);
}
const mm = new T.Matrix4(), pq = new T.Quaternion(), ps = new T.Vector3(), pp = new T.Vector3(), UP = v3(0, 1, 0);
function paketTick(dt) { lintas.forEach((q, i) => { q.u = (q.u + q.v * dt) % q.L; let u = q.u, k = 0; while (u > q.seg[k].l && k < q.seg.length - 1) u -= q.seg[k++].l; const g = q.seg[k]; pp.copy(g.a).lerp(g.b, g.l ? u / g.l : 0); pp.y += q.y; pq.setFromAxisAngle(UP, Math.atan2(g.b.x - g.a.x, g.b.z - g.a.z)); mm.compose(pp, pq, ps.setScalar(q.s)); pak.setMatrixAt(i, mm); }); pak.instanceMatrix.needsUpdate = true; }

/* ---------- rel kereta ---------- */
const RX = 191, RN = -191, RS = 163, RR = 22;
export const REL = (() => { const a = 2 * RX - 2 * RR, h = RS - RN - 2 * RR, q = Math.PI * RR / 2; return { L: 2 * a + 2 * h + 4 * q, a, h, q }; })();
export function relAt(s, out) { // berlawanan arah jarum jam mulai tengah selatan
  const { L, a, h, q } = REL; s = ((s % L) + L) % L; let x, z, d;
  const seg = [[a / 2, u => [u, RS, 0]], [q, u => { const t = u / RR; return [RX - RR + Math.sin(t) * RR, RS - RR + Math.cos(t) * RR, t]; }], [h, u => [RX, RS - RR - u, Math.PI / 2]], [q, u => { const t = u / RR; return [RX - RR + Math.cos(t) * RR, RN + RR - Math.sin(t) * RR, Math.PI / 2 + t]; }], [a, u => [RX - RR - u, RN, Math.PI]], [q, u => { const t = u / RR; return [-RX + RR - Math.sin(t) * RR, RN + RR - Math.cos(t) * RR, Math.PI + t]; }], [h, u => [-RX, RN + RR + u, Math.PI * 1.5]], [q, u => { const t = u / RR; return [-RX + RR - Math.cos(t) * RR, RS - RR + Math.sin(t) * RR, Math.PI * 1.5 + t]; }], [a / 2 + 1, u => [-RX + RR + u, RS, 0]]];
  for (const [l, f] of seg) { if (s <= l) { [x, z, d] = f(s); break; } s -= l; }
  out.set(x, .25, z); return d; // d = sudut arah: 0 = +x
}
export const STASIUN = (() => { const { a, h, q, L } = REL; const sz = z => a / 2 + q + (RS - RR - z), wz = z => a / 2 + q + h + q + a + q + (z - RN - RR); return { gerbang: { s: 0, p: [0, 154] }, terminal: { s: sz(0), p: [182, 0] }, pabrik: { s: sz(-140), p: [183, -140] }, ai: { s: wz(-140), p: [-183, -140] }, perpus: { s: wz(0), p: [-182, 0] } }; })();
function rel(w) {
  const b = new Batch(), p = v3(); for (let s = 0; s < REL.L; s += 3) { const d = relAt(s, p); b.put(geo.box(.8, .18, 3.4, 0), '#ffffff', p.x, -.05, p.z, { ry: d }); if (s % 12 === 0) b.cyl(p.x, -3.4, p.z, .5, 3.3, '#8d9ad0', { n: 10 }); }
  for (let s = 0; s < REL.L; s += 3) { const d = relAt(s, p); for (const k of [-1, 1]) b.put(geo.box(3.12, .16, .18, 0), '#ff9124', p.x + Math.sin(d) * k * 1.1, .12, p.z + Math.cos(d) * k * 1.1, { ry: d, mat: 'g' }); }
  for (const [x, z] of [[183, -140], [-183, -140]]) board(b, x, z, 10, 20, '#ffe3b0', 2);
  for (const k in STASIUN) { const [x, z] = STASIUN[k].p, sd = Math.sign(x); if (sd) { b.box(x - sd * 1, 4, z, 5, .4, 14, '#ff9124', { r: .15 }); for (const u of [-6, 6]) { b.cyl(x - sd * 1, 0, z + u, .2, 4, '#ffffff', { n: 10 }); round(x - sd, z + u, .3, 0, 4); } } else { b.box(x + 11, 4, z - 4.6, .01, .01, .01, '#fff'); } }
  b.build(w);
}

export function makeWorld(scene) {
  const w = new T.Group(); scene.add(w); G.world = w;
  gerbang(w); kota(w); jalanan(w); terminal(w); pabrik(w); perpus(w); kelas(w); rel(w); paket(w); rumah(w); lampion();
}
let it = 0;
export function worldTick(dt, p) {
  NODE.portal.material.uniforms.t.value += dt; it += dt;
  if (Math.abs(p.z - 600) < 60) layarTick(it); else paketTick(dt);
  NODE.inti.rotation.y += dt * .3; NODE.inti.children.forEach(m => { const n = S.mem.length + 3; m.visible = m.userData.i < n; m.position.y = ((m.userData.i / 3 | 0) % 3 - 1) * 1.1 + Math.sin(it * 1.5 + m.userData.i) * .06; });
}
export { LC, TB, led, resistor, gedung };
