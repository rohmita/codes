// Dunia: medan, jalan, bangunan, pohon, jalan layang, tabrakan.
import * as T from 'three';
import MAP from './map.js';
export { MAP };
export const CH = 200; // ukuran petak
const dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const BOUND = { x0: -1480, x1: 1480, z0: -2720, z1: 2580 };

// ---------- medan ----------
const D = MAP.dem, dem = dec(D.d), BASE = 700;
export function H(x, z) {
  let u = clamp((x - D.x) / D.s, 0, D.w - 1.001), v = clamp((z - D.z) / D.s, 0, D.h - 1.001);
  const i = u | 0, j = v | 0, k = j * D.w + i; u -= i; v -= j;
  return ((dem[k] * (1 - u) + dem[k + 1] * u) * (1 - v) + (dem[k + D.w] * (1 - u) + dem[k + D.w + 1] * u) * v) / 20 - BASE;
}
export const skyline = dec(MAP.sky);

// ---------- graf jalan ----------
export const nodes = MAP.nodes, NN = nodes.length / 2;
export const N = i => [nodes[i * 2] / 10, nodes[i * 2 + 1] / 10];
export const edges = MAP.edges.map(([f, o, h], id) => {
  const n = o.length / 2, p = new Float32Array(n * 2), s = new Float32Array(n); let x = 0, z = 0;
  for (let i = 0; i < n; i++) { x += o[i * 2]; z += o[i * 2 + 1]; p[i * 2] = x / 10; p[i * 2 + 1] = z / 10; if (i) s[i] = s[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); }
  return { id, a: f[0], b: f[1], c: f[2], ow: f[3], lv: f[4], name: MAP.names[f[5]], w: f[6] / 10, p, s, n, L: s[n - 1] || .01, h: h && h.map(v => v / 10 - BASE) };
});
export const adj = Array.from({ length: NN }, () => []);
for (const e of edges) { adj[e.a].push([e, 1]); adj[e.b].push([e, -1]); }
export const sigOf = new Int16Array(NN).fill(-1);
MAP.sig.forEach((c, i) => c.forEach(n => sigOf[n] = i));
// titik pada ruas; dir 1 maju, -1 mundur
export function at(e, s, out = {}) {
  s = clamp(s, 0, e.L); let i = 1; while (i < e.n - 1 && e.s[i] < s) i++;
  const a = e.s[i - 1], l = e.s[i] - a || 1, t = (s - a) / l, p = e.p, k = i * 2;
  out.x = p[k - 2] + (p[k] - p[k - 2]) * t; out.z = p[k - 1] + (p[k + 1] - p[k - 1]) * t;
  out.dx = (p[k] - p[k - 2]) / l; out.dz = (p[k + 1] - p[k - 1]) / l;
  out.y = e.h ? e.h[i - 1] + (e.h[i] - e.h[i - 1]) * t : null; return out;
}
// indeks ruang untuk ruas
const EG = new Map(), EC = 50, ek = (i, j) => i * 4096 + j;
for (const e of edges) {
  const seen = new Set();
  for (let s = 0; ; s += 20) { const q = at(e, Math.min(s, e.L)); const k = ek(Math.floor(q.x / EC) + 100, Math.floor(q.z / EC) + 100); if (!seen.has(k)) { seen.add(k); (EG.get(k) || EG.set(k, []).get(k)).push(e); } if (s >= e.L) break; }
}
export function edgesNear(x, z, r) { const o = new Set(), a = Math.floor((x - r) / EC) + 100, b = Math.floor((x + r) / EC) + 100, c = Math.floor((z - r) / EC) + 100, d = Math.floor((z + r) / EC) + 100; for (let i = a; i <= b; i++)for (let j = c; j <= d; j++) { const g = EG.get(ek(i, j)); if (g) for (const e of g) o.add(e); } return o; }
export function proj(e, x, z) {
  let bd = 1e9, bs = 0, side = 1; const p = e.p;
  for (let i = 1; i < e.n; i++) { const ax = p[i * 2 - 2], az = p[i * 2 - 1], dx = p[i * 2] - ax, dz = p[i * 2 + 1] - az, l2 = dx * dx + dz * dz || 1e-6, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez); if (d < bd) { bd = d; bs = e.s[i - 1] + t * Math.sqrt(l2); side = (dx * ez - dz * ex) > 0 ? 1 : -1; } }
  return { d: bd, s: bs, side };
}
export function nearestEdge(x, z, { max = 80, c = 6, lv = 0 } = {}) { let b = null, bd = 1e9; for (const e of edgesNear(x, z, max)) { if (e.c > c || e.lv !== lv) continue; const q = proj(e, x, z); if (q.d - e.w / 2 < bd) { bd = q.d - e.w / 2; b = { e, ...q }; } } return b; }
// rute terpendek (Dijkstra + heap)
const dist = new Float64Array(NN), pe = new Array(NN);
export function route(a, b, maxc = 4) {
  dist.fill(1e12); dist[a] = 0; const hp = [[0, a]];
  const push = v => { let i = hp.length; hp.push(v); while (i) { const p = (i - 1) >> 1; if (hp[p][0] <= v[0]) break; hp[i] = hp[p]; i = p; } hp[i] = v; };
  const pop = () => { const t = hp[0], v = hp.pop(); if (hp.length) { let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[c][0] >= v[0]) break; hp[i] = hp[c]; i = c; } hp[i] = v; } return t; };
  while (hp.length) {
    const [d, n] = pop(); if (n === b) break; if (d > dist[n]) continue;
    for (const [e, dir] of adj[n]) { if (e.c > maxc || (e.ow && dir < 0)) continue; const m = dir > 0 ? e.b : e.a, w = d + e.L * [1, 1, 1.1, 1.3, 2.4, 4, 4][e.c]; if (w < dist[m]) { dist[m] = w; pe[m] = [e, dir]; push([w, m]); } }
  }
  if (dist[b] > 1e11) return null; const o = []; let n = b; while (n !== a) { const q = pe[n]; o.push(q); n = q[1] > 0 ? q[0].a : q[0].b; } return o.reverse();
}

