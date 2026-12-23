// Tokoh: tubuh dari SDF halus, busana per wilayah kain, rangka 17 tulang, animasi prosedural.
import * as THREE from 'three';
import { T, FAB } from './textures.js';
import { smin, ell, cap, rbox, torus, cyl, uni, sub, isect, off, meshSDF, smax } from './sdf.js';
import { clamp, lerp, smooth, sat, rng, noise } from './util.js';

// ---------- bahan bertabel warna ----------
export function palMat(pal, { skinned = false, rough = 0.78, metal = 0, env = 1 } = {}) {
  const u = { value: Array.from({ length: 14 }, () => new THREE.Vector4(1, 1, 1, 0)) }, r = { value: new Array(14).fill(rough) }, c = new THREE.Color();
  const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal, envMapIntensity: env });
  m.setPal = (p) => { for (const k in p) { const [hex, fab = 0, ro] = Array.isArray(p[k]) ? p[k] : [p[k]]; c.set(hex); u.value[k].set(c.r, c.g, c.b, fab); if (ro !== undefined) r.value[k] = ro; } };
  m.setPal(pal);
  m.onBeforeCompile = (s) => {
    s.uniforms.uPal = u; s.uniforms.uRo = r; s.uniforms.uFab = { value: T.fabric };
    s.vertexShader = 'attribute float region; varying float vReg; varying vec2 vFuv; varying vec3 vShade;\nattribute vec3 shade; attribute vec2 fuv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg = region; vFuv = fuv; vShade = shade;');
    s.fragmentShader = 'precision highp sampler2DArray; uniform vec4 uPal[14]; uniform float uRo[14]; uniform sampler2DArray uFab; varying float vReg; varying vec2 vFuv; varying vec3 vShade;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'int ri = int(vReg + 0.5); vec4 pc = uPal[ri]; vec3 fb = texture(uFab, vec3(vFuv, pc.w)).rgb; diffuseColor.rgb = pc.rgb * fb * vShade;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = uRo[ri];');
  };
  m.customProgramCacheKey = () => 'pal' + skinned; return m;
}
/** lengkapi geometri SDF dengan uv kain dan bayangan titik */
export function finish(geo, shadeFn, uvs = 4.5) {
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, uv = new Float32Array(n * 2), sh = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); uv[i * 2] = (Math.abs(N.getX(i)) > 0.72 ? z : x) * uvs; uv[i * 2 + 1] = (Math.abs(N.getY(i)) > 0.8 ? z : y) * uvs; const s = shadeFn ? shadeFn(x, y, z, geo.attributes.region.getX(i), N.getX(i), N.getY(i), N.getZ(i)) : 1; if (typeof s === 'number') sh[i * 3] = sh[i * 3 + 1] = sh[i * 3 + 2] = s; else sh.set(s, i * 3); }
  geo.setAttribute('fuv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('shade', new THREE.BufferAttribute(sh, 3)); return geo;
}

// ---------- rangka ----------
const J0 = { hips: [0, 0.95, 0], spine: [0, 1.09, 0], chest: [0, 1.27, 0], neck: [0, 1.475, -0.012], head: [0, 1.55, 0.004] };
export function joints(f = false) {
  const J = JSON.parse(JSON.stringify(J0)), sw = f ? 0.146 : 0.166, hw = f ? 0.092 : 0.09;
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) { J['ua' + k] = [s * sw, 1.415, -0.005]; J['fa' + k] = [s * (sw + 0.1), 1.155, -0.005]; J['ha' + k] = [s * (sw + 0.18), 0.925, 0.012]; J['hx' + k] = [s * (sw + 0.215), 0.79, 0.03]; J['ul' + k] = [s * hw, 0.92, 0]; J['ll' + k] = [s * (hw + 0.008), 0.505, 0.006]; J['ft' + k] = [s * (hw + 0.012), 0.085, -0.018]; J['tx' + k] = [s * (hw + 0.026), 0.032, 0.135]; }
  return J;
}
const BONES = [['hips', null], ['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck'], ['uaL', 'chest'], ['faL', 'uaL'], ['haL', 'faL'], ['uaR', 'chest'], ['faR', 'uaR'], ['haR', 'faR'], ['ulL', 'hips'], ['llL', 'ulL'], ['ftL', 'llL'], ['ulR', 'hips'], ['llR', 'ulR'], ['ftR', 'llR']];
const BI = Object.fromEntries(BONES.map(([n], i) => [n, i]));
const TAIL = { hips: 'spine', spine: 'chest', chest: 'neck', neck: 'head', head: null, uaL: 'faL', faL: 'haL', haL: 'hxL', uaR: 'faR', faR: 'haR', haR: 'hxR', ulL: 'llL', llL: 'ftL', ftL: 'txL', ulR: 'llR', llR: 'ftR', ftR: 'txR' };

// id wilayah: 0 kulit 1 rambut 2 atasan 3 bawahan 4 saput 5 selendang 6 kepala 7 alas kaki 8 putih mata 9 bibir 10 alis 11 bunga 12 aksesori 13 aksesori2
export const REG = { skin: 0, hair: 1, top: 2, bot: 3, saput: 4, sash: 5, hat: 6, shoe: 7, eye: 8, lip: 9, brow: 10, flower: 11, acc: 12, acc2: 13 };

