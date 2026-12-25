// Bahan bersama. Semua bahan membaca "peta kehidupan": makin pulih, makin berwarna.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SIZE, N, C, P } from './terrain.js';
import { smooth, dist2, clamp } from './util.js';

const VN = 128, vit = new Uint8Array(VN * VN).fill(70);
export const vitTex = new THREE.DataTexture(vit, VN, VN, THREE.RedFormat); vitTex.minFilter = vitTex.magFilter = THREE.LinearFilter; vitTex.needsUpdate = true;
export const U = {
  uT: { value: 0 }, uWind: { value: 0.35 }, uVit: { value: vitTex }, uSnow: { value: 0 }, uWet: { value: 0 }, uThermal: { value: 0 }, uXray: { value: 0 },
  uEye: { value: new THREE.Vector3() }, uFocus: { value: new THREE.Vector3() }, uHt: { value: null }, uMk: { value: null }, uJalan: { value: null }, uMurk: { value: 1 }, uSkyC: { value: new THREE.Color('#9fd8ef') }, uSunC: { value: new THREE.Color('#fff') }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 }, uTint: { value: new THREE.Color('#ffffff') },
  uFogC: { value: new THREE.Color('#bfe3e0') }, uFogD: { value: 0.0035 },
};
const zona = {}; // kunci -> jari-jari pulih sekarang
export const R_PULIH = 190;
export function setZona(k, r) { zona[k] = r; vitKotor = true; }
export let vitKotor = true;
export function hitungVit(semua = 0) {
  if (!vitKotor && !semua) return; vitKotor = false;
  for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
    const x = (i + 0.5) / VN * SIZE - SIZE / 2, z = (j + 0.5) / VN * SIZE - SIZE / 2;
    let v = 0.2 + 0.55 * smooth(150, 40, dist2(x, z, P.gerbang.x, P.gerbang.z));
    for (const k in zona) if (zona[k] > 1) v = Math.max(v, smooth(zona[k], zona[k] * 0.72, dist2(x, z, k === 'pusat' ? 0 : P[k].x, k === 'pusat' ? 0 : P[k].z)));
    vit[j * VN + i] = 255 * clamp(v);
  }
  vitTex.needsUpdate = true;
}
export const vitAt = (x, z) => vit[clamp(Math.floor((z / SIZE + 0.5) * VN), 0, VN - 1) * VN + clamp(Math.floor((x / SIZE + 0.5) * VN), 0, VN - 1)] / 255;

export const GLSL_H = `
uniform highp sampler2D uHt;
float tinggi(vec2 p){ vec2 u=clamp((p+${(SIZE / 2).toFixed(1)})/${C.toFixed(6)},0.,${(N - 1.001).toFixed(3)}); ivec2 i=ivec2(u); vec2 f=u-vec2(i);
 float a=texelFetch(uHt,i,0).r,b=texelFetch(uHt,i+ivec2(1,0),0).r,c=texelFetch(uHt,i+ivec2(0,1),0).r,d=texelFetch(uHt,i+ivec2(1,1),0).r;
 return f.x+f.y<1.? a+(b-a)*f.x+(c-a)*f.y : d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }`;
export const GLSL_THERMAL = `
vec3 panas(float t){ return t<.5? mix(vec3(.03,.02,.22),vec3(.55,.06,.55),t*2.) : mix(vec3(1.,.35,.05),vec3(1.,.95,.45),t*2.-1.); }`;