// ---------- tabrakan ----------
const CG = new Map(), CC = 20, ck = (x, z) => (Math.floor(x / CC) + 500) * 4096 + Math.floor(z / CC) + 500;
const cell = k => CG.get(k) || CG.set(k, { s: [], c: [] }).get(k);
export function addSeg(ax, az, bx, bz, h = 99) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 8), ks = new Set(); for (let i = 0; i <= n; i++) ks.add(ck(ax + (bx - ax) * i / n, az + (bz - az) * i / n)); for (const k of ks) cell(k).s.push(ax, az, bx, bz, h); }
export function addPoly(p, h) { for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; addSeg(p[i], p[i + 1], p[j], p[j + 1], h); } }
export function addCircle(x, z, r) { cell(ck(x, z)).c.push(x, z, r); }
export function addBox(cx, cz, w, d, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => { const x = a * w / 2, z = b * d / 2; return [cx + x * c + z * s, cz - x * s + z * c]; }); addPoly(q); }
// dorong lingkaran keluar dari dinding; out.hit = kedalaman
export function collide(o, r, solid = true) {
  let hit = 0, nx = 0, nz = 0;
  for (let i = -1; i < 2; i++)for (let j = -1; j < 2; j++) {
    const g = CG.get(ck(o.x + i * CC, o.z + j * CC)); if (!g) continue; const s = g.s, c = g.c;
    for (let k = 0; k < s.length; k += 5) { const dx = s[k + 2] - s[k], dz = s[k + 3] - s[k + 1], t = clamp(((o.x - s[k]) * dx + (o.z - s[k + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = o.x - s[k] - dx * t, ez = o.z - s[k + 1] - dz * t, d = Math.hypot(ex, ez); if (d < r && d > 1e-4) { const f = r - d; if (solid) { o.x += ex / d * f; o.z += ez / d * f; } if (f > hit) { hit = f; nx = ex / d; nz = ez / d; } } }
    for (let k = 0; k < c.length; k += 3) { const ex = o.x - c[k], ez = o.z - c[k + 1], d = Math.hypot(ex, ez), q = r + c[k + 2]; if (d < q && d > 1e-4) { const f = q - d; if (solid) { o.x += ex / d * f; o.z += ez / d * f; } if (f > hit) { hit = f; nx = ex / d; nz = ez / d; } } }
  }
  return hit ? { hit, nx, nz } : null;
}

// ---------- jalan layang ----------
export const decks = edges.filter(e => e.lv);
export function deckAt(x, z, y, tol = 2.2) {
  let b = null;
  for (const e of decks) {
    let near = false; for (let i = 0; i < e.n && !near; i += 4) near = Math.abs(e.p[i * 2] - x) < 50 && Math.abs(e.p[i * 2 + 1] - z) < 50; if (!near) continue;
    const q = proj(e, x, z), hw = e.w / 2 + .3; if (q.d > hw) continue; const a = at(e, q.s); if (Math.abs(a.y - y) < tol && (!b || a.y > b.y)) b = { y: a.y + .12, e, ...q, up: a.y - H(x, z) };
  }
  return b;
}
export const ground = (x, z, y) => { const g = H(x, z); const d = deckAt(x, z, y); return d && d.y > g ? d.y : g; };

// ---------- tekstur & bahan ----------
function noiseTex() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), lay = (f, sd) => { const g = new Float32Array(f * f).map((_, i) => hash(i, sd)); return (u, v) => { u *= f; v *= f; const i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (p, r) => g[(r % f) * f + p % f]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const o = [4, 8, 16, 32, 64, 128].map((f, i) => lay(f, i + 1));
  for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) { const u = i / n, v = j / n; let a = 0, w = .5, k = (j * n + i) * 4; for (const l of o) { a += l(u, v) * w; w *= .5; } im.data[k] = a * 258; im.data[k + 1] = o[3](u, v) * 255; im.data[k + 2] = hash(i, j) * 255; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
export const U = { uN: { value: null }, uMask: { value: null }, uSign: { value: null }, uWet: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 } };
const HEAD = `uniform sampler2D uN,uMask,uSign;uniform float uWet,uNight,uTime;varying vec3 vW;float h1(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float box(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}`;
function patch(m, { vh = '', vm = '', fh = '', col, rough = '', emi = '', nor = '' }) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + vh).replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;' + vm);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + fh).replace('#include <map_fragment>', 'float R_=roughness,M_=0.;vec3 E_=vec3(0.);' + col).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=R_;' + rough).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=M_;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=E_;' + emi).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nor);
  }; m.customProgramCacheKey = () => 'hb' + col.length + vh; return m;
}
const BUMP = (k, s) => `{float e=.04;vec2 q=vW.xz*${s};float a=texture2D(uN,q).r,b=texture2D(uN,q+vec2(e*${s},0.)).r,c=texture2D(uN,q+vec2(0.,e*${s})).r;normal=normalize(normal+(viewMatrix*vec4(vec3(a-b,0.,a-c)*${k},0.)).xyz);}`;

const terrainMat = () => patch(new T.MeshStandardMaterial({ roughness: 1 }), {
  col: `vec2 mu=(vW.xz-vec2(-1750.,-2950.))/vec2(3500.,5800.);vec4 mk=texture2D(uMask,mu);
  float n=texture2D(uN,vW.xz*.021).r,f=texture2D(uN,vW.xz*.23).r,g=texture2D(uN,vW.xz*1.9).g;
  vec3 dirt=mix(vec3(.17,.15,.125),vec3(.26,.245,.22),f);dirt=mix(dirt,vec3(.10,.125,.055),smoothstep(.52,.66,n)*.7);
  vec3 gr=mix(vec3(.045,.085,.02),vec3(.115,.15,.05),f*.7+g*.4);gr*=.75+.5*n;
  vec3 c=mix(dirt,gr,mk.g);c=mix(c,vec3(.42,.12,.07)*(.8+.3*f),mk.r);
  float o=max(abs(vW.x)-1600.,max(-2850.-vW.z,vW.z-2700.));if(o>0.){float hh=h1(floor(vW.xz/13.));c=mix(c,mix(vec3(.3,.15,.09),vec3(.36,.34,.31),step(.6,hh))*(.6+.6*hh),.75*step(n,.56));}
  diffuseColor.rgb=c*(1.-.35*uWet);R_=mix(1.,.6,uWet*(1.-mk.g));`, nor: BUMP('1.6', '.7')
});
const roadMat = deck => patch(new T.MeshStandardMaterial({ roughness: .9, depthWrite: deck }), {
  vh: `const float BIAS=${deck ? '0.' : '1.'};attribute vec4 aR;attribute vec4 aE;varying vec4 vR;varying vec4 vE;`,
  vm: `vR=aR;vE=aE;if(BIAS>0.){vec4 mv=viewMatrix*vec4(vW,1.);float d=length(mv.xyz);mv.xyz*=1.-min(.5,(.14+.004*d)/d);gl_Position=projectionMatrix*mv;}`,
  fh: 'varying vec4 vR;varying vec4 vE;',
  col: `float t=vR.w+.01,u=vR.x,v=vR.y,hw=vR.z;float n=texture2D(uN,vW.xz*.017).r,f=texture2D(uN,vW.xz*.31).r,g=texture2D(uN,vW.xz*2.3).b;float ps=0.;vec3 c;
  if(t<1.){c=vec3(.10,.115,.075)*(.7+.6*texture2D(uN,vW.xz*.06+vec2(0.,uTime*.03)).r);R_=.3;if(abs(u)>hw-1.6){c=vec3(.3,.29,.27)*(.6+.5*f);R_=.95;}}
  else if(t<2.){vec2 q=vW.xz/.4;vec2 fq=fract(q);float jn=min(min(fq.x,1.-fq.x),min(fq.y,1.-fq.y));c=mix(vec3(.36,.335,.31),vec3(.46,.42,.38),h1(floor(q)))*(.65+.5*f);float fw=fwidth(q.x)+fwidth(q.y);c*=mix(1.,smoothstep(0.,.07,jn)*.4+.6,clamp(1.-fw*2.,0.,1.));
    if(abs(abs(u)-hw+.95)<.15)c=vec3(.46,.34,.07)*(.7+.4*f);ps=.5;}
  else if(t<3.){float b=step(.5,fract(v/1.6));c=mix(vec3(.5),vec3(.06),b*step(.35,n))*(.6+.6*f);if(vE.w<.5)c=vec3(.42)*(.6+.5*f);}
  else if(t<4.){c=mix(vec3(.27,.265,.25),vec3(.36,.35,.33),f)*(.75+.4*n);float j=abs(fract(v/3.)-.5);c*=.8+.2*smoothstep(0.,.02,.5-j);ps=.6;}
  else if(t<5.){c=mix(vec3(.062,.063,.066),vec3(.115,.113,.11),smoothstep(.3,.7,n))+(g-.5)*.035;float pt=step(.72,h1(floor(vW.xz/vec2(7.,4.))))*step(.45,f);c=mix(c,vec3(.05),pt*.6);
    float lanes=vE.z;float lw=2.*hw/max(lanes,1.);float lu=(u+hw)/lw;float tr=abs(fract(lu)-.5)*lw;c*=1.-.18*smoothstep(.5,.0,abs(tr-.8));
    float fw=fwidth(u)*.7+.012;float wr=.55+.45*smoothstep(.25,.5,texture2D(uN,vW.xz*.4).r);float mk=0.;float en=min(vE.x,vE.y);
    if(lanes>1.5){float k=abs(fract(lu+.5)-.5)*lw;float ins=step(.6,lu)*step(lu,lanes-.6);float da=smoothstep(-.1,.1,abs(fract(v/7.)-.5)*7.-2.);mk=max(mk,ins*(1.-smoothstep(.06,.06+fw*2.,k))*da*step(7.,en));}
    mk=max(mk,(1.-smoothstep(.06,.06+fw*2.,abs(abs(u)-hw+.3)))*step(7.,en)*step(1.5,lanes));
    if(vE.w>.5&&en>2.&&en<5.&&lanes>1.5){mk=max(mk,box(fract(u/1.),.25,.75,fwidth(u)));}
    if(vE.w>.5&&en>6.&&en<6.4&&lanes>1.5)mk=1.;
    c=mix(c,vec3(.62),mk*wr);ps=1.;}
  else{vec2 q=vec2(u/.6,v/.3);q.x+=.5*mod(floor(q.y),2.);vec2 fq=fract(q);float jn=min(min(fq.x,1.-fq.x)*2.,min(fq.y,1.-fq.y));float hh=h1(floor(q));float fw=fwidth(q.x)+fwidth(q.y);c=mix(vec3(.13,.135,.14),vec3(.22,.22,.225),hh)*(.75+.4*f);c*=mix(1.,.55+.45*smoothstep(0.,.09,jn),clamp(1.-fw*1.4,0.,1.));R_=.62;ps=.8;}
  float pd=smoothstep(.5,.6,n)*uWet*ps;c*=1.-.45*uWet*step(1.,t);R_=mix(R_,.42,uWet*step(1.,t));R_=mix(R_,.04,pd);diffuseColor.rgb=c;`, nor: `if(vR.w>.5)` + BUMP('(1.-uWet*.8)*.9', '1.3')
});
const buildMat = () => patch(new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide }), {
  vh: 'attribute vec4 aU;attribute vec3 aS;varying vec4 vU;varying vec3 vS;', vm: 'vU=aU;vS=aS;', fh: 'varying vec4 vU;varying vec3 vS;',
  col: `float st=floor(vS.x+.5),sd=vS.y,fr=vS.z,u=vU.x,v=vU.y,W=vU.z,HH=vU.w;float dirt=texture2D(uN,vec2(u*.11+sd*7.,v*.07)).r,f=texture2D(uN,vec2(u*.6,v*.6)+sd).r;vec3 c=vec3(.6);
  float s1=fract(sd*17.3),s2=fract(sd*53.7),s3=fract(sd*91.1);
  if(st>9.5&&st<10.5){float r=v/.32;float w=fwidth(r);float th=fract(r);float cu=fract(u/.24);float a=clamp(1.-w*1.2,0.,1.);c=mix(vec3(.30,.105,.05),vec3(.42,.19,.10),h1(floor(vec2(u/.24,r))));c=mix(c,vec3(.19,.10,.065),smoothstep(.4,.7,dirt)*.8);c*=mix(1.,(.6+.4*smoothstep(0.,.3,th))*(.75+.25*sin(cu*3.14)),a);c=mix(c,c*vec3(.6,.65,.6),step(.7,s1)*.7);R_=.88;}
  else if(st>10.5&&st<11.5){c=mix(vec3(.32,.31,.3),vec3(.5,.49,.47),dirt)*(.75+.3*f);R_=mix(.95,.25,uWet*smoothstep(.45,.6,dirt));}
  else if(st>11.5&&st<12.5){float k=abs(fract(u/.2)-.5);float a=clamp(1.-fwidth(u/.2)*1.5,0.,1.);c=mix(vec3(.36,.38,.39),vec3(.34,.17,.09),smoothstep(.42,.62,dirt)*(.4+s1*.6));c*=mix(.9,.7+.5*k,a);R_=.5;M_=.35;}
  else if(st>19.5&&st<20.5){vec4 s=texture2D(uSign,vec2(u,v));c=s.rgb;c*=.85+.2*f;E_=s.rgb*uNight*.8;R_=.5;}
  else if(st>20.5){c=st<21.5?vec3(.72,.27,.03):st<22.5?mix(vec3(.5,.08,.06),vec3(.06,.2,.3),step(.5,s1)):vec3(.55);c*=.7+.4*f;R_=.6;}
  else{
    float fh=(st<.5||st>4.5)?3.1:3.7;float fl=floor(v/fh),fv=v-fl*fh;float bw=st<.5?3.:st>3.5&&st<4.5?6.:st>1.5&&st<2.5?2.6:3.3;float nb=max(1.,floor(W/bw+.3));float bx=W/nb;float bi=floor(u/bx),bu=u-(bi+.5)*bx;float rn=h1(vec2(bi+sd*91.,fl+sd*37.));
    float fw=fwidth(u)*.6+.006,fy=fwidth(v)*.6+.006;float win=0.,frm=0.;
    vec3 pal=s1<.18?vec3(.71,.66,.55):s1<.34?vec3(.74,.73,.69):s1<.46?vec3(.45,.62,.52):s1<.56?vec3(.71,.50,.36):s1<.66?vec3(.40,.56,.65):s1<.76?vec3(.72,.62,.36):s1<.86?vec3(.66,.45,.44):vec3(.56,.55,.52);
    float hx,y0,y1;
    if(st<.5){c=pal*.86;hx=.62;y0=.95;y1=2.25;}
    else if(st<1.5){c=mix(pal,vec3(.66,.63,.57),.2);hx=bx*.36;y0=.8;y1=2.75;}
    else if(st<2.5){c=s2<.28?vec3(.62,.6,.54):s2<.5?vec3(.55,.45,.33):s2<.7?vec3(.3,.36,.42):s2<.85?vec3(.42,.2,.14):vec3(.5,.55,.5);hx=bx*(s3<.5?.5:.36);y0=.9;y1=3.;}
    else if(st<3.5){c=mix(vec3(.74,.71,.62),s1<.5?vec3(.7,.58,.38):vec3(.55,.62,.56),s2*.8);hx=bx*.3;y0=.9;y1=2.8;float bd=max(box(fv,3.2,3.45,fy),max(box(fv,.35,.45,fy),box(fv,.55,.65,fy)));c*=1.-.22*bd;}
    else if(st<4.5){c=s2<.5?vec3(.66,.64,.6):vec3(.55,.38,.28);hx=bx*.47;y0=1.4;y1=2.7;if(rn<.45)hx=0.;}
    else{c=mix(vec3(.72,.69,.61),pal,.5);hx=.8;y0=.7;y1=2.3;c=mix(c,vec3(.22,.2,.18)*(.7+.6*f),step(v,1.)*step(.5,s3));}
    bool gf=fl<.5&&v>-.1;bool shop=gf&&fr>.5&&(st==1.||st==2.||st==3.||st==5.);bool blank=fr<-.5&&st<2.;
    if(blank){hx*=step(.8,rn);}
    if(v>HH-.7&&st>.5&&st<4.5)hx=0.;if(v<0.)hx=0.;
    win=box(bu,-hx,hx,fw)*box(fv,y0,y1,fy)*step(.01,hx);frm=box(bu,-hx-.09,hx+.09,fw)*box(fv,y0-.09,y1+.09,fy)*step(.01,hx)-win;
    float mu=max(1.-smoothstep(.025,.03+fw,abs(bu)),1.-smoothstep(.025,.03+fy,abs(fv-mix(y0,y1,.68))));if(st>1.5&&st<2.5)mu*=.6;
    if(st<.5&&gf&&fr>.5&&bi==floor(nb*.5)){win=0.;frm=0.;float dr=box(bu,-.45,.45,fw)*box(v,0.,2.1,fy);c=mix(c,mix(vec3(.23,.11,.05),vec3(.1,.22,.2),step(.6,s2)),dr);}
    if(shop){win=0.;frm=0.;float dr=box(bu,-bx*.46,bx*.46,fw)*box(v,0.,2.75,fy);float op=step(.42,rn)*(1.-.75*step(.75,uNight)*step(.6,rn));vec3 shut=mix(vec3(.42,.45,.47),vec3(.16,.25,.4),step(.6,s3))*(.72+.35*abs(fract(v/.12)-.5)*2.*clamp(1.-fwidth(v)*9.,0.,1.));
      float sh=floor(v/.62),it=h1(vec2(floor(u/.5+sh*3.),sh)+rn*9.);float ex=clamp(1.-fwidth(u)*7.,0.,1.);float gd=(rn>.68?1.:0.)*smoothstep(.62,.5,fract(v/.62))*step(.3,it)*step(v,2.);vec3 ins=mix(vec3(.05,.046,.042),vec3(.105,.095,.08),smoothstep(0.,2.4,v)*.6);ins=mix(ins,mix(vec3(.16,.08,.06),vec3(.14,.15,.13),fract(it*3.)),gd*.7*ex);float ct=step(v,.95)*step(.3,rn)*step(rn,.68);ins=mix(ins,mix(vec3(.2,.13,.08),pal*.35,s2),ct*.85);c=mix(c,mix(shut,ins,op),dr);E_=dr*op*vec3(1.,.82,.55)*(.03+.5*uNight)*(.6+.4*gd)*(.5+rn);R_=.7;}
    c*=.72+.34*dirt+.1*f;float dr2=smoothstep(.45,.8,texture2D(uN,vec2(u*.5+sd,v*.03)).r);c*=1.-.35*dr2*smoothstep(HH-4.,HH,v);c*=mix(.62,1.,smoothstep(0.,1.1,v+f*.5));
    c=mix(c,(st<.5||st>4.5)?mix(vec3(.62),vec3(.2,.1,.05),step(.45,s3)):vec3(.45),frm*.85);
    if(win>.01){vec3 g=mix(vec3(.025,.032,.038),vec3(.09,.095,.09),rn*rn);g=mix(g,vec3(.35,.33,.28),step(.62,h1(vec2(bi*3.+sd,fl*7.)))*.55*step(fv,mix(y0,y1,.9)));g=mix(g,vec3(.5),mu*.7);c=mix(c,g,win);R_=mix(R_,.1,win*(1.-mu));M_=0.;
      float lit=step(1.-uNight*.62,fract(rn*7.7+sd));E_+=win*(1.-mu*.8)*lit*uNight*mix(vec3(1.,.66,.32),vec3(.75,.88,1.),step(.72,fract(rn*13.)))*(.25+.75*fract(rn*31.))*.9;}
  }
  diffuseColor.rgb=c;`
});
export let mats;

