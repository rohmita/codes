// Kumpulan dunia: langit, cahaya, makhluk, barang, dan perpindahan.
import { T, G, U, S, V, acak, clamp, lerp, damp, bola, kotakB, cincin, kerucut, kapsul, tabung, rupa, gabung, selaput, nyala, bahan, titikBulat, pancar, bebaskan } from './core.js';
import { buatMakro, tanahKebun, kolam, genangan } from './makro.js';
import { buatTetes, buatDaun, buatTanah, buatMolekul, ORGANEL } from './mikro.js';
import { RUPA } from './model.js';
import { MAKHLUK, TEMPAT, GERBANG } from './data.js';
const PI = Math.PI;
const SUASANA = {
  makro: { a: '#4aa8e8', b: '#a5dcf5', c: '#e6f6ee', kabut: '#c4e6ef', n: 90, f: 620, amb: '#dff1ff', tnh: '#b99a6a', ai: 1.25, si: 2.5, sc: '#fff1d2', sd: [-.42, .72, -.55] },
  tetes: { a: '#b8f4ec', b: '#3bb8cc', c: '#0d5f82', kabut: '#2a9db6', n: 14, f: 120, amb: '#d8fbff', tnh: '#1c7391', ai: 1.7, si: 1.7, sc: '#f4fff0', sd: [.2, .95, .2] },
  daun: { a: '#f3ffc0', b: '#9ddb63', c: '#2f7f45', kabut: '#8ccf62', n: 20, f: 150, amb: '#f8ffd8', tnh: '#3f8f4a', ai: 1.6, si: 1.9, sc: '#fffbd0', sd: [.25, .95, .1] },
  tanah: { a: '#7a4c30', b: '#45291f', c: '#241410', kabut: '#4a2c22', n: 16, f: 128, amb: '#ffd9ac', tnh: '#6a3f38', ai: 1.5, si: 1.6, sc: '#ffdca8', sd: [-.5, .8, .5] },
  molekul: { a: '#2c1a5e', b: '#170f38', c: '#3d1140', kabut: '#1b1140', n: 40, f: 190, amb: '#d5ccff', tnh: '#5a2a6a', ai: 1.5, si: 2.2, sc: '#ffffff', sd: [.4, .8, .5] }
};
export const WAKTU = {
  siang: null, pagi: { a: '#6fb7e8', b: '#ffd9a8', c: '#ffeccb', kabut: '#f6d9b8', si: 2.1, ai: 1.05, sc: '#ffd59a', g: .1, sd: [-.75, .4, -.4] },
  senja: { a: '#5a4aa8', b: '#ff9a6a', c: '#ffcf8a', kabut: '#e8a08a', si: 2, ai: .62, sc: '#ff8a48', g: .3, sd: [.8, .3, -.45] },
  malam: { a: '#0c1140', b: '#1f2a6a', c: '#3a3f86', kabut: '#1f2858', si: .7, ai: .3, sc: '#8ea6ff', g: 1, sd: [.3, .75, -.4] }
};