/** opsi: angin, hidup (ikut peta kehidupan), hangat (0..1 suhu), pudar (tembus dekat kamera), cincin (rumput) */
export function mat(o = {}) {
  const M = o.basic ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  const m = new M({ color: o.color ?? '#fff', vertexColors: o.vc !== false, ...(o.basic ? {} : { flatShading: !!o.flat }), side: o.dua ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  if (o.emissive) { m.emissive.set(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  const hangat = { value: o.hangat ?? 0.12 }; m.userData.hangat = hangat;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uHangat: hangat });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform float uT; uniform float uWind; uniform vec3 uEye; uniform sampler2D uMk; ${o.cincin ? GLSL_H : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${o.cincin ? `
        float SS=${o.cincin.toFixed(1)}; vec2 b0=instanceMatrix[3].xz; vec2 wp=mod(b0-uEye.xz+SS*.5,SS)+uEye.xz-SS*.5;
        vec4 mk=texture2D(uMk,wp/${SIZE.toFixed(1)}+.5); float gd=${o.kanal === 'g' ? 'mk.g' : o.kanal === 'b' ? 'mk.b*mk.r' : 'mk.r'};
        float fd=1.-smoothstep(SS*.36,SS*.5,distance(wp,uEye.xz)); float ks=smoothstep(.15,.7,gd-fract(b0.x*7.31+b0.y*3.17)*.35)*fd;
        float sw=sin(uT*1.7+wp.x*.35+wp.y*.27)*(.12+uWind*.5)*transformed.y;
      ` : o.angin ? `
        #ifdef USE_INSTANCING
        vec3 ip=instanceMatrix[3].xyz;
        #else
        vec3 ip=modelMatrix[3].xyz;
        #endif
        float hh=max(0.,transformed.y); float sway=sin(uT*(.9+uWind)+ip.x*.11+ip.z*.13)*(.004+uWind*.022)*hh*${o.angin.toFixed(2)};
        transformed.x+=sway*(1.+hh*.03); transformed.z+=sway*.6; transformed.xz+=sin(uT*3.+transformed.yx*1.7+ip.xz)*.03*${o.angin.toFixed(2)}*uWind*min(hh,4.);` : ''}`)
      .replace('#include <project_vertex>', `
      vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        ${o.cincin ? `mat3 iM=mat3(instanceMatrix); vec3 q=iM*transformed*ks; q.x+=sw; q.z+=sw*.5; vec4 wq=vec4(wp.x+q.x,tinggi(wp+q.xz*.0)+q.y-.04,wp.y+q.z,1.); if(ks<.05) wq.y=-500.;` : `vec4 wq=modelMatrix*instanceMatrix*mvPosition;`}
      #else
        vec4 wq=modelMatrix*mvPosition;
      #endif
      vWp=wq.xyz; mvPosition=viewMatrix*wq; gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', `#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0
        vec4 worldPosition=vec4(vWp,1.);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform sampler2D uVit; uniform sampler2D uJalan; uniform float uSnow,uThermal,uHangat,uWet,uXray; uniform vec3 uEye,uFocus; ${GLSL_THERMAL}
      float hh2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float hls(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh2(i),hh2(i+vec2(1,0)),f.x),mix(hh2(i+vec2(0,1)),hh2(i+vec2(1,1)),f.x),f.y); }
      float dith(vec2 p){ return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715)))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${o.pudar ? `{ vec3 ab=uFocus-uEye; float L=length(ab); float t=clamp(dot(vWp-uEye,ab)/(L*L),0.,1.); float dd=distance(vWp,uEye+ab*t); float kk=smoothstep(.5,2.4,dd)+smoothstep(.86,1.,t)*2.; if(kk<1. && dith(gl_FragCoord.xy)>kk) discard; }` : ''}
      ${o.tanah ? `{ vec2 jj=vWp.xz+vec2(sin(vWp.z*.9)+sin(vWp.x*.37),sin(vWp.x*.8)+sin(vWp.z*.31))*.28; float jl=texture2D(uJalan,jj/${SIZE.toFixed(1)}+.5).r; float bt=hls(vWp.xz*1.9); vec3 tn=vWp.y>110.? vec3(.42,.36,.26):vec3(.60,.30,.115); diffuseColor.rgb=mix(diffuseColor.rgb,tn*(.86+.2*bt),smoothstep(.3,.62,jl)*.95); diffuseColor.rgb*=.88+.2*hls(vWp.xz*.55+3.)*hls(vWp.xz*2.3); }` : ''}
      ${o.hidup ? `{ float v=texture2D(uVit,vWp.xz/${SIZE.toFixed(1)}+.5).r; float g=dot(diffuseColor.rgb,vec3(.3,.55,.15)); vec3 mu=mix(vec3(g),diffuseColor.rgb,.22)*vec3(.98,.99,1.16)+vec3(.05,.045,.075); diffuseColor.rgb=mix(mu,diffuseColor.rgb,v); }
      diffuseColor.rgb*=1.-uWet*.22;` : ''}
      ${o.salju ? `{ float up=normalize(cross(dFdx(vWp),dFdy(vWp))).y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.97,1.),smoothstep(.35,.7,abs(up))*uSnow*.92); }` : ''}`)
      .replace('#include <normal_fragment_begin>', o.cincin ? 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;' : '#include <normal_fragment_begin>')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if(uThermal>.01){ float lum=dot(gl_FragColor.rgb,vec3(.33)); gl_FragColor.rgb=mix(gl_FragColor.rgb,panas(clamp(uHangat+lum*.16,0.,1.)),uThermal); }
      gl_FragColor.rgb*=1.-uXray*.72;`);
  };
  m.customProgramCacheKey = () => JSON.stringify([o.angin, o.hidup, o.pudar, o.cincin, o.kanal, o.salju, o.basic, o.tanah]);
  return m;
}

/* ---- perakit bentuk: banyak bagian berwarna jadi satu geometri ---- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export class Kit {
  constructor() { this.g = []; }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1, top) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), a = new THREE.Color(color), b = top ? new THREE.Color(top) : null;
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y - y0 || 1;
    for (let i = 0; i < n; i++) { if (b) _c.copy(a).lerp(b, (g.attributes.position.getY(i) - y0) / yh); else _c.copy(a); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const S = Array.isArray(s) ? s : [s, s, s];
    g.applyMatrix4(_m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...S)));
    this.g.push(g); return this;
  }
  /** batang antara dua titik */
  rod(a, b, r0, r1, color, seg = 6, top) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1); g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return this.add(g, color, a, [0, 0, 0], 1, top);
  }
  geo() { return mergeGeometries(this.g); }
  mesh(m, shadow = true) { const e = new THREE.Mesh(this.geo(), m); e.castShadow = shadow; e.receiveShadow = shadow; return e; }
}
export const G = {
  box: (x = 1, y = 1, z = 1) => new THREE.BoxGeometry(x, y, z), ball: (r = 1, d = 1) => new THREE.IcosahedronGeometry(r, d), sph: (r = 1, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b),
  cyl: (a, b, h, s = 10, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open), cone: (r, h, s = 8) => new THREE.ConeGeometry(r, h, s), tor: (r, t, a = 6, b = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc),
  cap: (r, h, a = 5, b = 10) => new THREE.CapsuleGeometry(r, h, a, b), lathe: (pts, s = 12) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s),
  /** daun melengkung: panjang ke +x */
  leaf(L = 1, W = 0.3, bend = 0.4, seg = 4) {
    const g = new THREE.PlaneGeometry(L, W, seg, 2), p = g.attributes.position; g.rotateX(-Math.PI / 2);
    for (let i = 0; i < p.count; i++) { const t = clamp(p.getX(i) / L + 0.5), w = Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.95 + 0.05; p.setXYZ(i, t * L, -bend * t * t * L + (Math.abs(p.getZ(i)) / W) * W * 0.5 * w, p.getZ(i) * w); }
    g.computeVertexNormals(); return g;
  },
};
