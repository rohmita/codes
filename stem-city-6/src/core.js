// Keadaan bersama, penyimpanan, matematika, bahan, dan alat bentuk.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { T };

export const G = { siap: false, main: false, modal: null, dialog: null, kuat: {}, benda: [], sasaran: [], tumbuh: [], sementara: [], dengar: [], suhu: 1, sentuh: matchMedia('(pointer:coarse)').matches };
export const U = { t: { value: 0 }, sehat: { value: 0.1 }, angin: { value: 1 }, hujan: { value: 0 } };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const acak = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pilih = a => a[Math.floor(Math.random() * a.length)];
export const kocok = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
export const benih = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0), ((s ^ s >>> 14) >>> 0) / 4294967296);
export const angka = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('id-ID', { maximumFractionDigits: d });
export const tunggu = ms => new Promise(r => setTimeout(r, ms));
export const aman = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const $ = id => document.getElementById(id);
export function el(tag, isi = '', kelas = '', klik) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (isi instanceof Node) e.append(isi); else e.innerHTML = isi;
  if (klik) e.onclick = klik;
  return e;
}
export const pancar = (nama, data) => { for (const f of [...G.dengar]) f(nama, data); };

/* ---------- simpanan ---------- */
const KUNCI = 'stemcity6-microworld';
let ls = null;
try { ls = window.localStorage; ls.setItem(KUNCI + '-t', '1'); ls.removeItem(KUNCI + '-t'); } catch { ls = null; }
export const bisaSimpan = () => !!ls;
const awal = () => ({
  v: 1, tokoh: 'raka', ai: false, mulai: false, misi: 0, langkah: 0, hitung: 0, bintang: {}, makhluk: [], molekul: [], kartu: [], xp: 0, gula: 70,
  temu: [], warna: {}, bangun: [], tempat: 'dapur', kuisLv: 1, kuisLihat: [], beruntun: 0, balap: 0, tamat: false, jelas: {}, waktu: 'siang',
  set: { suara: 1, musik: 1, bicara: 0, teka: 1, mutu: 'auto', balik: 0 }
});
export const S = awal();
export function muat() {
  try {
    const d = JSON.parse(ls?.getItem(KUNCI) || 'null');
    if (!d || d.v !== 1) return;
    const a = awal();
    for (const k in a) if (typeof d[k] === typeof a[k] && Array.isArray(d[k]) === Array.isArray(a[k])) S[k] = d[k];
    S.set = { ...a.set, ...S.set };
    S.misi = clamp(S.misi | 0, 0, 8); S.langkah = Math.max(0, S.langkah | 0);
  } catch { /* simpanan rusak: mulai baru */ }
}
let tSimpan = 0, terkunci = false;
export function simpan(segera) {
  clearTimeout(tSimpan);
  const f = () => { if (!terkunci) try { ls?.setItem(KUNCI, JSON.stringify(S)); } catch { /* penuh */ } };
  segera ? f() : tSimpan = setTimeout(f, 400);
}
export function hapusSimpanan() { terkunci = true; try { ls?.removeItem(KUNCI); } catch { /* biarkan */ } }
export const tambahSekali = (arr, v) => arr.includes(v) ? false : (arr.push(v), true);

export const WARNA = { merah: '#e5383b', jingga: '#ff8c2e', kuning: '#ffd23f', hijau: '#3fae5a', toska: '#19b5a5', biru: '#2f7fe0', ungu: '#7a4bd0', 'merah muda': '#f2679a', putih: '#f7f7fa', hitam: '#2a2735', cokelat: '#8a5a34', emas: '#e8b13a' };

/* ---------- bahan ---------- */
const DERAU = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n31(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const cache = new Map();
const simpanBahan = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));

export const bahanWarna = (opt = {}) => simpanBahan('w' + JSON.stringify(opt), () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, ...opt }));
export const bahan = (color, opt = {}) => new T.MeshStandardMaterial({ color, roughness: .6, ...opt });
export const nyala = (color, opt = {}) => new T.MeshBasicMaterial({ color, ...opt });

/** Bahan bertekstur derau di koordinat dunia: tanah, kayu, batu. */
export function bahanButir(color, { skala = .35, kuat = .4, kasar = .95, vc = false, sehat = false } = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: kasar, vertexColors: vc });
  m.onBeforeCompile = s => {
    s.uniforms.uK = { value: V(skala, kuat, sehat ? 1 : 0) }; s.uniforms.uS = U.sehat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vW=(modelMatrix*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 uK;uniform float uS;' + DERAU)
      .replace('#include <color_fragment>', `#include <color_fragment>
float q=n31(vW*uK.x)*.5+n31(vW*uK.x*3.7)*.3+n31(vW*uK.x*11.)*.2;
diffuseColor.rgb*=1.-uK.y*.5+q*uK.y;
if(uK.z>.5){vec3 kr=vec3(dot(diffuseColor.rgb,vec3(.34)))*vec3(1.75,1.35,.95);diffuseColor.rgb=mix(kr,diffuseColor.rgb,smoothstep(.1,.85,uS));}`);
  };
  m.customProgramCacheKey = () => 'butir';
  return m;
}

