// Kendaraan & manusia prosedural, digambar dengan instancing.
import * as T from 'three';
import { merge, hash } from './world.js';
const V2 = (a, b) => new T.Vector2(a, b);
const place = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)));
const bx = (w, h, d, x, y, z, rx, ry, rz) => place(new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
const G = (p, n) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); else g.computeVertexNormals(); return g; };
// Bodi berongga: strip profil + panel sisi berlubang jendela/pintu
function body(s) {
  const { w, prof, tum = .1, belt = 1.05, holes = [], wheels, wr = .36, sill = .3 } = s, out = { paint: [], glass: [], dark: [], light: [], tail: [] };
  const X = (x, y) => x * (1 - tum * Math.max(0, y - belt) / 1);
  let cz = 0, cy = 0; for (const p of prof) { cz += p[0] / prof.length; cy += p[1] / prof.length; }
  const ins = p => [p[0] + Math.sign(cz - p[0]) * .05, p[1] + (p[1] > cy ? -.05 : 0)];
  const strip = (a, b, x0, x1, arr) => { const p = []; const A = Math.abs(x0) > w - .02 ? ins(a) : a, B = Math.abs(x0) > w - .02 ? ins(b) : b, C = Math.abs(x1) > w - .02 ? ins(a) : a, D = Math.abs(x1) > w - .02 ? ins(b) : b; const P = (x, q) => [X(x, q[1]), q[1], q[0]]; p.push(...P(x0, A), ...P(x1, C), ...P(x1, D), ...P(x0, A), ...P(x1, D), ...P(x0, B)); arr.push(p); };
  const paintS = [], glassS = [];
  for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; if (a[2]) { const m = w - .16; strip(a, b, -w, -m, paintS); strip(a, b, m, w, paintS); strip(a, b, -m, m, glassS); } else { strip(a, b, -w, -(w - .07), paintS); strip(a, b, -(w - .07), w - .07, paintS); strip(a, b, w - .07, w, paintS); } }
  const flat = (l) => G(l.flat()); out.paint.push(flat(paintS)); if (glassS.length) out.glass.push(flat(glassS));
  for (const sd of [-1, 1]) {
    const sh = new T.Shape(), P = prof.map(ins); sh.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) sh.lineTo(p[0], p[1]); const back = P[P.length - 1][1]; const ws = [...wheels].sort((a, b) => a - b); const r = wr + .07; for (const z of ws) { sh.lineTo(z - r, sill); for (let a = 0; a <= 10; a++) { const t = Math.PI - a / 10 * Math.PI; sh.lineTo(z + Math.cos(t) * r, Math.max(sill, wr + Math.sin(t) * r)); } sh.lineTo(z + r, sill); } sh.closePath();
    for (const h of holes) { if (h.sd && h.sd !== sd) continue; const p = new T.Path(); p.moveTo(h.p[0][0], h.p[0][1]); for (const q of h.p.slice(1)) p.lineTo(q[0], q[1]); p.closePath(); sh.holes.push(p); if (!h.open) { const sg = new T.ShapeGeometry(new T.Shape(h.p.map(q => V2(q[0], q[1])))), a = sg.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getX(i), y = a.getY(i); a.setXYZ(i, sd * (X(w, y) - .025), y, z); } sg.computeVertexNormals(); out.glass.push(sg); } }
    const g = new T.ExtrudeGeometry(sh, { depth: .045, bevelEnabled: false, curveSegments: 6 }), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getX(i), y = a.getY(i), d = a.getZ(i); a.setXYZ(i, sd * (X(w, y) - d), y, z); } if (sd > 0) for (let i = 0; i < a.count; i += 3) { const t = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...t); } g.deleteAttribute('uv'); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (Math.abs(n.getX(i)) > .8 && Math.sign(n.getX(i)) !== sd && Math.abs(a.getX(i)) > X(w, a.getY(i)) - .01) n.setX(i, -n.getX(i)); out.paint.push(g);
  }
  return out;
}
const W4 = (z0, z1, y0, y1, k = 0, k2 = 0) => [[z0, y0], [z1, y0], [z1 - k, y1], [z0 + k2, y1]];
function plate() { const c = document.createElement('canvas'); c.width = 256; c.height = 88; const x = c.getContext('2d'); x.fillStyle = '#e9e9e4'; x.fillRect(0, 0, 256, 88); x.strokeStyle = '#111'; x.lineWidth = 5; x.strokeRect(5, 5, 246, 78); x.fillStyle = '#111'; x.font = '700 58px "Barlow Condensed",Arial Narrow'; x.textAlign = 'center'; x.fillText('D 1810 HB', 128, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function board(txt, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 96); x.fillStyle = fg; x.font = '700 72px "Barlow Condensed",Arial Narrow'; x.textAlign = 'center'; x.fillText(txt, 256, 74, 490); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const seat = (x, y, z, w = .5) => [[bx(w, .14, .5, x, y, z), '#2c2f36'], [bx(w, .6, .12, x, y + .35, z - .27, -.12), '#2c2f36'], [bx(w * .55, .2, .1, x, y + .74, z - .33), '#2c2f36']];
const wheel = (r, w) => merge([[place(new T.CylinderGeometry(r, r, w, 20), 0, 0, 0, 0, 0, Math.PI / 2), '#121212'], [place(new T.CylinderGeometry(r * .62, r * .62, w + .02, 16), 0, 0, 0, 0, 0, Math.PI / 2), '#8f9499'], [place(new T.CylinderGeometry(r * .2, r * .2, w + .05, 8), 0, 0, 0, 0, 0, Math.PI / 2), '#33363a'], ...[0, 1, 2, 3, 4].map(i => [bx(w + .035, r * .26, .06, 0, Math.cos(i * 1.2566) * r * .42, Math.sin(i * 1.2566) * r * .42, -i * 1.2566 + 1.57), '#43474c'])]);

const SPEC = {};
// Minibus angkot: moncong pendek miring, pintu geser kiri terbuka, kursi 7-5
const angkotS = { w: .78, tum: .1, belt: 1.12, wheels: [1.2, -1.12], wr: .3, sill: .3, prof: [[1.86, .32], [1.93, .5], [1.92, .78], [1.84, 1.0], [1.66, 1.1, 1], [1.2, 1.74], [1.02, 1.83], [.4, 1.88], [-.8, 1.88], [-1.66, 1.83], [-1.78, 1.74, 1], [-1.87, 1.1], [-1.9, .9], [-1.9, .32]], holes: [{ p: [[1.5, 1.12], [.72, 1.12], [.72, 1.68], [1.1, 1.68]] }, { sd: -1, p: W4(.58, -.5, 1.12, 1.66) }, { sd: -1, p: W4(-.6, -1.62, 1.12, 1.66) }, { sd: 1, p: W4(-.6, -1.62, 1.12, 1.66) }, { sd: 1, open: 1, p: W4(.58, -.48, .4, 1.72) }] };
const mpvS = { w: .84, tum: .13, belt: 1.02, wheels: [1.32, -1.22], wr: .33, sill: .3, prof: [[2.05, .34], [2.12, .5], [2.1, .72], [1.95, .88], [1.25, 1.03, 1], [.55, 1.6], [.35, 1.66], [-.8, 1.69], [-1.65, 1.62], [-1.8, 1.54, 1], [-2.02, 1.04], [-2.08, .85], [-2.06, .34]], holes: [{ p: [[1.0, 1.04], [.2, 1.04], [.2, 1.53], [.46, 1.53]] }, { p: W4(.1, -.82, 1.04, 1.55) }, { p: [[-.92, 1.04], [-1.78, 1.06], [-1.6, 1.52], [-.92, 1.55]] }] };
const cityS = { w: .82, tum: .15, belt: .95, wheels: [1.18, -1.15], wr: .31, sill: .28, prof: [[1.75, .32], [1.84, .48], [1.82, .7], [1.62, .84], [1.0, .97, 1], [.3, 1.45], [.1, 1.5], [-.8, 1.5], [-1.35, 1.42, 1], [-1.75, .98], [-1.8, .8], [-1.78, .32]], holes: [{ p: [[.76, .98], [-.12, .98], [-.12, 1.38], [.24, 1.38]] }, { p: [[-.22, .98], [-1.38, 1.0], [-1.1, 1.36], [-.22, 1.39]] }] };
const busS = { w: 1.12, tum: .04, belt: 1.2, wheels: [2.4, -2.2], wr: .44, sill: .4, prof: [[3.7, .42], [3.85, .7], [3.82, 1.2], [3.7, 1.35, 1], [3.45, 2.5], [3.2, 2.75], [2, 2.86], [-3, 2.86], [-3.6, 2.75], [-3.72, 2.5], [-3.8, 1.2], [-3.8, .42]], holes: [...[-3.3, -2.2, -1.1, 0, 1.1].map(z => ({ open: 1, p: W4(z + .95, z, 1.25, 2.45) })), { sd: -1, open: 1, p: W4(3.25, 2.2, 1.3, 2.4) }, { sd: 1, open: 1, p: W4(3.2, 2.25, .5, 2.5) }] };
const truckS = { w: .82, tum: .08, belt: 1.15, wheels: [1.5], wr: .33, sill: .34, prof: [[2.2, .36], [2.27, .6], [2.24, .95], [2.08, 1.12, 1], [1.6, 1.78], [1.4, 1.86], [.75, 1.86], [.7, 1.2], [.7, .36]], holes: [{ p: [[1.85, 1.15], [.9, 1.15], [.9, 1.7], [1.5, 1.7]] }] };
function lights(o, zf, yf, zr, yr, w, tall) { for (const s of [-1, 1]) { o.light.push(bx(.3, .17, .1, s * (w - .2), yf, zf)); o.tail.push(bx(tall ? .13 : .24, tall ? .34 : .16, .07, s * (w - .12), yr, zr)); } }
function make(type, brd) {
  let s, o; const D = [], ex = {};
  if (type === 'angkot' || type === 'polisi') { }
  if (type.startsWith('angkot')) {
    s = angkotS; o = body(s); lights(o, 1.9, .72, -1.9, .78, s.w, 1);
    D.push([bx(1.5, .1, 3.6, 0, .34, -.02), '#26241f'], [bx(1.5, .2, .1, 0, .42, 1.93), '#1b1c1e'], [bx(1.56, .2, .1, 0, .42, -1.93), '#1b1c1e'], [bx(.8, .13, .03, 0, .72, 1.93), '#17181a'], [bx(1.44, .28, .4, 0, .98, 1.35), '#1f2124'], ...seat(-.38, .72, .62), ...seat(.38, .72, .62), [bx(.36, .12, 1.95, -.52, .74, -.78), '#6b2a2a'], [bx(.36, .12, 1.15, .52, .74, -1.18), '#6b2a2a'], [bx(.06, .4, 1.9, -.68, .98, -.78), '#6b2a2a'], [place(new T.TorusGeometry(.17, .022, 6, 18), -.38, 1.08, 1.02, -1.1), '#0c0c0c'], [bx(.05, .05, 1.2, .3, 1.74, -.4), '#999'], [bx(.03, 1.3, .82, .8, 1.05, -.98), brd.c1]);
    for (const k of [-1, 1]) D.push([bx(.16, .2, .07, k * .9, 1.2, 1.42), '#151515']); Object.assign(ex, { len: 3.86, wr: .3, wt: .82 });
    ex.board = [[place(new T.PlaneGeometry(1.0, .19), 0, 1.72, 1.245, -.62), 0], [place(new T.PlaneGeometry(1.0, .19), 0, 1.72, -1.815, .12, Math.PI), 0]]; ex.boardTex = board(brd.txt, '#f3efe0', '#a01510'); ex.band = [.78, 1.0];
  } else if (type === 'mpv' || type === 'city' || type === 'polisi') {
    s = type === 'city' ? cityS : mpvS; o = body(s); const f = s.prof[1][0], r = s.prof[s.prof.length - 1][0]; lights(o, f - .06, .74, r - .02, .92, s.w, 1); D.push([bx(1.56, .1, 3.7, 0, .33, 0), '#111'], [bx(1.5, .2, .1, 0, .43, f), '#17181a'], [bx(1.5, .2, .1, 0, .43, r - .03), '#17181a'], [bx(.9, .16, .04, 0, .66, f + .01), '#0c0c0e'], [bx(1.4, .26, .4, 0, .88, .95), '#1f2124'], ...seat(-.38, .6, .2), ...seat(.38, .6, .2), ...seat(0, .6, -.75, 1.3), [place(new T.TorusGeometry(.17, .022, 6, 18), -.38, .98, .6, -1.1), '#0c0c0c']); for (const k of [-1, 1]) D.push([bx(.2, .13, .1, k * (s.w + .08), 1.06, .75), '#151515']); if (type === 'polisi') D.push([bx(1, .1, .25, 0, s.prof[7][1] + .08, .1), '#c9ccd1'], [bx(.42, .13, .22, -.27, s.prof[7][1] + .17, .1), '#c01818'], [bx(.42, .13, .22, .27, s.prof[7][1] + .17, .1), '#1c3fd0']); Object.assign(ex, { len: f - r, wr: s.wr, wt: s.w + .03 }); if (type === 'polisi') ex.band = [.62, .84]; else ex.band = [9, 9];
  } else if (type === 'bandros') {
    s = busS; o = body(s); lights(o, 3.84, .86, -3.8, .95, s.w, 1); D.push([bx(2.1, .12, 7.3, 0, .46, 0), '#33271b'], [bx(2.2, .24, .12, 0, .5, 3.86), '#caa24a'], [bx(2.2, .24, .12, 0, .5, -3.84), '#caa24a'], [bx(2, .3, .5, 0, 1.12, 3.2), '#4a3018'], [place(new T.TorusGeometry(.22, .025, 6, 18), -.6, 1.3, 2.86, -1), '#0c0c0c'], ...seat(-.6, .9, 2.45)); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) D.push([bx(.85, .1, .42, k * .58, .92, 1.5 - i * .85), '#7a4b20'], [bx(.85, .55, .07, k * .58, 1.2, 1.3 - i * .85), '#7a4b20']); D.push([bx(1.5, .22, 6, 0, 2.95, -.2), '#e9e2cf']); Object.assign(ex, { len: 7.65, wr: .44, wt: 1.12, band: [1.0, 1.2] }); ex.board = [[place(new T.PlaneGeometry(1.5, .26), 0, 2.62, 3.44, -.4), 0], [bx(.02, .3, 3.2, 1.135, .86, -.05), 0]]; ex.boardTex = board('KELILING KOTA', '#f6e7b8', '#7a1512');
  } else if (type === 'truk') { s = truckS; o = body(s); lights(o, 2.24, .76, -2.45, .62, s.w, 0); D.push([bx(1.4, .16, 4.6, 0, .5, -.1), '#1a1a1a'], [bx(1.6, .2, .1, 0, .46, 2.27), '#17181a'], ...seat(-.38, .72, 1.0), ...seat(.38, .72, 1.0)); const c = '#6d6f70'; D.push([bx(1.7, .08, 3, 0, .82, -.95), c], [bx(.06, .5, 3, .85, 1.05, -.95), c], [bx(.06, .5, 3, -.85, 1.05, -.95), c], [bx(1.7, .5, .06, 0, 1.05, -2.45), c], [bx(1.7, 1.0, .06, 0, 1.3, .55), c]); for (let i = 0; i < 9; i++) D.push([bx(.7, .55, .62, (i % 2 - .5) * .75, 1.15 + (i > 5 ? .55 : 0), -.1 - (i % 6 >> 1) * .8), ['#a58251', '#8a6a3e', '#3f6b3a'][i % 3]]); Object.assign(ex, { len: 4.7, wr: .33, wt: .8, rear: -1.75, band: [9, 9] }); }
  else { // motor matik
    o = { paint: [], glass: [], dark: [], light: [], tail: [] }; const P = o.paint; P.push(place(new T.CapsuleGeometry(.15, .62, 4, 10), 0, .66, -.42, 1.45), bx(.34, .55, .07, 0, .62, .38, -.28), bx(.24, .07, .5, 0, .34, .12), place(new T.SphereGeometry(.17, 12, 10), 0, .98, .46), bx(.13, .05, .5, 0, .6, .66, -.1)); o.glass.push(bx(.24, .2, .02, 0, 1.13, .5, -.5)); o.light.push(bx(.18, .1, .06, 0, .98, .62)); o.tail.push(bx(.18, .09, .06, 0, .74, -.86)); D.push([bx(.28, .1, .74, 0, .82, -.36, .04), '#17171a'], [bx(.6, .035, .035, 0, 1.08, .42), '#1a1a1a'], [place(new T.CylinderGeometry(.03, .03, .8, 6), .08, .62, .56, -.35), '#777'], [place(new T.CylinderGeometry(.03, .03, .8, 6), -.08, .62, .56, -.35), '#777'], [place(new T.CylinderGeometry(.055, .06, .55, 8), -.18, .33, -.62, 1.4), '#666'], [bx(.18, .3, .4, 0, .4, -.3), '#2a2b2e']); for (const k of [-1, 1]) D.push([bx(.11, .08, .02, k * .28, 1.28, .4), '#151515'], [bx(.015, .18, .015, k * .25, 1.17, .42), '#151515']); Object.assign(ex, { len: 1.8, wr: .27, wt: 0, band: [9, 9] }); s = { wheels: [.68, -.64], w: .3 }; }
  const pz = type === 'motor' ? -.92 : -(ex.len / 2) - .06; const mg = a => a.length ? merge(a.map(g => { g.deleteAttribute && g.index && (g = g.toNonIndexed()); return [g, '#fff']; })) : null;
  ex.plate = merge([[place(new T.PlaneGeometry(type === 'motor' ? .24 : .4, type === 'motor' ? .1 : .14), 0, type === 'motor' ? .56 : .55, pz - .03, 0, Math.PI), '#fff']]);
  return { type, paint: mg(o.paint), glass: mg(o.glass), dark: merge(D), light: mg(o.light), tail: mg(o.tail), wheels: s.wheels.concat(ex.rear ? [ex.rear] : []), w: s.w, wheelG: wheel(ex.wr, type === 'motor' ? .1 : .19), ...ex };
}
export const TYPES = {}; const CAP = { angkot0: 14, angkot1: 10, angkot2: 10, mpv: 34, city: 24, motor: 60, truk: 8, bandros: 3, polisi: 6 };
export const LIV = { angkot0: ['#0f4a30', '#e5711a'], angkot1: ['#12583a', '#62b7e0'], angkot2: ['#1c6b3f', '#ece2c0'], bandros: ['#a8201a', '#e8b83a'], polisi: ['#e6e8ea', '#1d3a7c'] };
let shared;
export function initCars(scene, routes) {
  const paint = band => { const m = new T.MeshPhysicalMaterial({ roughness: .38, metalness: .25, clearcoat: .8, clearcoatRoughness: .12, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uB = { value: new T.Vector2(...band) }; s.vertexShader = 'attribute vec3 aC2;varying vec3 vC2;varying float vY;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC2=aC2;vY=position.y;'); s.fragmentShader = 'uniform vec2 uB;varying vec3 vC2;varying float vY;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vY>uB.x&&vY<uB.y)diffuseColor.rgb=vC2;diffuseColor.rgb*=mix(.55,1.,smoothstep(.25,.6,vY));'); }; m.customProgramCacheKey = () => 'cp'; return m; };
  shared = { glass: new T.MeshStandardMaterial({ color: '#11181c', roughness: .04, metalness: .2, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false }), dark: new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), light: new T.MeshStandardMaterial({ color: '#e9ecee', emissive: '#ffe9c4', emissiveIntensity: .15, roughness: .15 }), tail: new T.MeshStandardMaterial({ color: '#8c0d0a', emissive: '#ff1a0a', emissiveIntensity: .1, roughness: .3 }), plate: new T.MeshStandardMaterial({ map: plate(), roughness: .6 }), wheel: new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .2 }) };
  for (const t in CAP) {
    const ri = +t.slice(6), d = make(t, t.startsWith('angkot') ? { txt: routes[ri].n.toUpperCase(), c1: LIV[t][0] } : 0), n = CAP[t]; d.m = {}; d.n = n; TYPES[t] = d;
    const mk = (k, g, m, c = n) => { if (!g) return; const i = new T.InstancedMesh(g, m, c); i.count = 0; i.castShadow = k !== 'glass'; i.receiveShadow = true; i.frustumCulled = false; scene.add(i); d.m[k] = i; };
    if (d.paint) { d.c2 = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); d.paint.setAttribute('aC2', d.c2); }
    mk('paint', d.paint, paint(d.band)); mk('dark', d.dark, shared.dark); mk('light', d.light, shared.light); mk('tail', d.tail, shared.tail); mk('plate', d.plate, shared.plate); mk('wheel', d.wheelG, shared.wheel, n * 4); mk('glass', d.glass, shared.glass); if (d.glass) d.m.glass.renderOrder = 3;
    if (d.board) mk('board', merge(d.board.map(([g]) => [g, '#fff'])), new T.MeshStandardMaterial({ map: d.boardTex, roughness: .7, emissive: '#fff', emissiveMap: d.boardTex, emissiveIntensity: .12 }));
  }
}
const m1 = new T.Matrix4(), m2 = new T.Matrix4(), q1 = new T.Quaternion(), e1 = new T.Euler(), v1 = new T.Vector3(), one = new T.Vector3(1, 1, 1), c1 = new T.Color();
export function carMatrix(c, out = m1) { return out.compose(v1.set(c.x, c.y + (c.bob || 0), c.z), q1.setFromEuler(e1.set(c.pitch || 0, c.yaw, c.roll || 0, 'YXZ')), one); }
export function drawCars(cars, night) {
  for (const t in TYPES) TYPES[t].k = 0;
  for (const c of cars) { const d = TYPES[c.type]; if (!d || d.k >= d.n) continue; const i = d.k++; carMatrix(c); for (const k in d.m) if (k !== 'wheel') d.m[k].setMatrixAt(i, m1); d.m.paint.setColorAt(i, c1.set(c.c1)); c1.set(c.c2 || c.c1); d.c2.setXYZ(i, c1.r, c1.g, c1.b);
    const ax = d.wt ? [-1, 1] : [0]; let w = 0; for (let a = 0; a < 2; a++) for (const s of [-1, 1]) { const zz = d.wheels[a]; m2.compose(v1.set(d.wt ? s * (d.wt - .1) : 0, d.wr - (c.bob || 0), zz), q1.setFromEuler(e1.set(c.roll2 || 0, a === 0 ? (c.steer || 0) : 0, 0, 'YXZ')), one); m2.premultiply(m1); d.m.wheel.setMatrixAt(i * 4 + w++, m2); } }
  for (const t in TYPES) { const d = TYPES[t]; for (const k in d.m) { const m = d.m[k]; m.count = k === 'wheel' ? d.k * 4 : d.k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } d.c2.needsUpdate = true; }
  shared.light.emissiveIntensity = .15 + night * 3.2; shared.tail.emissiveIntensity = .12 + night * 1.6;
}

