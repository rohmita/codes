// Kota STEM City: pulau, jalan, gedung, penanda, tabrakan.
import * as THREE from 'three';
import { G, Batch, C, acak, clamp, lerp, kanvas, label, papan, R } from './kit.js';

export const PITCH = 64, ROAD = 7, HALF = 25;             // jarak antarjalan, setengah lebar jalan, setengah blok
export const EDGE = 228;                                   // tepi rumput pulau
const PETA = ['BRTROT', 'RTSTRU', 'TMHITR', 'RLZKGS', 'ASTSTD', 'RNSRTR'];
export const pusat = (i, j) => [-160 + PITCH * i, -160 + PITCH * j];
const cari = h => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if (PETA[j][i] === h) return pusat(i, j); };
const [HX, HZ] = cari('H'), [IX, IZ] = cari('I'), [ZX, ZZ] = cari('Z'), [KX, KZ] = cari('K'), [AX, AZ] = cari('A'), [LX, LZ] = cari('L'), [MX, MZ] = cari('M'), [GX, GZ] = cari('G'), [DX, DZ] = cari('D'), [UX, UZ] = cari('U'), [OX, OZ] = cari('O'), [BX, BZ] = cari('B');
export const PULAU = { x: 345, z: 0, r: 60 };
// titik kedatangan tiap tempat (di trotoar, aman dari tembok)
export const TITIK = {
  rumah: [HX, HZ + 21], inti: [IX, IZ + 21], plaza: [ZX, ZZ], kebun: [AX + 21, AZ], lalin: [KX, KZ - 21], taman: [LX, LZ - 21], museum: [MX, MZ + 21], garasi: [GX, GZ + 20],
  rs: [DX, DZ + 21], surya: [UX - 21, UZ], observatorium: [OX, OZ + 21], pabrik: [BX + 20, BZ + 21], angin: [0, -211], antariksa: [310, 0], pantai: [0, 226],
};
export const NAMA = { rumah: 'Rumah & Lab', inti: 'Inti Nusa', plaza: 'Plaza Nusa', kebun: 'Kebun Kota', lalin: 'Menara Lalin', taman: 'Taman Danau', museum: 'Museum Sains', garasi: 'Garasi', rs: 'Rumah Sakit', surya: 'Ladang Surya', observatorium: 'Observatorium', pabrik: 'Pabrik Tua', angin: 'Pantai Angin', antariksa: 'Pelabuhan Antariksa', pantai: 'Dermaga' };

/* ---------- tabrakan & ketinggian ---------- */
const CELL = 16, sel = new Map(), key = (a, b) => a * 1000 + b;
export const kol = [];
export function tambahKol(x, z, w, d, h, y0 = 0) {
  const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1: y0 + h, on: true }; kol.push(c);
  for (let a = Math.floor(c.x0 / CELL); a <= Math.floor(c.x1 / CELL); a++) for (let b = Math.floor(c.z0 / CELL); b <= Math.floor(c.z1 / CELL); b++) { const k = key(a, b); sel.has(k) ? sel.get(k).push(c) : sel.set(k, [c]); }
  return c;
}
const dekat = (x, z) => sel.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
const RAMP = [];                                           // bidang miring {x,z,ax:'x'|'z',arah,l,w,h}
const sdf = (x, z) => { const q = EDGE - 40, a = Math.max(Math.abs(x) - q, 0), b = Math.max(Math.abs(z) - q, 0); return Math.hypot(a, b) - 40; };
export const jembatan = { utuh: false, x0: 246, x1: 270 };
function dasar(x, z) {
  if (Math.abs(z) < 6 && x > 224 && x < 292 && (jembatan.utuh || x < jembatan.x0 || x > jembatan.x1)) return 0;
  if (Math.abs(x) < 3 && z > 226 && z < 276) return .1;
  const s = Math.min(sdf(x, z), Math.hypot(x - PULAU.x, z - PULAU.z) - PULAU.r);
  if (s > 0) return -Math.min(s, 30) * .085;
  if (Math.abs(x) < 192 && Math.abs(z) < 192) { const m = (((x + 192) % PITCH) + PITCH) % PITCH, n = (((z + 192) % PITCH) + PITCH) % PITCH; if (m > ROAD && m < PITCH - ROAD && n > ROAD && n < PITCH - ROAD) return .12; }
  return 0;
}
export const AIR = -1.05;                                  // permukaan laut
export function tanah(x, z, y = 0) {
  let g = dasar(x, z);
  for (const c of dekat(x, z)) if (c.on && x > c.x0 - .2 && x < c.x1 + .2 && z > c.z0 - .2 && z < c.z1 + .2 && y >= c.y1 - .6) g = Math.max(g, c.y1);
  for (const r of RAMP) { const u = r.ax === 'x' ? (x - r.x) * r.arah : (z - r.z) * r.arah, v = r.ax === 'x' ? z - r.z : x - r.x; if (u > 0 && u < r.l && Math.abs(v) < r.w / 2) g = Math.max(g, r.h * u / r.l); }
  return g;
}
/** Dorong lingkaran keluar dari kotak. Mengembalikan true bila menabrak. */
export function dorong(p, r, y, tinggi = 1.6) {
  let kena = false;
  for (let it = 0; it < 2; it++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const c of dekat(p.x + a * r, p.z + b * r)) {
    if (!c.on || y >= c.y1 - .55 || y + tinggi < c.y0) continue;
    const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue; kena = true;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
    else { const L = p.x - c.x0, Q = c.x1 - p.x, T = p.z - c.z0, B = c.z1 - p.z, m = Math.min(L, Q, T, B); if (m === L) p.x = c.x0 - r; else if (m === Q) p.x = c.x1 + r; else if (m === T) p.z = c.z0 - r; else p.z = c.z1 + r; }
  }
  return kena;
}
/** Jarak bebas untuk kamera dari titik a ke arah d (satuan), maksimal m. */
export function pandang(a, d, m) {
  for (let t = .6; t < m; t += .45) { const x = a.x + d.x * t, y = a.y + d.y * t, z = a.z + d.z * t; for (const c of dekat(x, z)) if (c.on && x > c.x0 - .25 && x < c.x1 + .25 && z > c.z0 - .25 && z < c.z1 + .25 && y < c.y1 + .2 && y > c.y0) return Math.max(.8, t - .5); if (y < Math.max(tanah(x, z, y), AIR) + .15) return Math.max(.8, t - .3); }
  return m;
}
export const diAir = (x, z) => dasar(x, z) < AIR - .1;