export function siapkanDunia(scene) {
  G.scene = scene; G.gelap = 0; G.badai = 0;
  const langit = new T.Mesh(new T.SphereGeometry(640, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() }, t: U.t, g: { value: 0 }, w: { value: 1 }, h: U.hujan },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 a,b,c;uniform float t,g,w,h;
float r(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(v);vec3 k=w>.5?(d.y>0.?mix(b,a,pow(d.y,.55)):mix(b,c,pow(-d.y,.5))):mix(mix(c,b,smoothstep(-.9,.15,d.y)),a,smoothstep(-.1,.95,d.y));
if(w>.5&&d.y>.02){vec2 p=d.xz/(d.y+.22)*1.5+t*.006;float q=n(p*1.3)*.55+n(p*3.1)*.3+n(p*7.)*.15;float m=smoothstep(.52-h*.3,.78-h*.2,q)*smoothstep(.02,.3,d.y);k=mix(k,mix(vec3(1.),b,.12+g*.75+h*.4),m*.85);
vec2 s=floor(d.xz/(d.y+.3)*90.);float z=r(s);k+=step(.9945,z)*g*(.5+.5*sin(t*2.+z*900.))*(1.-m);}
gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  langit.renderOrder = -10; langit.frustumCulled = false; scene.add(langit); G.langit = langit;
  G.hemi = new T.HemisphereLight('#fff', '#888', 1); G.surya = new T.DirectionalLight('#fff', 2);
  G.surya.shadow.bias = -.0006; G.surya.shadow.normalBias = .06; const c = G.surya.shadow.camera; c.near = 1; c.far = 420; scene.add(G.hemi, G.surya, G.surya.target); scene.fog = new T.Fog('#fff', 10, 100);
  G.lampu = new T.PointLight('#fff0c4', 0, 46, 1.4); G.bolaCahaya = new T.PointLight('#fff', 0, 60, 1.4); G.bolaM = new T.Mesh(bola(.7, 18, 14), nyala('#fff', { transparent: true })); G.bolaM.visible = false; scene.add(G.lampu, G.bolaCahaya, G.bolaM);
  G.dunia = {};
}
export async function bangunDunia(lapor) {
  const b = { makro: buatMakro, tetes: buatTetes, daun: buatDaun, tanah: buatTanah, molekul: buatMolekul }; let i = 0;
  for (const id in b) {
    const w = { id, grp: new T.Group(), padat: [], skala: id === 'makro' ? 0 : id === 'molekul' ? 2 : 1 }; w.tinggi = (x, y, z) => tinggi(w, x, y, z);
    G.scene.add(w.grp); G.dunia[id] = w; b[id](w); w.grp.visible = false; await lapor(++i / 7);
  }
  pasangMakhluk(); pasangGerbang(); pasangBarang(); await lapor(1);
}
/** Tinggi pijakan tertinggi di bawah y+0,8. Air dihitung sebagai pijakan kalau kulitnya utuh. */
function tinggi(w, x, y, z) {
  let h = w.tanahDasar(x, z), a = w.air(x, z); w.diAir = null;
  if (a && y > a.y - 1.2) { h = Math.max(h, a.y); w.diAir = a; }
  for (const s of w.padat) {
    let q;
    if (s.t === 'b') { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; q = s.y1; }
    else if (s.t === 'c') { if ((x - s.x) ** 2 + (z - s.z) ** 2 > s.r * s.r) continue; q = s.y1; }
    else if (s.t === 'r') { const k = (z - s.z0) / (s.z1 - s.z0); if (x < s.x0 || x > s.x1 || k < 0 || k > 1) continue; q = lerp(s.y0, s.y1, k); if (y > q - 2.2 && q > h) { h = q; w.diAir = null; } continue; }
    if (q <= y + .8 && q > h) { h = q; w.diAir = null; }
  }
  if (w.diAir === null && a === genangan && Math.abs(h - 50) < .05 && y > 49) { h = a.y; w.diAir = a; }
  return h;
}
export const tempatKini = () => { const w = G.aktif; if (!w) return 'dapur'; return w.id !== 'makro' ? w.id : (G.P.pos.z > 24 ? 'dapur' : 'kebun'); };

export function aktifkan(id) {
  for (const k in G.dunia) G.dunia[k].grp.visible = k === id;
  const w = G.aktif = G.dunia[id], q = SUASANA[id]; G.suasana = q; G.scene.fog.near = q.n; G.scene.fog.far = q.f; G.langit.material.uniforms.w.value = id === 'makro' ? 1 : 0;
  const s = id === 'makro' ? 46 : 62, c = G.surya.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); aturLangit(1);
  for (const o of G.sementara) o.o.visible = o.w === id; for (const o of G.bangunan || []) o.visible = o.userData.d.w === id;
  G.bolaM.visible = G.bolaW === id; G.bolaCahaya.intensity = G.bolaW === id ? 90 : 0;
  return w;
}
const _c1 = new T.Color();
export function aturLangit(k) {
  const q = G.suasana, m = G.aktif.id === 'makro' ? WAKTU[S.waktu] : null, u = G.langit.material.uniforms, s = { ...q, g: 0, ...(m || {}) }, hj = U.hujan.value;
  const cam = (tj, w) => tj.lerp(_c1.set(w), k); cam(u.a.value, G.warnaLangit || s.a); cam(u.b.value, s.b); cam(u.c.value, s.c); cam(G.scene.fog.color, s.kabut); if (hj > .02) { _c1.set('#8fa3b0'); u.b.value.lerp(_c1, hj * .5 * k); G.scene.fog.color.lerp(_c1, hj * .5 * k); }
  G.gelap = lerp(G.gelap, s.g, k); u.g.value = G.gelap; G.scene.environmentIntensity = .42 * (1 - G.gelap * (G.P && G.P.pos.z > 26 ? .45 : .8)); G.hemi.color.set(s.amb); G.hemi.groundColor.set(s.tnh); const dp = G.aktif.id === 'makro' && G.P && G.P.pos.z > 26 ? .25 : 0;
  G.hemi.intensity = lerp(G.hemi.intensity, s.ai + dp, k); G.surya.intensity = lerp(G.surya.intensity, s.si * (1 - hj * .5), k); G.surya.color.lerp(_c1.set(s.sc), k); G.arahSurya ||= V(...s.sd); G.arahSurya.lerp(V(...s.sd), k).normalize();
}