/** Bahan selaput sel: bening di tengah, terang di tepi, bisa bergelombang. */
export function selaput(color, { op = .3, tepi = 1.7, wob = 0, pijar = .12, side = T.FrontSide, tulis = false } = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: .22, transparent: true, depthWrite: tulis, side, emissive: color, emissiveIntensity: pijar });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uJ = { value: V(op, tepi, wob) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;uniform vec3 uJ;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed+=normal*uJ.z*(sin(position.x*1.7+uT*1.9)+sin(position.y*2.1+uT*1.3)+sin(position.z*1.9-uT*1.6))*.33;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uJ;')
      .replace('#include <opaque_fragment>', `float fr=pow(1.-min(1.,abs(dot(normalize(normal),normalize(vViewPosition)))),uJ.y);
diffuseColor.a=mix(uJ.x,.96,fr);outgoingLight+=diffuse*fr*.45;
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'selaput';
  return m;
}

/** Tanaman ber-instance: layu mengikuti kesehatan kebun dan bergoyang ditiup angin. */
export function bahanTanaman(tinggi, { lunglai = 1, kasar = .7 } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: kasar, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uS = U.sehat; s.uniforms.uA = U.angin; s.uniforms.uH = { value: V(tinggi, lunglai, 0) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uS,uA;uniform vec3 uH;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float kk=clamp(position.y/uH.x,0.,1.2),ph=0.;
#ifdef USE_INSTANCING
ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.23;
#endif
float ly=(1.-uS)*uH.y;
transformed.x+=kk*kk*uH.x*(sin(uT*1.4+ph)*.045*uA+ly*.5*sin(ph*2.3));
transformed.z+=kk*kk*uH.x*(cos(uT*1.1+ph*1.7)*.03*uA+ly*.5*cos(ph*2.3));
transformed.y-=kk*kk*uH.x*ly*.34;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uS;')
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 kr=vec3(dot(diffuseColor.rgb,vec3(.4,.4,.2)))*vec3(1.5,1.12,.55);diffuseColor.rgb=mix(kr,diffuseColor.rgb,smoothstep(.05,.8,uS));`);
  };
  m.customProgramCacheKey = () => 'tanaman';
  return m;
}