/* ---------- bahan ---------- */
const GADING = '#fbf3e2', TERA = '#d9694a', TOSCA = '#1aa79c', PASIR = '#f3ddb0', KUNING = '#ffc93c', LAUT = '#0e5f6d';
const CAT = ['#fbf3e2', '#f7e6cf', '#f3cdb0', '#eaf1ea', '#cfe6e0', '#f9dfa8', '#e9b89b', '#dfe9f0', '#f6d5d0'];
export let mat;
function bahan() {
  const N = 4, S = 64, rnd = acak(5), on = [...Array(N * N)].map(() => rnd() < .55 ? (rnd() < .75 ? '#ffd98a' : '#bdeaff') : '#000');
  const jendela = kanvas(N * S, N * S, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, N * S, N * S);
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const x = a * S, y = b * S; c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(x, y + S - 5, S, 5);
      const g = c.createLinearGradient(x, y + 10, x + 30, y + 52); g.addColorStop(0, '#8fd0dc'); g.addColorStop(.5, '#4f9fb4'); g.addColorStop(1, '#357f97');
      c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + 9, y + 11, 48, 42); c.fillStyle = g; c.fillRect(x + 8, y + 9, 48, 42); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 30, y + 9, 3, 42);
    }
  }, { rep: true });
  const nyala = kanvas(N * S, N * S, c => { c.fillStyle = '#000'; c.fillRect(0, 0, N * S, N * S); on.forEach((w, i) => { c.fillStyle = w; c.fillRect(i % N * S + 8, (i / N | 0) * S + 9, 48, 42); }); }, { rep: true });
  mat = {
    polos: new THREE.MeshLambertMaterial({ vertexColors: true }),
    jendela: new THREE.MeshLambertMaterial({ vertexColors: true, map: jendela, emissiveMap: nyala, emissive: '#fff', emissiveIntensity: 0 }),
    jalan: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
    kaca: new THREE.MeshLambertMaterial({ color: '#a9e6ea', transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false }),
    daun: new THREE.MeshLambertMaterial({ color: '#fff', flatShading: true }),
    daunPalem: new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide }),
  };
}
const kawung = () => kanvas(256, 256, c => {
  c.fillStyle = '#f6e7c8'; c.fillRect(0, 0, 256, 256);
  for (const [cx, cy] of [[64, 64], [192, 64], [64, 192], [192, 192]]) for (let k = 0; k < 4; k++) {
    c.save(); c.translate(cx, cy); c.rotate(Math.PI / 4 + k * Math.PI / 2);
    c.fillStyle = '#d9694a'; c.beginPath(); c.ellipse(42, 0, 34, 17, 0, 0, 7); c.fill(); c.fillStyle = '#f6e7c8'; c.beginPath(); c.ellipse(42, 0, 22, 8, 0, 0, 7); c.fill(); c.fillStyle = '#0e5f6d'; c.beginPath(); c.arc(42, 0, 4, 0, 7); c.fill();
    c.restore();
  }
}, { rep: true });

/* ---------- geometri fasad ---------- */
const petakKosong = .004;
function kotakJendela(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, u = [d, d, 0, 0, w, w], v = Math.max(1, Math.round(h / 3.3)) / 4;
  for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) if (f === 2 || f === 3) uv.setXY(i, petakKosong, petakKosong); else uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(u[f] / 3)) / 4, uv.getY(i) * v);
  return g;
}
function tabungJendela(r1, r2, h, seg = 24) {
  const g = new THREE.CylinderGeometry(r1, r2, h, seg, 1), uv = g.attributes.uv, n = (seg + 1) * 2, U = Math.max(2, Math.round(2 * Math.PI * r2 / 3)) / 4, V = Math.max(1, Math.round(h / 3.3)) / 4;
  for (let i = 0; i < uv.count; i++) i < n ? uv.setXY(i, uv.getX(i) * U, uv.getY(i) * V) : uv.setXY(i, petakKosong, petakKosong);
  return g;
}
const limas = (w, h, t = .1) => { const g = new THREE.CylinderGeometry(w * t * Math.SQRT1_2, w * Math.SQRT1_2, h, 4, 1).rotateY(Math.PI / 4); const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };

export const gedung = [];                                  // gedung yang bisa dicat ulang {x,z,w,d,h,awal,n,warna}
export const benda = {};                                   // entitas interaktif/animasi
export const anim = [];                                    // fungsi(dt, t)
const pohon = [], palem = [], semak = [], tiang = [], cahaya = [];