/* ---------- makhluk ---------- */
function pasangMakhluk() {
  G.mk = {};
  for (const id in MAKHLUK) {
    const [n, t, p, , , s, gr] = MAKHLUK[id], w = TEMPAT[t].w, g = RUPA[id](); g.scale.setScalar(s); const y = t === 'kebun' && p[1] < 1 ? tanahKebun(p[0], p[2]) : p[1]; g.position.set(p[0], y, p[2]);
    G.dunia[w].grp.add(g); G.mk[id] = { id, n, w, g, rumah: g.position.clone(), s, gr, f: Math.random() * 6, r: w === 'makro' ? 4.5 : 7 };
  }
}
export function gerakMakhluk(dt, t) {
  for (const id in G.mk) {
    const m = G.mk[id]; if (m.w !== G.aktif.id) continue; m.g.userData.tik?.(dt, t); if (m.beku) continue;
    const a = t * .35 + m.f, o = m.g.position, h = m.rumah, bk = G.kuat.lambat > 0 ? .15 : 1; if (m.gr === 'diam') { if (m.w !== 'makro') o.y = h.y + Math.sin(a * 2) * .3; continue; }
    m.j = (m.j || 0) + dt * bk; const q = m.j * (m.gr === 'renang' ? .5 : m.gr === 'lompat' ? .4 : .2) + m.f; let x, y, z;
    if (m.gr === 'jalan') { x = h.x + Math.sin(q) * 2.2; z = h.z + Math.cos(q * .8) * 2; y = h.y + (m.w === 'makro' && h.y < 2 && h.z < 20 ? tanahKebun(x, z) - tanahKebun(h.x, h.z) : 0); }
    else { const R = m.gr === 'renang' ? 11 : 4; x = h.x + Math.sin(q) * R; y = h.y + Math.sin(q * 1.7) * 3 + (m.gr === 'lompat' ? Math.abs(Math.sin(q * 8)) * 2 : 0); z = h.z + Math.cos(q * .9) * R; }
    const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 1e-6 && !['volvox', 'diatom', 'amuba', 'hidra', 'kutuair', 'rotifera'].includes(id)) { const y0 = Math.atan2(dx, dz); let d = (y0 - m.g.rotation.y) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; m.g.rotation.y += d * Math.min(1, dt * 4); }
    o.set(x, y, z);
  }
}