// ---------- papan nama (rekaan) ----------
const SH = ['WARUNG NASI CEU EDOH', 'BATAGOR KANG URAY', 'SEBLAK LADA PISAN', 'DISTRO SORANGAN', 'FO KEREN EUY', 'KOPI TUBRUK ABAH', 'FOTOKOPI & JILID', 'APOTEK WALAGRI', 'BENGKEL MANG ASEP', 'SURABI HANEUT', 'TOKO KUE MIRASA', 'PANGKAS RAMBUT KASEP', 'BASO TAHU NGEUNAH', 'OPTIK CAANG', 'TOKO BUKU PINTER', 'CUANKI HANEUT PISAN', 'MIE KOCOK MANG ONO', 'BINATU BERESIH', 'PULSA & KUOTA', 'ES CINGCAU HEJO', 'KARTIKA TEKSTIL', 'SEPATU CIBADUYUT JAYA', 'WARNET GANCANG', 'ROTI BAKAR PARAHYANGAN', 'RM SUNDA SARIDONA', 'PEUYEUM & OLEH-OLEH', 'STUDIO FOTO GAYA', 'KOST PUTRI MELATI', 'JAKET KULIT GARUT', 'NASI TIMBEL TEH IIS', 'BRIDAL CAHAYA', 'ELEKTRONIK MURAH'];
function signTex() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'), P = [['#b3221c', '#fff3d6'], ['#0c5a3c', '#ffd23f'], ['#f0ead9', '#16325c'], ['#ef7d14', '#1a1208'], ['#133a7c', '#fff'], ['#ffd02e', '#a11212'], ['#161616', '#f3e9d2'], ['#5b2a86', '#fff']], F = ['700 60px "Barlow Condensed",Arial Narrow,sans-serif', '400 50px Righteous,Impact,sans-serif', 'italic 700 56px Georgia,serif'];
  SH.forEach((s, i) => { const X = (i % 4) * 512, Y = (i >> 2) * 128, [b, f] = P[(i * 5) % 8]; x.fillStyle = b; x.fillRect(X, Y, 512, 128); x.strokeStyle = f; x.lineWidth = 5; if (i % 3) x.strokeRect(X + 9, Y + 9, 494, 110); x.fillStyle = f; x.font = F[i % 3]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X + 256, Y + 66, 460); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
function maskTex() {
  const c = document.createElement('canvas'); c.width = 1750; c.height = 2900; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1750, 2900); x.setTransform(.5, 0, 0, .5, 875, 1475);
  for (const p of MAP.parks) { x.fillStyle = p[0] === 2 ? '#f00' : '#0f0'; x.beginPath(); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.fill(); }
  x.fillStyle = '#0f0'; for (const p of MAP.parks) if (/Taman Gasibu/.test(p[1]) && p.length > 12) { }
  const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}