export function bangun(scene) {
  bahan();
  const rnd = acak(77), pilih = a => a[rnd() * a.length | 0], r = (a, b) => a + rnd() * (b - a);
  const P = new Batch(), W = new Batch(), J = new Batch(), N = new Batch(), K = new Batch();

  /* pulau */
  const tepi = (q, rad, n = 12) => { const o = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) { const a = (k + i / n) * Math.PI / 2, sx = k === 0 || k === 3 ? 1 : -1, sz = k < 2 ? 1 : -1; o.push([sx * q + Math.cos(a) * rad, sz * q + Math.sin(a) * rad]); } return o; };
  const bulat = (cx, cz, rad, n = 48) => [...Array(n)].map((_, i) => [cx + Math.cos(i / n * 2 * Math.PI) * rad, cz + Math.sin(i / n * 2 * Math.PI) * rad]);
  const pita = (A, ya, B, yb, w1, w2) => { const pos = [], col = [], c1 = new THREE.Color(w1), c2 = new THREE.Color(w2), n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const [q, y, c] of [[A[i], ya, c1], [A[j], ya, c1], [B[i], yb, c2], [A[j], ya, c1], [B[j], yb, c2], [B[i], yb, c2]]) { pos.push(q[0], y, q[1]); col.push(c.r, c.g, c.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); };
  const rumput = pts => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8cc56a' })); m.position.y = -.03; m.receiveShadow = true; scene.add(m); return m; };
  benda.rumput = [rumput(tepi(EDGE - 40, 40)), rumput(bulat(PULAU.x, PULAU.z, PULAU.r))];
  pita(tepi(EDGE - 40, 40), -.03, tepi(EDGE - 40, 70), -2.6, PASIR, '#d9c187'); pita(bulat(PULAU.x, PULAU.z, PULAU.r), -.03, bulat(PULAU.x, PULAU.z, PULAU.r + 30), -2.6, PASIR, '#d9c187');

  /* laut */
  const laut = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, a: { value: new THREE.Color('#1fb5b0') }, b: { value: new THREE.Color('#0e6f92') }, sinar: { value: 1 } }]),
    vertexShader: `varying vec3 w;
#include <fog_pars_vertex>

      void main(){ vec4 wp=modelMatrix*vec4(position,1.); w=wp.xyz; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>

      }`,
    fragmentShader: `uniform float t,sinar; uniform vec3 a,b; varying vec3 w;
#include <fog_pars_fragment>

      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float q=length(max(abs(w.xz)-188.,0.))-40.; q=min(q,length(w.xz-vec2(345.,0.))-60.); float dd=smoothstep(8.,110.,q);
        float g=n(w.xz*.12+t*.35)*.6+n(w.xz*.31-t*.5)*.4; vec3 c=mix(a,b,dd); c+=(g-.5)*.14; float s=smoothstep(.72,.8,n(w.xz*.55+vec2(t*.7,-t*.4))*g*1.55); c+=s*.35;
        float bu=smoothstep(3.2,0.,abs(q-13.5-sin(t*.8+w.x*.03+w.z*.03)*1.6))*n(w.xz*.8+t*.2); c=mix(c,vec3(1.),bu*.75);
        gl_FragColor=vec4(c*sinar,1.);
#include <colorspace_fragment>

        #include <fog_fragment>
      }`,
  })); laut.position.y = AIR; scene.add(laut); benda.laut = laut; anim.push((dt, t) => { laut.material.uniforms.t.value = t; });

  /* jalan */
  const ASP = '#5d6670', GARIS = '#fff6df';
  for (let k = -3; k <= 3; k++) { J.box(PITCH * 6 + 14, .02, 14, ASP, 0, -.02, k * PITCH); J.box(14, .021, PITCH * 6 + 14, ASP, k * PITCH, -.02, 0); }
  J.box(34, .02, 12, ASP, 214, -.02, 0);
  for (let k = -3; k <= 3; k++) for (let m = -3; m < 3; m++) {
    for (let q = 0; q < 6; q++) { const o = m * PITCH + 14 + q * 7.2; J.box(3, .03, .22, GARIS, o, -.02, k * PITCH); J.box(.22, .03, 3, GARIS, k * PITCH, -.02, o); }
    for (let q = -2; q <= 2; q++) for (const e of [8.6, PITCH - 8.6]) { J.box(2.2, .03, 1.1, GARIS, m * PITCH + e, -.02, k * PITCH + q * 2.4); J.box(1.1, .03, 2.2, GARIS, k * PITCH + q * 2.4, -.02, m * PITCH + e); }
  }
  /* blok */
  const pinggir = (x, z, isi = '#93c873') => { P.box(50, .14, 50, '#e8dcc4', x, -.02, z); P.box(43, .15, 43, isi, x, -.02, z); };
  const atasJoglo = (x, y, z, w, h, warna, B = P) => { B.add(limas(w * 1.2, h * .45, .62), warna, x, y + h * .22, z); B.add(limas(w * .72, h * .8, .22), warna, x, y + h * .45 + h * .38, z); B.box(w * .2, .3, w * .2, KUNING, x, y + h * 1.22, z); };
  const catat = (rg, x, z, w, d, h, warna) => { gedung.push({ id: gedung.length, x, z, w, d, h, awal: [rg], warna }); tambahKol(x, z, w, d, h); return gedung[gedung.length - 1]; };
  const tan = (x, z, s) => pohon.push([x, z, s || r(.8, 1.35), rnd()]);

  const menara = (x, z, w, h) => {
    const wr = pilih(CAT), g = rnd();
    if (g < .3) { // tabung bersabuk kebun
      const b = catat(W.add(tabungJendela(w * .42, w * .46, h), wr, x, h / 2, z), x, z, w * .82, w * .82, h, wr);
      for (let y = 8; y < h; y += 10) { P.cyl(w * .54, w * .54, .5, GADING, x, y, z, { seg: 24 }); P.cyl(w * .52, w * .53, .7, '#5fae5b', x, y + .5, z, { seg: 24, open: true }); }
      P.cyl(w * .3, w * .44, 2, TOSCA, x, h, z); N.cyl(.15, .15, 7, '#ffdf8a', x, h + 2, z, { seg: 6 }); b.h = h;
    } else if (g < .7) { // bertingkat mengecil, bertaman
      let y = 0, q = w; const n = h > 30 ? 3 : 2, bg = catat(W.add(kotakJendela(w, h / n, w), wr, x, h / n / 2, z), x, z, w, w, h / n, wr);
      for (let i = 0; i < n; i++) {
        if (i) { bg.awal.push(W.add(kotakJendela(q, h / n, q), wr, x, y + h / n / 2, z)); tambahKol(x, z, q, q, h / n, y); }
        y += h / n; P.box(q + .8, .5, q + .8, GADING, x, y, z); const s = q; q *= .72;
        if (i < n - 1) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) P.bola(1, '#5fae5b', x + a * (s / 2 - 1.2), y + .9, z + b * (s / 2 - 1.2), { seg: 7 });
      }
      if (rnd() < .6) atasJoglo(x, y + .4, z, q * 1.5, 6, pilih([TERA, TOSCA, '#c4553b'])); else { P.box(q * .9, .3, q * .9, '#24506b', x, y + 1.4, z, { rx: .22 }); }
    } else { // lempeng berputar
      const n = Math.max(3, h / 7 | 0), bg = catat(W.add(kotakJendela(w * .8, h, w * .8), wr, x, h / 2, z), x, z, w * .8, w * .8, h, wr);
      for (let i = 1; i <= n; i++) P.box(w * .92, .55, w * .92, i % 2 ? GADING : TERA, x, i * h / n - .3, z, { ry: i * .16 }); P.bola(w * .24, KUNING, x, h + w * .18, z); bg.h = h;
    }
  };
  const rumah = (x, z, w = 9) => {
    const wr = pilih(CAT), h = pilih([3.4, 6.6, 6.6]), a = catat(W.add(kotakJendela(w, h, w * .9), wr, x, h / 2 + .1, z), x, z, w, w * .9, h, wr);
    atasJoglo(x, h, z, w, 3.6, pilih([TERA, '#c4553b', TOSCA, '#b8503a', '#2f7f86'])); P.box(1.6, 2.4, .2, '#7a4a30', x, .1, z + w * .45 + .06); P.box(3, .25, 1.6, TERA, x, 2.7, z + w * .45 + .8); a.h = h;
  };
  const toko = (x, z, w, putar) => {
    const wr = pilih(CAT), d = 9, h = pilih([4.4, 7.8]), ww = putar ? d : w, dd = putar ? w : d; catat(W.add(kotakJendela(ww, h, dd), wr, x, h / 2 + .1, z), x, z, ww, dd, h, wr);
    const ar = putar ? Math.sign(x - blokX) || 1 : Math.sign(z - blokZ) || 1, tn = pilih([TERA, TOSCA, KUNING, '#ef8354']); P.box(ww + .5, .5, dd + .5, GADING, x, h, z);
    for (let i = 0; i < 6; i++) { const o = (i - 2.5) * w / 6; putar ? P.box(1.8, .15, w / 6, i % 2 ? GADING : tn, x + ar * (d / 2 + .8), 2.9, z + o, { rz: -ar * .3 }) : P.box(w / 6, .15, 1.8, i % 2 ? GADING : tn, x + o, 2.9, z + ar * (d / 2 + .8), { rx: ar * .3 }); }
    if (h < 5) { P.box(w * .3, 1.4, w * .3, TOSCA, x, h + .5, z); } else P.box(ww * .6, .2, dd * .6, '#24506b', x, h + 1.1, z, { rx: .2 });
  };
  let blokX = 0, blokZ = 0;
  const lampuJalan = (x, z) => { tiang.push([x, z]); cahaya.push([x, 5.1, z, '#ffe2a0', 9]); };
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
    const [x, z] = pusat(i, j), h = PETA[j][i]; blokX = x; blokZ = z;
    for (const [a, b] of [[-23.6, -10], [23.6, 10], [10, -23.6], [-10, 23.6]]) lampuJalan(x + a, z + b);
    if (h === 'T') { pinggir(x, z, '#d8e2d2'); for (const [a, b] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) if (rnd() < .88) menara(x + a, z + b, r(13, 16), r(16, 26) + (i > 0 && i < 5 && j > 0 && j < 5 ? r(6, 24) : 0)); else { tan(x + a, z + b, 1.6); tan(x + a + 4, z + b - 3); } tan(x, z, 1.1); tan(x + 1, z + 20); tan(x - 1, z - 20); }
    else if (h === 'R') { pinggir(x, z); for (const a of [-14, 0, 14]) for (const b of [-13, 13]) if (rnd() < .86) rumah(x + a, z + b, r(8, 10)); else tan(x + a, z + b, 1.5); for (const a of [-20, -7, 7, 20]) tan(x + a, z + r(-2, 2), r(.7, 1.1)); }
    else if (h === 'S') { pinggir(x, z, '#f0dfbd'); for (const a of [-13, 0, 13]) { toko(x + a, z - 16, 11, false); toko(x + a, z + 16, 11, false); } for (const b of [0]) { toko(x - 16.5, z + b, 11, true); toko(x + 16.5, z + b, 11, true); } tan(x - 4, z, 1.2); tan(x + 4, z, 1.2); P.cyl(2, 2.2, .7, TOSCA, x, .1, z); }
  }
  /* ---- penanda ---- */
  const nm = (id, x, y, z, k = 13) => { const l = label(NAMA[id], { skala: k }); l.position.set(x, y, z); scene.add(l); (benda.label ||= []).push(l); };
  // Rumah & Lab
  pinggir(HX, HZ); catat(W.add(kotakJendela(16, 6.6, 12), GADING, HX - 7, 3.4, HZ - 6), HX - 7, HZ - 6, 16, 12, 6.6, GADING); atasJoglo(HX - 7, 6.6, HZ - 6, 17, 6.5, TERA);
  P.box(17, .3, 3, '#a9714b', HX - 7, .1, HZ + 1.6); for (const a of [-14, -7, 0]) P.cyl(.2, .2, 3.4, '#8a5636', HX + a, .3, HZ + 2.8, { seg: 8 }); P.box(17, .25, 3.6, TERA, HX - 7, 3.6, HZ + 1.6, { rx: .16 }); P.box(2, 2.8, .2, '#7a4a30', HX - 7, .3, HZ + .1);
  P.cyl(6.5, 6.5, 3.6, '#eaf1ea', HX + 13, .1, HZ - 8, { seg: 28 }); K.add(new THREE.SphereGeometry(6.4, 24, 10, 0, 7, 0, Math.PI / 2), '#fff', HX + 13, 3.7, HZ - 8); tambahKol(HX + 13, HZ - 8, 11.5, 11.5, 8); N.add(new THREE.TorusGeometry(6.5, .14, 6, 40).rotateX(Math.PI / 2), '#58e0d3', HX + 13, 3.7, HZ - 8);
  P.cyl(.2, .3, 3, GADING, HX + 13, 3.6, HZ - 8); P.add(new THREE.SphereGeometry(2, 16, 8, 0, 7, 0, 1), TERA, HX + 13, 5.2, HZ - 8, { rx: 2.4 }); for (const [a, b] of [[-20, 10], [-14, 17], [18, 6], [20, -19], [-20, -18]]) tan(HX + a, HZ + b, 1.2); nm('rumah', HX - 4, 17, HZ - 6);
  // Inti Nusa
  pinggir(IX, IZ, '#f0e3c6'); for (let i = 0; i < 5; i++) P.cyl(13 - i * 1.9, 13.6 - i * 1.9, 1, i % 2 ? TERA : GADING, IX, .1 + i, IZ, { seg: 40 }); tambahKol(IX, IZ, 18, 18, 3); tambahKol(IX, IZ, 11, 11, 70);
  W.add(tabungJendela(3.1, 5.2, 54), GADING, IX, 32, IZ); for (let i = 0; i < 3; i++) { const rr = 6.2 + i * 1.7; P.add(new THREE.TorusGeometry(rr, .55, 8, 48).rotateX(Math.PI / 2), i === 1 ? TERA : TOSCA, IX, 24 + i * 13, IZ); P.cyl(rr, rr * .7, 1, GADING, IX, 22.6 + i * 13, IZ, { seg: 32 }); }
  P.cyl(5.5, 2.6, 3, KUNING, IX, 59, IZ, { seg: 8 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI; P.add(new THREE.ConeGeometry(.8, 6, 4), TERA, IX + Math.cos(a) * 5, 64, IZ + Math.sin(a) * 5, { rz: -Math.cos(a) * .35, rx: Math.sin(a) * .35 }); }
  const inti = new THREE.Mesh(new THREE.OctahedronGeometry(3.6, 0), new THREE.MeshStandardMaterial({ color: '#79f0e4', emissive: '#2fd6c8', emissiveIntensity: .9, roughness: .15, flatShading: true })); inti.position.set(IX, 69, IZ); inti.scale.y = 1.5; scene.add(inti); benda.inti = inti;
  benda.kristalInti = [...Array(8)].map((_, i) => { const a = i / 8 * 2 * Math.PI + .39, m = new THREE.Mesh(new THREE.OctahedronGeometry(.95), new THREE.MeshBasicMaterial({ color: '#7d8a8c' })); m.scale.y = 1.6; m.position.set(IX + Math.cos(a) * 9.5, 5.6, IZ + Math.sin(a) * 9.5); m.userData.y = 5.6; scene.add(m); return m; });
  anim.push((dt, t) => { inti.rotation.y += dt * .6; inti.position.y = 69 + Math.sin(t) * .7; benda.kristalInti.forEach((m, i) => { m.rotation.y += dt; m.position.y = m.userData.y + Math.sin(t * 1.4 + i) * .22; }); }); nm('inti', IX, 13, IZ + 12);
  // Plaza
  pinggir(ZX, ZZ, '#f6e7c8'); const kw = kawung(); kw.repeat.set(6, 6); const lt = new THREE.Mesh(new THREE.CircleGeometry(19, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: kw })); lt.position.set(ZX, .15, ZZ); lt.receiveShadow = true; scene.add(lt);
  P.cyl(4.4, 4.8, .9, GADING, ZX, .1, ZZ - 11, { seg: 28 }); P.cyl(4, 4, .1, '#39b9c4', ZX, .95, ZZ - 11, { seg: 28 }); P.cyl(.5, 1, 3, TERA, ZX, .9, ZZ - 11); P.cyl(1.9, .4, .5, GADING, ZX, 3.8, ZZ - 11); tambahKol(ZX, ZZ - 11, 8.2, 8.2, 1.1); benda.pancuran = [[ZX, 4.4, ZZ - 11]];
  for (const [a, b] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) { P.cyl(2.4, 2.6, .8, GADING, ZX + a, .1, ZZ + b); tan(ZX + a, ZZ + b, 1.25); tambahKol(ZX + a, ZZ + b, 4.2, 4.2, .9); } for (const a of [-1, 1]) { P.box(5, .4, 1.2, '#a9714b', ZX + a * 13, .6, ZZ + 4); P.box(.4, .6, 1, GADING, ZX + a * 13 - 1.8, .1, ZZ + 4); P.box(.4, .6, 1, GADING, ZX + a * 13 + 1.8, .1, ZZ + 4); tambahKol(ZX + a * 13, ZZ + 4, 5, 1.2, .9); }
  nm('plaza', ZX, 9, ZZ - 11);
  // Kebun kota
  pinggir(AX, AZ, '#a7c878'); benda.tanaman = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { const x = AX - 13 + a * 9, z = AZ + 1 + b * 11; P.box(7, .5, 9, '#a9714b', x, .1, z); P.box(6.4, .52, 8.4, '#6e4a33', x, .12, z); for (let c = 0; c < 4; c++) for (let d = 0; d < 5; d++) benda.tanaman.push([x - 2.4 + c * 1.6, .6, z - 3.3 + d * 1.65, rnd()]); }
  P.box(14, 1, 9, GADING, AX - 9, .1, AZ - 14); K.add(new THREE.CylinderGeometry(4.5, 4.5, 14, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), '#fff', AX - 9, 1.1, AZ - 14); tambahKol(AX - 9, AZ - 14, 14, 9, 5.4); for (let i = 0; i < 6; i++) P.bola(.8, '#58b368', AX - 14 + i * 2, 1.8, AZ - 14, { seg: 7 });
  P.box(6.4, .6, 5.4, '#7b8a8e', AX + 13, .1, AZ - 14); K.box(6, 4, 5, '#fff', AX + 13, .7, AZ - 14); for (const a of [-3, 3]) for (const b of [-2.5, 2.5]) P.box(.3, 4.2, .3, TERA, AX + 13 + a, .6, AZ - 14 + b); tambahKol(AX + 13, AZ - 14, 6.4, 5.4, 5);
  const air = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1, 4.8), new THREE.MeshLambertMaterial({ color: '#3aaed0', transparent: true, opacity: .85 })); air.position.set(AX + 13, 1, AZ - 14); scene.add(air); benda.airTangki = air; benda.isiTangki = f => { air.scale.y = Math.max(.05, 3.8 * f); air.position.y = .75 + air.scale.y / 2; }; benda.isiTangki(.08); nm('kebun', AX, 9.5, AZ - 14);
  // Menara lalu lintas
  pinggir(KX, KZ, '#dfe6da'); P.cyl(2.2, 3.4, 22, GADING, KX, .1, KZ); W.add(tabungJendela(7, 5, 4, 28), GADING, KX, 24, KZ); P.cyl(7.6, 7.6, .6, TERA, KX, 26, KZ, { seg: 28 }); P.cyl(1, 6.6, 3, TOSCA, KX, 26.6, KZ, { seg: 28 }); N.cyl(.14, .14, 7, '#ffd36b', KX, 29.6, KZ, { seg: 6 }); tambahKol(KX, KZ, 6, 6, 30); for (const [n, w] of [[8, '#f2545b'], [11, '#ffc93c'], [14, '#3ecf8e']]) N.add(new THREE.TorusGeometry(3.2, .22, 6, 28).rotateX(Math.PI / 2), w, KX, n, KZ);
  for (const [a, b] of [[-15, -14], [15, 14], [-16, 13], [16, -14]]) { tan(KX + a, KZ + b, 1.4); tan(KX + a + 4, KZ + b + 2, 1); } nm('lalin', KX, 33, KZ);
  // Taman danau
  pinggir(LX, LZ); P.cyl(13, 13.4, .3, '#e8dcc4', LX, .02, LZ + 2, { seg: 40 }); P.cyl(12.2, 12.2, .32, '#36b4c2', LX, .04, LZ + 2, { seg: 40 }); benda.pancuran.push([LX, .5, LZ + 2]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; if (Math.abs(Math.sin(a) + 1) > .25) tan(LX + Math.cos(a) * r(17, 21), LZ + Math.sin(a) * r(16, 20)); } for (let i = 0; i < 5; i++) P.cyl(.9, .9, .06, '#4c9a52', LX + r(-8, 8), .36, LZ + 2 + r(-7, 7), { seg: 9 }); nm('taman', LX, 8, LZ - 15, 11);
  // Museum
  pinggir(MX, MZ, '#efe2c4'); P.box(34, 1, 20, GADING, MX, .1, MZ - 5); tambahKol(MX, MZ - 5, 34, 20, 1); catat(W.add(kotakJendela(28, 8, 14), '#f7e6cf', MX, 5.1, MZ - 6), MX, MZ - 6, 28, 14, 9, '#f7e6cf'); atasJoglo(MX, 9, MZ - 6, 17, 7, '#c4553b'); for (let i = 0; i < 6; i++) P.cyl(.55, .7, 7.6, GADING, MX - 12.5 + i * 5, 1.1, MZ + 3.2); P.box(29, 1, 3, TERA, MX, 8.6, MZ + 2.8);
  P.bola(2.6, '#e8a05a', MX + 16, 4.4, MZ + 14, { seg: 20 }); P.add(new THREE.TorusGeometry(4, .35, 5, 36).rotateX(1.2), '#f6d9a4', MX + 16, 4.4, MZ + 14, { sz: 1 }); P.cyl(.4, .8, 2.2, GADING, MX + 16, .1, MZ + 14); tambahKol(MX + 16, MZ + 14, 2, 2, 5); tan(MX - 18, MZ + 15, 1.4); tan(MX - 12, MZ + 17, 1); nm('museum', MX, 20, MZ - 6);
  // Garasi
  pinggir(GX, GZ, '#d9dfda'); catat(W.add(kotakJendela(30, 7, 16), '#cfe6e0', GX, 3.6, GZ - 10), GX, GZ - 10, 30, 16, 7, '#cfe6e0'); for (const a of [-9, 0, 9]) { P.box(7, 4.6, .3, '#2b5561', GX + a, .1, GZ - 1.9); N.box(6.6, .25, .35, '#ffd36b', GX + a, 4.9, GZ - 1.9); } P.box(31, .6, 17, TERA, GX, 7.1, GZ - 10); for (let a = -2; a <= 2; a++) J.box(.25, .2, 9, GADING, GX + a * 6, .1, GZ + 9); tan(GX - 19, GZ + 18); tan(GX + 19, GZ + 18); nm('garasi', GX, 12, GZ - 6);
  // Rumah sakit
  pinggir(DX, DZ, '#dcebdf'); catat(W.add(kotakJendela(32, 13, 13), '#ffffff', DX, 6.6, DZ - 9), DX, DZ - 9, 32, 13, 13, '#ffffff'); const d2 = catat(W.add(kotakJendela(12, 20, 12), '#eaf6f2', DX, 10.1, DZ - 9), DX, DZ - 9, 12, 13.4, 20, '#eaf6f2'); d2.h = 20; N.box(1.4, 5, .4, '#2fbf83', DX, 13.5, DZ - 2.7); N.box(5, 1.4, .4, '#2fbf83', DX, 15.3, DZ - 2.7); P.cyl(5, 5, .4, '#7f8f94', DX, 20.1, DZ - 9, { seg: 24 }); P.box(9, .4, 5, '#2fbf83', DX, 4, DZ); for (const a of [-4, 4]) P.cyl(.2, .2, 4, GADING, DX + a, .1, DZ + 2); tan(DX - 17, DZ + 14, 1.3); tan(DX + 17, DZ + 14, 1.3); nm('rs', DX, 25, DZ - 6);
  // Ladang surya
  pinggir(UX, UZ, '#b9cf93'); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const x = UX - 13 + a * 10, z = UZ - 15 + b * 10; P.cyl(.18, .18, 1.6, GADING, x, .1, z, { seg: 6 }); P.box(8, .2, 5, '#1f4a78', x, 1.7, z, { rx: .42 }); for (let c = -1; c <= 1; c++) P.box(.1, .24, 5, '#9fc4dd', x + c * 2, 1.7, z, { rx: .42 }); tambahKol(x, z, 7.4, 3.6, 2.4); } nm('surya', UX, 8, UZ);
  // Observatorium
  pinggir(OX, OZ, '#a9c98a'); P.cyl(9, 10, 7, GADING, OX, .1, OZ - 4, { seg: 32 }); P.cyl(9.6, 9.6, .7, TERA, OX, 7.1, OZ - 4, { seg: 32 }); P.add(new THREE.SphereGeometry(8.8, 28, 14, .28, 5.75, 0, Math.PI / 2), TOSCA, OX, 7.8, OZ - 4, { ry: -Math.PI / 2 }); P.cyl(1.1, 1.4, 11, '#fff2d6', OX, 8, OZ - 1, { rx: .75 }); tambahKol(OX, OZ - 4, 17, 17, 15); for (const [a, b] of [[-18, 14], [18, 14], [-19, -17], [19, -17], [15, 18]]) tan(OX + a, OZ + b, 1.3); nm('observatorium', OX, 21, OZ - 4);
  // Pabrik tua
  pinggir(BX, BZ, '#b0ab8c'); catat(W.add(kotakJendela(30, 9, 14), '#b9866b', BX - 4, 4.6, BZ - 13), BX - 4, BZ - 13, 30, 14, 9, '#b9866b'); for (let i = 0; i < 4; i++) P.box(7.2, .4, 15, '#8f6350', BX - 15.5 + i * 7.5, 10.2, BZ - 13, { rz: .38 }); for (const a of [-15, -10]) { P.cyl(1.1, 1.5, 19, '#a5694f', BX + a, .1, BZ - 3); P.cyl(1.35, 1.35, 1.2, GADING, BX + a, 17, BZ - 3); tambahKol(BX + a, BZ - 3, 2.6, 2.6, 19); }
  P.cyl(3, 3, 6, '#7f9a93', BX + 16, .1, BZ - 12, { seg: 20 }); tambahKol(BX + 16, BZ - 12, 5.6, 5.6, 6); P.cyl(.4, .4, 12, '#c98a5f', BX + 8, 5, BZ - 5.6, { rz: Math.PI / 2 }); P.box(8, 3, 3, '#a5694f', BX - 16, .1, BZ + 12); P.box(3, 2, 3, '#7f9a93', BX - 9, .1, BZ + 14); tambahKol(BX - 16, BZ + 12, 8, 3, 3); tambahKol(BX - 9, BZ + 14, 3, 3, 2); nm('pabrik', BX, 15, BZ - 8);
  // tembok sandi: hanya menyala saat gelap
  const sandi = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, map: kanvas(896, 320, c => { ['1101', '0101', '1010'].forEach((b, i) => [...b].forEach((v, k) => { c.beginPath(); c.arc(80 + i * 290 + k * 58, 170, 22, 0, 7); c.fillStyle = v === '1' ? '#8ffcee' : 'rgba(143,252,238,.12)'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8ffcee'; c.stroke(); })); c.fillStyle = '#ffd36b'; c.font = `800 44px ${'Baloo 2'}`; c.fillText('8  4  2  1', 80, 90); }) })); sandi.position.set(BX - 2, 5, BZ - 5.85); scene.add(sandi); benda.sandi = sandi;
  /* turbin */
  benda.turbin = []; for (let i = 0; i < 5; i++) { const x = -96 + i * 48, z = -217, g = new THREE.Group(); P.cyl(.55, 1.1, 26, '#ffffff', x, 0, z); P.box(1.6, 1.6, 4, '#f4f4ee', x, 25.4, z + .6); tambahKol(x, z, 2, 2, 26); g.position.set(x, 26.2, z + 3); const b = new Batch(); b.bola(.9, TERA, 0, 0, 0, { sz: 1.5 }); for (let k = 0; k < 3; k++) { const a = k * 2.0944; b.add(new THREE.BoxGeometry(.9, 11, .18).translate(0, 5.8, 0), '#ffffff', 0, 0, 0, { rz: a }); b.add(new THREE.BoxGeometry(.92, 1.6, .2).translate(0, 10.6, 0), TERA, 0, 0, 0, { rz: a }); } g.add(b.mesh(mat.polos)); scene.add(g); benda.turbin.push({ g, x, z, v: .5, rusak: false }); } nm('angin', 0, 14, -210);
  anim.push((dt) => benda.turbin.forEach(t => { t.v = lerp(t.v, t.rusak ? 0 : .5 + (G.langit?.angin || 0) * 3.4, 1 - Math.exp(-dt)); t.g.rotation.z -= t.v * dt; }));
  /* dermaga & mercusuar */
  P.box(6, .3, 50, '#b98a5e', 0, -.2, 251); for (let i = 0; i < 6; i++) for (const a of [-2.8, 2.8]) P.cyl(.25, .25, 3.4, '#8a5f3f', a, -3, 230 + i * 9, { seg: 7 }); P.cyl(2.2, 3.2, 15, GADING, 200, 0, 205); for (const y of [3, 8, 13]) P.cyl(2.85 - y * .06, 2.95 - y * .06, 2, TERA, 200, y - 1, 205); N.cyl(1.5, 1.5, 2, '#ffe9a8', 200, 15, 205); P.cyl(.2, 2.6, 2, TERA, 200, 17, 205); tambahKol(200, 205, 5.4, 5.4, 18); cahaya.push([200, 16, 205, '#ffe9a8', 26]); nm('pantai', 0, 7, 228, 9);
  /* jembatan */
  const dek = (x0, x1, B) => { const L = x1 - x0, m = (x0 + x1) / 2; B.box(L, .5, 12, '#7c868c', m, -.5, 0); for (const s of [-6, 6]) { B.box(L, .25, .3, GADING, m, 1.1, s); for (let x = x0 + 1; x < x1; x += 4) B.box(.25, 1.1, .25, GADING, x, 0, s); } };
  dek(222, 246, P); dek(270, 294, P); for (const x of [244, 272]) for (const s of [-6.6, 6.6]) { P.box(1.4, 23, 1.4, TERA, x, -3, s); P.box(1.7, .6, 1.7, KUNING, x, 20, s); tambahKol(x, s, 1.4, 1.4, 20); } for (const s of [-6, 6]) { tambahKol(258, s, 72, .4, 1.3); }
  { const b = new Batch(); dek(246, 270, b); for (const s of [-6.6, 6.6]) for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { const a = 258 + q * 14, xx = 258 + q * (12 - i * 2.6), len = Math.hypot(a - xx, 18 - i * 1.5); b.cyl(.07, .07, len, '#fff2c9', (a + xx) / 2, (18 - i * 1.5) / 2 + 1 - len / 2, s, { seg: 5, rz: Math.atan2(a - xx, 18 - i * 1.5) * -1 }); } const m = b.mesh(mat.polos); m.visible = false; scene.add(m); benda.dekBaru = m; }
  { const b = new Batch(); for (const x of [245, 271]) for (let k = -2; k <= 2; k++) b.box(.4, 1.2, 2.1, k % 2 ? GADING : '#f2545b', x, 0, k * 2.2); benda.palang = b.mesh(mat.polos); scene.add(benda.palang); benda.kolPalang = [tambahKol(245, 0, .5, 12, 1.6), tambahKol(271, 0, .5, 12, 1.6)]; }
  benda.setJembatan = ok => { jembatan.utuh = ok; benda.dekBaru.visible = ok; benda.palang.visible = !ok; benda.kolPalang.forEach(c => { c.on = !ok; }); };
  /* pelabuhan antariksa */
  const px = PULAU.x; J.box(30, .02, 12, ASP, 300, -.02, 0); P.cyl(17, 17.6, .3, '#c9ced0', px + 14, -.12, 0, { seg: 44 }); N.add(new THREE.TorusGeometry(15, .25, 5, 56).rotateX(Math.PI / 2), '#ffd36b', px + 14, .24, 0); P.cyl(5, 5.6, 1.2, '#8c979b', px + 14, .1, 0, { seg: 28 }); tambahKol(px + 14, 0, 8, 8, 1.3);
  P.box(3, 32, 3, TERA, px + 23, .1, 0); for (let y = 6; y < 32; y += 6) P.box(5, .5, 1.6, GADING, px + 20, y, 0); tambahKol(px + 23, 0, 3.4, 3.4, 32); P.box(18, 6, 10, '#f7e6cf', px - 14, 0, -30); W.add(kotakJendela(12, 4, 8), GADING, px - 14, 8, -30); atasJoglo(px - 14, 10, -30, 12, 5, TOSCA); tambahKol(px - 14, -30, 18, 10, 10); P.cyl(.5, .8, 6, GADING, px - 8, 0, 34); P.add(new THREE.SphereGeometry(5, 20, 9, 0, 7, 0, .95), GADING, px - 8, 9, 34, { rx: 2.2 }); tambahKol(px - 8, 34, 1.6, 1.6, 6); nm('antariksa', px - 24, 13, -14, 16);
  { const b = new Batch(); b.cyl(2.1, 2.3, 19, '#ffffff', 0, 3, 0, { seg: 28 }); b.add(new THREE.SphereGeometry(2.1, 28, 14, 0, 7, 0, Math.PI / 2), TERA, 0, 22, 0, { sy: 2.4 }); b.cyl(2.35, 2.35, 1, TERA, 0, 8, 0, { seg: 28 }); b.cyl(2.3, 2.3, .6, KUNING, 0, 16.4, 0, { seg: 28 }); b.bola(.9, '#2b6f8c', 0, 19, 1.6, { sz: .6 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.add(new THREE.BoxGeometry(3, 5, .35), TERA, Math.cos(a) * 3, 4, Math.sin(a) * 3, { ry: -a }); b.cyl(.75, .8, 9, GADING, Math.cos(a + .785) * 2.8, 2.2, Math.sin(a + .785) * 2.8); b.add(new THREE.ConeGeometry(.75, 1.8, 14), TERA, Math.cos(a + .785) * 2.8, 12.1, Math.sin(a + .785) * 2.8); b.cyl(.5, .95, 1.4, '#5f6a70', Math.cos(a + .785) * 2.8, .9, Math.sin(a + .785) * 2.8); } b.cyl(.8, 1.6, 2, '#5f6a70', 0, 1, 0); const m = new THREE.Group(); m.add(b.mesh(mat.polos)); m.position.set(px + 14, 1.2, 0); scene.add(m); benda.roket = m; }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; if (Math.abs(a - Math.PI) > .4) palem.push([px + Math.cos(a) * r(52, 60), Math.sin(a) * r(52, 60), r(.8, 1.2), rnd()]); }

  /* maglev di atas jalan */
  const M = 128; for (const s of [-M, M]) { P.box(M * 2 + 3, .8, 1.8, GADING, 0, 8.6, s); P.box(1.8, .8, M * 2 + 3, GADING, s, 8.6, 0); N.box(M * 2, .12, .3, '#58e0d3', 0, 9.42, s); N.box(.3, .12, M * 2, '#58e0d3', s, 9.42, 0); for (const k of [-108, -44, 20, 84]) { /* bukan di tengah blok: di sana pintu masuk bangunan */ P.cyl(.5, .7, 8.7, GADING, k, 0, s, { seg: 10 }); P.cyl(.5, .7, 8.7, GADING, s, 0, k, { seg: 10 }); tambahKol(k, s, 1.2, 1.2, 8.7); tambahKol(s, k, 1.2, 1.2, 8.7); } }
  benda.kereta = [...Array(5)].map((_, i) => { const b = new Batch(); b.box(2.6, 2.5, 9, i === 0 || i === 4 ? TERA : GADING, 0, 0, 0); b.box(2.66, .9, 8, '#2b5561', 0, 1.1, 0); b.box(2.62, .3, 9.02, KUNING, 0, .4, 0); const m = b.mesh(mat.polos); scene.add(m); return m; });
  const posKereta = s => { const L = M * 2; s = ((s % (L * 4)) + L * 4) % (L * 4); const k = s / L | 0, u = s % L - M; return [[u, -M, Math.PI / 2], [M, u, 0], [-u, M, -Math.PI / 2], [-M, -u, Math.PI]][k]; };
  let sK = 0; anim.push(dt => { sK += dt * 24; benda.kereta.forEach((m, i) => { const [x, z] = posKereta(sK - i * 9.6), [x2, z2] = posKereta(sK - i * 9.6 + 3); m.position.set(x, 9.55, z); m.rotation.y = Math.atan2(x2 - x, z2 - z); }); });

  /* bidang miring */
  for (const [x, z, ax, arah] of [[GX, GZ + 38.5 - 7, 'x', 1], [40, 206, 'x', 1], [-206, 20, 'z', 1], [120, -206, 'x', -1]]) { const l = 9, w = 5, h = 2.4; RAMP.push({ x, z, ax, arah, l, w, h }); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(l, 0); s.lineTo(l, h); s.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2); const ry = ax === 'x' ? (arah > 0 ? 0 : Math.PI) : (arah > 0 ? -Math.PI / 2 : Math.PI / 2); P.add(g, '#ef8354', x, 0, z, { ry }); for (let k = 1; k < 4; k++) { const q = k * l / 4, dx = ax === 'x' ? q * arah : 0, dz = ax === 'z' ? q * arah : 0; N.box(.5, .06, w * .8, '#ffd36b', x + dx, h * k / 4, z + dz, { ry }); } }

  /* tumbuhan */
  for (let i = 0; i < 150; i++) { const s = rnd() * 4 | 0, u = r(-190, 190), v = r(203, 224), [x, z] = [[u, v], [u, -v], [v, u], [-v, u]][s]; if (Math.abs(z) < 12 && x > 0 || Math.abs(x) < 9 && z > 0) continue; if (s === 1) { if (Math.abs(((x + 96) % 48 + 48) % 48) > 6) semak.push([x, z, r(.7, 1.3), rnd()]); } else if (rnd() < .62) palem.push([x, z, r(.8, 1.3), rnd()]); else tan(x, z); }
  for (let i = 0; i < 60; i++) { const [x, z] = pusat(rnd() * 6 | 0, rnd() * 6 | 0), a = rnd() < .5; semak.push([x + (a ? r(-20, 20) : 22.6 * Math.sign(rnd() - .5)), z + (a ? 22.6 * Math.sign(rnd() - .5) : r(-20, 20)), r(.4, .7), rnd()]); }
  const dum = new THREE.Object3D(), inst = (geo, m, arr, fn, warna, cast = true) => { const im = new THREE.InstancedMesh(geo, m, arr.length); arr.forEach((p, i) => { dum.position.set(0, 0, 0); dum.rotation.set(0, 0, 0); dum.scale.setScalar(1); fn(dum, p, i); dum.updateMatrix(); im.setMatrixAt(i, dum.matrix); if (warna) im.setColorAt(i, C.set(warna(p, i))); }); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; };
  const HIJAU = ['#5fae5b', '#77bd5f', '#4c9a52', '#8cc763', '#e58f73', '#f2b84b'];
  const kayu = new THREE.MeshLambertMaterial({ color: '#8f6242' });
  const bt = new THREE.CylinderGeometry(.16, .26, 2.2, 6).translate(0, 1.1, 0), pin = new Batch(); pin.add(new THREE.IcosahedronGeometry(1.5, 1), '#fff', 0, 3.1, 0); pin.add(new THREE.IcosahedronGeometry(1.1, 1), '#fff', .9, 2.6, .3); pin.add(new THREE.IcosahedronGeometry(1, 1), '#fff', -.8, 2.7, -.4); const gp = pin.geo();
  pohon.forEach(p => tambahKol(p[0], p[1], .7, .7, 2.2));
  inst(bt, kayu, pohon, (o, p) => { o.position.set(p[0], .1, p[1]); o.scale.setScalar(p[2]); o.rotation.y = p[3] * 6; });
  benda.daun = inst(gp, mat.daun, pohon, (o, p) => { o.position.set(p[0], .1, p[1]); o.scale.setScalar(p[2]); o.rotation.y = p[3] * 6; }, p => HIJAU[p[3] < .93 ? p[3] * 4.3 | 0 : p[3] < .97 ? 4 : 5]);
  inst(new THREE.CylinderGeometry(.13, .24, 5.4, 6).translate(0, 2.7, 0), kayu, palem, (o, p) => { o.position.set(p[0], -.3, p[1]); o.rotation.set((p[3] - .5) * .25, p[3] * 6, .12); o.scale.setScalar(p[2]); });
  { const b = new Batch(); for (let i = 0; i < 8; i++) { const g = new THREE.PlaneGeometry(.75, 3.2, 1, 4).translate(0, 1.6, 0), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const y = q.getY(k); q.setX(k, q.getX(k) * (1 - Math.abs(y / 3.2 - .45) * 1.3)); q.setZ(k, -y * y * .14); } g.computeVertexNormals(); b.add(g, '#fff', 0, 0, 0, { rx: 1.25, ry: i * .785 }); } inst(b.geo(), mat.daunPalem, palem, (o, p) => { o.rotation.set((p[3] - .5) * .25, p[3] * 6, .12); o.scale.setScalar(p[2]); o.position.set(0, 5.4 * p[2], 0).applyEuler(o.rotation); o.position.x += p[0]; o.position.z += p[1]; o.position.y -= .3; }, p => HIJAU[p[3] * 4 | 0]); }
  inst(new THREE.IcosahedronGeometry(1, 1), mat.daun, semak, (o, p) => { o.position.set(p[0], .3, p[1]); o.scale.set(p[2] * 1.2, p[2], p[2] * 1.2); }, p => HIJAU[p[3] * 4 | 0], false);
  // tanaman kebun: tumbuh dari 0..1
  benda.sayur = inst(new THREE.ConeGeometry(.42, 1, 6).translate(0, .5, 0), mat.daun, benda.tanaman, o => o.scale.setScalar(.01), () => '#b99a5b');
  benda.tumbuh = f => { benda.tanaman.forEach((p, i) => { dum.position.set(p[0], p[1], p[2]); dum.rotation.set(0, p[3] * 6, (1 - f) * (p[3] - .5) * 1.6); const s = lerp(.38, 1.1 + p[3] * .3, f); dum.scale.set(s, s * lerp(.7, 1, f), s); dum.updateMatrix(); benda.sayur.setMatrixAt(i, dum.matrix); benda.sayur.setColorAt(i, C.set('#b99a5b').lerp(new THREE.Color(p[3] < .2 ? '#f0733f' : '#57b04f'), f)); }); benda.sayur.instanceMatrix.needsUpdate = true; benda.sayur.instanceColor.needsUpdate = true; }; benda.tumbuh(0);
  // tiang lampu jalan
  { const b = new Batch(); b.cyl(.09, .14, 5, '#3d5a60', 0, 0, 0, { seg: 7 }); b.box(.12, .12, 1.1, '#3d5a60', 0, 4.9, .4); inst(b.geo(), mat.polos, tiang, (o, p) => o.position.set(p[0], .1, p[1])); tiang.forEach(p => tambahKol(p[0], p[1], .3, .3, 5)); }
  benda.bohlam = inst(new THREE.SphereGeometry(.32, 8, 6), new THREE.MeshBasicMaterial({ color: '#cfd6d2' }), tiang, (o, p) => o.position.set(p[0], 5.05, p[1] + .8), null, false);
  // pendar malam
  { const g = new THREE.BufferGeometry(), pos = [], col = [], sz = []; for (const [x, y, z, w, s] of cahaya) { pos.push(x, y, z); C.set(w); col.push(C.r, C.g, C.b); sz.push(s); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.Float32BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, h: { value: 800 } }, vertexShader: 'attribute float sz; attribute vec3 color; varying vec3 c; uniform float h; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(220.,sz*h/-p.z*.55); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 c; uniform float k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.2); gl_FragColor=vec4(c*a*k*.75,a*k); }' }); const q = new THREE.Points(g, m); q.frustumCulled = false; scene.add(q); benda.pendar = q; }
  // lampu lalu lintas
  { const s = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) s.push([a * PITCH, b * PITCH]); const b = new Batch(); for (const [q, w] of [[-7.8, -7.8], [7.8, 7.8]]) { b.cyl(.1, .13, 4.4, '#33464b', q, 0, w, { seg: 7 }); b.box(.7, 1.1, .7, '#22333a', q, 4.2, w); } inst(b.geo(), mat.polos, s, (o, p) => o.position.set(p[0], 0, p[1])); s.forEach(p => { tambahKol(p[0] - 7.8, p[1] - 7.8, .4, .4, 5); tambahKol(p[0] + 7.8, p[1] + 7.8, .4, .4, 5); });
    const g2 = f => { const k = new Batch(); for (const q of [-7.8, 7.8]) for (const s of [-1, 1]) f ? k.bola(.24, '#fff', q, 4.75, q + s * .36, { seg: 8 }) : k.bola(.24, '#fff', q + s * .36, 4.75, q, { seg: 8 }); return k.geo(); }; const mk = f => inst(g2(f), new THREE.MeshBasicMaterial(), s, (o, p) => o.position.set(p[0], 0, p[1]), () => '#ffc93c', false); benda.lampuUS = mk(true); benda.lampuTB = mk(false); benda.simpang = s; }

  /* pemandangan jauh */
  const jauh = new Batch(), gunung = (x, z, R1, h, w) => { jauh.add(new THREE.ConeGeometry(R1, h, 9, 3), w, x, h / 2 - 8, z, { ry: x }); };
  gunung(-560, -640, 260, 230, '#5f8f7b'); jauh.add(new THREE.ConeGeometry(70, 62, 9), '#e9e3d6', -560, 191, -640, { ry: -560 }); gunung(-820, -420, 240, 130, '#74a38a'); gunung(-300, -840, 260, 110, '#74a38a'); gunung(640, -620, 200, 100, '#6f9f8d'); gunung(880, -300, 160, 70, '#7fae97'); gunung(-760, 380, 180, 80, '#7fae97'); gunung(500, 720, 220, 76, '#74a38a');
  scene.add(jauh.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { cast: false, recv: false }));

  const mk = (b, m, o) => { const q = b.mesh(m, o); scene.add(q); return q; };
  benda.fasad = mk(W, mat.jendela); mk(P, mat.polos); mk(J, mat.jalan, { cast: false }); mk(N, mat.neon, { cast: false, recv: false }); mk(K, mat.kaca, { cast: false, recv: false });

  /* air mancur */
  { const n = 160, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), v = [...Array(n)].map((_, i) => ({ s: benda.pancuran[i % 2], a: R(0, 6.28), u: R(1, 2.2), up: R(5, 7.5), t: R(0, 1.6) })); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const q = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dff9ff', size: .22, transparent: true, opacity: .85 })); q.frustumCulled = false; scene.add(q); anim.push(dt => { v.forEach((p, i) => { p.t += dt; const y = p.up * p.t - 7 * p.t * p.t; if (y < -p.s[1] + .5) p.t = 0; pos[i * 3] = p.s[0] + Math.cos(p.a) * p.u * p.t; pos[i * 3 + 1] = p.s[1] + y; pos[i * 3 + 2] = p.s[2] + Math.sin(p.a) * p.u * p.t; }); g.attributes.position.needsUpdate = true; }); }
  return benda;
}

