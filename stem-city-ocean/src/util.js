import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const { sin, cos, abs, min, max, PI, floor, sqrt, exp, hypot, atan2 } = Math;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt));
export const sudutDamp = (a, b, k, dt) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * (1 - exp(-k * dt)); };
export function benih(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const pilih = (a, r = Math.random) => a[floor(r() * a.length)];
export const kocok = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
export function derau(x, y) { const xi = floor(x), yi = floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), a), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), a), b); }
export const fbm = (x, y) => derau(x, y) * .55 + derau(x * 2.1 + 7, y * 2.1) * .3 + derau(x * 4.3, y * 4.3 + 3) * .15;

const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d), rb: (w, h, d, r = .1, s = 2) => new RoundedBoxGeometry(w, h, d, s, r),
  sph: (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), hem: (r, a = 16, b = 7) => new THREE.SphereGeometry(r, a, b, 0, PI * 2, 0, PI / 2),
  cyl: (t, b, h, s = 12, buka = false) => new THREE.CylinderGeometry(t, b, h, s, 1, buka), cone: (r, h, s = 10) => new THREE.ConeGeometry(r, h, s),
  tor: (r, t, a = 8, b = 20, busur = PI * 2) => new THREE.TorusGeometry(r, t, a, b, busur), ico: (r, d = 1) => new THREE.IcosahedronGeometry(r, d),
  cap: (r, l, a = 4, b = 10) => new THREE.CapsuleGeometry(r, l, a, b),
};
const c0 = new THREE.Color(), m4 = new THREE.Matrix4(), e0 = new THREE.Euler(), q0 = new THREE.Quaternion();
/** Satu bagian model: jenis, argumen, warna (hex atau fungsi x,y,z), posisi, rotasi, skala. */
export function bag(jenis, arg, warna, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  let g = G[jenis](...arg); if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (typeof s === 'number') s = [s, s, s];
  g.applyMatrix4(m4.compose(new THREE.Vector3(...p), q0.setFromEuler(e0.set(...r)), new THREE.Vector3(...s)));
  const P = g.attributes.position, C = new Float32Array(P.count * 3), fn = typeof warna === 'function';
  if (!fn) c0.set(warna);
  for (let i = 0; i < P.count; i++) { if (fn) c0.set(warna(P.getX(i), P.getY(i), P.getZ(i))); C[i * 3] = c0.r; C[i * 3 + 1] = c0.g; C[i * 3 + 2] = c0.b; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}
export const gabung = a => mergeGeometries(a);

export const U = { uT: { value: 0 }, uPucat: { value: 1 }, uKaustik: { value: 0 }, uArus: { value: 1 } };

// Kabut bawah air menyerap merah lebih cepat daripada biru. Di atas air fogDensity kecil sehingga tak terasa.
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float kabut = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  gl_FragColor.rgb *= exp(-vec3(2.6, .5, .22) * max(fogDensity - .004, 0.) * vFogDepth);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, kabut);
#endif`;

const GERAK = {
  ayun: 'float f0 = sin(uT*7.+fase+transformed.z*5.); transformed.x += f0*.13*(.55-transformed.z);',
  pompa: 'float f0 = sin(uT*2.4+fase+transformed.z*4.); transformed.y += f0*.13*(.5-transformed.z);',
  kepak: 'transformed.y += sin(uT*1.8+fase-abs(transformed.x)*2.5)*abs(transformed.x)*.5;',
  denyut: 'float f0 = sin(uT*2.6+fase+transformed.y*3.); transformed.xz *= 1.+.13*f0; transformed.x += sin(uT*1.4+transformed.y*5.+fase)*.05*max(0.,-transformed.y);',
  lambai: 'float h0 = max(0., transformed.y); transformed.x += sin(uT*1.3+fase+h0*1.2)*h0*h0*.09*uArus; transformed.z += cos(uT*1.1+fase)*h0*h0*.05*uArus;',
};
/** Material bersama dengan gerak di GPU, kaustik cahaya, dan pemutihan karang. */
export function bahan({ gerak, kaustik, pucat, tembus, sisi, menyala, warna = '#ffffff', keping } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, color: warna, transparent: !!tembus, opacity: tembus || 1, side: sisi ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!keping });
  if (menyala) { m.emissive = new THREE.Color(menyala); }
  if (tembus) m.depthWrite = false;
  if (gerak || kaustik || pucat) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform float uArus; varying vec3 vDunia;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float fase = instanceMatrix[3].x*.7 + instanceMatrix[3].z*.9;
        #else
          float fase = 0.;
        #endif
        ${GERAK[gerak] || ''}
        vec4 dw = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          dw = instanceMatrix * dw;
        #endif
        vDunia = (modelMatrix * dw).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uT, uKaustik, uPucat; varying vec3 vDunia;
        float jala(vec2 p){ float t=uT*.55; vec2 i=p; float c=1.; for(int n=0;n<3;n++){ float k=t*(1.-3./float(n+2)); i=p+vec2(cos(k-i.x)+sin(k+i.y), sin(k-i.y)+cos(k+i.x)); c+=1./length(vec2(p.x/(sin(i.x+k)/.006), p.y/(cos(i.y+k)/.006))); } c/=3.; c=1.17-pow(c,1.4); return pow(abs(c),8.); }`)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>');
      if (kaustik) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        if (vDunia.y < -.2) outgoingLight += diffuseColor.rgb * vec3(.7,1.,.95) * min(jala(mod(vDunia.xz*.42, 6.283)-250.),1.4) * uKaustik * exp(vDunia.y*.045) * smoothstep(-.2,-2.,vDunia.y);
        #include <opaque_fragment>`);
      if (pucat) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.92,.86), uPucat);`);
    };
    m.customProgramCacheKey = () => [gerak, kaustik, pucat].join();
  }
  return m;
}
export const mesh = (geo, mat, bay = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = bay; m.receiveShadow = true; return m; };
export function salin(geo, mat, daftar) { // daftar: {p, r(y), s, c}
  const m = new THREE.InstancedMesh(geo, mat, daftar.length), o = new THREE.Object3D();
  daftar.forEach((d, i) => { o.position.set(...d.p); o.rotation.set(d.rx || 0, d.r || 0, d.rz || 0); typeof d.s === 'number' ? o.scale.setScalar(d.s) : o.scale.set(...(d.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (d.c) m.setColorAt(i, c0.set(d.c)); });
  m.receiveShadow = true; m.computeBoundingSphere(); return m;
}
export function papan(teks, { bg = '#062b3f', fg = '#f2fbf8', lebar = 512, tinggi = 128, ukuran = 60 } = {}) {
  const c = document.createElement('canvas'); c.width = lebar; c.height = tinggi; const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, lebar, tinggi, 28); x.fill();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${ukuran}px "Baloo 2", sans-serif`;
  while (x.measureText(teks).width > lebar - 40) x.font = `800 ${ukuran -= 4}px "Baloo 2", sans-serif`;
  x.fillText(teks, lebar / 2, tinggi / 2 + 5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buletCahaya() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