// ---------- geometri ----------
class Geo {
  constructor(at) { this.at = at; this.p = []; this.n = []; this.i = []; this.a = at.map(() => []); this.c = 0; }
  v(x, y, z, nx, ny, nz, ...a) { this.p.push(x, y, z); this.n.push(nx, ny, nz); for (let k = 0; k < a.length; k++) this.a[k].push(...a[k]); return this.c++; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); this.at.forEach(([nm, s], k) => g.setAttribute(nm, new T.Float32BufferAttribute(this.a[k], s))); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const RA = [['aR', 4], ['aE', 4]], BA = [['aU', 4], ['aS', 3]];
const chunks = new Map(), key = (i, j) => i + ',' + j;
const cget = (x, z) => { const i = Math.floor(x / CH), j = Math.floor(z / CH), k = key(i, j); let c = chunks.get(k); if (!c) chunks.set(k, c = { i, j, rec: [], pol: [], edges: [], nodes: [], riv: [], rail: [], trees: [], lamps: [], poles: [], group: null }); return c; };
export const rec = dec(MAP.rec), pol = dec(MAP.pol);
for (let i = 0; i < rec.length; i += 7) cget(rec[i] / 10, rec[i + 1] / 10).rec.push(i);
for (let i = 0; i < pol.length;) { const n = pol[i]; cget(pol[i + 3] / 10, pol[i + 4] / 10).pol.push(i); i += 3 + n * 2; }
const nodeR = new Float32Array(NN), nodeC = new Uint8Array(NN).fill(9), nodeT = new Uint8Array(NN);
for (const e of edges) { if (e.lv) continue; const m = at(e, e.L / 2); cget(m.x, m.z).edges.push(e); for (const n of [e.a, e.b]) { if (e.w / 2 > nodeR[n]) { nodeR[n] = e.w / 2; } nodeC[n] = Math.min(nodeC[n], e.c); } }
const major = Array.from({ length: NN }, () => 0); for (const e of edges) if (e.c < 5 && !e.lv) { major[e.a]++; major[e.b]++; }
for (let i = 0; i < NN; i++) if (nodeC[i] < 7) { const [x, z] = N(i); cget(x, z).nodes.push(i); }
for (const [src, k] of [[MAP.river, 'riv'], [MAP.rails, 'rail']]) for (const l of src) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; cget((a[0] + b[0]) / 20, (a[1] + b[1]) / 20)[k].push([a[0] / 10, a[1] / 10, b[0] / 10, b[1] / 10]); }
export const isStone = e => e.name === 'Jalan Braga' || e.name === 'Jalan Asia Afrika' && e.c < 4 && e.p[0] < 160 && e.p[0] > -520;
const LUSH = /Djuanda|Cipaganti|Wiranatakusumah|Cilaki|Diponegoro|Ganesa|Martadinata|Aceh|Citarum|Siliwangi|Cisangkuy|Banda|Tamansari|Pajajaran|Supratman|Sumatra|Sulanjana|Wastukancana|Merdeka/;