export function catGedung(g, hex) {
  const a = benda.fasad.geometry.attributes.color; C.set(hex); g.warna = hex;
  for (const [s, n] of g.awal) for (let i = s; i < s + n; i++) a.setXYZ(i, C.r, C.g, C.b);
  a.needsUpdate = true;
}
export const gedungDekat = p => gedung.map(g => [Math.max(Math.abs(p.x - g.x) - g.w / 2, 0) + Math.max(Math.abs(p.z - g.z) - g.d / 2, 0), g]).sort((a, b) => a[0] - b[0])[0]?.[1];
export function tanamPohon(scene, x, z, s = 1) {
  const g = new THREE.Group(), b = new Batch(); b.cyl(.16, .26, 2.2, '#8f6242', 0, 0, 0, { seg: 6 }); b.add(new THREE.IcosahedronGeometry(1.5, 1), '#6fc05e', 0, 3.1, 0); b.add(new THREE.IcosahedronGeometry(1.1, 1), '#8ad06a', .9, 2.6, .3); b.add(new THREE.IcosahedronGeometry(1, 1), '#5fae5b', -.8, 2.7, -.4);
  g.add(b.mesh(mat.polos)); g.position.set(x, tanah(x, z), z); g.scale.setScalar(s); scene.add(g); return g;
}