/** Permukaan air skala semut: riak, dan lekuk di bawah kaki. lekuk = 6 vec4(x,z,kuat,jari). */
export const lekuk = Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 1));
export function bahanAir(color, op = .72) {
  const m = new T.MeshStandardMaterial({ color, roughness: .07, metalness: .05, transparent: true, opacity: op, envMapIntensity: 1.5 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uL = { value: lekuk }; s.uniforms.uHj = U.hujan;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uT,uHj;uniform vec4 uL[6];' + DERAU)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 wn=vec3(0.,1.,0.);float cin=0.;
wn.x+=(n31(vec3(vW.xz*.32,uT*.35))-.5)*(.16+uHj*.5);wn.z+=(n31(vec3(vW.zx*.3+9.,uT*.3))-.5)*(.16+uHj*.5);
for(int i=0;i<6;i++){vec2 d=vW.xz-uL[i].xy;float r=length(d)/uL[i].w;float f=exp(-r*r)*uL[i].z;wn.xz+=normalize(d+1e-4)*f*r*2.6;
float ri=sin(r*5.5-uT*6.)*exp(-r*.75)*uL[i].z*.16;wn.xz+=normalize(d+1e-4)*ri;cin+=smoothstep(.16,.0,abs(r-1.25))*uL[i].z;}
normal=normalize((viewMatrix*vec4(normalize(wn),0.)).xyz);`)
      .replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.55,.8,.9)*cin*.4;diffuseColor.a=min(1.,diffuseColor.a+cin*.25);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'air';
  return m;
}

export function kanvas(w, h, gambar, ulang) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  gambar(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (ulang) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...ulang); }
  return t;
}

/* ---------- bentuk ---------- */
export const bola = (r, a = 18, b = 12) => new T.SphereGeometry(r, a, b);
export const kotak = (w, h, d) => new T.BoxGeometry(w, h, d);
export const kotakB = (w, h, d, r = .12, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const tabung = (a, b, h, s = 16, buka = false) => new T.CylinderGeometry(a, b, h, s, 1, buka);
export const kapsul = (r, l, s = 12) => new T.CapsuleGeometry(r, l, 5, s);
export const kerucut = (r, h, s = 14) => new T.ConeGeometry(r, h, s);
export const cincin = (R, r, busur = Math.PI * 2, s = 28) => new T.TorusGeometry(R, r, 8, s, busur);
export const putaran = (p, s = 24) => new T.LatheGeometry(p.map(v => new T.Vector2(v[0], v[1])), s);
export const pipa = (p, r, s = 32, k = 8, tutup = false) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v => v.isVector3 ? v : V(...v)), tutup), s, r, k, tutup);
/** Helai daun: panjang di +z, melengkung turun, pangkal di titik asal. */
export function helai(p, l, lengkung = .3, n = 6) {
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = l * Math.sin(Math.PI * Math.pow(t, .75)) * .5 + .01, y = -lengkung * p * t * t;
    pos.push(-w, y + w * .28, p * t, 0, y, p * t, w, y + w * .28, p * t);
    if (i < n) for (const k of [0, 1]) { const a = i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function bongkah(r, seed = 1, det = 2, kasar = .28) {
  const g = new T.IcosahedronGeometry(r, det), p = g.attributes.position, R = benih(seed), a = [1, 2, 3].map(() => R() * 9), v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    v.multiplyScalar(1 + kasar * (Math.sin(n.x * 3.1 + a[0]) * Math.cos(n.y * 2.7 + a[1]) + .5 * Math.sin(n.z * 5.3 + a[2])) * .7); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _c = new T.Color();
/** Satu potongan berwarna: [geometri, warna, posisi, rotasi, skala]. */
export function gabung(bagian) {
  const gs = bagian.filter(Boolean).map(([g, warna, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => {
    const h = g.clone();
    if (!h.index) h.setIndex([...Array(h.attributes.position.count).keys()]);
    for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'color'].includes(k)) h.deleteAttribute(k);
    h.clearGroups(); h.morphAttributes = {};
    if (!h.attributes.color) {
      _c.set(warna); const n = h.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
      h.setAttribute('color', new T.BufferAttribute(a, 3));
    }
    const sk = Array.isArray(s) ? V(...s) : V(s, s, s);
    return h.applyMatrix4(_m.compose(V(...p), _q.setFromEuler(_e.set(...r)), sk));
  });
  return mergeGeometries(gs);
}
export function rupa(bagian, opt = {}) {
  const m = new T.Mesh(gabung(bagian), opt.mat || bahanWarna(opt.b || {}));
  m.castShadow = opt.bayang !== false; m.receiveShadow = !!opt.terima; return m;
}
export function banyak(geo, mat, list, bayang = false) {
  const m = new T.InstancedMesh(geo, mat, list.length);
  list.forEach((a, i) => taruh(m, i, a.p, a.r, a.s, a.c));
  m.castShadow = bayang; m.frustumCulled = false; return m;
}
export function taruh(m, i, p, r = [0, 0, 0], s = 1, c) {
  const sk = Array.isArray(s) ? V(...s) : V(s, s, s);
  m.setMatrixAt(i, _m.compose(p.isVector3 ? p : V(...p), r.isQuaternion ? r : _q.setFromEuler(_e.set(...r)), sk));
  if (c) m.setColorAt(i, _c.set(c));
}
export function kabutTitik(n, w, h, d, warna, ukuran, op = .8, y = 0) {
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([(Math.random() - .5) * w, y + (Math.random() - .5) * h, (Math.random() - .5) * d], i * 3);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
  const p = new T.Points(g, new T.PointsMaterial({ color: warna, size: ukuran, transparent: true, opacity: op, depthWrite: false, map: titikBulat(), alphaTest: .01 }));
  p.frustumCulled = false; return p;
}
let _tb;
export const titikBulat = () => _tb ||= kanvas(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#ffffffd0'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
/** Gerak Brown untuk kumpulan titik. */
export function brown(p, dt, kuat, w, h, d) {
  const a = p.geometry.attributes.position, r = a.array, k = kuat * Math.sqrt(dt);
  for (let i = 0; i < r.length; i += 3) {
    r[i] += (Math.random() - .5) * k; r[i + 1] += (Math.random() - .5) * k; r[i + 2] += (Math.random() - .5) * k;
    if (Math.abs(r[i]) > w / 2) r[i] *= -.98; if (Math.abs(r[i + 1]) > h / 2) r[i + 1] *= -.98; if (Math.abs(r[i + 2]) > d / 2) r[i + 2] *= -.98;
  }
  a.needsUpdate = true;
}
export function bebaskan(o) {
  o.removeFromParent();
  o.traverse?.(m => { if (m.geometry) m.geometry.dispose(); });
}