/** kelompok SDF tubuh berbusana. o: {f, top, bot, hat, hair, saput, sash, shoe, bag} */
function groups(J, o) {
  const c = (a, b, r0, r1) => cap(...J[a], ...J[b], r0, r1), G = [], f = o.f, mus = o.build ?? 1;
  const mid = (a, b, t) => [0, 1, 2].map((i) => lerp(J[a][i], J[b][i], t));
  const [sx, sy, sz] = J.chest, hy = J.hips, chest = ell(sx, sy + 0.05, sz - 0.002, (f ? 0.132 : 0.158) * mus, 0.17, (f ? 0.092 : 0.105) * mus), belly = ell((J.spine[0] + hy[0]) / 2, J.spine[1] + 0.01, (J.spine[2] + hy[2]) / 2, (f ? 0.108 : 0.132) * mus, 0.16, 0.09 * mus), pelvis = ell(hy[0], hy[1] - 0.02, hy[2] - 0.008, f ? 0.158 : 0.146, 0.115, f ? 0.118 : 0.106);
  const bust = f ? uni(0.03, ell(sx + 0.06, sy + 0.04, sz + 0.066, 0.058, 0.06, 0.05), ell(sx - 0.06, sy + 0.04, sz + 0.066, 0.058, 0.06, 0.05)) : ell(sx, sy + 0.07, sz + 0.05, 0.135, 0.07, 0.056);
  const sh = (k) => cap(sx + (J['ua' + k][0] - sx) * 0.25, J['ua' + k][1] + 0.022, J['ua' + k][2] - 0.004, ...J['ua' + k], f ? 0.044 : 0.054, f ? 0.043 : 0.055);
  const torso = uni(0.07, chest, belly, pelvis, bust, sh('L'), sh('R'));
  const neck = cap(J.neck[0], J.neck[1] - 0.03, J.neck[2], J.head[0], J.head[1] + 0.02, J.head[2], f ? 0.044 : 0.054, f ? 0.041 : 0.05);
  const arm = (k) => uni(0.03, c('ua' + k, 'fa' + k, (f ? 0.037 : 0.047) * mus, (f ? 0.031 : 0.037) * mus), c('fa' + k, 'ha' + k, (f ? 0.032 : 0.039) * mus, f ? 0.021 : 0.026));
  const hand = (k) => { const a = J['ha' + k], b = J['hx' + k], m = mid('ha' + k, 'hx' + k, 0.42), s = k === 'L' ? 1 : -1; return uni(0.02, cap(...a, ...m, 0.022, 0.028), cap(...m, ...b, 0.026, 0.014), cap(m[0] - s * 0.01, m[1] + 0.02, m[2] + 0.012, m[0] - s * 0.022, m[1] - 0.034, m[2] + 0.044, 0.012, 0.009)); };
  const lk = o.bot === 'panjang' || o.bot === 'komprang' ? 0.74 : 1, leg = (k) => uni(0.05 * lk, c('ul' + k, 'll' + k, (f ? 0.082 : 0.08) * mus * lk, 0.052 * lk), c('ll' + k, 'ft' + k, 0.05 * lk, 0.033), ell(...mid('ll' + k, 'ft' + k, 0.28).map((v, i) => v + (i === 2 ? -0.018 * lk : 0)), 0.05 * lk, 0.11, 0.053 * lk));
  const foot = (k) => uni(0.03, c('ft' + k, 'tx' + k, 0.036, 0.029), cap(J['ft' + k][0], J['tx' + k][1] + 0.004, J['ft' + k][2] - 0.028, ...J['ft' + k], 0.034, 0.033));
  { const core = uni(0.03, torso, neck, leg('L'), leg('R'), foot('L'), foot('R')), arms = uni(0.02, arm('L'), arm('R'), hand('L'), hand('R')); G.push({ id: 0, f: (x, y, z) => smin(core(x, y, z), arms(x, y, z), 0.045 * smooth(1.22, 1.36, y)) }); }
  const yTop = 1.44, slv = (k, t, r0, r1) => cap(...J['ua' + k], ...mid('ua' + k, 'fa' + k, t), r0, r1);
  const above = (y, r = 0) => (x, Y, z) => y - Y - r, below = (y) => (x, Y, z) => Y - y, wr = (a) => (x, y, z) => Math.sin(y * 46 + x * 21 + Math.sin(z * 30) * 1.6) * a;
  const neckCut = (d) => ell(sx, yTop + 0.075, sz + 0.05, 0.075, d, 0.09);
  if (o.top === 'kaos' || o.top === 'singlet' || o.top === 'safari' || o.top === 'kemeja') {
    const loose = o.top === 'singlet' ? 0.013 : 0.021, hem = o.bot === 'kamen' ? 1.055 : o.bot === 'rok' ? 1.0 : o.top === 'kaos' ? 0.89 : o.top === 'singlet' ? 0.93 : 0.86;
    let b = uni(0.05, off(torso, loose), ell(0, hy[1] - 0.02, -0.002, f ? 0.186 : 0.176, 0.17, f ? 0.142 : 0.137)); const w = wr(0.0035), b0 = b; b = (x, y, z) => b0(x, y, z) + w(x, y, z);
    if (o.top !== 'singlet') { const t = o.top === 'kaos' ? 0.62 : o.long ? 1 : 0.6; b = uni(0.035, b, slv('L', t, 0.06, 0.056), slv('R', t, 0.06, 0.056), ...(o.long ? ['L', 'R'].map((k) => c('fa' + k, 'ha' + k, 0.05, 0.036)) : [])); }
    b = sub(0.012, isect(0.008, b, above(hem)), neckCut(o.top === 'singlet' ? 0.13 : 0.1)); G.push({ id: 2, f: b });
    if (o.top === 'safari') { G.push({ id: 2, f: isect(0.006, sub(0.006, torus(sx, yTop + 0.045, sz + 0.002, 0.068, 0.02, 'y', 1.4), ell(sx, yTop + 0.05, sz + 0.09, 0.03, 0.1, 0.05)), above(yTop)) }); }
  }
  if (o.top === 'kebaya') {
    let b = uni(0.035, off(torso, 0.012), ...['L', 'R'].flatMap((k) => [c('ua' + k, 'fa' + k, 0.05, 0.043), c('fa' + k, 'ha' + k, 0.043, 0.035)]), ell(0, hy[1] - 0.045, 0, 0.184, 0.13, 0.146)); b = sub(0.01, isect(0.006, b, (x, y, z) => 0.83 + (z > 0 ? sat(1 - Math.abs(x) * 9) * -0.07 : 0) - y), neckCut(0.155)); G.push({ id: 2, f: b }); }
  if (o.top === 'kemben') G.push({ id: 2, f: isect(0.006, off(torso, 0.012), above(0.92), below(1.36)) });
  if (o.top === 'pangsi') { let b = uni(0.05, off(torso, 0.026), slv('L', 1, 0.07, 0.064), slv('R', 1, 0.07, 0.064), c('faL', 'haL', 0.06, 0.055), c('faR', 'haR', 0.06, 0.055)); G.push({ id: 2, f: sub(0.01, isect(0.008, b, above(0.84)), neckCut(0.12), rbox(0, 1.16, 0.13, 0.026, 0.5, 0.1, 0.01)) }); }
  const pant = (k, t, r0, r1) => t <= 1 ? cap(...J['ul' + k], ...mid('ul' + k, 'll' + k, t), r0, r1) : uni(0.04, cap(...J['ul' + k], ...J['ll' + k], r0, lerp(r0, r1, 0.6)), cap(...J['ll' + k], ...mid('ll' + k, 'ft' + k, t - 1), lerp(r0, r1, 0.6), r1));
  if (o.bot === 'pendek') { const w = wr(0.003), b = uni(0.045, off(pelvis, 0.019), pant('L', 0.86, 0.1, 0.092), pant('R', 0.86, 0.1, 0.092)); G.push({ id: 3, f: isect(0.006, (x, y, z) => b(x, y, z) + w(x, y, z), (x, y, z) => J.llL[1] + 0.055 - y, below(o.top ? 0.92 : 1.03)) }); }
  if (o.bot === 'panjang' || o.bot === 'komprang') { const k = o.bot === 'komprang' ? 0.03 : 0, w = wr(0.0035), b = uni(0.045, off(pelvis, 0.018), pant('L', 1.9, 0.096, 0.056 + k), pant('R', 1.9, 0.096, 0.056 + k)); G.push({ id: 3, f: isect(0.006, (x, y, z) => b(x, y, z) + w(x, y, z), above(k ? 0.17 : 0.08), below(o.top ? 0.91 : 1.03)) }); }
  if (o.bot === 'kamen' || o.bot === 'rok') {
    // kain melilit dengan lipatan depan
    const hem = o.bot === 'rok' ? 0.42 : f ? 0.1 : 0.24, top = o.top === 'kebaya' ? 0.9 : 1.07, fold = f ? 0.05 : 0.02;
    G.push({ id: 3, f: isect(0.012, (x, y, z) => { const t = clamp((top - y) / (top - hem), 0, 1), rx = f ? lerp(0.158, 0.189, Math.min(1, t * 5)) - smooth(0.4, 1, t) * 0.034 : lerp(0.15, 0.198, Math.min(1, t * 2.6)), rz = f ? lerp(0.104, 0.136, Math.min(1, t * 4)) - smooth(0.4, 1, t) * 0.008 : lerp(0.108, 0.158, t); const a = Math.atan2(x, z); const pl = Math.cos(a * 11 + t * 2) * 0.004 * t + (z > 0 && x > -fold && x < fold + 0.02 ? -0.011 : 0); return (Math.hypot(x / rx, z / rz) - 1) * Math.min(rx, rz) * 0.92 + pl; }, above(hem), below(top)) });
    if (!f) G.push({ id: 3, f: isect(0.006, (x, y, z) => rbox(0.012, 0.56, 0.166, 0.1 - (y - 0.2) * 0.05, 0.92, 0.034, 0.014, -0.05)(x, y, z), above(0.12)) });
  }
  if (o.saput) G.push({ id: 4, f: isect(0.01, (x, y, z) => { const t = clamp((1.11 - y) / 0.6, 0, 1), rx = lerp(0.162, 0.216, Math.min(1, t * 1.7)), rz = lerp(0.122, 0.17, t); return (Math.hypot(x / rx, z / rz) - 1) * Math.min(rx, rz) * 0.92 + Math.cos(Math.atan2(x, z) * 9) * 0.003 * t; }, (x, y, z) => 0.52 + Math.abs(x + 0.02) * (z > 0 ? -0.2 : 0) - y, below(1.11), (x, y, z) => (z > 0 ? 0.03 - Math.abs(x + 0.01) : -1) * 0.8) });
  if (o.sash) { G.push({ id: 5, f: isect(0.006, (x, y, z) => (Math.hypot(x / 0.17, z / 0.134) - 1) * 0.134, (x, y, z) => Math.abs(y - 1.07) - 0.034) }); G.push({ id: 5, f: uni(0.02, rbox(-0.08, 0.93, 0.15, 0.05, 0.27, 0.014, 0.006, -0.1, 0, 0.08), ell(-0.075, 1.065, 0.142, 0.03, 0.026, 0.02)) }); }
  if (o.shoe === 'sepatu') for (const k of ['L', 'R']) { const a = J['ft' + k], t = J['tx' + k]; G.push({ id: 7, f: uni(0.03, cap(a[0], a[1] - 0.03, a[2] - 0.03, t[0], t[1] + 0.006, t[2] + 0.018, 0.046, 0.04), cap(...a, a[0], a[1] + 0.02, a[2], 0.043, 0.044)) }); }
  if (o.shoe === 'sandal') for (const k of ['L', 'R']) { const a = J['ft' + k], t = J['tx' + k]; G.push({ id: 7, f: uni(0.008, rbox((a[0] + t[0]) / 2, 0.007, (a[2] + t[2]) / 2 + 0.002, 0.092, 0.018, 0.275, 0.008), torus(t[0], 0.045, t[2] - 0.045, 0.043, 0.008, 'z', 1)) }); }
  if (o.bag) { G.push({ id: 13, f: uni(0.02, rbox(0, 1.22, -0.175, 0.27, 0.38, 0.14, 0.05), rbox(0, 1.12, -0.25, 0.2, 0.18, 0.06, 0.025)) }); for (const s of [-1, 1]) G.push({ id: 13, f: torus(s * 0.1, 1.29, -0.02, 0.163, 0.014, 'x', 1.7) }); }
  return G;
}
function headGroups(J, o) {
  const [hx, hy, hz] = J.head, f = o.f, y = hy + 0.09, z = hz + 0.002, G = []; // y = tengah tengkorak
  const s = f ? 0.95 : 1, e = (a, b, c, r, q, w) => ell(hx + a, y + b, z + c, r, q, w), m = (a, b, c, r, q, w) => (X, Y, Z) => ell(hx + a, y + b, z + c, r, q, w)(hx + Math.abs(X - hx), Y, Z);
  const cp = (ax, ay, az, bx, by, bz, r0, r1) => cap(hx + ax, y + ay, z + az, hx + bx, y + by, z + bz, r0, r1);
  let h = uni(0.05, e(0, 0.03, -0.012, 0.0745 * s, 0.088, 0.09), e(0, -0.03, 0.022, 0.058 * s, 0.07, 0.064), e(0, -0.082, 0.05, f ? 0.02 : 0.028, 0.021, 0.026), m(0.04, -0.022, 0.056, 0.024, 0.022, 0.022));
  h = uni(0.02, h, cp(0, 0.022, 0.079, 0, -0.016, 0.098, 0.0085, 0.0125), m(0.0125, -0.02, 0.086, 0.0095, 0.0085, 0.0105));
  h = uni(0.018, h, m(0.03, 0.031, 0.07, 0.024, 0.0075, 0.012));
  h = sub(0.022, h, m(0.0315, 0.008, 0.094, 0.0185, 0.0125, 0.014)); h = uni(0.01, h, m(0.0315, 0.0165, 0.0735, 0.0175, 0.0055, 0.0085), m(0.031, -0.001, 0.072, 0.016, 0.0045, 0.008));
  h = uni(0.012, h, sub(0.006, m(0.0745 * s, -0.004, -0.01, 0.011, 0.03, 0.019), m(0.083 * s, -0.002, -0.004, 0.007, 0.018, 0.01)), cap(J.neck[0], J.neck[1] - 0.02, J.neck[2], hx, hy + 0.03, hz - 0.006, f ? 0.044 : 0.054, f ? 0.04 : 0.049));
  G.push({ id: 0, f: h }); G.push({ id: 9, f: uni(0.006, e(0, -0.0475, 0.0815, 0.0225, 0.0062, 0.0095), e(0, -0.0565, 0.0795, 0.0185, 0.0068, 0.0095)) }); G.push({ id: 10, f: (X, Y, Z) => { const q = hx + Math.abs(X - hx); return cap(hx + 0.0135, y + 0.031, z + 0.0825, hx + 0.046, y + 0.0355, z + 0.0655, f ? 0.0028 : 0.0044, 0.002)(q, Y, Z); } });
  const nz = (a, k = 1) => (X, Y, Z) => (noise(X * 90 * k + 40, (Y - Z) * 22 + 40) - 0.5) * a;
  const hairline = (X, Y, Z) => (y + 0.046 - (Z - z < 0.02 ? smooth(0.05, -0.03, Z - z) * 0.115 : 0)) - Y;
  const shell = (t) => { const n = nz(0.008), b = ell(hx, y + 0.032, z - 0.013, 0.0745 * s + t, 0.09 + t, 0.092 + t); return (X, Y, Z) => b(X, Y, Z) + n(X, Y, Z); };
  if (o.hair !== 'botak' && o.hat !== 'helm') {
    if (o.hair === 'pendek') G.push({ id: 1, f: isect(0.012, shell(0.011), hairline) }); else if (o.hair === 'jambul') G.push({ id: 1, f: uni(0.02, isect(0.012, shell(0.009), hairline), e(0, 0.115, 0.03, 0.05, 0.028, 0.05), e(0.02, 0.112, 0.055, 0.032, 0.022, 0.025)) });
    if (o.hair === 'sanggul' || o.hair === 'panjang' || o.hair === 'kuncir') { G.push({ id: 1, f: isect(0.012, shell(0.012), hairline) }); if (o.hair === 'sanggul') G.push({ id: 1, f: e(0, 0.02, -0.122, 0.052, 0.048, 0.034) }); else if (o.hair === 'kuncir') G.push({ id: 1, f: uni(0.02, cp(0, 0.05, -0.105, 0, -0.02, -0.142, 0.022, 0.03), cp(0, -0.02, -0.142, 0, -0.14, -0.125, 0.03, 0.01)) }); else { const n = nz(0.01, 0.7), b = uni(0.03, cp(0, 0.02, -0.066, 0, -0.17, -0.083, 0.078, 0.062), (X, Y, Z) => cap(hx + 0.066, y + 0.02, z - 0.02, hx + 0.07, y - 0.13, z - 0.03, 0.024, 0.018)(hx + Math.abs(X - hx), Y, Z)); G.push({ id: 1, f: (X, Y, Z) => b(X, Y, Z) + n(X, Y, Z) }); } }
  }
  if (o.flower) for (let i = 0; i < 5; i++) { const a = i * 1.2566; G.push({ id: 11, f: e(0.083 * s + 0.003, 0.03 + Math.sin(a) * 0.013, -0.004 + Math.cos(a) * 0.013, 0.006, 0.011, 0.011) }); }
  if (o.hat === 'udeng') { // ikat kepala dengan simpul depan dan ujung naik
    const band = (X, Y, Z) => { const t = (Y - y - 0.047) / 0.05, R = 0.0835 * s + 0.002 * Math.sin(t * 9), a = Math.hypot((X - hx) / R, (Z - z + 0.012) / 0.103); return Math.abs(a - 1) * 0.083 - 0.0075; };
    G.push({ id: 6, f: isect(0.008, band, (X, Y, Z) => y + 0.043 + smooth(0.05, -0.08, Z - z) * -0.012 - Y, (X, Y, Z) => Y - (y + 0.098 + (X - hx > 0 ? sat((X - hx) * 9) * 0.02 : 0))) }); G.push({ id: 6, f: uni(0.012, e(0, 0.073, 0.092, 0.019, 0.017, 0.014), cp(0.005, 0.078, 0.092, 0.03, 0.135, 0.086, 0.012, 0.004), cp(-0.005, 0.078, 0.092, -0.022, 0.122, 0.088, 0.011, 0.004)) }); G.push({ id: 6, f: isect(0.008, e(0, 0.055, -0.013, 0.081 * s, 0.076, 0.1), (X, Y, Z) => y + 0.085 - Y, (X, Y, Z) => (Z - z) * 0.7 + (X - hx) * 0.5 - 0.02) }); }
  if (o.hat === 'caping') G.push({ id: 6, f: (X, Y, Z) => { const r = Math.hypot(X - hx, Z - z), k = Y - (y + 0.17 - r * 0.52); return Math.max(Math.abs(k) * 0.88 - 0.006, r - 0.235); } });
  if (o.hat === 'topi') G.push({ id: 6, f: uni(0.01, isect(0.006, off(ell(hx, y + 0.032, z - 0.013, 0.0745 * s, 0.09, 0.092), 0.013), (X, Y, Z) => y + 0.05 - Y), isect(0.004, e(0, 0.05, 0.095, 0.066, 0.012, 0.075), (X, Y, Z) => z + 0.06 - Z)) });
  if (o.hat === 'pantai') G.push({ id: 6, f: uni(0.012, isect(0.006, off(ell(hx, y + 0.04, z - 0.012, 0.075, 0.085, 0.092), 0.012), (X, Y, Z) => y + 0.048 - Y), (X, Y, Z) => { const r = Math.hypot(X - hx, Z - z); return Math.max(Math.abs(Y - y - 0.056 + Math.sin(Math.atan2(X, Z) * 3) * 0.006) - 0.004, r - 0.19); }) });
  if (o.hat === 'helm') { G.push({ id: 6, f: sub(0.008, ell(hx, y + 0.02, z - 0.004, 0.118, 0.125, 0.135), ell(hx, y - 0.02, z + 0.12, 0.1, 0.066, 0.09), ell(hx, y - 0.02, z, 0.085, 0.105, 0.1), (X, Y, Z) => Y - (y - 0.068)) }); G.push({ id: 12, f: isect(0.004, (X, Y, Z) => Math.abs(ell(hx, y + 0.02, z - 0.002, 0.117, 0.122, 0.136)(X, Y, Z)) - 0.003, (X, Y, Z) => Math.abs(Y - y - 0.022) - 0.044, (X, Y, Z) => z + 0.05 - Z) }); }
  if (o.hat === 'gelungan') { // mahkota penari
    G.push({ id: 6, f: uni(0.01, isect(0.006, off(ell(hx, y + 0.032, z - 0.013, 0.0745, 0.09, 0.092), 0.017), (X, Y, Z) => y + 0.05 - Y), ...[-2, -1, 0, 1, 2].map((i) => cp(i * 0.032, 0.09, 0.05 - Math.abs(i) * 0.02, i * 0.056, 0.2 - Math.abs(i) * 0.016, 0.02, 0.014, 0.004)), ...[-1, 1].map((q) => cp(q * 0.085, 0.05, 0, q * 0.125, 0.13, -0.01, 0.016, 0.003))) }); for (let i = -3; i <= 3; i++) G.push({ id: 11, f: e(i * 0.026, 0.125 + (3 - Math.abs(i)) * 0.012, 0.055 - Math.abs(i) * 0.013, 0.012, 0.012, 0.009) }); }
  if (o.hat === 'gebogan') { // menara buah sesaji di atas kepala
    G.push({ id: 6, f: cyl(hx, y + 0.128, z, 0.15, 0.035) }); for (let r = 0; r < 5; r++) { const n = 8 - r, R = 0.115 - r * 0.018; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r; G.push({ id: r % 2 ? 12 : 13, f: ell(hx + Math.cos(a) * R, y + 0.19 + r * 0.078, z + Math.sin(a) * R, 0.041, 0.04, 0.041) }); } } G.push({ id: 11, f: ell(hx, y + 0.6, z, 0.055, 0.075, 0.055) }); }
  if (o.glasses) { G.push({ id: 12, f: (X, Y, Z) => ell(hx + 0.0315, y + 0.008, z + 0.0885, 0.023, 0.017, 0.006)(hx + Math.abs(X - hx), Y, Z) }); G.push({ id: 12, f: uni(0.002, cp(-0.012, 0.012, 0.095, 0.012, 0.012, 0.095, 0.0025, 0.0025), (X, Y, Z) => cap(hx + 0.053, y + 0.012, z + 0.082, hx + 0.078, y + 0.01, z + 0.0, 0.0028, 0.0028)(hx + Math.abs(X - hx), Y, Z)) }); }
  return G;
}