/** Rute lewat jalan: daftar titik dari a ke b (persimpangan terdekat + BFS pada kisi). */
export function rute(a, b) {
  const r = ruteTengah(a, b), ar = (p, q) => { const x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  // geser ke lajur kiri (tiang maglev berdiri di garis tengah)
  return r.map((p, i) => { if (!i || i === r.length - 1) return p; const d = ar(r[i - 1], p), e = ar(p, r[i + 1]), s = Math.abs(d[0] * e[0] + d[1] * e[1]) > .9 ? .5 : 1; return [p[0] + (d[1] + e[1]) * 3.3 * s, p[1] - (d[0] + e[0]) * 3.3 * s]; });
}
function ruteTengah(a, b) {
  const kePulau = b[0] > 225 !== a[0] > 225, sn = v => clamp(Math.round(v / PITCH), -3, 3);
  const masuk = p => { if (p[0] > 225) return [[205, 0], [192, 0]]; const kx = sn(p[0]), kz = sn(p[1]); const dx = Math.abs(p[0] - kx * PITCH), dz = Math.abs(p[1] - kz * PITCH); return dx < dz ? [[kx * PITCH, clamp(p[1], -192, 192)]] : [[clamp(p[0], -192, 192), kz * PITCH]]; };
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 26 || (a[0] > 225 && b[0] > 225)) return [a, b];
  const A = masuk(a), B = masuk(b), p = A[A.length - 1], q = B[B.length - 1], out = [a, ...A];
  // jalan sejajar sumbu: belok di persimpangan yang membuat total jarak terpendek
  const padaX = s => Math.abs(s[1] / PITCH - Math.round(s[1] / PITCH)) < .01, kand = [];
  const ujung = s => { const o = []; if (padaX(s)) { const f = Math.floor(s[0] / PITCH); for (const k of [f, f + 1]) if (Math.abs(k) <= 3) o.push([k * PITCH, s[1]]); } if (Math.abs(s[0] / PITCH - Math.round(s[0] / PITCH)) < .01) { const f = Math.floor(s[1] / PITCH); for (const k of [f, f + 1]) if (Math.abs(k) <= 3) o.push([s[0], k * PITCH]); } return o; };
  if (p[0] === q[0] && !padaX(p) || p[1] === q[1] && padaX(p)) return kePulau || true ? [...out, ...B.slice().reverse(), b] : out;
  const d = (u, v) => Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]);
  for (const u of ujung(p)) for (const v of ujung(q)) kand.push([d(p, u) + d(u, v) + d(v, q), u, v]);
  kand.sort((x, y) => x[0] - y[0]); const [, u, v] = kand[0]; out.push(u); if (u[0] !== v[0] && u[1] !== v[1]) out.push([v[0], u[1]]); out.push(v, ...B.slice().reverse(), b);
  return out.filter((p, i, r) => !i || Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) > .5);
}
