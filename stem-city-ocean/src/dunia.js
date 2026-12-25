import * as THREE from 'three';
import { bag, gabung, bahan, mesh, salin, papan, buletCahaya, U, benih, clamp, lerp, smooth, damp, fbm, derau, sin, cos, abs, min, max, PI, exp, hypot, floor, sqrt } from './util.js';

// ---------- Bentuk dasar laut ----------
const PROFIL = [[-460, 7], [-224, 4.4], [-206, 2.6], [-194, .9], [-184, -.8], [-168, -2.6], [-140, -4.8], [-100, -8.5], [-50, -13], [0, -19], [40, -28], [80, -36], [150, -40], [190, -54], [230, -80], [275, -104], [320, -108], [380, -70], [460, -30]];
export const KUBAH = { x: 70, y: -38, z: 112, r: 27 };
export const PULAU = { x: 225, z: -30 };
const datar = (h, x, z, cx, cz, r, y) => lerp(y, h, smooth(r * .8, r * 1.5, hypot(x - cx, z - cz)));
// Permukaan yang diinjak harus sama persis dengan yang digambar, jadi tinggi dibaca dari kisi yang sama dengan jala dasar laut.
export const KISI = 260, LX = 960, LZ = 940; let kisi = null;
export function dasar(x, z) {
  if (!kisi) { kisi = new Float32Array((KISI + 1) ** 2); for (let j = 0; j <= KISI; j++) for (let i = 0; i <= KISI; i++) kisi[j * (KISI + 1) + i] = dasarMurni((i / KISI - .5) * LX, (j / KISI - .5) * LZ); }
  const a = clamp((x / LX + .5) * KISI, 0, KISI - 1e-3), b = clamp((z / LZ + .5) * KISI, 0, KISI - 1e-3), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * (KISI + 1) + i, A = kisi[k], B = kisi[k + KISI + 1], C = kisi[k + KISI + 2], E = kisi[k + 1];
  return u + v <= 1 ? A + u * (E - A) + v * (B - A) : C + (1 - u) * (B - C) + (1 - v) * (E - C);
}
function dasarMurni(x, z) {
  const zz = z + (z < -120 ? 7 * sin(x / 61) + 3 * sin(x / 19) : 9 * sin(x / 83));
  let i = 0; while (i < PROFIL.length - 2 && PROFIL[i + 1][0] < zz) i++;
  const [a, ya] = PROFIL[i], [b, yb] = PROFIL[i + 1], t = clamp((zz - a) / (b - a)); let h = lerp(ya, yb, t);
  const basah = smooth(-1, -7, h);
  h += (fbm(x * .035 + 9, z * .035) - .5) * 5.5 * basah + (derau(x * .13, z * .13) - .5) * 1.1 * basah;
  h = max(h, lerp(h, -24, smooth(230, 330, abs(x))) * (h < -24 ? 1 : 0) + (h < -24 ? 0 : h));
  const dk = hypot(x + 112, (z + 72) * 1.2); h += (1 - smooth(10, 62, dk)) * 3.2 * fbm(x * .09, z * .09);
  const dp = hypot(x - PULAU.x, z - PULAU.z); if (dp < 74) h = max(h, lerp(6.5, -30, smooth(9, 74, dp)));
  h = datar(h, x, z, KUBAH.x, KUBAH.z, 34, -38.1);
  h = datar(h, x, z, -180, 66, 24, -30);
  h = datar(h, x, z, -15, 292, 22, -106);
  if (h > -3.2 && h < .4 && x < -170 && z < -150) h = lerp(h, -.75, .75); // rawa bakau
  return h;
}
export const dalam = y => { const d = max(0, -y); return d <= 40 ? d : 40 + (d - 40) * 10; };   // meter yang ditampilkan
export const tekanan = y => 1 + dalam(y) / 10;
export const ombakDi = (x, z, t, k) => k * (sin(x * .08 + t * .9) * .22 + sin(z * .11 - t * 1.1 + x * .03) * .16 + sin((x + z) * .23 + t * 1.7) * .06);

// ---------- Tabrakan ----------
export const LANTAI = [], DINDING = [], TIANG = []; // lantai {x0,x1,z0,z1,y}, dinding + {y0,y1}, tiang {x,z,r,y0,y1}
export function tanah(x, z, y) { let h = dasar(x, z); for (const l of LANTAI) if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && y > l.y - .75 && l.y > h) h = l.y; return h; }
export function tabrak(p, r = .45, tinggi = 1.5) {
  for (const d of DINDING) {
    if (p.y + tinggi < d.y0 || p.y > d.y1 - .35 || p.x < d.x0 - r || p.x > d.x1 + r || p.z < d.z0 - r || p.z > d.z1 + r) continue;
    const a = p.x - d.x0 + r, b = d.x1 + r - p.x, c = p.z - d.z0 + r, e = d.z1 + r - p.z, m = min(a, b, c, e);
    if (m === a) p.x -= a; else if (m === b) p.x += b; else if (m === c) p.z -= c; else p.z += e;
  }
  for (const t of TIANG) { if (p.y + tinggi < t.y0 || p.y > t.y1) continue; const dx = p.x - t.x, dz = p.z - t.z, d = hypot(dx, dz) || .01, R = t.r + r; if (d < R) { p.x = t.x + dx / d * R; p.z = t.z + dz / d * R; } }
}