function ribbon0(g, pts, hw, type, e, extra) { // pts: [x,z,y?] rapat
  const n = pts.length; let v = 0, L = 0; for (let i = 1; i < n; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let pa = -1; const cols = hw > 3 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i]; if (i) v += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let m = 1;
    if (i && i < n - 1) { const qx = p[0] - a[0], qz = p[1] - a[1], ql = Math.hypot(qx, qz) || 1; m = Math.min(1.6, 1 / Math.max(.3, (qx * dx + qz * dz) / ql)); }
    const rx = -dz, rz = dx; let f = -1;
    for (let c = 0; c < cols; c++) { const u = (c / (cols - 1) * 2 - 1), X = p[0] + rx * u * hw * m, Z = p[1] + rz * u * hw * m, k = g.v(X, (p[2] ?? H(X, Z)) + .03, Z, 0, 1, 0, [u * hw, v, hw, type], [extra[0] ? v : 99, extra[1] ? L - v : 99, extra[2], extra[3]]); if (!c) f = k; }
    if (i) for (let c = 0; c < cols - 1; c++) g.i.push(pa + c, pa + c + 1, f + c, pa + c + 1, f + c + 1, f + c); pa = f;
  }
}
const disc0 = (g, x, z, r, type) => { const c = g.v(x, H(x, z) + .03, z, 0, 1, 0, [0, 0, r, type], [99, 99, 1, 0]); let p = -1, f; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.28318, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, k = g.v(X, H(X, Z) + .03, Z, 0, 1, 0, [type === 1 ? r * .5 : 0, 0, r, type], [99, 99, 1, 0]); if (i) g.i.push(c, k, p); p = k; } };
export function dense(e, st = 7) { const o = []; for (let i = 0; i < e.n; i++) { if (i) { const l = e.s[i] - e.s[i - 1], k = Math.ceil(l / st); for (let j = 1; j < k; j++) { const t = j / k; o.push([e.p[i * 2 - 2] + (e.p[i * 2] - e.p[i * 2 - 2]) * t, e.p[i * 2 - 1] + (e.p[i * 2 + 1] - e.p[i * 2 - 1]) * t, e.h ? e.h[i - 1] + (e.h[i] - e.h[i - 1]) * t : undefined]); } } o.push([e.p[i * 2], e.p[i * 2 + 1], e.h ? e.h[i] : undefined]); } return o; }