/* ---------- gerbang ---------- */
function pasangGerbang() {
  G.gerbang = GERBANG.map(a => { const g = new T.Group(); g.position.set(a.p[0], a.ke === 'tetes' ? kolam.y + .2 : tanahKebun(a.p[0], a.p[2]) + .15, a.p[2]); const c = TEMPAT[a.ke].c; const m = new T.Mesh(cincin(a.ke === 'tanah' ? 9 : 6, .16, 7, 48), nyala(c, { transparent: true, opacity: .8 })), n = m.clone(); n.material = m.material; m.rotation.x = n.rotation.x = PI / 2; g.add(m, n); G.dunia.makro.grp.add(g); return { ...a, g, a: m, b: n, pos: g.position }; });
}
export function gerakGerbang(t) { if (G.aktif.id === 'makro') for (const a of G.gerbang) { const k = (t * .4) % 1; a.a.scale.setScalar(1 - k * .95); a.b.scale.setScalar(1 - ((k + .5) % 1) * .95); } }
export const gerbangDekat = (p, r = 1) => G.gerbang.filter(a => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < a.r * r && Math.abs(p.y - a.pos.y) < 20).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0];

/* ---------- barang yang diambil ---------- */
const RUPA_BARANG = {
  gula: () => rupa([[kotakB(.85, .85, .85, .1), '#fff', [0, 0, 0], [.6, .6, 0]], [kotakB(.4, .4, .4, .05), '#ffe9f4', [.6, .4, .2], [1, .3, 0]]], { b: { roughness: .15, emissive: '#ff9ec0', emissiveIntensity: .35 } }),
  lensa: () => { const g = new T.Group(); g.add(rupa([[cincin(.95, .16), '#ffd23f']], { b: { roughness: .25, metalness: .4 } }), new T.Mesh(new T.SphereGeometry(.92, 24, 14), new T.MeshStandardMaterial({ color: '#8df5ff', emissive: '#3ad6e6', emissiveIntensity: .5, roughness: .05, transparent: true, opacity: .75 }))); g.children[1].scale.z = .3; return g; },
  co2: () => rupa([[bola(.55), '#4a4458'], [bola(.5), '#e8303a', [.88, 0, 0]], [bola(.5), '#e8303a', [-.88, 0, 0]]], { bayang: false, b: { roughness: .2, emissive: '#552', emissiveIntensity: .3 } }),
  h2o: () => rupa([[bola(.62), '#e8303a'], [bola(.4), '#f4f6fb', [.6, -.45, 0]], [bola(.4), '#f4f6fb', [-.6, -.45, 0]]], { bayang: false, b: { roughness: .2, emissive: '#225', emissiveIntensity: .35 } }),
  gulaakar: () => rupa([[new T.CylinderGeometry(.8, .8, .3, 6), '#ffd23f', [0, 0, 0], [PI / 2, 0, 0]], [bola(.24), '#e8303a', [0, 0, .25]]], { bayang: false, b: { roughness: .2, emissive: '#ffb01f', emissiveIntensity: .5 } })
};
export function taruhBarang(k, w, p, opt = {}) { const g = RUPA_BARANG[k](); g.position.copy(p.isVector3 ? p : V(...p)); G.dunia[w].grp.add(g); const o = { k, w, g, p: g.position.clone(), f: Math.random() * 6, ada: true, ...opt }; G.barang.push(o); if (k !== 'gula') { const h = new T.Sprite(new T.SpriteMaterial({ map: titikBulat(), color: '#ffe9a0', transparent: true, opacity: .4, depthWrite: false })); h.scale.setScalar(4.2); g.add(h); } return o; }
function pasangBarang() {
  G.barang = [];
  const y = (x, z) => tanahKebun(x, z) + 1;
  for (const [x, z] of [[-86, 78], [-50, 48], [12, 100], [58, 92], [88, 60], [-40, 112]]) taruhBarang('gula', 'makro', [x, 51, z], { ulang: 40 });
  for (const [x, z] of [[-18, -24], [-40, -58], [18, -98], [46, -112], [24, -152], [70, -30], [104, -60], [-100, -90], [-70, -190], [60, -180], [120, -140], [0, -222]]) taruhBarang('gula', 'makro', [x, z === -98 || z === -112 || z === -152 ? -.2 : y(x, z), z], { ulang: 60 });
  const d = { tetes: 8, daun: 8, tanah: 8, molekul: 6 }; for (const w in d) for (let i = 0; i < d[w]; i++) { const p = V(); let c = 0; do { p.set(acak(-1, 1) * 62, acak(-1, 1) * 34, acak(-1, 1) * 50); if (w === 'molekul') p.multiplyScalar(.6); G.dunia[w].batas(p); } while (c++ < 40 && G.dunia[w].padat.some(s => s.t === 's' ? p.distanceTo(s.p) < s.r + 2 : jarakKapsul(p, s) < s.r + 2)); taruhBarang('gula', w, p, { ulang: 50 }); }
}
const _ab = V(), _ap = V();
export function titikKapsul(p, s, out) { _ab.subVectors(s.b, s.a); _ap.subVectors(p, s.a); return out.copy(s.a).addScaledVector(_ab, clamp(_ap.dot(_ab) / _ab.lengthSq(), 0, 1)); }
const _tk = V(); export const jarakKapsul = (p, s) => titikKapsul(p, s, _tk).distanceTo(p);
export function gerakBarang(dt, t) {
  const p = G.P; for (const b of G.barang) {
    if (!b.ada) { if (b.ulang && (b.sisa -= dt) <= 0) { b.ada = true; b.g.visible = true; } continue; } if (b.w !== G.aktif.id) continue;
    b.g.position.y = b.p.y + Math.sin(t * 2 + b.f) * .25; b.g.rotation.y += dt * 1.2; const j = b.g.position.distanceTo(p.pos) - (p.naik ? 1.4 : 0);
    if (G.main && j < 2.6) { b.ada = false; b.g.visible = false; b.sisa = b.ulang || 0; pancar('ambil', b); }
  }
}
export function hapusBarang(f) { for (const b of [...G.barang]) if (f(b)) { b.g.removeFromParent(); G.barang.splice(G.barang.indexOf(b), 1); } }