// ---------- manusia ----------
const CAPP = 120, PART = {}; const cap = (r, h, sx = 1, sz = 1, seg = 10) => { const g = new T.CapsuleGeometry(r, h, 5, seg); g.scale(sx, 1, sz); return g; };
const taper = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [a, b, c] = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, a, b, c); } g.computeVertexNormals(); return g; };
export function initPeople(scene) {
  const mk = (k, gs, n = CAPP, rough = .85) => { const g = merge(gs.map(g => Array.isArray(g) ? g : [g, '#fff'])); const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: rough }), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); PART[k] = m; };
  const torso = taper(cap(.155, .3, 1.12, .74, 14), (x, y, z) => { const t = (y + .3) / .6; return [x * (.88 + .3 * Math.sin(t * 2.4)), y, z * (.92 + .16 * Math.sin(t * 2.6)) + (y > .05 ? .01 : 0)]; }); torso.translate(0, .27, 0);
  const collar = place(new T.TorusGeometry(.062, .018, 6, 14), 0, .53, .005, 1.45); mk('torso', [torso, collar]);
  mk('hip', [taper(cap(.135, .06, 1.18, .82, 12), (x, y, z) => [x, y, z]), [bx(.31, .035, .215, 0, .1, 0), '#444']]);
  mk('uarm', [taper(cap(.052, .2), (x, y, z) => { const k = 1 + (y > 0 ? .22 : 0); return [x * k, y, z * k]; }).translate(0, -.13, 0)], CAPP * 2);
  mk('farm', [taper(cap(.04, .19), (x, y, z) => { const k = 1 + y * .9; return [x * k, y, z * k]; }).translate(0, -.12, 0), place(cap(.036, .07, .65, 1.1, 8), 0, -.29, .008)], CAPP * 2, .6);
  mk('thigh', [taper(cap(.08, .3), (x, y, z) => { const k = 1 + y * .7; return [x * k, y, z * k]; }).translate(0, -.21, 0)], CAPP * 2);
  mk('shin', [taper(cap(.06, .32), (x, y, z) => { const k = 1 + y * .8; return [x * k, y, z * k - (y > 0 ? .008 : 0)]; }).translate(0, -.2, 0)], CAPP * 2);
  mk('shoe', [taper(cap(.047, .15), (x, y, z) => [x, y, z]).rotateX(1.5708).scale(1, .78, 1).translate(0, -.43, .055), [bx(.095, .025, .25, 0, -.468, .055), '#ddd']], CAPP * 2);
  const head = taper(new T.SphereGeometry(.108, 20, 16), (x, y, z) => { const j = y < 0 ? 1 + y * 2.0 : 1; return [x * .9 * j, y * 1.2, z * (y < -.02 ? .98 + y * .9 : 1.02) + (y < -.04 ? .008 : 0)]; });
  mk('head', [head, place(cap(.05, .1, 1, 1, 8), 0, -.13, -.012), place(new T.ConeGeometry(.018, .05, 5), 0, -.012, .112, -.25), place(new T.SphereGeometry(.024, 6, 6), .097, -.005, -.005), place(new T.SphereGeometry(.024, 6, 6), -.097, -.005, -.005), ...[-1, 1].flatMap(s => [[place(new T.SphereGeometry(.0155, 8, 6), s * .036, .018, .096), '#e8e4de'], [place(new T.SphereGeometry(.009, 6, 6), s * .036, .018, .1085), '#1a0f08'], [bx(.034, .008, .012, s * .037, .046, .1, 0, 0, s * -.08), '#1c1410']]), [bx(.042, .009, .01, 0, -.062, .094), '#8c4a3e']], CAPP, .55);
  mk('hair', [taper(new T.SphereGeometry(.119, 18, 12, 0, 6.29, 0, 1.75), (x, y, z) => [x * .93, y * 1.2, z * 1.03 - .012 - (z > .05 && y < .05 ? .035 : 0)]).translate(0, .012, 0)]);
  mk('hijab', [taper(new T.SphereGeometry(.13, 18, 14), (x, y, z) => { const f = z > .06 && y > -.07 && y < .075 && Math.abs(x) < .075; return [x * .95, y * 1.2 - (y < -.06 ? .03 : 0), f ? .06 : z * 1.03 - .008]; }), taper(new T.ConeGeometry(.2, .24, 16, 1, true), (x, y, z) => [x, y, z * .72]).translate(0, -.2, -.005)]);
  mk('helm', [new T.SphereGeometry(.15, 16, 12, 0, 6.29, 0, 1.9).translate(0, .02, -.01), [bx(.2, .09, .03, 0, .015, .125, -.1), '#11161a']], 70, .25);
  mk('bag', [taper(cap(.12, .16, 1.05, .6, 10), (x, y, z) => [x, y, z]).translate(0, .32, -.17)]);
}
const SK = ['#a8704c', '#8f5c3d', '#b98359', '#7c4e34', '#c39168'], HAIR = ['#0f0b09', '#17100c', '#22160f'], SH = ['#b03a2e', '#1f3a5f', '#e6e1d3', '#2f6b4f', '#d9a13b', '#5b4a7a', '#20262c', '#7a9cb8', '#c9788a', '#6b7f3a', '#8a5a3c', '#e2ded8'], PT = ['#1c2530', '#2b3a4f', '#3b3229', '#4a4f55', '#141416', '#6a6250'];
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
export const persona = (r = Math.random) => { const f = r() < .5, hj = f && r() < .62; return { skin: pick(SK, r()), hair: pick(HAIR, r()), shirt: pick(SH, r()), pants: pick(PT, r()), shoe: pick(['#e4e2dc', '#1a1a1c', '#6b4a30'], r()), hij: hj ? pick(SH, r()) : null, scale: (f ? .93 : 1) + r() * .06, bag: r() < .3 ? pick(SH, r()) : null, sleeve: hj || r() < .3, f }; };
const R = new T.Matrix4(), A = new T.Matrix4(), B = new T.Matrix4(), S3 = new T.Vector3(), cnt = {};
const loc = (o, par, x, y, z, rx, ry = 0, rz = 0) => { o.makeRotationFromEuler(e1.set(rx, ry, rz, 'YXZ')); o.setPosition(x, y, z); return o.premultiply(par); };
const put = (k, m, col) => { const p = PART[k], i = cnt[k]; if (i >= p.instanceMatrix.count) return; p.setMatrixAt(i, m); p.setColorAt(i, c1.set(col)); cnt[k]++; };
// p: {x,y,z,yaw,phase,speed,pose,look,...persona}
export function drawPeople(list) {
  for (const k in PART) cnt[k] = 0;
  for (const p of list) {
    const L = p.look, s = L.scale, w = Math.min(1, p.speed / 1.3), run = Math.max(0, Math.min(1, (p.speed - 2.2) / 2.5)), a = p.phase, sn = Math.sin(a), sit = p.pose === 'sit', ride = p.pose === 'ride', amp = (.42 + run * .5) * w; let hipY = .93, lean = run * .22;
    if (sit || ride) { hipY = 0; lean = ride ? .12 : -.06; } const down = p.down ? Math.min(1, p.down * 3) : 0;
    if (p.mat) R.copy(p.mat); else R.compose(v1.set(p.x, p.y, p.z), q1.setFromEuler(e1.set(0, p.yaw, 0)), S3.set(s, s, s)); if (down) R.multiply(A.makeRotationX(-1.45 * down)).multiply(A.makeTranslation(0, .1 * down, 0));
    loc(A, R, 0, hipY + Math.abs(Math.cos(a)) * .035 * w * (1 + run) - run * .04, 0, 0, sn * .1 * w); put('hip', A, L.pants); const H0 = A.clone(); const T0 = loc(new T.Matrix4(), H0, 0, .07, 0, lean, -sn * .2 * w, 0); put('torso', T0, L.vest || L.shirt); if (L.bag && !sit && !ride) put('bag', T0, L.bag);
    loc(B, T0, 0, .67, .012, -lean * .8 + (p.nod || 0), sn * .1 * w + (p.turn || 0)); put('head', B, L.skin); if (p.helm) put('helm', B, p.helm); else if (L.hij) put('hijab', B, L.hij); else put('hair', B, L.hair);
    for (const k of [-1, 1]) {
      const sg = k * sn; let th = -sg * amp, kn = Math.max(0, Math.cos(a) * k) * (.5 + run * 1.0) * w + .06 + run * .25; if (sit) { th = -1.5; kn = 1.45; } if (ride) { th = -1.15; kn = 1.35; }
      loc(A, H0, k * .085, -.03, 0, th, 0, (sit || ride ? k * .14 : k * .02)); put('thigh', A, L.pants); loc(B, A, 0, -.42, 0, kn); put('shin', B, L.pants); put('shoe', B, L.shoe);
      let ar = sg * amp * 1.05 - .02, el = -.18 - run * 1.25 - .15 * w, az = k * .1; if (sit) { ar = -.55; el = -.75; } if (ride) { ar = -1.05; el = -.35; az = k * .22; } if (p.wave && k > 0) { ar = -2.7; el = -.3 + Math.sin(p.phase2 || 0) * .4; az = .2; } if (p.pose === 'drive') { ar = -1.1; el = -.5; }
      if (p.pose === 'play') { ar = -.9 + Math.sin((p.phase2 || 0) * 3 + k) * .08; el = -.9; }
      loc(A, T0, k * .196, .47, 0, ar, 0, az); put('uarm', A, L.shirt); loc(B, A, 0, -.265, 0, el); put('farm', B, L.sleeve ? L.shirt : L.skin);
    }
  }
  for (const k in PART) { const m = PART[k]; m.count = cnt[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