const LAY = [0, 2, 3, 1, 4, 4]; // tipe -> urutan
function roads(c) {
  const GG = Array.from({ length: 6 }, () => new Geo(RA)); const g = GG[5];
  const ribbon = (_, p, hw, t, e, x) => ribbon0(GG[LAY[t]], p, hw, t, e, x), disc = (_, x, z, r, t) => disc0(GG[LAY[t]], x, z, r, t);
  for (const [ax, az, bx, bz] of c.riv) { const l = Math.hypot(bx - ax, bz - az), k = Math.ceil(l / 10) + 1, o = []; for (let i = 0; i < k; i++) o.push([ax + (bx - ax) * i / (k - 1), az + (bz - az) * i / (k - 1)]); ribbon(g, o, 6.2, 0, null, [0, 0, 0, 0]); disc(g, ax, az, 4.5, 0); }
  for (const [ax, az, bx, bz] of c.rail) { const l = Math.hypot(bx - ax, bz - az), k = Math.ceil(l / 10) + 1, o = []; for (let i = 0; i < k; i++) o.push([ax + (bx - ax) * i / (k - 1), az + (bz - az) * i / (k - 1)]); ribbon(g, o, 1.7, 3, null, [0, 0, 0, 0]);
    const rx = -(bz - az) / l, rz = (bx - ax) / l; for (const s of [-.53, .53]) for (let i = 1; i < k; i++) { const a = o[i - 1], b = o[i], q = []; for (const [p, w, y] of [[a, -.04, .16], [a, .04, .16], [b, .04, .16], [b, -.04, .16]]) { const X = p[0] + rx * (s + w), Z = p[1] + rz * (s + w); q.push(g.v(X, H(X, Z) + y, Z, 0, 1, 0, [9, 0, 1, 2], [99, 99, 0, 0])); } g.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  for (const e of c.edges) {
    if (e.L < .5) continue; const p = dense(e), hw = e.w / 2, gang = e.c > 4, st = isStone(e);
    if (e.c < 4) { ribbon(g, p, hw + 2, 1, e, [0, 0, 0, 0]); ribbon(g, p, hw + .28, 2, e, [0, 0, 0, st ? 0 : 1]); }
    const lanes = gang || e.c > 3 ? 1 : e.ow ? Math.max(1, Math.round(e.w / 3.3)) : e.w > 11 ? 4 : 2;
    ribbon(g, p, hw, gang ? 3 : st ? 5 : 4, e, [major[e.a] > 2 ? 1 : 0, major[e.b] > 2 ? 1 : 0, lanes, sigOf[e.a] >= 0 || sigOf[e.b] >= 0 ? 1 : 0]);
  }
  for (const n of c.nodes) { const [x, z] = N(n), k = nodeC[n]; if (k < 4) { disc(g, x, z, nodeR[n] + 2, 1); disc(g, x, z, nodeR[n] + .28, 2); } disc(g, x, z, nodeR[n], k > 4 ? 3 : adj[n].every(([e]) => isStone(e) || e.c > 3) && adj[n].some(([e]) => isStone(e)) ? 5 : 4); }
  return GG.map((g, i) => { if (!g.c) return; const m = new T.Mesh(g.build(), mats.road); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -7 + i * .5; return m; });
}

function wall(g, ax, az, bx, bz, y0, yg, yt, st, sd, fr) {
  const W = Math.hypot(bx - ax, bz - az); if (W < .2) return; const nx = (bz - az) / W * -1, nz = (bx - ax) / W, S = [st, sd, fr], h = yt - yg;
  const a = g.v(ax, y0, az, -nx, 0, -nz, [0, y0 - yg, W, h], S), b = g.v(bx, y0, bz, -nx, 0, -nz, [W, y0 - yg, W, h], S), c = g.v(bx, yt, bz, -nx, 0, -nz, [W, h, W, h], S), d = g.v(ax, yt, az, -nx, 0, -nz, [0, h, W, h], S); g.q(a, b, c, d);
}
function tri(g, P, st, sd, o) { // bidang atap; o: titik asal arah u
  const [a, b, c] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } nx /= l; ny /= l; nz /= l;
  const L = Math.hypot(ux, uy, uz) || 1, hx = ux / L, hy = uy / L, hz = uz / L; const id = P.map(p => { const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], u = x * hx + y * hy + z * hz; return g.v(p[0], p[1], p[2], nx, ny, nz, [u, Math.sqrt(Math.max(0, x * x + y * y + z * z - u * u)), 1, 1], [st, sd, 0]); }); g.i.push(id[0], id[1], id[2]); if (id[3] !== undefined) g.i.push(id[0], id[2], id[3]);
}
function cyl(g, x, y, z, r, h, st, sd) { let p; for (let i = 0; i <= 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), s = Math.sin(a), k = [g.v(x + c * r, y, z + s * r, c, 0, s, [0, 0, 1, 1], [st, sd, 0]), g.v(x + c * r, y + h, z + s * r, c, .3, s, [0, 1, 1, 1], [st, sd, 0]), g.v(x, y + h + .15, z, 0, 1, 0, [0, 1, 1, 1], [st, sd, 0])]; if (p) { g.q(p[0], k[0], k[1], p[1]); g.i.push(p[1], k[1], k[2]); } p = k; } }
function sign(g, x, y, z, nx, nz, w, h, id) { const rx = nz, rz = -nx, U0 = (id % 4) / 4, V0 = (id >> 2) / 8, S = [20, .5, 0]; const v = (a, b, u, w2) => g.v(x + rx * a, y + b, z + rz * a, nx, 0, nz, [U0 + u / 4, V0 + w2 / 8, 1, 1], S); g.q(v(-w / 2, 0, .01, .98), v(w / 2, 0, .99, .98), v(w / 2, h, .99, .02), v(-w / 2, h, .01, .02)); }
function buildings(c) {
  const g = new Geo(BA);
  for (const i of c.rec) {
    const x = rec[i] / 10, z = rec[i + 1] / 10, w = rec[i + 2] / 10, d = rec[i + 3] / 10, a = rec[i + 4] / 5000, h = rec[i + 5] / 10, st = Math.floor(rec[i + 6] / 10), fr = rec[i + 6] % 10, sd = hash(x, z);
    const fx = Math.sin(a), fz = Math.cos(a), rx = fz, rz = -fx, P = (u, v) => [x + rx * u + fx * v, z + rz * u + fz * v], q = [P(-w / 2, d / 2), P(w / 2, d / 2), P(w / 2, -d / 2), P(-w / 2, -d / 2)];
    const yg = H(x, z), y0 = Math.min(...q.map(p => H(p[0], p[1]))) - 1, flat = st === 2 || st === 3 || st === 4 || st === 1 && sd < .55, yt = yg + h; let k = 0;
    if (!c.col) addPoly(q.flat(), h);
    for (let j = 0; j < 4; j++) { const p = q[j], r = q[(j + 1) % 4]; wall(g, p[0], p[1], r[0], r[1], y0, yg, yt + (flat ? .5 : 0), st, sd, j === 0 ? 1 : j === 2 ? 0 : -1); }
    if (flat) { tri(g, q.map(p => [p[0], yt - .1, p[1]]), 11, sd); if (sd > .2 && sd < .5) { const p = P(w * .25, -d * .25); cyl(g, p[0], yt - .1, p[1], .55, 1.5, sd < .35 ? 21 : 23, sd); } }
    else {
      const o = .55, W = w / 2 + o, E = d / 2 + o, al = w > d, s = Math.min(W, E), rh = s * (st === 5 ? .85 : .52), hip = sd > .4 || st === 5, rl = al ? W - (hip ? s : 0) : E - (hip ? s : 0), mt = st === 1 ? 12 : sd < .13 ? 12 : 10, Q = (u, v, y) => { const p = P(u, v); return [p[0], y, p[1]]; }, ye = yt - .12;
      const A = Q(-W, E, ye), B = Q(W, E, ye), C = Q(W, -E, ye), F = Q(-W, -E, ye), R1 = al ? Q(-rl, 0, yt + rh) : Q(0, rl, yt + rh), R2 = al ? Q(rl, 0, yt + rh) : Q(0, -rl, yt + rh);
      if (al) { tri(g, [A, B, R2, R1], mt, sd); tri(g, [C, F, R1, R2], mt, sd); if (hip) { tri(g, [B, C, R2], mt, sd); tri(g, [F, A, R1], mt, sd); } }
      else { tri(g, [B, C, R2, R1], mt, sd); tri(g, [F, A, R1, R2], mt, sd); if (hip) { tri(g, [A, B, R1], mt, sd); tri(g, [C, F, R2], mt, sd); } }
      if (!hip) for (const s2 of [1, -1]) { const e = al ? [P(s2 * w / 2, d / 2), P(s2 * w / 2, -d / 2), P(s2 * w / 2, 0)] : [P(-w / 2, s2 * d / 2), P(w / 2, s2 * d / 2), P(0, s2 * d / 2)], n = al ? [rx * s2, rz * s2] : [fx * s2, fz * s2]; const id = e.map((p, k) => g.v(p[0], k === 2 ? yt + rh * .95 : yt, p[1], n[0], 0, n[1], [0, k === 2 ? h + 2 : h, 1, h + 3], [st, sd, -1])); g.i.push(...id); }
      if (sd > .8 && sd < .9) { const p = P(w / 2 - .7, -d / 2 + .7); cyl(g, p[0], yt + .9, p[1], .5, 1.3, 21, sd); }
    }
    if (fr && (st === 1 || st === 2 || st === 3) && w > 3) {
      const sw = Math.min(w - .5, 7), p = P(0, d / 2 + .14); if (h > 4) sign(g, p[0], yg + 3.05, p[1], fx, fz, sw, sw / 5.2 + .1, Math.floor(hash(z, x) * 32));
      if (hash(x + 3, z) < .55) { const y = yg + 2.95, u = w / 2 - .15, e = [P(-u, d / 2), P(u, d / 2), P(u, d / 2 + 1.35), P(-u, d / 2 + 1.35)]; tri(g, [[e[0][0], y, e[0][1]], [e[1][0], y, e[1][1]], [e[2][0], y - .45, e[2][1]], [e[3][0], y - .45, e[3][1]]], hash(x, z + 9) < .5 ? 22 : 12, sd); }
    }
  }
  for (const i of c.pol) {
    const n = pol[i], h = pol[i + 1] / 10, st = Math.floor(pol[i + 2] / 10), fr = pol[i + 2] % 10, p = []; let cx = 0, cz = 0, mn = 1e9; for (let j = 0; j < n; j++) { const x = pol[i + 3 + j * 2] / 10, z = pol[i + 4 + j * 2] / 10; p.push(x, z); cx += x / n; cz += z / n; mn = Math.min(mn, H(x, z)); }
    const yg = H(cx, cz), yt = yg + h, sd = hash(cx, cz); if (!c.col) addPoly(p, h);
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; const ax = p[k * 2], az = p[k * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], W = Math.hypot(bx - ax, bz - az); let f = 0; if (st && fr && W > 3) { const ox = (bz - az) / W, oz = -(bx - ax) / W, mx = (ax + bx) / 2, mz = (az + bz) / 2, n = nearestEdge(mx + ox * 5, mz + oz * 5, { max: 14, c: 4 }); if (n && n.d < n.e.w / 2 + 5) { f = 1; const q = Math.max(1, Math.floor(W / 9)); if (h > 4 && st !== 4) for (let i = 0; i < q; i++) { const t = (i + .5) / q, r = hash(mx + i, mz), sw = Math.min(W / q - .8, 6.4); if (r > .2 && sw > 2) { const X = ax + (bx - ax) * t, Z = az + (bz - az) * t, y = H(X, Z); sign(g, X + ox * .16, Math.max(y, yg) + 3.0, Z + oz * .16, ox, oz, sw, sw / 5.2 + .1, Math.floor(hash(mz, i + mx) * 32)); if (r > .5) { const a = sw / 2 + .2, dx = (bx - ax) / W, dz = (bz - az) / W, Y = Math.max(y, yg) + 2.95; tri(g, [[X - dx * a, Y, Z - dz * a], [X + dx * a, Y, Z + dz * a], [X + dx * a + ox * 1.4, Y - .5, Z + dz * a + oz * 1.4], [X - dx * a + ox * 1.4, Y - .5, Z - dz * a + oz * 1.4]], 22, r); } } } } } wall(g, ax, az, bx, bz, mn - 1, yg, yt + .5, st, sd, f); }
    const V = []; for (let j = 0; j < n; j++) V.push(new T.Vector2(p[j * 2], p[j * 2 + 1])); let tr = []; try { tr = T.ShapeUtils.triangulateShape(V, []); } catch { }
    const rs = st === 0 || st === 5 ? (sd < .5 ? 12 : 10) : 11, b = g.c; for (const v of V) g.v(v.x, yt - .05, v.y, 0, 1, 0, [v.x, v.y, 1, 1], [rs, sd, 0]); for (const t of tr) g.i.push(b + t[0], b + t[1], b + t[2]);
  }
  c.col = true; if (!g.c) return; const m = new T.Mesh(g.build(), mats.build); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