/* ---------- percik ---------- */
export function percik(p, warna, n = 26, laju = 6, umur = 1, besar = .5, turun = 0) {
  const a = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { a.set([p.x, p.y, p.z], i * 3); v.push(V(acak(-1, 1), acak(-1, 1), acak(-1, 1)).normalize().multiplyScalar(laju * acak(.4, 1))); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); const m = new T.Points(g, new T.PointsMaterial({ color: warna, size: besar, transparent: true, depthWrite: false, map: titikBulat(), blending: T.AdditiveBlending })); m.frustumCulled = false; G.scene.add(m);
  G.sementara.push({ o: m, w: G.aktif.id, t: umur, tik: (dt, s) => { for (let i = 0; i < n; i++) { v[i].y -= turun * dt; a[i * 3] += v[i].x * dt; a[i * 3 + 1] += v[i].y * dt; a[i * 3 + 2] += v[i].z * dt; v[i].multiplyScalar(Math.exp(-1.6 * dt)); } g.attributes.position.needsUpdate = true; m.material.opacity = Math.min(1, s / umur * 1.4); } });
}
export function gerakSementara(dt) {
  for (const s of [...G.sementara]) { s.t -= dt; if (s.t <= 0) { bebaskan(s.o); s.habis?.(); G.sementara.splice(G.sementara.indexOf(s), 1); } else if (s.w === G.aktif.id) s.tik?.(dt, s.t); }
  for (const s of [...G.tumbuh]) { s.t += dt * 1.5; const k = Math.min(1, s.t), e = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; s.o.scale.setScalar(Math.max(.01, e * s.s)); if (k >= 1) G.tumbuh.splice(G.tumbuh.indexOf(s), 1); }
}