function merge(list) {
  const out = new THREE.BufferGeometry(), idx = []; let o = 0;
  for (const g of list) { for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; }
  for (const [k, s] of [['position', 3], ['normal', 3], ['region', 1], ['fuv', 2], ['shade', 3]]) { const a = new Float32Array(o * s); let q = 0; for (const g of list) { a.set(g.attributes[k].array, q); q += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  out.setIndex(idx); return out;
}
export { merge as mergePal };

/** bangun geometri tokoh; pose bebas lewat J (dipakai juga untuk patung) */
export function buildBody(o, J = joints(o.f), { cell = 0.02, headCell = 0.0085, eyes = true } = {}) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const k in J) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], J[k][i]); b[i + 3] = Math.max(b[i + 3], J[k][i]); }
  const cut = J.head[1] - 0.012, gB = groups(J, o).map((g) => ({ ...g, f: isect(0, g.f, (x, y, z) => (Math.hypot(x - J.head[0], z - J.head[2]) < 0.12 ? y - cut : -1)) }));
  const sk = o.bot === 'kamen' || o.saput ? 0.1 : 0; // ruang untuk kain
  const body = finish(meshSDF(gB, [b[0] - 0.15 - sk, b[1] - 0.05, b[2] - 0.2 - (o.bag ? 0.12 : 0)], [b[3] + 0.15 + sk, cut + 0.03, b[5] + 0.2], cell), (x, y, z, r, nx, ny) => (r === 0 ? 1 : 0.96) * (0.88 + 0.12 * smooth(-0.6, 0.3, ny)));
  const [hx, hy, hz] = J.head, big = o.hat === 'gebogan' ? 0.75 : o.hat === 'gelungan' ? 0.33 : 0.23, wide = o.hat === 'caping' ? 0.26 : o.hat === 'pantai' ? 0.21 : o.hat === 'gebogan' ? 0.17 : 0.15;
  const head = finish(meshSDF(headGroups(J, o), [hx - wide, hy - 0.085 - (o.hair === 'panjang' ? 0.08 : 0), hz - Math.max(wide, 0.2)], [hx + wide, hy + big, hz + Math.max(wide, 0.16)], o.hat === 'gebogan' ? headCell * 1.3 : headCell), (x, y, z, r, nx, ny, nz) => {
    if (r !== 0) return 0.95; const Y = y - hy - 0.09, X = Math.abs(x - hx), Z = z - hz; const cheek = smooth(0.03, 0.0, Math.hypot(X - 0.036, Y + 0.022)) * (Z > 0.03 ? 1 : 0), stub = !o.f && o.stub ? smooth(-0.03, -0.06, Y) * (Z > -0.02 ? 1 : 0) * 0.24 : 0, eye = smooth(0.02, 0.006, Math.hypot(X - 0.0315, (Y - 0.008) * 1.3)) * (Z > 0.05 ? 0.2 : 0); const k = 1 - eye - stub - smooth(-0.075, -0.1, Y) * 0.15; return [k + cheek * 0.05, k - cheek * 0.045, k - cheek * 0.05];
  });
  const parts = [body, head];
  if (eyes) for (const s of [-1, 1]) {
    const e = new THREE.SphereGeometry(0.0122, 16, 14); e.rotateX(Math.PI / 2); const n = e.attributes.position.count, sh = new Float32Array(n * 3), rg = new Float32Array(n).fill(8);
    for (let i = 0; i < n; i++) { const q = e.attributes.position.getZ(i) / 0.0122, c = q > 0.965 ? [0.02, 0.015, 0.012] : q > 0.86 ? [0.16, 0.075, 0.035] : [0.86, 0.84, 0.8]; sh.set(c, i * 3); }
    e.translate(hx + s * 0.0312, hy + 0.0985, hz + 0.0725); e.setAttribute('region', new THREE.BufferAttribute(rg, 1)); e.setAttribute('fuv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); e.setAttribute('shade', new THREE.BufferAttribute(sh, 3)); e.deleteAttribute('uv'); parts.push(e);
  }
  const g = merge(parts); g.userData.headFrom = body.attributes.position.count; g.userData.J = J; return g;
}
function skin(g, o) {
  const J = g.userData.J, P = g.attributes.position, R = g.attributes.region, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), hf = g.userData.headFrom;
  const seg = BONES.map(([b]) => { const a = J[b], t = TAIL[b] ? J[TAIL[b]] : [a[0], a[1] + 0.2, a[2]]; return [a, t]; }), W = new Float32Array(17);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = R.getX(i); W.fill(0);
    if (i >= hf) { const k = r === 0 || r === 1 ? smooth(J.head[1] - 0.06, J.head[1] + 0.015, y) : 1; W[BI.head] = k; W[BI.neck] = 1 - k; }
    else if ((r === 3 && (o.bot === 'kamen' || o.bot === 'rok')) || r === 4 || (r === 5 && y < 1.03)) { const t = sat((1.02 - y) / 0.5), l = smooth(-0.11, 0.11, x), lo = sat((0.56 - y) / 0.4) * 0.72; W[BI.hips] = 1 - t * 0.94; const u = t * 0.94; W[BI.ulL] = u * l * (1 - lo); W[BI.ulR] = u * (1 - l) * (1 - lo); W[BI.llL] = u * l * lo; W[BI.llR] = u * (1 - l) * lo; }
    else for (let b = 0; b < 17; b++) { if (b === 4) continue; const [a, t] = seg[b], left = b >= 5 && b <= 7 || b >= 11 && b <= 13, right = b >= 8 && b <= 10 || b >= 14; if ((left && x < -0.005) || (right && x > 0.005)) continue; if ((b === 6 || b === 7 || b === 9 || b === 10) && (r === 5 || Math.abs(x) < J.uaL[0] + (1.415 - y) * 0.385 - 0.068)) continue; const dx = t[0] - a[0], dy = t[1] - a[1], dz = t[2] - a[2], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); let d = Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k, z - a[2] - dz * k); if (b <= 2) d *= 0.52; if ((b === 5 || b === 8) && Math.abs(x) < 0.12) d *= 2.4; W[b] = 1 / Math.pow(d + 0.012, 5); }
    const o4 = [...W.keys()].sort((a, b) => W[b] - W[a]).slice(0, 4); let s = 0; for (const b of o4) s += W[b]; o4.forEach((b, k) => { si[i * 4 + k] = b; sw[i * 4 + k] = W[b] / s; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}

// ---------- tokoh siap pakai ----------
const S = { sawo: '#a9714b', kuning: '#c68d63', gelap: '#7d4f33', cerah: '#e3b591', merah: '#dd9d80' };
export const MODELS = {
  raka: { o: { hair: 'jambul', top: 'kaos', bot: 'pendek', shoe: 'sepatu', bag: true, hi: 1 }, pal: { 0: [S.sawo, FAB.skin, 0.55], 1: ['#17110e', FAB.hair, 0.5], 2: ['#e9e4d6', 0], 3: ['#3d4a3a', FAB.denim], 7: ['#ece9e2', 0], 8: ['#fff', 0, 0.12], 9: ['#8d5241', 6, 0.45], 10: ['#1a120e', 7], 13: ['#b5532d', FAB.leather] } },
  rakaAdat: { o: { hair: 'pendek', top: 'safari', bot: 'kamen', saput: 1, sash: 1, hat: 'udeng', shoe: 'sandal', flower: 1, hi: 1 }, pal: { 0: [S.sawo, FAB.skin, 0.55], 1: ['#17110e', 7, 0.5], 2: ['#f6f3ea', 0], 3: ['#5c3a22', FAB.batik], 4: ['#e8c24a', FAB.prada, 0.5], 5: ['#d9a12c', FAB.endek], 6: ['#f4f1e6', FAB.prada], 7: ['#33251c', 8], 8: ['#fff', 0, 0.12], 9: ['#8d5241', 6], 10: ['#1a120e', 7], 11: ['#fff8e2', 0] } },
  rakaPangsi: { o: { hair: 'pendek', top: 'pangsi', bot: 'komprang', hat: 'udeng', shoe: 'sandal', sash: 1, hi: 1 }, pal: { 0: [S.sawo, 6, 0.55], 1: ['#17110e', 7], 2: ['#1c1b1d', 0], 3: ['#1c1b1d', 0], 5: ['#7a4a24', FAB.batik], 6: ['#6a3d20', FAB.batik], 7: ['#3a2a1d', 8], 8: ['#fff', 0, 0.12], 9: ['#8d5241', 6], 10: ['#1a120e', 7] } },
  bapak: { o: { hair: 'pendek', top: 'safari', bot: 'kamen', saput: 1, sash: 1, hat: 'udeng', shoe: 'sandal', build: 1.08, stub: 1 }, pal: { 0: [S.sawo, 6, 0.6], 1: ['#1b1512', 7], 2: ['#f3efe4', 0], 3: ['#4a2f20', FAB.batik], 4: ['#e6d9b0', FAB.endek], 5: ['#c99a2e', FAB.endek], 6: ['#f4f1e6', FAB.prada], 7: ['#33251c', 8], 8: ['#fff', 0, 0.12], 9: ['#84503f', 6], 10: ['#1a120e', 7] } },
  pecalang: { o: { hair: 'pendek', top: 'kemeja', bot: 'kamen', saput: 1, sash: 1, hat: 'udeng', shoe: 'sandal', build: 1.12, stub: 1 }, pal: { 0: [S.gelap, 6, 0.6], 1: ['#14100e', 7], 2: ['#1d1d1f', 0], 3: ['#2a2422', 0], 4: ['#ffffff', FAB.poleng], 5: ['#b3202a', 0], 6: ['#ffffff', FAB.poleng], 7: ['#33251c', 8], 8: ['#fff', 0, 0.12], 9: ['#7a4838', 6], 10: ['#120d0b', 7] } },
  ibu: { o: { f: 1, hair: 'sanggul', top: 'kebaya', bot: 'kamen', sash: 1, shoe: 'sandal', flower: 1 }, pal: { 0: [S.kuning, 6, 0.55], 1: ['#15100e', 7, 0.45], 2: ['#fbf6ea', FAB.lace], 3: ['#9c5a1e', FAB.prada, 0.55], 5: ['#e4b321', FAB.endek], 7: ['#6b4a2c', 8], 8: ['#fff', 0, 0.12], 9: ['#b3343c', 0, 0.35], 10: ['#1a120e', 7], 11: ['#fff6d8', 0] } },
  gebogan: { o: { f: 1, hair: 'sanggul', top: 'kebaya', bot: 'kamen', sash: 1, shoe: 'sandal', hat: 'gebogan' }, pal: { 0: [S.kuning, 6, 0.55], 1: ['#15100e', 7], 2: ['#f4d25a', FAB.lace], 3: ['#7c2450', FAB.prada, 0.55], 5: ['#d8456a', FAB.endek], 6: ['#d9a441', 0, 0.4], 7: ['#6b4a2c', 8], 8: ['#fff', 0, 0.12], 9: ['#b3343c', 0], 10: ['#1a120e', 7], 11: ['#f5e4b2', 0], 12: ['#d8502c', 0, 0.4], 13: ['#e9b82e', 0, 0.4] } },
  petani: { o: { hair: 'pendek', top: 'kaos', bot: 'pendek', hat: 'caping', build: 0.95 }, pal: { 0: [S.gelap, 6, 0.6], 1: ['#1b1512', 7], 2: ['#5f7a86', 0], 3: ['#3a3430', 0], 6: ['#d8b87a', 7], 8: ['#fff', 0, 0.12], 9: ['#7a4838', 6], 10: ['#120d0b', 7] } },
  turisL: { o: { hair: 'jambul', top: 'kemeja', bot: 'pendek', shoe: 'sandal', glasses: 1, stub: 1 }, pal: { 0: [S.merah, 6, 0.55], 1: ['#8a5f34', 7], 2: ['#f1efe6', FAB.tropis], 3: ['#c9b48e', 0], 7: ['#5a4030', 8], 8: ['#fff', 0, 0.12], 9: ['#b3685a', 6], 10: ['#6e4a2a', 7], 12: ['#0c0d10', 0, 0.12] } },
  turisP: { o: { f: 1, hair: 'panjang', top: 'singlet', bot: 'rok', shoe: 'sandal', hat: 'pantai' }, pal: { 0: [S.cerah, 6, 0.55], 1: ['#b98a4c', 7, 0.5], 2: ['#f08a6a', 0], 3: ['#f4efe2', FAB.tropis], 6: ['#e4cf9f', 7], 7: ['#8a5f3c', 8], 8: ['#fff', 0, 0.12], 9: ['#c25a5a', 0], 10: ['#7a5a34', 7] } },
  selancar: { o: { hair: 'panjang', bot: 'pendek' }, pal: { 0: [S.gelap, 6, 0.45], 1: ['#6b4522', 7], 3: ['#1d7f8c', FAB.tropis], 8: ['#fff', 0, 0.12], 9: ['#7a4838', 6], 10: ['#2a1b12', 7] } },
  warga: { o: { hair: 'pendek', top: 'kaos', bot: 'panjang', shoe: 'sepatu' }, pal: { 0: [S.sawo, 6, 0.55], 1: ['#17110e', 7], 2: ['#2f5d8c', 0], 3: ['#2b3444', FAB.denim], 7: ['#e5e2da', 0], 8: ['#fff', 0, 0.12], 9: ['#8d5241', 6], 10: ['#1a120e', 7] } },
  wargi: { o: { f: 1, hair: 'kuncir', top: 'kaos', bot: 'panjang', shoe: 'sepatu' }, pal: { 0: [S.kuning, 6, 0.55], 1: ['#1b120e', 7], 2: ['#d9596a', 0], 3: ['#33475f', FAB.denim], 7: ['#ffffff', 0], 8: ['#fff', 0, 0.12], 9: ['#b8504e', 0], 10: ['#1a120e', 7] } },
  ojek: { o: { hair: 'pendek', top: 'kemeja', long: 1, bot: 'panjang', shoe: 'sepatu', hat: 'helm' }, pal: { 0: [S.sawo, 6, 0.55], 1: ['#17110e', 7], 2: ['#d8602a', 0], 3: ['#23262b', 0], 6: ['#e8e6e0', 0, 0.2], 7: ['#222', 0], 8: ['#fff', 0, 0.12], 9: ['#8d5241', 6], 10: ['#1a120e', 7], 12: ['#10161a', 0, 0.06] } },
  kecak: { o: { hair: 'pendek', bot: 'kamen', saput: 1, sash: 1, flower: 1, build: 1.05 }, pal: { 0: [S.gelap, 6, 0.42], 1: ['#120e0c', 7], 3: ['#191919', 0], 4: ['#ffffff', FAB.poleng], 5: ['#c4212b', 0], 8: ['#fff', 0, 0.12], 9: ['#7a4838', 6], 10: ['#120d0b', 7], 11: ['#d8242c', 0] } },
  penari: { o: { f: 1, hair: 'sanggul', top: 'kebaya', bot: 'kamen', sash: 1, hat: 'gelungan' }, pal: { 0: [S.cerah, 6, 0.5], 1: ['#120e0c', 7], 2: ['#c8202f', FAB.prada, 0.4], 3: ['#0f6b4f', FAB.prada, 0.4], 5: ['#e8b52c', FAB.prada, 0.35], 6: ['#e2ab3a', 0, 0.28], 8: ['#fff', 0, 0.12], 9: ['#c21f2c', 0], 10: ['#0e0a08', 7], 11: ['#fff3d0', 0] } },
  asep: { o: { hair: 'pendek', top: 'pangsi', bot: 'komprang', hat: 'udeng', shoe: 'sandal', build: 1.14, stub: 1 }, pal: { 0: [S.kuning, 6, 0.55], 1: ['#17110e', 7], 2: ['#23211f', 0], 3: ['#23211f', 0], 6: ['#8a5326', FAB.batik], 7: ['#3a2a1d', 8], 8: ['#fff', 0, 0.12], 9: ['#8d5241', 6], 10: ['#1a120e', 7] } },
};
const VAR = { warga: { 2: ['#2f5d8c', '#b3402f', '#e7e2d6', '#2e6e57', '#1f1f22', '#d89b2e'], 3: ['#2b3444', '#4a4038', '#20232a'] }, wargi: { 2: ['#d9596a', '#f1ecdf', '#3f8f8a', '#7a4d8f', '#e0a83a'], 3: ['#33475f', '#5b4a3e', '#222'] }, turisL: { 2: ['#f1efe6', '#9fd3d0', '#f7c9b0', '#4d6b9a'], 3: ['#c9b48e', '#5c6d7a', '#e8e0cf'], 1: ['#8a5f34', '#d2a763', '#3a2618'] }, turisP: { 2: ['#f08a6a', '#ffffff', '#2f9ea0', '#e8c84a'], 1: ['#b98a4c', '#5a3622', '#2a1a12'] }, ibu: { 2: ['#fbf6ea', '#f6d873', '#f3a6b8', '#a7d8c6', '#fbf6ea'], 3: ['#9c5a1e', '#6d2145', '#1f5f5b', '#7a3a1a'], 5: ['#e4b321', '#d6456a', '#5b8f3a'] }, gebogan: { 2: ['#f4d25a', '#fbf6ea', '#f3a6b8'], 3: ['#7c2450', '#1f5f5b', '#9c5a1e'] }, bapak: { 3: ['#4a2f20', '#2f3b52', '#5a2230'], 4: ['#e6d9b0', '#f2c94c', '#ffffff'] }, ojek: { 2: ['#d8602a', '#2a6b78', '#6b2f3a', '#3b3f46'], 6: ['#e8e6e0', '#c22b2b', '#1f1f22', '#e4b02c'] }, petani: { 2: ['#5f7a86', '#8a6b4a', '#a94a34'] } };

const cache = {};
export function geoOf(name) { if (!cache[name]) { const { o } = MODELS[name]; cache[name] = skin(buildBody(o, joints(o.f), o.hi ? { cell: 0.0135, headCell: 0.0055 } : { cell: 0.02, headCell: 0.0085 }), o); } return cache[name]; }

const E = new THREE.Euler();
export class Person {
  constructor(name, seed = 1) {
    this.name = name; const g = geoOf(name), J = g.userData.J, m = MODELS[name]; this.bones = BONES.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; });
    BONES.forEach(([n, p], i) => { const a = J[n], q = p ? J[p] : [0, 0, 0]; this.bones[i].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); if (p) this.bones[BI[p]].add(this.bones[i]); });
    this.mat = palMat(m.pal, { skinned: true }); const r = rng(seed), v = VAR[name]; if (v) for (const k in v) { const old = m.pal[k]; this.mat.setPal({ [k]: [r.pick(v[k]), old[1], old[2]] }); }
    this.mesh = new THREE.SkinnedMesh(g, this.mat); this.mesh.add(this.bones[0]); this.mesh.bind(new THREE.Skeleton(this.bones)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = true; this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
    this.root = new THREE.Group(); this.root.add(this.mesh); const h = m.o.f ? r.range(0.93, 0.98) : r.range(0.98, 1.04); this.h = name.startsWith('raka') ? 1.02 : h; this.root.scale.setScalar(this.h);
    this.ph = r() * 6; this.f = !!m.o.f; this.kain = m.o.bot === 'kamen'; this.t = r() * 10; this.pose = 'idle'; this.b = Object.fromEntries(this.bones.map((b) => [b.name, b])); this.cur = {}; this.hip0 = J.hips.slice(); this.speed = 0;
  }
  /** target rotasi tiap tulang lalu dihaluskan */
  update(dt, st = {}) {
    this.t += dt; const t = this.t, P = {}, s = st.speed ?? this.speed, pose = st.pose ?? this.pose, set = (n, x, y = 0, z = 0) => { P[n] = [x, y, z]; }; let hy = 0, hz = 0, hr = 0, k = st.k ?? 12; const br = Math.sin(t * 1.7 + this.ph) * 0.02;
    set('hips', 0); set('spine', br); set('chest', br); set('neck', 0); set('head', Math.sin(t * 0.7 + this.ph) * 0.05, Math.sin(t * 0.43 + this.ph) * 0.16, 0); for (const q of ['L', 'R']) { const g = q === 'L' ? 1 : -1; set('ua' + q, 0.03, 0, g * -0.27); set('fa' + q, -0.2, 0, 0); set('ha' + q, 0); set('ul' + q, 0); set('ll' + q, 0); set('ft' + q, 0); }
    if (pose === 'idle' || pose === 'carry') {
      if (s > 0.15) {
        const run = smooth(2.6, 5.2, s), kn = this.kain ? 0.72 : 1; this.ph += dt * (lerp(4.6, 7.9, run) * (0.55 + 0.45 * Math.min(1, s / lerp(1.7, 6, run))) * (this.f ? 1.06 : 1) + (s > 6 ? (s - 6) * 0.35 : 0)); const p = this.ph, A = lerp(0.42, 0.82, run) * Math.min(1, s / 1.2) * kn; k = 26;
        for (const [q, o] of [['L', 0], ['R', Math.PI]]) { const a = Math.sin(p + o), c = Math.cos(p + o); P['ul' + q][0] = -a * A - run * 0.22 - 0.04; P['ll' + q][0] = Math.max(0, c) * lerp(0.75, 1.55, run) * kn + lerp(0.08, 0.28, run) + Math.max(0, -a) * 0.12; P['ft' + q][0] = lerp(0.16, 0.3, run) * -a * 0.8 - Math.max(0, c) * -0.24; P['ua' + q] = [a * lerp(0.42, 0.86, run) + run * 0.12, 0, (q === 'L' ? -1 : 1) * lerp(0.26, 0.2, run)]; P['fa' + q][0] = -lerp(0.26, 1.5, run) - Math.max(0, -a) * 0.3; }
        hy = -Math.abs(Math.cos(p)) * 0.0 + Math.cos(p * 2) * lerp(0.016, 0.038, run) - run * 0.03; P.hips = [0, Math.sin(p) * 0.09, Math.cos(p) * 0.028]; P.spine = [0.03 + run * 0.13, -Math.sin(p) * 0.08, 0]; P.chest = [0.02 + run * 0.07, -Math.sin(p) * 0.12, 0]; P.head = [-run * 0.14, Math.sin(p) * 0.05, 0];
      } else { const w = Math.sin(t * 0.36 + this.ph) * 0.03; P.hips = [0, 0, w]; P.ulL = [0, 0, -w + 0.035]; P.ulR = [0, 0, -w - 0.035]; P.spine[2] = -w * 0.8; }
      if (pose === 'carry') { P.uaL = [-0.2, 0, 2.35]; P.faL = [-0.2, 0, 0.62]; P.head = [0, 0, 0]; P.neck = [0, 0, 0]; P.spine[2] = P.chest[2] = 0; }
    } else if (pose === 'jump') { k = 14; P.ulL[0] = -0.75; P.llL[0] = 1.05; P.ulR[0] = -0.1; P.llR[0] = 0.6; P.uaL = [-0.5, 0, 0.5]; P.uaR = [-0.4, 0, -0.5]; P.faL[0] = P.faR[0] = -0.7; }
    else if (pose === 'fall') { const w = Math.sin(t * 11); for (const [q, g] of [['L', 1], ['R', -1]]) { P['ua' + q] = [w * 0.25 * g, 0, g * 0.95]; P['ul' + q][0] = -0.3 - w * 0.12 * g; P['ll' + q][0] = 0.6; } }
    else if (pose === 'ride') { hy = -0.13; const st2 = st.steer || 0; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ul' + q] = [-1.32, g * 0.16, g * 0.1]; P['ll' + q][0] = 1.32; P['ft' + q][0] = -0.02; P['ua' + q] = [-0.95 + st2 * g * 0.16, g * -0.05, g * -0.12]; P['fa' + q][0] = -0.55 - st2 * g * 0.18; } P.spine[0] = 0.09; P.chest[0] = 0.04; P.head = [-0.1, st2 * -0.45, 0]; }
    else if (pose === 'drive') { hy = -0.12; const st2 = st.steer || 0; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ul' + q] = [-1.42, g * 0.08, 0]; P['ll' + q][0] = 1.02; P['ft' + q][0] = 0.2; P['ua' + q] = [-1.02 + st2 * g * 0.22, 0, g * -0.12]; P['fa' + q][0] = -0.6 - st2 * g * 0.1; } P.spine[0] = -0.14; P.head = [0.1, st2 * -0.5, 0]; }
    else if (pose === 'pillion') { hy = -0.13; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ul' + q] = [-1.25, g * 0.25, g * 0.12]; P['ll' + q][0] = 1.35; P['ua' + q] = [-0.6, 0, g * -0.1]; P['fa' + q][0] = -0.9; } P.head[1] = Math.sin(t * 0.5) * 0.4; }
    else if (pose === 'sit') { hy = -0.46; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ul' + q] = [-1.5, g * 0.1, 0]; P['ll' + q][0] = 1.5; P['ua' + q] = [-0.35, 0, g * -0.16]; P['fa' + q][0] = -0.95; } }
    else if (pose === 'pray') { hy = -0.63; const up = (Math.sin(t * 0.5 + this.ph) + 1) / 2; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ul' + q] = [-1.5, g * -0.1, g * 0.18]; P['ll' + q][0] = 2.42; P['ft' + q][0] = 0.6; P['ua' + q] = [lerp(-1.1, -2.2, up), g * -0.5, g * -0.22]; P['fa' + q] = [lerp(-1.75, -1.2, up), g * -0.55, 0]; } P.head = [lerp(0.25, -0.05, up), 0, 0]; }
    else if (pose === 'kecak') { hy = -0.66; const r = st.beat ?? t * 7, a = Math.sin(r * 0.25), up = st.up ?? smooth(-0.2, 0.6, a); hr = Math.sin(r * 0.5) * 0.12; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ul' + q] = [-1.5, g * 0.75, g * 0.3]; P['ll' + q][0] = 2.3; P['ua' + q] = [lerp(-1.1, -2.5, up) + Math.sin(r * 2) * 0.08, 0, g * lerp(-0.1, 0.35, up)]; P['fa' + q] = [lerp(-1.4, -0.35, up), 0, 0]; P['ha' + q][0] = Math.sin(r * 4 + g) * 0.3; } P.spine[2] = hr; P.chest[0] = 0.12 - up * 0.2; P.head = [-up * 0.3, hr, 0]; k = 18; }
    else if (pose === 'dance') { const r = t * 1.9 + this.ph; hy = -0.07 + Math.sin(r * 2) * 0.02; P.hips = [0, Math.sin(r * 0.5) * 0.5, Math.sin(r) * 0.12]; P.spine = [0.05, 0, -Math.sin(r) * 0.16]; P.chest = [-0.05, Math.sin(r) * 0.14, -Math.sin(r) * 0.12]; P.head = [0, Math.sin(r * 2) * 0.24, Math.sin(r * 2) * 0.1]; for (const [q, g] of [['L', 1], ['R', -1]]) { const w = Math.sin(r + (g > 0 ? 0 : 1.6)); P['ua' + q] = [-0.25, 0, g * (0.72 + w * 0.32)]; P['fa' + q] = [-1.15 - w * 0.4, 0, g * 0.5]; P['ha' + q] = [-0.9 + Math.sin(r * 6) * 0.14, 0, g * 0.3]; P['ul' + q] = [-0.26, g * 0.3, g * 0.1]; P['ll' + q][0] = 0.42; P['ft' + q][0] = -0.14; } }
    else if (pose === 'lie') { P.hips = [-1.42, 0, 0]; hy = -0.6; hz = 0.12; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ua' + q] = [-0.1, 0, g * (g > 0 ? 2.3 : -0.1)]; P['fa' + q] = [g > 0 ? -0.3 : -0.4, 0, g > 0 ? 1.1 : 0]; } P.ulR[0] = -0.62; P.llR[0] = 1.15; P.head = [0.3, 0.2, 0]; }
    else if (pose === 'phone') { P.uaR = [-0.62, 0.2, 0.18]; P.faR = [-1.75, 0.2, 0]; P.head = [0.32, -0.12, 0]; P.ulL[0] = -0.05; }
    else if (pose === 'wave') { P.uaR = [-0.1, 0, -2.2]; P.faR = [-0.2, 0, -0.6 + Math.sin(t * 8) * 0.4]; P.head[1] = 0; }
    else if (pose === 'talk') { P.uaR = [-0.4 + Math.sin(t * 2.6 + this.ph) * 0.25, 0, 0.2]; P.faR = [-1.2 + Math.sin(t * 3.4) * 0.3, 0, 0]; P.uaL = [-0.15, 0, -0.2]; P.faL = [-0.75 + Math.sin(t * 2.1) * 0.3, 0, 0]; }
    else if (pose === 'direct') { const w = Math.sin(t * 2.4); P.uaR = [-1.45, 0, 0.1]; P.faR = [-0.2, 0, 0]; P.uaL = [-0.4, 0, 0.9]; P.faL = [-1.2 + w * 0.7, 0, 0.5]; }
    else if (pose === 'photo') { for (const [q, g] of [['L', 1], ['R', -1]]) { P['ua' + q] = [-1.25, g * -0.25, g * -0.05]; P['fa' + q] = [-1.05, g * -0.5, 0]; } P.head = [0.02, 0, 0]; }
    else if (pose === 'swim') { hy = -0.62; hz = -0.1; const w = t * (s > 0.5 ? 4.6 : 2), v = s > 0.5 ? 1 : 0; P.hips = [lerp(0.2, 1.32, v), 0, 0]; P.head = [lerp(-0.1, -0.9, v), 0, 0]; for (const [q, g, o] of [['L', 1, 0], ['R', -1, Math.PI]]) { if (v) { P['ua' + q] = [-2.6 + Math.sin(w + o) * 1.4, 0, g * 0.2]; P['fa' + q][0] = -0.5 - Math.max(0, Math.cos(w + o)) * 0.9; P['ul' + q][0] = Math.sin(w * 2 + o) * 0.32; P['ll' + q][0] = 0.25; } else { P['ua' + q] = [-0.6 + Math.sin(w + o) * 0.3, 0, g * 0.7]; P['ul' + q][0] = -0.35 + Math.sin(w * 1.5 + o) * 0.4; P['ll' + q][0] = 0.6; } } }
    else if (pose === 'surf') { hy = -0.17; P.hips = [0.05, 1.1, 0]; P.spine = [0.28, -0.3, 0]; P.chest = [0.1, -0.5, 0]; P.head = [-0.2, -0.6, 0]; P.ulL = [-0.72, 0.2, 0.32]; P.ulR = [-0.6, -0.2, -0.36]; P.llL[0] = 0.95; P.llR[0] = 0.9; P.ftL[0] = P.ftR[0] = -0.28; P.uaL = [-0.3 + (st.steer || 0) * 0.3, 0, 1.0]; P.uaR = [-0.2, 0, -0.9]; P.faL[0] = P.faR[0] = -0.4; }
    else if (pose === 'glide') { hy = -0.1; for (const [q, g] of [['L', 1], ['R', -1]]) { P['ul' + q][0] = -1.35; P['ll' + q][0] = 0.6; P['ua' + q] = [-0.3, 0, g * (2.45 - (st.steer || 0) * g * 0.35)]; P['fa' + q] = [0, 0, g * 0.35]; } P.spine[0] = -0.2; }
    else if (pose === 'down') { P.hips = [-1.5, 0, 0]; hy = -0.82; P.uaL[2] = 0.9; P.uaR[2] = -0.7; P.ulL[0] = -0.4; P.llL[0] = 0.8; k = 7; }
    const kf = 1 - Math.exp(-k * dt); for (const n in P) { const c = (this.cur[n] ||= P[n].slice()), p = P[n]; for (let i = 0; i < 3; i++) c[i] += (p[i] - c[i]) * kf; this.b[n].rotation.set(c[0], c[1], c[2]); }
    const h = this.b.hips; this.cy = lerp(this.cy ?? hy, hy, kf); this.cz = lerp(this.cz ?? hz, hz, kf); h.position.set(0, this.hip0[1] + this.cy, this.cz);
  }
}

// ---------- arca batu (pose dari sendi) ----------
export function statueGeo(kind) {
  const J = joints(kind === 'penari'), set = (k, v) => { J[k] = v; };
  if (kind === 'penari') { // patung bundaran: agem penari
    for (const k of ['chest', 'neck', 'head']) J[k][0] += k === 'chest' ? 0.02 : 0.045; set('hips', [-0.03, 0.88, 0]); set('uaL', [0.18, 1.42, 0]); set('faL', [0.43, 1.45, 0.02]); set('haL', [0.55, 1.66, 0.06]); set('hxL', [0.68, 1.73, 0.04]); set('uaR', [-0.125, 1.4, 0]); set('faR', [-0.37, 1.32, 0.04]); set('haR', [-0.42, 1.38, 0.27]); set('hxR', [-0.42, 1.51, 0.33]); set('ulL', [0.07, 0.86, 0]); set('llL', [0.17, 0.46, 0.1]); set('ftL', [0.13, 0.08, 0.02]); set('txL', [0.22, 0.03, 0.14]); set('ulR', [-0.11, 0.86, 0]); set('llR', [-0.17, 0.46, 0.09]); set('ftR', [-0.13, 0.08, -0.05]); set('txR', [-0.24, 0.03, 0.06]);
    return buildBody({ f: 1, hair: 'sanggul', top: 'kebaya', bot: 'kamen', sash: 1, hat: 'gelungan' }, J, { cell: 0.0145, headCell: 0.0075, eyes: false });
  }
  // Dwarapala penjaga gerbang: gempal, setengah jongkok, memegang gada
  const g = [], s = (k) => [k, -k]; const body = uni(0.09, ell(0, 1.02, 0.02, 0.27, 0.27, 0.24), ell(0, 1.32, 0, 0.29, 0.2, 0.2), ell(0, 0.78, 0, 0.26, 0.16, 0.22)), limbs = [];
  for (const k of [1, -1]) limbs.push(cap(k * 0.17, 0.74, 0.02, k * 0.36, 0.56, 0.24, 0.14, 0.11), cap(k * 0.36, 0.56, 0.24, k * 0.27, 0.1, 0.14, 0.11, 0.085), cap(k * 0.27, 0.07, 0.1, k * 0.33, 0.06, 0.32, 0.085, 0.07), cap(k * 0.3, 1.4, 0, k * 0.45, 1.12, 0.1, 0.1, 0.085));
  limbs.push(cap(0.45, 1.12, 0.1, 0.38, 1.05, 0.34, 0.085, 0.07), cap(-0.45, 1.12, 0.1, -0.3, 1.02, 0.3, 0.085, 0.075)); g.push({ id: 0, f: uni(0.05, body, ...limbs) });
  const hd = uni(0.03, ell(0, 1.68, 0.02, 0.2, 0.2, 0.2), ell(0, 1.59, 0.12, 0.17, 0.11, 0.12), ell(0, 1.68, 0.235, 0.055, 0.045, 0.05), ell(0.08, 1.75, 0.18, 0.055, 0.05, 0.05), ell(-0.08, 1.75, 0.18, 0.055, 0.05, 0.05), ell(0.21, 1.68, 0, 0.045, 0.1, 0.06), ell(-0.21, 1.68, 0, 0.045, 0.1, 0.06)); g.push({ id: 0, f: sub(0.01, hd, ell(0, 1.55, 0.25, 0.11, 0.022, 0.05)) });
  g.push({ id: 0, f: uni(0.02, ...[-2, -1, 0, 1, 2].map((i) => cap(i * 0.07, 1.84, 0.04, i * 0.12, 2.08 - Math.abs(i) * 0.05, 0, 0.055, 0.012)), torus(0, 1.82, 0.01, 0.175, 0.035)) }); for (const k of [1, -1]) g.push({ id: 0, f: cap(k * 0.07, 1.54, 0.24, k * 0.085, 1.62, 0.28, 0.016, 0.005) });
  g.push({ id: 0, f: uni(0.03, cap(0.36, 0.3, 0.36, 0.39, 1.24, 0.35, 0.035, 0.045), ell(0.36, 0.3, 0.36, 0.085, 0.15, 0.085)) }, { id: 0, f: rbox(0, -0.02, 0.1, 1, 0.12, 0.8, 0.03) });
  g.push({ id: 4, f: isect(0.01, (x, y, z) => (Math.hypot(x / 0.31, (z - 0.02) / 0.29) - 1) * 0.28, (x, y, z) => 0.62 - y - (z > 0.2 ? smooth(0.12, 0, Math.abs(x)) * 0.2 : 0), (x, y, z) => y - 0.95) });
  return finish(meshSDF(g, [-0.65, -0.1, -0.4], [0.65, 2.2, 0.6], 0.026), (x, y, z, r, nx, ny, nz) => (r === 4 ? 1 : (0.7 + noise(x * 22 + 30, y * 22 + z * 14 + 30) * 0.4) * (0.72 + 0.28 * smooth(-0.5, 0.6, ny)))); }