const inPoly = (p, o, x, z) => { let r = false; for (let i = o, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
export const NOTREE = []; // [x,z,r]
const parkT = []; for (const p of MAP.parks) { if (p[0]) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 2; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } parkT.push([p, x0, x1, z0, z1]); }
function plants(c) {
  const ok = (x, z) => !NOTREE.some(n => Math.abs(x - n[0]) < n[2] && Math.abs(z - n[1]) < (n[3] ?? n[2]));
  const free = (x, z, skip) => { for (const e of edgesNear(x, z, 12)) if (e !== skip && e.c < 7 && proj(e, x, z).d < e.w / 2 + .7) return false; return true; };
  for (const e of c.edges) if (e.c < 5 && e.L > 12) {
    const lush = LUSH.test(e.name), den = e.c > 3 ? .16 : lush ? .8 : .26;
    for (let s = 6, k = 0; s < e.L - 6; s += 11, k++) { const q = at(e, s); for (const sd of [-1, 1]) { const o = e.w / 2 + 1.15, x = q.x - q.dz * sd * o, z = q.z + q.dx * sd * o, r = hash(x, z); if (r < den && ok(x, z) && free(x, z, e)) { c.trees.push([x, z, (lush ? .85 : .5) + hash(z, x) * .55, r / den, /Asia Afrika|Alun/.test(e.name) ? 1 : 0]); addCircle(x, z, .3); } else if (e.c < 4 && k % 3 === 1 && sd === (e.ow ? 1 : k % 2 ? 1 : -1) && ok(x, z) && free(x, z, e)) { c.lamps.push([x, z, Math.atan2(q.dz * sd, -q.dx * sd), isStone(e) ? 1 : 0]); addCircle(x, z, .12); } } }
    if (e.c > 1 && !isStone(e)) for (let s = 3; s < e.L - 1; s += 34) { const q = at(e, s), o = e.w / 2 + .75, x = q.x + q.dz * o, z = q.z - q.dx * o; if (free(x, z, e)) { const s2 = Math.min(s + 34, e.L), r = at(e, s2); c.poles.push([x, z, r.x + r.dz * o, r.z - r.dx * o]); addCircle(x, z, .14); } }
  }
  for (const [p, x0, x1, z0, z1] of parkT) { const a = Math.max(x0, c.i * CH), b = Math.min(x1, c.i * CH + CH), d = Math.max(z0, c.j * CH), e = Math.min(z1, c.j * CH + CH); if (a >= b || d >= e) continue; for (let i = Math.floor(a / 9); i * 9 < b; i++)for (let j = Math.floor(d / 9); j * 9 < e; j++) { const x = (i + hash(i, j)) * 9, z = (j + hash(j, i)) * 9; if (x < a || x > b || z < d || z > e || hash(i * 3, j) > .62 || !inPoly(p, 2, x, z) || !ok(x, z) || !free(x, z)) continue; c.trees.push([x, z, .6 + hash(i, j * 5) * .7, hash(x, z), 0]); addCircle(x, z, .3); } }
}
function wires(c) { const p = []; for (const [x, z, X, Z] of c.poles) { const y = H(x, z), Y = H(X, Z); for (let w = 0; w < 5; w++) { const o = (w - 2) * .16, h = 7.6 - (w % 3) * .32, sg = .5 + hash(x, w) * .7; let a; for (let i = 0; i <= 6; i++) { const t = i / 6, q = [x + (X - x) * t + o, y + (Y - y) * t + h - sg * 4 * t * (1 - t), z + (Z - z) * t + o]; if (a) p.push(...a, ...q); a = q; } } } if (!p.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return new T.LineSegments(g, mats.wire); }

function deckMesh(scene) {
  const g = new Geo(RA), v = [], nn = [], ix = []; const quad = (a, b, c, d) => { const n = new T.Vector3().crossVectors(new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new T.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(), k = v.length / 3; v.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) nn.push(n.x, n.y, n.z); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (const e of decks) {
    const p = dense(e, 8); ribbon0(g, p.map(q => [q[0], q[1], q[2] + .08]), e.w / 2, 4, e, [0, 0, Math.max(2, Math.round(e.w / 3.4)), 0]);
    const hw = e.w / 2; let prev, acc = 0; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = -(b[1] - a[1]) / l, rz = (b[0] - a[0]) / l, gy = H(q[0], q[1]), up = q[2] - gy; const P = (u, y) => [q[0] + rx * u, y, q[1] + rz * u], y = q[2], lo = up < 4.5 ? gy - 1 : y - 1.5, ph = up > .8 ? .95 : .05;
      const cs = [[-hw - .35, lo], [-hw - .35, y + ph], [-hw - .02, y + ph], [-hw - .02, y], [hw + .02, y], [hw + .02, y + ph], [hw + .35, y + ph], [hw + .35, lo]].map(k => P(...k)); if (prev) for (let k = 0; k < 8; k++) { if (k === 3) continue; const m = (k + 1) % 8; quad(prev[k], cs[k], cs[m], prev[m]); } prev = cs;
      if (i) acc += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); if (acc > 34 && up > 4.5) { acc = 0; const near = nearestEdge(q[0], q[1], { max: 15, c: 5 }); if (!near || near.d > near.e.w / 2 + 1.2) { addCircle(q[0], q[1], 1.1); const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]], B = (w, d, yy) => s.map(([a, b]) => [q[0] + rx * a * w + rz * b * d, yy, q[1] + rz * a * w - rx * b * d]), lp = [B(1, .8, gy - 1), B(1, .8, y - 3.2), B(hw * .8, .9, y - 1.5)]; for (let j = 0; j < 2; j++)for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; quad(lp[j][k], lp[j][m], lp[j + 1][m], lp[j + 1][k]); } } } });
  }
  const r = new T.Mesh(g.build(), mats.deckR); r.receiveShadow = true; scene.add(r); const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); bg.setIndex(ix); const m = new T.Mesh(bg, mats.concrete); m.castShadow = m.receiveShadow = true; scene.add(m);
}