export function buatDunia(scene, mutu) {
  const D = { mat: {}, malam: [], anim: [] }, R = benih(33);
  // ---------- Terrain ----------
  {
    const g = new THREE.PlaneGeometry(LX, LZ, KISI, KISI); g.rotateX(-PI / 2); g.translate(0, 0, 0);
    const P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(), k = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i), h = dasar(x, z); P.setY(i, h);
      const n = fbm(x * .06, z * .06);
      if (h > 3.4) c.set('#8fc46a').lerp(k.set('#6fae58'), n); else if (h > .3) c.set('#f3dca6').lerp(k.set('#e7c888'), n);
      else if (h > -45) { c.set('#ead9ae').lerp(k.set('#b9b48e'), n * .9); if (n > .56) c.lerp(k.set('#8b8a74'), smooth(.56, .72, n) * .8); }
      else c.set('#77747c').lerp(k.set('#3d3c4a'), n);
      const dl = hypot(x - 125, z + 112); if (dl < 60 && h < -1) c.lerp(k.set('#8fa060'), .55 * (1 - smooth(25, 60, dl)));
      if (x < -170 && z < -140 && h < 3 && h > -4) c.lerp(k.set('#8a7a5c'), .7);
      C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
    const m = mesh(g, bahan({ kaustik: 1 }), false); m.name = 'dasar'; scene.add(m); D.dasar = m;
  }
  // ---------- Permukaan air ----------
  {
    const N = 192, data = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) data[j * N + i] = clamp(-dasar((i / (N - 1) - .5) * 960, (j / (N - 1) - .5) * 940) / 30) * 255;
    const tx = new THREE.DataTexture(data, N, N, THREE.RedFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
    const g = new THREE.PlaneGeometry(2600, 2600, mutu === 'rendah' ? 90 : 170, mutu === 'rendah' ? 90 : 170); g.rotateX(-PI / 2);
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) for (const [G2, S2] of [['getX', 'setX'], ['getZ', 'setZ']]) { const v = P[G2](i) / 1300; P[S2](i, Math.sign(v) * (abs(v) * .28 + abs(v) ** 3 * .72) * 1300); }
    const m = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { uT: U.uT, uH: { value: tx }, uOmbak: { value: 1 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color('#fff') }, uLangit: { value: new THREE.Color() }, uZenit: { value: new THREE.Color() }, uDangkal: { value: new THREE.Color('#3fe0cf') }, uDalam: { value: new THREE.Color('#0a5f86') }, uKabut: { value: new THREE.Color() }, uTebal: { value: .001 }, uTerang: { value: 1 }, uBio: { value: 0 }, uBawah: { value: 0 } },
      vertexShader: `uniform float uT,uOmbak; varying vec3 vW;
        void main(){ vec4 w=modelMatrix*vec4(position,1.); w.y+=uOmbak*(sin(w.x*.08+uT*.9)*.22+sin(w.z*.11-uT*1.1+w.x*.03)*.16+sin((w.x+w.z)*.23+uT*1.7)*.06); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uT,uOmbak,uTebal,uTerang,uBio,uBawah; uniform sampler2D uH; uniform vec3 uSun,uSunC,uLangit,uZenit,uDangkal,uDalam,uKabut; varying vec3 vW;
        float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
        void main(){
          vec3 V=cameraPosition-vW; float L=length(V); V/=L; vec2 p=vW.xz; float e=.35, pudar=1./(1.+L*.012);
          #define F(q) (n2(q*.32+uT*vec2(.35,.22))+.6*n2(q*.75-uT*vec2(.4,.5))+.3*n2(q*1.7+uT*vec2(.7,-.6)))
          float a=F(p),b=F(p+vec2(e,0)),c=F(p+vec2(0,e)); vec3 N=normalize(vec3((a-b)*.62*pudar*(.5+.5*uOmbak),e,(a-c)*.62*pudar*(.5+.5*uOmbak)));
          vec2 uv=vec2(p.x/960.+.5,p.y/940.+.5); float d=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?1.:texture2D(uH,uv).r;
          if(uBawah<.5){
            float fr=pow(1.-max(dot(N,V),0.),4.); vec3 Rf=reflect(-V,N);
            vec3 langit=mix(uLangit,uZenit,clamp(Rf.y*1.3,0.,1.));
            vec3 air=mix(uDangkal,uDalam,smoothstep(.02,.75,d))*uTerang; air+=uDangkal*.12*(a-.9)*uTerang;
            vec3 col=mix(air,langit,.12+.75*fr); float kilau=pow(max(dot(Rf,uSun),0.),220.)+.25*pow(max(dot(Rf,uSun),0.),40.); col+=uSunC*kilau;
            float buih=smoothstep(.055,.0,d)*step(.002,d)*smoothstep(.35,.7,n2(p*1.1+uT*.4)+.35*sin(uT*1.2+d*160.)); col=mix(col,vec3(.98)*max(uTerang,.35),buih*.9);
            col+=vec3(.1,.75,1.)*uBio*pow(n2(p*2.2+uT*.6),5.)*2.2*(1.-uTerang*.8);
            float k=1.-exp(-uTebal*uTebal*L*L); gl_FragColor=vec4(mix(col,uKabut,k),mix(mix(.62,.96,smoothstep(0.,.5,d)),1.,max(k,fr)));
          } else {
            float s=abs(dot(normalize(N*vec3(1.6,1.,1.6)),V)); vec3 col=mix(uKabut*1.15,mix(uDangkal,vec3(1.),.45)*uTerang,smoothstep(.6,.82,s));
            col+=uSunC*pow(max(dot(-V,uSun),0.),60.)*.8; float k=1.-exp(-uTebal*uTebal*L*L); gl_FragColor=vec4(mix(col,uKabut,k),1.);
          }
          #include <colorspace_fragment>
        }`
    });
    D.air = new THREE.Mesh(g, m); D.air.frustumCulled = false; D.air.renderOrder = 5; scene.add(D.air);
  }
  // ---------- Langit ----------
  {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uMalam: { value: 0 }, uAwan: { value: .4 }, uT: U.uT, uPelangi: { value: 0 } },
      vertexShader: 'varying vec3 v; void main(){ v=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `uniform vec3 uA,uB,uSun,uSunC; uniform float uMalam,uAwan,uT,uPelangi; varying vec3 v;
        float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec3 d=normalize(v); float y=max(d.y,0.); vec3 c=mix(uA,uB,pow(y,.55));
          float s=max(dot(d,uSun),0.); c+=uSunC*(smoothstep(.9988,.9994,s)*1.4+pow(s,90.)*.3+pow(s,8.)*.12);
          if(uMalam>.01){ vec2 q=d.xz/(d.y+.35)*70.; float st=step(.985,h1(floor(q)))*smoothstep(.12+.24*h1(floor(q)+7.),.02,length(fract(q)-.5)); c+=vec3(.9,.95,1.)*st*uMalam*.8*smoothstep(.02,.2,d.y); }
          vec2 q=d.xz/(d.y+.12)*1.4+uT*.006; float f=n2(q)*.55+n2(q*2.3)*.3+n2(q*5.)*.15; float w=smoothstep(1.-uAwan*.72,1.12-uAwan*.45,f)*smoothstep(.02,.22,d.y); c=mix(c,mix(vec3(1.),uA,.25+.45*uAwan*uAwan)*(1.-.82*uMalam),w*.85);
          float r=acos(clamp(dot(d,normalize(vec3(-uSun.x,-.18,-uSun.z))),-1.,1.)); float b=(r-.68)/.09; if(b>0.&&b<1.) c+=uPelangi*.42*smoothstep(0.,.05,d.y)*(.5+.5*cos(6.283*(vec3(.0,.33,.67)-b*.82+.05)))*smoothstep(0.,.15,b)*smoothstep(1.,.85,b);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` });
    D.langit = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), m); D.langit.frustumCulled = false; D.langit.renderOrder = -10; scene.add(D.langit);
  }
  // ---------- Cahaya ----------
  D.hemi = new THREE.HemisphereLight('#fff', '#a98', 1.2); D.sun = new THREE.DirectionalLight('#fff', 2.4); D.sun.castShadow = mutu !== 'rendah';
  D.sun.shadow.mapSize.set(mutu === 'tinggi' ? 2048 : 1024, mutu === 'tinggi' ? 2048 : 1024); Object.assign(D.sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190 }); D.sun.shadow.bias = -.0012; D.sun.shadow.normalBias = .05;
  scene.add(D.hemi, D.sun, D.sun.target);

  const V = bahan(), G = (a, x = 0, y = 0, z = 0) => { const m = mesh(gabung(a), V); m.position.set(x, y, z); scene.add(m); return m; };
  D.mat.V = V;
  const nyala = (geo, warna, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#17303c', emissive: warna, emissiveIntensity: 0 })); m.position.set(x, y, z); scene.add(m); D.malam.push(m.material); return m; };

  // ---------- Kapal Nusa Biru ----------
  {
    const P = '#f7fbfa', N = '#0f4c6b', O = '#ff6b57', K = '#d9a066', a = [];
    const lamb = (z, l, w) => { a.push(bag('rb', [l, 3.4, w, .9, 3], (x, y) => y < -.4 ? '#c8463a' : y < .1 ? P : N, [0, .6, z])); a.push(bag('cone', [w * .5, 7, 14], N, [l / 2 + 2.6, .85, z], [0, 0, -PI / 2], [1.0, 1, 1])); };
    lamb(0, 42, 6); lamb(-6.2, 24, 2); lamb(6.2, 24, 2);
    a.push(bag('box', [42, .3, 14.4], K, [0, 2.45, 0])); for (let i = -20; i < 21; i += 1.4) a.push(bag('box', [.06, .02, 14.2], '#b98350', [i, 2.61, 0]));
    a.push(bag('box', [42.4, .35, .3], O, [0, 2.45, -7.3]), bag('box', [42.4, .35, .3], O, [0, 2.45, 7.3]));
    for (const z of [-7, 7]) { for (let i = -20; i <= 20; i += 2.5) a.push(bag('cyl', [.05, .05, 1.1, 6], P, [i, 3.1, z])); a.push(bag('box', [41, .09, .09], P, [0, 3.65, z]), bag('box', [41, .05, .05], P, [0, 3.2, z])); }
    for (let z = -7; z <= 7; z += 2) a.push(bag('cyl', [.05, .05, 1.1, 6], P, [20.8, 3.1, z])); a.push(bag('box', [.09, .09, 14], P, [20.8, 3.65, 0]));
    // anjungan
    a.push(bag('rb', [13, 3.4, 8, .5, 3], P, [6, 4.3, 0]), bag('rb', [9, 2.7, 6.6, .6, 3], P, [6.8, 7.3, 0]), bag('box', [13.4, .22, 8.6], O, [6, 6.05, 0]), bag('box', [9.8, .22, 7.4], O, [6.8, 8.7, 0]));
    for (let i = 0; i < 4; i++) a.push(bag('box', [2, .06, 3], '#17425c', [3.6 + i * 2.15, 8.86, -1.7]), bag('box', [2, .06, 3], '#17425c', [3.6 + i * 2.15, 8.86, 1.7]));
    a.push(bag('cyl', [.12, .2, 5, 8], P, [9, 11, 0]), bag('sph', [.8, 16, 12], P, [9, 13.6, 0]), bag('box', [.1, .1, 3], O, [9, 11.8, 0]), bag('cyl', [.5, .7, .9], P, [5, 9.3, 1.8]));
    a.push(bag('box', [.1, 2.2, 1.2], N, [-.55, 3.75, 0])); // pintu
    // derek buritan
    a.push(bag('cyl', [.5, .7, 1.4], O, [-15.5, 3.3, 5]), bag('box', [.45, 6, .45], O, [-16.6, 6.1, 5], [0, 0, .45]), bag('box', [5, .4, .4], O, [-19.8, 8.7, 5]), bag('cyl', [.03, .03, 5, 5], N, [-21.6, 6.1, 5]));
    // kotak alat, tabung selam, pelampung
    a.push(bag('rb', [2, 1, 1.3, .12], '#12b5a6', [-8, 3.1, -5.6]), bag('rb', [1.3, .8, 1.1, .12], '#ffc94a', [-10, 3, -5.7])); for (let i = 0; i < 5; i++) a.push(bag('cap', [.18, .7], i % 2 ? '#ffc94a' : '#ff6b57', [-12 + i * .5, 3.2, -6.3]));
    a.push(bag('tor', [.5, .13], O, [-1, 3.9, 7.12]), bag('tor', [.5, .13], O, [-13, 3.9, -7.12]));
    // tangga dan geladak selam
    a.push(bag('box', [6, .3, 9], K, [-24, .45, 0]), bag('box', [6.2, .3, .25], O, [-24, .45, -4.5]), bag('box', [6.2, .3, .25], O, [-24, .45, 4.5]), bag('box', [1, .3, 3], K, [-20.6, 1.9, 0]), bag('box', [1, .3, 3], K, [-21.4, 1.3, 0]));
    G(a); D.kapalStrip = null;
    nyala(gabung([-1, 1].flatMap(s => [bag('box', [11, .9, .1], '#fff', [6.2, 4.7, s * 4.0]), bag('box', [8, 1.1, .1], '#fff', [6.8, 7.4, s * 3.32])]).concat(bag('box', [.1, 1.2, 5.6], '#fff', [11.36, 7.4, 0]))), '#ffe2a0');
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.8), new THREE.MeshBasicMaterial({ map: papan('NUSA BIRU', { bg: '#0f4c6b', lebar: 640 }), transparent: true })); nm.position.set(-8, 1.35, 7.26); scene.add(nm); const n2 = nm.clone(); n2.rotation.y = PI; n2.position.z = -7.26; scene.add(n2);
    LANTAI.push({ x0: -21, x1: 21.2, z0: -7.3, z1: 7.3, y: 2.6 }, { x0: -27, x1: -21.8, z0: -4.6, z1: 4.6, y: .6 }, { x0: -22, x1: -21, z0: -4.6, z1: 4.6, y: 1.55 });
    DINDING.push({ x0: -.5, x1: 12.5, z0: -4, z1: 4, y0: 2.6, y1: 8.8 }, { x0: -21, x1: 24, z0: -7, z1: 7, y0: -1.1, y1: 2.45 }, { x0: 20.7, x1: 21.3, z0: -7.3, z1: 7.3, y0: 2.6, y1: 3.9 }, { x0: -20.5, x1: 21, z0: 6.95, z1: 7.35, y0: 2.6, y1: 3.75 }, { x0: -20.5, x1: 21, z0: -7.35, z1: -6.95, y0: 2.6, y1: 3.75 });
    TIANG.push({ x: -15.5, z: 5, r: .8, y0: 2.6, y1: 5 });
    D.radar = mesh(gabung([bag('box', [2.6, .3, .2], O)])); D.radar.material = V; D.radar.position.set(9, 12.6, 0); scene.add(D.radar); D.anim.push(t => D.radar.rotation.y = t * 1.5);
  }
  // ---------- Kota di pantai ----------
  {
    const a = [], j = [], teal = '#1c8f8a', atap = ['#e07a4a', '#d9644a', '#cf7a3a'], din = ['#f3ead7', '#dff0ea', '#f6d9c6', '#d7e6ef', '#efe2f0'];
    a.push(bag('box', [560, .12, 11], '#56616b', [0, 4.62, -243])); for (let x = -270; x < 270; x += 9) a.push(bag('box', [4, .02, .25], '#f4f0e0', [x, 4.7, -243]));
    a.push(bag('box', [560, .16, 5], '#e9ddc4', [0, 4.6, -234.5]), bag('box', [560, .16, 5], '#e9ddc4', [0, 4.6, -251.5]));
    LANTAI.push({ x0: -280, x1: 280, z0: -254, z1: -232, y: 4.68 });
    const gedung = (x, z, w, d, n, i) => {
      const h = n * 3.1; a.push(bag('box', [w, h, d], din[i % 5], [x, 4.4 + h / 2, z]));
      for (let k = 0; k < n; k++) { j.push(bag('box', [w - 1.4, 1.35, .12], '#fff', [x, 4.4 + k * 3.1 + 1.8, z + d / 2 + .02])); j.push(bag('box', [.12, 1.35, d - 1.4], '#fff', [x + (x > 0 ? -1 : 1) * (w / 2 + .02), 4.4 + k * 3.1 + 1.8, z])); if (k) a.push(bag('box', [w + .7, .22, d + .7], k % 3 === 0 ? '#7fb765' : '#ffffff', [x, 4.4 + k * 3.1, z])); }
      const y = 4.4 + h; if (i % 3 === 0) { a.push(bag('cone', [w * .82, 4, 4], atap[i % 3 + (i % 2)], [x, y + 2, z], [0, PI / 4, 0])); } else if (i % 3 === 1) { a.push(bag('box', [w + 1, .4, d + 1], '#6aa84f', [x, y + .2, z])); for (let k = 0; k < 4; k++) a.push(bag('ico', [1.1, 1], '#4f9a4a', [x + (R() - .5) * w * .7, y + 1, z + (R() - .5) * d * .7])); } else a.push(bag('hem', [w * .42], '#8fd9d2', [x, y, z]), bag('cyl', [.1, .1, 5, 6], '#fff', [x, y + w * .42 + 2, z]));
      DINDING.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: y });
    };
    let i = 0; for (let x = -235; x <= 240; x += 25 + R() * 6) gedung(x, -263, 13 + R() * 5, 12, 2 + floor(R() * 4), i++);
    for (let x = -260; x <= 260; x += 22 + R() * 9) gedung(x, -292, 14 + R() * 6, 14, 5 + floor(R() * 8), i++);
    // menara Inti Nusa di kejauhan, benang merah dari seri terdahulu
    a.push(bag('cyl', [2.4, 5, 62, 16], '#f3ead7', [18, 35, -322]), bag('cyl', [8, 5, 5, 18], '#e07a4a', [18, 64, -322]), bag('cyl', [5.5, 8, 4, 18], '#1c8f8a', [18, 69, -322]), bag('cone', [2, 14, 10], '#f7fbfa', [18, 78, -322])); j.push(bag('cyl', [7.6, 7.6, 1.6, 18], '#fff', [18, 67.2, -322]));
    // promenade: pohon kelapa, payung, bangku, lampu
    const kelapa = (x, z, y = dasar(x, z), s = 1) => { for (let k = 0; k < 5; k++) a.push(bag('cyl', [.17 * s, .22 * s, 1.5 * s, 7], k % 2 ? '#a57c52' : '#94693f', [x + k * k * .05 * s, y + (.7 + k * 1.4) * s, z])); for (let k = 0; k < 7; k++) { const t = k / 7 * PI * 2; a.push(bag('cone', [.55 * s, 3.4 * s, 4], k % 2 ? '#4f9a4a' : '#63b356', [x + (.9 + cos(t) * 1.4) * s, y + 6.9 * s, z + sin(t) * 1.4 * s], [0, -t, -PI / 2 - .35], [1, 1, .25])); } for (let k = 0; k < 3; k++) a.push(bag('sph', [.24 * s, 8, 6], '#7a5230', [x + (.9 + cos(k * 2) * .3) * s, y + 6.6 * s, z + sin(k * 2) * .3 * s])); };
    for (let k = 0; k < 22; k++) kelapa(-255 + k * 24 + R() * 8, -226 + R() * 6); for (const [x, z] of [[212, -38], [236, -44], [240, -16], [214, -16]]) kelapa(x, z, undefined, .9);
    const wr = ['#ff6b57', '#ffc94a', '#12b5a6', '#ff8fa3']; for (let k = 0; k < 9; k++) { const x = -20 + k * 15 + R() * 5, z = -203 + R() * 5, y = dasar(x, z); a.push(bag('cyl', [.06, .06, 2.6, 6], '#fff', [x, y + 1.2, z]), bag('cone', [1.8, .8, 10], (X, Y, Z) => floor((Math.atan2(Z - z, X - x) + PI) / (PI / 5)) % 2 ? '#fff' : wr[k % 4], [x, y + 2.7, z]), bag('rb', [.9, .15, 2.1, .06], wr[(k + 1) % 4], [x + 1.4, y + .2, z])); }
    for (let k = 0; k < 26; k++) { const x = -250 + k * 20; a.push(bag('cyl', [.08, .11, 4.4, 7], '#2a4450', [x, 6.8, -231.6])); j.push(bag('sph', [.34, 10, 8], '#fff', [x, 9.1, -231.6])); }
    // sarang penyu
    for (const [x, z] of [[33, -200], [44, -201], [41, -194]]) { const y = dasar(x, z); a.push(bag('tor', [.9, .07, 5, 18], '#ffffff', [x, y + .06, z], [PI / 2, 0, 0]), bag('sph', [.75, 10, 6], '#e8cd93', [x, y - .1, z], [0, 0, 0], [1, .4, 1]), bag('box', [.6, .4, .05], '#12b5a6', [x + 1, y + .8, z]), bag('cyl', [.03, .03, .8, 5], '#8a6a45', [x + 1, y + .4, z])); }
    // dermaga
    a.push(bag('box', [5, .3, 56], '#c08a56', [-60, 1.25, -178]), bag('box', [22, .3, 6], '#c08a56', [-60, 1.25, -152])); for (let z = -204; z < -150; z += 6) for (const s of [-2.2, 2.2]) a.push(bag('cyl', [.22, .22, 9, 8], '#7c5a3a', [-60 + s, -2.6, z])); for (let x = -70; x < -48; x += 5) a.push(bag('cyl', [.22, .22, 9, 8], '#7c5a3a', [x, -2.6, -149.4]));
    LANTAI.push({ x0: -62.5, x1: -57.5, z0: -206, z1: -150, y: 1.4 }, { x0: -71, x1: -49, z0: -155, z1: -149, y: 1.4 }); TIANG.push({ x: -68, z: -152, r: .5, y0: 1, y1: 3 });
    a.push(bag('rb', [1.2, 1.2, 1.2, .1], '#e07a4a', [-68, 2, -152])); // perahu nelayan
    for (const [x, z, w] of [[-74, -168, '#12b5a6'], [-46, -160, '#ff6b57'], [-78, -146, '#ffc94a']]) a.push(bag('sph', [1, 14, 8], (X, Y) => Y > .15 ? '#fff' : w, [x, .1, z], [0, .3, 0], [1.1, .7, 3.6]), bag('cyl', [.06, .06, 6, 5], '#8a6a45', [x, .9, z], [0, 0, PI / 2]), bag('cap', [.16, 5], w, [x - 2.6, .1, z], [PI / 2, 0, 0]), bag('cap', [.16, 5], w, [x + 2.6, .1, z], [PI / 2, 0, 0]));
    // mercusuar
    { const { x, z } = PULAU, y = dasar(x, z); for (let k = 0; k < 6; k++) a.push(bag('cyl', [2.5 - k * .22, 2.72 - k * .22, 3.4, 18], k % 2 ? '#ffffff' : '#ff6b57', [x, y + 1.7 + k * 3.4, z])); a.push(bag('cyl', [2.1, 2.1, .4, 18], '#0f4c6b', [x, y + 20.6, z]), bag('cone', [1.7, 1.8, 14], '#0f4c6b', [x, y + 24.3, z])); j.push(bag('cyl', [1.2, 1.2, 2.6, 14], '#fff', [x, y + 22.1, z])); TIANG.push({ x, z, r: 2.7, y0: y - 2, y1: y + 20 }); a.push(bag('rb', [5, 3, 4, .15], '#f3ead7', [x + 7, dasar(x + 7, z + 3) + 1.4, z + 3]), bag('cone', [4, 2, 4], '#e07a4a', [x + 7, dasar(x + 7, z + 3) + 3.9, z + 3], [0, PI / 4, 0])); DINDING.push({ x0: x + 4.5, x1: x + 9.5, z0: z + 1, z1: z + 5, y0: 0, y1: 10 }); }
    const m = G(a); m.castShadow = false; nyala(gabung(j), '#ffdf9a'); D.mat.kota = V;
  }
  // ---------- Bakau ----------
  { const a = []; for (let k = 0; k < 46; k++) { const x = -285 + R() * 100, z = -200 + R() * 42, h = dasar(x, z); if (h > 1.4 || h < -2) continue; const s = .8 + R() * .7; a.push(bag('cyl', [.16 * s, .22 * s, 3 * s, 6], '#7b5b41', [x, h + 3 * s, z])); for (let q = 0; q < 6; q++) { const t = q / 6 * 6.28 + R(); a.push(bag('cyl', [.05, .07, 2.4 * s, 5], '#8a6748', [x + cos(t) * .7 * s, h + .9 * s, z + sin(t) * .7 * s], [sin(t) * .6, 0, -cos(t) * -.6])); } for (let q = 0; q < 4; q++) a.push(bag('ico', [1.3 * s, 1], q % 2 ? '#3f8f4f' : '#57a75a', [x + (R() - .5) * 2 * s, h + (4.4 + R()) * s, z + (R() - .5) * 2 * s])); } G(a); }

  // ---------- Kehidupan dasar laut ----------
  const kali = mutu === 'rendah' ? .5 : mutu === 'sedang' ? .8 : 1.15;
  const matKarang = D.mat.karang = bahan({ kaustik: 1, pucat: 1 });
  {
    const cab = []; for (let i = 0; i < 9; i++) { const t = i / 9 * 6.28, r = .16 + (i % 3) * .1; cab.push(bag('cyl', [.05, .1, .7 + (i % 3) * .22, 6], (x, y) => y > .62 ? '#ffffff' : '#d8d8d8', [cos(t) * r, .4, sin(t) * r], [sin(t) * .55, 0, -cos(t) * .55])); }
    const bentuk = [gabung(cab), gabung([bag('ico', [.55, 3], (x, y, z) => sin(x * 26 + sin(z * 17) * 2) > 0 ? '#ffffff' : '#b9b9b9', [0, .22, 0], [0, 0, 0], [1, .72, 1])]),
      gabung([bag('cyl', [.14, .22, .55, 8], '#cfcfcf', [0, .27, 0]), bag('cyl', [1, .3, .22, 14], '#ffffff', [0, .6, 0])]),
      gabung([0, 1, 2, 3, 4].map(i => bag('cyl', [.16, .12, .6 + i * .16, 9, true], (x, y) => y > .55 ? '#ffffff' : '#cccccc', [cos(i * 1.3) * .28, .35 + i * .06, sin(i * 1.3) * .28], [sin(i) * .15, 0, cos(i) * .15]))),
      gabung([...Array(9)].map((_, i) => bag('cyl', [.02, .035, 1.1, 5], '#ffffff', [(i - 4) * .1, .52, 0], [0, 0, -(i - 4) * .13])).concat([.35, .6, .85].map(y => bag('box', [.9 * y + .2, .025, .03], '#eeeeee', [0, y, 0]))))];
    const wr = ['#ff6b57', '#ff8fa3', '#ffb03a', '#b05cff', '#3fd0c0', '#ff5fa8', '#ffe066', '#6f8bff', '#8fe36a'], L = bentuk.map(() => []);
    let n = 0, coba = 0; while (n < 620 * kali && coba++ < 9000) {
      const pusat = R() < .62, x = pusat ? -112 + (R() - .5) * 130 : (R() - .5) * 560, z = pusat ? -72 + (R() - .5) * 96 : -150 + R() * 260, h = dasar(x, z); if (h > -2.6 || h < -36) continue; if (hypot(x - KUBAH.x, z - KUBAH.z) < 33 || (abs(x) < 26 && abs(z) < 10)) continue;
      if (fbm(x * .07 + 3, z * .07) < (pusat ? .42 : .6)) continue; const i = floor(R() * 5), s = (.7 + R() * 1.5) * (pusat ? 1.25 : 1); L[i].push({ p: [x, h - .08, z], r: R() * 6, s, c: wr[floor(R() * wr.length)] }); n++;
    }
    L.forEach((l, i) => { const m = salin(bentuk[i], matKarang, l); m.frustumCulled = false; scene.add(m); });
    D.bentukKarang = bentuk; D.warnaKarang = wr;
    // anemon
    const an = gabung([bag('cyl', [.3, .36, .25, 10], '#c77bd6', [0, .1, 0]), ...[...Array(16)].map((_, i) => bag('cap', [.045, .5, 3, 6], (x, y) => y > .55 ? '#fff3b0' : '#ff9ecf', [cos(i * 2.4) * .06 * sqrt(i), .45, sin(i * 2.4) * .06 * sqrt(i)], [sin(i * 2.4) * .3, 0, -cos(i * 2.4) * .3]))]);
    D.anemon = []; for (let k = 0; k < 22; k++) { const x = -112 + (R() - .5) * 90, z = -72 + (R() - .5) * 70; D.anemon.push({ p: [x, dasar(x, z), z], r: R() * 6, s: 1.1 + R() * .8 }); } const am = salin(an, bahan({ gerak: 'lambai', kaustik: 1 }), D.anemon); am.frustumCulled = false; scene.add(am);
    // batu
    const bt = []; for (let k = 0; k < 260; k++) { const x = (R() - .5) * 700, z = -150 + R() * 480, h = dasar(x, z); if (h > -1.5 || hypot(x - KUBAH.x, z - KUBAH.z) < 34 || (abs(x) < 26 && abs(z) < 10)) continue; bt.push({ p: [x, h - .2, z], r: R() * 6, rx: R(), s: [.5 + R() * 2, .4 + R() * 1.6, .5 + R() * 2], c: h < -45 ? '#6b6878' : '#a39a86' }); } const bm = salin(gabung([bag('ico', [1, 1], (x, y) => y > .5 ? '#ffffff' : '#c9c9c9')]), bahan({ kaustik: 1, keping: 1 }), bt); bm.frustumCulled = false; scene.add(bm);
    // lamun
    const lm = [], hl = gabung([0, 1, 2, 3].map(i => bag('box', [.07, 1.1, .02], (x, y) => y > .7 ? '#a9d65c' : '#4f9a4a', [cos(i * 1.7) * .13, .5, sin(i * 1.7) * .13], [.1 * sin(i), i, .12 * cos(i)]))); for (let k = 0; k < 3000 * kali; k++) { const t = R() * 6.28, r = sqrt(R()) * 52, x = 125 + cos(t) * r * 1.2, z = -112 + sin(t) * r, h = dasar(x, z); if (h > -1.6 || h < -16) continue; lm.push({ p: [x, h - .1, z], r: R() * 6, s: [1.3, .8 + R() * 1.1, 1.3] }); } const lmm = salin(hl, bahan({ gerak: 'lambai', kaustik: 1, sisi: 1 }), lm); lmm.frustumCulled = false; scene.add(lmm);
  }
  // ---------- Kapal karam ----------
  {
    const a = [], kr = (x, y, z) => derau(x * 1.7, y * 1.7 + z) > .55 ? '#7a4a34' : '#4d5a5c'; a.push(bag('cyl', [4.6, 3, 7, 18, true], kr, [0, 2, 0], [0, 0, PI / 2], [1, 1, 1]));
    a.length = 0; for (let k = 0; k < 9; k++) if (k !== 4) a.push(bag('tor', [4.4 - abs(k - 4) * .28, .28, 6, 16, PI], kr, [-16 + k * 4, 4.6, 0], [0, PI / 2, PI]));
    a.push(bag('box', [15, 6, .35], kr, [-9, 3.2, -4]), bag('box', [15, 4, .35], kr, [-9, 2, 4]), bag('box', [13, 6, .35], kr, [10, 3.2, -3.8]), bag('box', [6, 5, .35], kr, [13, 2.6, 3.8]), bag('box', [16, .35, 8], kr, [-9, 5.8, 0]), bag('box', [12, .35, 7.4], kr, [10.5, 5.8, 0]), bag('rb', [6, 4.4, 5.6, .3], kr, [-9, 8, 0]), bag('cyl', [.9, .9, 4.6, 12], '#8a3f33', [-8, 12, 0], [0, 0, .18]), bag('cone', [4, 8, 14], kr, [21.5, 3.6, 0], [0, 0, -PI / 2], [1, 1, .9]), bag('cyl', [.16, .2, 10, 8], kr, [10, 10, 0], [0, 0, -.35]), bag('tor', [1.1, .14, 6, 16], '#6b5a44', [4, 1.2, 7], [PI / 2.4, 0, 0]));
    const m = G(a, -180, -30.4, 62); m.rotation.set(.16, .3, .05); m.material = bahan({ kaustik: 1 }); DINDING.push({ x0: -198, x1: -162, z0: 57, z1: 67, y0: -32, y1: -23.6 });
    for (let k = 0; k < 30; k++) { /* karang di bangkai */ } const l = []; for (let k = 0; k < 26; k++) l.push({ p: [-196 + R() * 34, -24.2 + R() * .5, 58 + R() * 8], r: R() * 6, s: .6 + R(), c: D.warnaKarang[k % 9] }); scene.add(salin(D.bentukKarang[0], matKarang, l));
  }
  // ---------- Kubah Palapa ----------
  {
    const { x, y, z, r } = KUBAH, a = []; a.push(bag('cyl', [r + 1.5, r + 3, 1.6, 40], '#dfe9ea', [0, -.75, 0]), bag('tor', [r + .3, .7, 8, 48], '#ff6b57', [0, .1, 0], [PI / 2, 0, 0])); for (let i = 0; i < 12; i++) { const t = i / 12 * PI * 2; a.push(bag('tor', [r + .1, .16, 5, 24, PI / 2], '#ffffff', [0, 0, 0], [0, t, 0])); }
    a.push(bag('cyl', [6, 6, .1, 30], '#bfe6df', [0, .1, 0]), bag('cyl', [16, 16, .06, 36], '#eef5f2', [0, .08, 0]));
    // rumah siput dan taman
    for (const [i, t] of [[0, .8], [1, 2.1], [2, 3.7], [3, 5.2]]) { const X = cos(t) * 15, Z = sin(t) * 15, w = ['#ff8fa3', '#ffc94a', '#8fd9d2', '#b9a5ff'][i]; a.push(bag('cyl', [3.4, 3.6, 3, 18], '#ffffff', [X, 1.5, Z]), bag('hem', [3.6, 18, 8], w, [X, 3, Z]), bag('tor', [3.55, .16, 6, 24], '#0f4c6b', [X, 3, Z], [PI / 2, 0, 0]), bag('cap', [.5, 1], '#0f4c6b', [X - cos(t) * 3.4, 1.1, Z - sin(t) * 3.4])); TIANG.push({ x: x + X, z: z + Z, r: 3.7, y0: y - 1, y1: y + 7 }); }
    for (let i = 0; i < 14; i++) { const t = i / 14 * 6.28 + .2, X = cos(t) * 22, Z = sin(t) * 22; a.push(bag('cyl', [.18, .26, 1.8, 6], '#94693f', [X, .9, Z]), bag('ico', [1.4, 1], i % 2 ? '#57a75a' : '#7cc46a', [X, 2.7, Z])); }
    for (let i = 0; i < 6; i++) a.push(bag('rb', [2.6, .5, .9, .1], '#c08a56', [-7 + i * 2.8, .35, 8.6]), bag('sph', [.4, 8, 6], '#6fce66', [-7.5 + i * 2.8, .8, 8.6], [0, 0, 0], [1.6, 1, 1]));
    G(a, x, y, z);
    D.tabungAlga = nyala(gabung([...Array(6)].map((_, i) => bag('cap', [.7, 3.6, 4, 12], '#fff', [cos(.35 + i * .22 + 4.2) * 11.2, 2.6, sin(.35 + i * .22 + 4.2) * 11.2]))), '#5dff8a', x, y, z); D.malam.pop(); D.tabungAlga.material.color.set('#2d8f4d'); D.tabungAlga.material.emissiveIntensity = .15; TIANG.push({ x: x + cos(4.9) * 11.2, z: z + sin(4.9) * 11.2, r: 2, y0: y, y1: y + 5 });
    D.lampuKubah = nyala(gabung([...Array(10)].map((_, i) => bag('sph', [.4, 10, 8], '#fff', [cos(i / 10 * 6.28) * 18.6, 4.4, sin(i / 10 * 6.28) * 18.6])).concat(bag('cyl', [1, 1.6, 9, 12], '#fff', [0, 4.5, 0]))), '#9ff6ff', x, y, z); D.malam.pop(); D.lampuKubah.material.emissiveIntensity = .25; TIANG.push({ x, z, r: 1.7, y0: y, y1: y + 9 });
    const kc = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 16, 0, PI * 2, 0, PI / 2), new THREE.MeshPhongMaterial({ color: '#a8f0ff', transparent: true, opacity: .17, shininess: 140, specular: '#ffffff', side: THREE.DoubleSide, depthWrite: false })); kc.position.set(x, y, z); kc.renderOrder = 3; scene.add(kc);
    LANTAI.push({ x0: x - 19, x1: x + 19, z0: z - 19, z1: z + 19, y: y + .05 });
  }
  // ---------- Cerobong hidrotermal ----------
  { const a = [], C = [[175, 222], [186, 210], [168, 206], [194, 226], [180, 234]]; D.cerobong = []; for (const [x, z] of C) { const h = dasar(x, z), t = 5 + R() * 5; for (let k = 0; k < 5; k++) a.push(bag('ico', [1.7 - k * .24, 1], k % 2 ? '#5a4a46' : '#7b5a45', [x + (R() - .5), h + k * t / 5, z + (R() - .5)], [R(), R(), 0], [1, 1.5, 1])); a.push(bag('cyl', [.5, .8, t * .4, 9, true], '#3a2f33', [x, h + t, z])); D.cerobong.push([x, h + t * 1.2, z]); TIANG.push({ x, z, r: 1.7, y0: h - 2, y1: h + t }); } G(a).material = bahan({ keping: 1 });
    D.bara = nyala(gabung(D.cerobong.map(([x, y, z]) => bag('cyl', [.42, .42, .1, 10], '#fff', [x, y - .1, z]))), '#ff7a2a'); D.malam.pop(); D.bara.material.emissiveIntensity = 1.6; }
  // ---------- Mesin Dengung di palung ----------
  { const x = -15, z = 292, y = dasar(x, z), a = [], K = (X, Y, Z) => derau(X * 1.3, Y * 1.3 + Z) > .5 ? '#6b5148' : '#59656c'; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) a.push(bag('cyl', [.5, .8, 9, 9], K, [sx * 6, 4, sz * 6], [sz * -.18, 0, sx * .18])); a.push(bag('rb', [13, 1.4, 13, .3], K, [0, 8, 0]), bag('cyl', [3.8, 4.4, 5, 18], K, [0, 11, 0]), bag('cyl', [1.6, 1.6, 9, 12], K, [0, 3.6, 0]), bag('cone', [2, 3, 10], '#3f3a40', [0, -.6, 0], [PI, 0, 0]), bag('cyl', [.7, .7, 13, 10], K, [7, 11, 0], [0, 0, .6]));
    G(a, x, y, z); D.mesin = { x, y, z }; D.putar = mesh(gabung([bag('cyl', [2.6, 2.6, 1, 6], '#ff6b57', [0, 0, 0]), ...[0, 1, 2].map(i => bag('box', [6.6, .5, .7], '#ffc94a', [0, .5, 0], [0, i * PI / 3, 0]))]), V); D.putar.position.set(x, y + 14.4, z); scene.add(D.putar);
    D.lampuMesin = nyala(gabung([0, 1, 2, 3].map(i => bag('sph', [.5, 10, 8], '#fff', [cos(i * PI / 2) * 4.3, 12, sin(i * PI / 2) * 4.3]))), '#ff3a2a', x, y, z); D.malam.pop(); D.mesinNyala = 1; TIANG.push({ x, z, r: 4.6, y0: y - 1, y1: y + 14 }); let s = 0; D.anim.push((t, dt) => { s = damp(s, D.mesinNyala, 1, dt); D.putar.rotation.y += s * dt * 5; D.lampuMesin.material.emissiveIntensity = s * (1 + sin(t * 6)) + .05; }); }

  // ---------- Partikel ----------
  const titik = (n, ukur, warna, op, tambah) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: ukur, map: D.bulet, color: warna, transparent: true, opacity: op, depthWrite: false, blending: tambah ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; scene.add(m); return m; };
  D.bulet = buletCahaya(); D.titik = titik;
  D.salju = titik(mutu === 'rendah' ? 250 : 600, .14, '#d8f4ff', .5); { const p = D.salju.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, (R() - .5) * 60, (R() - .5) * 40, (R() - .5) * 60); }
  D.asap = titik(150, 2.4, '#1a1620', .55); D.asapU = [...Array(150)].map(() => [floor(R() * 5), R()]);
  // tirai cahaya
  { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, -.5, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uK: { value: 0 } }, vertexShader: 'varying vec2 v; varying float f; void main(){ v=uv; f=instanceMatrix[3].x*.7; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uT,uK; varying vec2 v; varying float f; void main(){ float a=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*pow(v.y,1.5)*(.5+.5*sin(uT*.6+f*3.)); gl_FragColor=vec4(.7,1.,.95,a*uK); }' });
    const l = []; for (let i = 0; i < 22; i++) l.push({ p: [(R() - .5) * 70, 0, (R() - .5) * 70], r: R() * 3, rz: .22, s: [2 + R() * 5, 26 + R() * 14, 1] }); D.tirai = salin(g, m, l); D.tirai.frustumCulled = false; D.tirai.renderOrder = 6; D.tirai.receiveShadow = false; scene.add(D.tirai); }

  // ---------- Siang malam, cuaca, penyerapan warna ----------
  Object.assign(D, { jam: 9, jamTuju: null, awan: .35, awanT: .35, ombak: 1, ombakT: 1, keruh: 1, bio: 0, bioT: 0, pelangi: 0, pelangiT: 0, warnaLaut: null });
  const c1 = new THREE.Color(), c2 = new THREE.Color(), sd = new THREE.Vector3(), fog = scene.fog = new THREE.FogExp2('#8fd', .002);
  const LG = { siang: ['#bfe9f5', '#3f9fe0'], senja: ['#ffb27a', '#5a5fa8'], malam: ['#17315a', '#0a1533'] };
  D.perbarui = (t, dt, cam, pusat, terangLampu) => {
    U.uT.value = t; if (D.jamTuju != null) { let s = (D.jamTuju - D.jam + 24) % 24; const l = min(s, dt * 5); D.jam += l; if (s - l < .02) D.jamTuju = null; } else D.jam += dt / 55; D.jam %= 24;
    for (const k of ['awan', 'ombak', 'bio', 'pelangi']) D[k] = damp(D[k], D[k + 'T'], .8, dt);
    const el = sin((D.jam - 6) / 12 * PI), az = (D.jam - 12) / 12 * PI; sd.set(sin(az) * .8, el, .45).normalize(); const siang = smooth(-.08, .28, el), senja = clamp(1 - abs(el - .08) / .3) * .95, malam = 1 - smooth(-.2, .05, el); D.malamK = malam; D.siangK = siang;
    c1.set(LG.malam[0]).lerp(c2.set(LG.siang[0]), siang).lerp(c2.set(LG.senja[0]), senja * .8).lerp(c2.set('#8b98a3'), max(0, D.awan - .5) * 1.2 * (1 - malam)); const lu = D.langit.material.uniforms; lu.uA.value.copy(c1); lu.uB.value.set(LG.malam[1]).lerp(c2.set(LG.siang[1]), siang).lerp(c2.set(LG.senja[1]), senja * .7).lerp(c2.set('#66727e'), max(0, D.awan - .5) * 1.2 * (1 - malam));
    lu.uSun.value.copy(malam > .5 ? sd.set(-.4, .6, .5).normalize() : sd); lu.uSunC.value.set(malam > .5 ? '#cfe0ff' : senja > .3 ? '#ffb060' : '#fff6da').multiplyScalar(1 - max(0, D.awan - .4)); lu.uMalam.value = malam; lu.uAwan.value = D.awan; lu.uPelangi.value = D.pelangi * siang;
    const cy = cam.position.y, bawah = cy < ombakDi(cam.position.x, cam.position.z, t, D.ombak) - .02, dKubah = hypot(cam.position.x - KUBAH.x, cy - KUBAH.y, cam.position.z - KUBAH.z), diKubah = dKubah < KUBAH.r && cy > KUBAH.y; D.bawah = bawah; D.diKubah = diKubah;
    const terang = siang * (1 - max(0, D.awan - .4) * .7) + .13 * malam, d = bawah ? min(-cy, 40) + max(0, -cy - 40) * 1.6 : 0;
    const au = D.air.material.uniforms; au.uBawah.value = bawah ? 1 : 0; au.uSun.value.copy(sd); au.uSunC.value.copy(lu.uSunC.value).multiplyScalar(bawah ? exp(-d * .05) * terang : max(.3, terang)); au.uLangit.value.copy(lu.uA.value); au.uZenit.value.copy(lu.uB.value); au.uTerang.value = max(.16, terang) * (bawah ? exp(-d * .02) : 1); au.uOmbak.value = D.ombak; au.uBio.value = D.bio;
    au.uDangkal.value.set('#3fe0cf').lerp(c2.set('#8fae76'), D.keruh * .55); au.uDalam.value.set('#0a5f86').lerp(c2.set('#2a5a58'), D.keruh * .5); if (D.warnaLaut) { au.uDangkal.value.lerp(c2.set(D.warnaLaut), .7); au.uDalam.value.lerp(c2.set(D.warnaLaut).multiplyScalar(.4), .6); }
    if (bawah) { // warna air berubah menurut kedalaman
      c1.set('#2fc4c4').lerp(c2.set('#1580a8'), smooth(2, 18, d)).lerp(c2.set('#0b3f70'), smooth(16, 40, d)).lerp(c2.set('#050f24'), smooth(38, 95, d)).lerp(c2.set('#6f9068'), D.keruh * .5 * (1 - smooth(20, 45, d))); if (D.warnaLaut) c1.lerp(c2.set(D.warnaLaut), .5 * (1 - smooth(20, 60, d))); c1.multiplyScalar(lerp(1, max(.2, terang), 1 - smooth(45, 90, d))); fog.color.copy(c1); fog.density = damp(fog.density, lerp(.0125, .024, D.keruh) + smooth(40, 90, d) * .004, 3, dt); if (fog.density < .008) fog.density = .013;
      if (diKubah) fog.density = .007;
      // penyerapan cahaya: merah habis dulu, lalu hijau, lalu biru
      const s = terang; D.sun.color.setRGB(exp(-d * .16), exp(-d * .042), exp(-d * .02)); D.sun.intensity = 2.5 * s * exp(-d * .012); D.hemi.color.setRGB(.25 + .75 * exp(-d * .14), .55 + .45 * exp(-d * .035), 1); D.hemi.groundColor.setRGB(.18 + .5 * exp(-d * .14), .4 + .35 * exp(-d * .04), .62); D.hemi.intensity = lerp(1.5 * max(.35, s), .42, smooth(35, 90, d));
      if (diKubah) { D.hemi.color.set('#f2ffff'); D.hemi.groundColor.set('#c9b9a0'); D.hemi.intensity = 1.35 + min(1.3, D.lampuKubah.material.emissiveIntensity * 1.1) * .6; }
    } else { fog.color.copy(lu.uA.value); fog.density = .0019 + max(0, D.awan - .6) * .006; D.sun.color.set(malam > .5 ? '#9fc0ff' : '#fff3da').lerp(c2.set('#ffa565'), senja * .8); D.sun.intensity = malam > .5 ? .7 : 2.7 * siang * (1 - max(0, D.awan - .4) * .9) + .35; D.hemi.color.set('#8fb0e8').lerp(c2.set('#e9f7ff'), siang); D.hemi.groundColor.set('#25345a').lerp(c2.set('#d9b98a'), siang); D.hemi.intensity = lerp(.75, 1.45, siang); }
    au.uKabut.value.copy(fog.color); au.uTebal.value = fog.density; scene.background = bawah ? fog.color : null; D.langit.visible = !bawah;
    D.sun.position.copy(pusat).addScaledVector(sd, 95); D.sun.target.position.copy(pusat);
    U.uKaustik.value = terang * siang * 1.0; D.tirai.visible = bawah && d < 34 && !diKubah; D.tirai.material.uniforms.uK.value = .17 * siang * (1 - smooth(16, 34, d)); D.tirai.position.set(cam.position.x, 1, cam.position.z);
    const nl = max(malam, D.awan > .8 ? .5 : 0, 1 - siang); for (const m of D.malam) m.emissiveIntensity = nl * 1.1 + .05;
    // salju laut melingkupi kamera
    D.salju.visible = bawah && !diKubah; if (D.salju.visible) { const p = D.salju.geometry.attributes.position, a = p.array, o = cam.position; for (let i = 0; i < a.length; i += 3) { a[i] += sin(t * .3 + i) * dt * .12; a[i + 1] -= dt * .14; if (a[i] - o.x > 30) a[i] -= 60; else if (a[i] - o.x < -30) a[i] += 60; if (a[i + 1] - o.y > 20) a[i + 1] -= 40; else if (a[i + 1] - o.y < -20) a[i + 1] += 40; if (a[i + 2] - o.z > 30) a[i + 2] -= 60; else if (a[i + 2] - o.z < -30) a[i + 2] += 60; if (a[i + 1] > -.2) a[i + 1] -= 40; } p.needsUpdate = true; const b = max(D.bio, smooth(45, 90, d) * .8); D.salju.material.color.set('#d8f4ff').lerp(c2.set('#37d7ff'), b); D.salju.material.opacity = .4 + .5 * b; D.salju.material.size = .13 + .12 * b; }
    D.asap.visible = hypot(cam.position.x - 180, cam.position.z - 218) < 110; if (D.asap.visible) { const p = D.asap.geometry.attributes.position; D.asapU.forEach((s, i) => { s[1] += dt * .22; if (s[1] > 1) s[1] = 0; const q = D.cerobong[s[0]]; p.setXYZ(i, q[0] + sin(i + t) * s[1] * 2.2, q[1] + s[1] * 14, q[2] + cos(i * 2 + t) * s[1] * 2.2); }); p.needsUpdate = true; }
    for (const f of D.anim) f(t, dt);
  };
  return D;
}