// ---------- instansi pohon, lampu, tiang ----------
const inst = {}; const merge = gs => { const p = [], n = [], u = [], c = []; for (let [g, col, sw = 0] of gs) { g = g.index ? g.toNonIndexed() : g; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); const k = new T.Color(col); for (let i = 0; i < g.attributes.position.count; i++) { c.push(k.r, k.g, k.b); } u.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2))); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
export { merge };
const tg = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)));
function leafTex(palm) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.clearRect(0, 0, 256, 256);
  if (palm) { x.strokeStyle = '#6b7a35'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 128); x.lineTo(250, 128); x.stroke(); for (let i = 8; i < 250; i += 5) for (const s of [-1, 1]) { x.strokeStyle = `hsl(${85 + hash(i, s) * 20},${40 + hash(i) * 15}%,${20 + hash(s, i) * 14}%)`; x.lineWidth = 4; x.beginPath(); x.moveTo(i, 128); const l = 110 * Math.sin(Math.min(1, i / 60 + .25) * 1.57) * (1 - i / 330); x.lineTo(i + 45, 128 + s * l); x.stroke(); } }
  else for (let i = 0; i < 520; i++) { const a = hash(i, 1) * 6.28, r = Math.sqrt(hash(i, 2)) * 112, X = 128 + Math.cos(a) * r, Y = 128 + Math.sin(a) * r; x.save(); x.translate(X, Y); x.rotate(hash(i, 3) * 6.28); x.fillStyle = `hsl(${78 + hash(i, 4) * 34},${26 + hash(i, 5) * 18}%,${20 + hash(i, 6) * 24}%)`; x.beginPath(); x.ellipse(0, 0, 11, 4.6, 0, 0, 6.3); x.fill(); x.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function setupInst(scene) {
  const mk = (nm, g, m, n, cast = true) => { const i = new T.InstancedMesh(g, m, n); i.count = 0; i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; scene.add(i); inst[nm] = i; };
  const bark = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), sway = m => { m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float k=max(0.,position.y-3.)*.012;transformed.x+=sin(uTime*1.3+instanceMatrix[3].x+position.z)*k;transformed.z+=cos(uTime*1.1+instanceMatrix[3].z+position.x)*k;}'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; return m; };
  mk('trunk', merge([[tg(new T.CylinderGeometry(.17, .34, 5, 7), 0, 2.5, 0), '#8a7863'], ...[0, 1, 2, 3].map(i => [tg(new T.CylinderGeometry(.05, .13, 3.6, 5), Math.cos(i * 1.57) * .95, 6, Math.sin(i * 1.57) * .95, Math.sin(i * 1.57) * .6, 0, -Math.cos(i * 1.57) * .6), '#84725e'])]), bark, 2600);
  const lp = []; for (let i = 0; i < 74; i++) { const a = i * 2.39996, y = 1 - 2 * (i + .5) / 74, r = Math.sqrt(1 - y * y), k = .62 + hash(i, 9) * .42, X = Math.cos(a) * r * 3.7 * k, Y = 7.6 + y * 2.3 * k, Z = Math.sin(a) * r * 3.7 * k, g = tg(new T.PlaneGeometry(3, 3), X, Y, Z, hash(i, 1) * 3 - 1.5, hash(i, 2) * 6.28, hash(i, 3) * 6.28), n = g.attributes.normal; const v = new T.Vector3(X, (Y - 6.6) * 1.5, Z).normalize(); for (let q = 0; q < 4; q++) n.setXYZ(q, v.x, v.y, v.z); const sh = .72 + .28 * Math.max(0, Math.min(1, (y + 1) / 1.6 * k)); lp.push([g, new T.Color(sh, sh, sh)]); }
  mk('leaf', merge(lp), sway(new T.MeshStandardMaterial({ map: leafTex(), vertexColors: true, alphaTest: .45, side: T.DoubleSide, roughness: .85 })), 2600);
  mk('ptrunk', merge([[tg(new T.CylinderGeometry(.16, .27, 9, 8), 0, 4.5, 0), '#8b8072']]), bark, 300);
  const pf = []; for (let i = 0; i < 13; i++) { const g = new T.PlaneGeometry(3.6, 1.7, 5, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const X = p.getX(k) + 1.8; p.setXYZ(k, X, .75 * X - .27 * X * X + (i % 3) * .1 * X - Math.abs(p.getY(k)) * .3, p.getY(k)); } g.computeVertexNormals(); g.rotateY(i * .4833); g.translate(0, 8.9, 0); pf.push([g, '#fff']); }
  mk('pleaf', merge(pf), sway(new T.MeshStandardMaterial({ map: leafTex(1), vertexColors: true, alphaTest: .4, side: T.DoubleSide, roughness: .7 })), 300);
  const met = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .4 }); const glow = new T.MeshStandardMaterial({ color: '#d8d2c0', emissive: '#ffc477', emissiveIntensity: 0 }); mats.glow = glow;
  mk('lamp', merge([[tg(new T.CylinderGeometry(.06, .1, 8, 6), 0, 4, 0), '#7d8286'], [tg(new T.BoxGeometry(.08, .08, 2.2), 0, 8, 1), '#7d8286'], [tg(new T.BoxGeometry(.28, .1, .7), 0, 8, 2.1), '#5c6166']]), met, 500);
  mk('lampg', tg(new T.BoxGeometry(.2, .04, .55), 0, 7.93, 2.1), glow, 500, false);
  mk('dlamp', merge([[tg(new T.CylinderGeometry(.05, .08, 3.7, 8), 0, 1.85, 0), '#17231d'], [tg(new T.CylinderGeometry(.16, .2, .5, 8), 0, .25, 0), '#17231d'], [tg(new T.BoxGeometry(1.1, .05, .05), 0, 3.5, 0), '#17231d'], [tg(new T.ConeGeometry(.2, .2, 6), .55, 3.98, 0), '#17231d'], [tg(new T.ConeGeometry(.2, .2, 6), -.55, 3.98, 0), '#17231d']]), met, 300);
  mk('dlampg', merge([[tg(new T.SphereGeometry(.17, 8, 8), .55, 3.72, 0), '#fff'], [tg(new T.SphereGeometry(.17, 8, 8), -.55, 3.72, 0), '#fff']]), glow, 300, false);
  mk('pole', merge([[tg(new T.CylinderGeometry(.11, .17, 8.2, 7), 0, 4.1, 0), '#8f8d87'], [tg(new T.BoxGeometry(1, .1, .1), 0, 7.6, 0), '#6a5a48'], [tg(new T.BoxGeometry(.4, .55, .3), .3, 5.2, 0), '#777']]), met, 700);
}
const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), SV = new T.Vector3(), UP = new T.Vector3(0, 1, 0), CO = new T.Color();
function fillInst(px, pz, R) {
  const n = {}; const put = (k, x, z, ry, s, sy = s, col) => { const m = inst[k], i = n[k] = n[k] ?? 0; if (i >= m.instanceMatrix.count) return; M4.compose(V.set(x, H(x, z) - .05, z), Q.setFromAxisAngle(UP, ry), SV.set(s, sy, s)); m.setMatrixAt(i, M4); if (col) m.setColorAt(i, col); n[k]++; };
  for (const c of chunks.values()) {
    if (!c.group) continue; const cx = (c.i + .5) * CH - px, cz = (c.j + .5) * CH - pz; if (Math.hypot(cx, cz) > R + 140) continue;
    for (const [x, z, s, r, palm] of c.trees) { const ry = r * 40; if (palm) { put('ptrunk', x, z, ry, .7 + s * .3); put('pleaf', x, z, ry, .7 + s * .3); } else { put('trunk', x, z, ry, s, s * (.9 + r * .4)); CO.setHSL(.15 + r * .09, .22, .6 + .25 * hash(z)); put('leaf', x, z, ry, s, s * (.9 + r * .4), CO); } }
    for (const [x, z, ry, d] of c.lamps) { put(d ? 'dlamp' : 'lamp', x, z, ry, 1); put(d ? 'dlampg' : 'lampg', x, z, ry, 1); } for (const [x, z, X, Z] of c.poles) put('pole', x, z, Math.atan2(X - x, Z - z), 1);
  }
  for (const k in inst) { const m = inst[k]; m.count = n[k] || 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}

// ---------- pengelola petak ----------
let scn, lastT = [1e9, 1e9];
export const lampsNear = (x, z, r = 60) => { const o = []; for (const c of chunks.values()) if (c.group && Math.abs((c.i + .5) * CH - x) < CH && Math.abs((c.j + .5) * CH - z) < CH) for (const l of c.lamps) { const d = Math.hypot(l[0] - x, l[1] - z); if (d < r) o.push([d, l]); } return o.sort((a, b) => a[0] - b[0]); };
export function init(scene) {
  scn = scene; U.uN.value = noiseTex(); U.uMask.value = maskTex(); U.uSign.value = signTex();
  mats = { road: roadMat(false), deckR: roadMat(true), build: buildMat(), terrain: terrainMat(), concrete: new T.MeshStandardMaterial({ color: '#8d8b85', roughness: .92, side: T.DoubleSide }), wire: new T.LineBasicMaterial({ color: '#0c0c0c' }) };
  const nx = 220, nz = 360, g = new T.PlaneGeometry(4400, 7200, nx, nz); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const t = new T.Mesh(g, mats.terrain); t.receiveShadow = true; t.renderOrder = -8; scene.add(t);
  setupInst(scene); deckMesh(scene);
}
function buildChunk(c) { const g = c.group = new T.Group(); if (!c.pl) { plants(c); c.pl = true; } for (const m of [...roads(c), buildings(c), wires(c)]) if (m) g.add(m); scn.add(g); }
export function stream(x, z, R, budget = 1) {
  const i0 = Math.floor((x - R) / CH), i1 = Math.floor((x + R) / CH), j0 = Math.floor((z - R) / CH), j1 = Math.floor((z + R) / CH), todo = [];
  for (let i = i0; i <= i1; i++)for (let j = j0; j <= j1; j++) { const c = chunks.get(key(i, j)); if (!c || c.group) continue; const d = Math.hypot((i + .5) * CH - x, (j + .5) * CH - z); if (d < R) todo.push([d, c]); }
  todo.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, c] of todo) { if (n++ >= budget) break; buildChunk(c); }
  for (const c of chunks.values()) if (c.group && Math.hypot((c.i + .5) * CH - x, (c.j + .5) * CH - z) > R + 260) { c.group.traverse(o => o.geometry && o.geometry.dispose()); scn.remove(c.group); c.group = null; }
  if (n && budget < 9 && todo[0] && todo[0][0] < 450 || Math.hypot(x - lastT[0], z - lastT[1]) > 60) { fillInst(x, z, Math.min(R, 480)); lastT = [x, z]; }
  return todo.length;
}
