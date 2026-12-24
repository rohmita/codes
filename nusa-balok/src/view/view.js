// Seluruh tampilan 3D. Hanya membaca keadaan permainan.
import * as THREE from 'three';
import { B, BLOK, PENGHANTAR } from '../logic/blocks.js';
import { World, W, H, D, TETANGGA } from '../logic/world.js';
import { TEMPAT, LAUT } from '../logic/generate.js';
import { misiDari } from '../logic/missions.js';
import { MUATAN_RAKIT } from '../logic/game.js';
import { buatTekstur, lapisBalok } from './textures.js';
import { bangunChunk, petaTinggi, CH, MODEL } from './mesher.js';
import * as model from './models.js';

const VERT = `
in float lapis; in vec3 cahaya;
out vec2 vUv; out float vLapis; out vec3 vCahaya; out float vJauh; out vec3 vDunia;
uniform float uWaktu; uniform float uGelombang;
void main() {
  vUv = uv; vLapis = lapis; vCahaya = cahaya;
  vec3 p = position;
  #ifdef AIR
  if (lapis > 0.5) p.y += uGelombang * (sin(p.x * 1.3 + uWaktu * 1.7) + sin(p.z * 1.1 + uWaktu * 1.3)) * 0.035;
  #endif
  vDunia = p;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vJauh = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = `
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uTekstur; uniform float uSiang; uniform vec3 uKabut; uniform vec2 uJarak; uniform float uWaktu;
in vec2 vUv; in float vLapis; in vec3 vCahaya; in float vJauh; in vec3 vDunia;
out vec4 warna;
void main() {
  vec3 matahari = mix(vec3(0.20, 0.27, 0.48), vec3(1.08, 1.03, 0.94), uSiang);
  vec3 terang = matahari * vCahaya.y + vec3(1.05, 0.74, 0.42) * vCahaya.z + vec3(0.05);
  terang = min(terang, vec3(1.18));
  #ifdef AIR
  vec2 q = vDunia.xz;
  // tiga gelombang tak selaras agar riaknya tidak berpola kotak
  float riak = sin(dot(q, vec2(1.31, 0.57)) + uWaktu * 1.1) + sin(dot(q, vec2(-0.43, 1.07)) - uWaktu * 0.9)
    + 0.6 * sin(dot(q, vec2(2.17, -1.63)) + uWaktu * 1.6);
  vec3 dasar = mix(vec3(0.07, 0.47, 0.62), vec3(0.20, 0.71, 0.74), 0.5 + 0.17 * riak);
  dasar += vec3(0.07) * smoothstep(1.6, 2.5, riak);
  vec4 t = vec4(dasar * vCahaya.x, 0.68);
  #else
  vec4 t = texture(uTekstur, vec3(vUv, floor(vLapis + 0.5)));
  #ifndef KACA
  if (t.a < 0.5) discard;
  t.a = 1.0;
  #endif
  t.rgb *= vCahaya.x;
  #endif
  vec3 c = t.rgb * terang;
  float k = smoothstep(uJarak.x, uJarak.y, vJauh);
  warna = vec4(mix(c, uKabut, k), t.a);
}`;

const LANGIT_FRAG = `
uniform vec3 uAtas, uBawah; uniform vec3 uMatahari; uniform float uSiang;
varying vec3 vArah;
float acak(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 a = normalize(vArah);
  vec3 c = mix(uBawah, uAtas, smoothstep(0.0, 0.55, a.y));
  float m = dot(a, uMatahari);
  c += vec3(1.0, 0.86, 0.5) * (smoothstep(0.9985, 0.9992, m) + 0.18 * pow(max(m, 0.0), 24.0)) * step(-0.05, uMatahari.y);
  float b = dot(a, -uMatahari);
  c = mix(c, vec3(0.93, 0.95, 1.0), smoothstep(0.9990, 0.9994, b) * step(-0.05, -uMatahari.y));
  vec3 sel = floor(a * 130.0);
  c += vec3(step(0.996, acak(sel)) * (1.0 - uSiang) * smoothstep(0.05, 0.3, a.y) * 0.8);
  gl_FragColor = vec4(c, 1.0);
}`;

const WARNA = {
  siangAtas: new THREE.Color().setStyle('#2f8fd8', THREE.LinearSRGBColorSpace),
  siangBawah: new THREE.Color().setStyle('#bfe6ea', THREE.LinearSRGBColorSpace),
  senja: new THREE.Color().setStyle('#f29d72', THREE.LinearSRGBColorSpace),
  malamAtas: new THREE.Color().setStyle('#0a1230', THREE.LinearSRGBColorSpace),
  malamBawah: new THREE.Color().setStyle('#223a5e', THREE.LinearSRGBColorSpace),
};

const bibitTekstur = (warna, ujung) => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const q = c.getContext('2d');
  q.strokeStyle = warna; q.lineCap = 'round'; q.lineWidth = 5;
  for (const [a, b, t] of [[20, 8, 30], [32, 32, 12], [44, 58, 26], [28, 20, 22], [38, 46, 18]]) {
    q.beginPath(); q.moveTo(a, 64); q.quadraticCurveTo((a + b) / 2, 40, b, t); q.stroke();
    q.fillStyle = ujung; q.beginPath(); q.ellipse(b, t, 4, 7, (b - a) / 40, 0, 7); q.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export class View {
  constructor(wadah, game) {
    this.wadah = wadah;
    this.game = game;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.domElement.id = 'kanvas';
    wadah.prepend(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 400);
    this.camera.rotation.order = 'YXZ';
    const { tekstur, kanvas } = buatTekstur();
    this.kanvasTekstur = kanvas;
    this.uniform = {
      uTekstur: { value: tekstur }, uSiang: { value: 1 }, uKabut: { value: new THREE.Color() },
      uJarak: { value: new THREE.Vector2(60, 130) }, uWaktu: { value: 0 }, uGelombang: { value: 1 },
    };
    const bahan = (defines, opsi = {}) => new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: this.uniform, vertexShader: VERT, fragmentShader: FRAG, defines, ...opsi,
    });
    this.bahan = {
      padat: bahan({}),
      kaca: bahan({ KACA: 1 }, { transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      air: bahan({ AIR: 1 }, { transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    };
    this.chunk = new Map();
    this.kotorChunk = new Set();
    this.sembunyi = new Set();
    this.lampuNyala = [];
    this.sinyal = null;
    this.ringan = false;
    this.ao = true;

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a60, 2.1);
    this.sinar = new THREE.DirectionalLight(0xfff2d8, 1.4);
    this.scene.add(this.hemi, this.sinar);

    this.buatLangit();
    this.buatLautLuar();
    this.props = new THREE.Group();
    this.scene.add(this.props);
    this.animasiProps = [];

    this.jali = model.buatJali();
    this.jali.scale.setScalar(0.65);
    this.jali.position.set(TEMPAT.awal.x + 1.2, 11, TEMPAT.awal.z - 2);
    this.perantau = model.buatPerantau();
    this.kapal = model.buatKapal();
    this.robot = model.buatRobot();
    this.scene.add(this.jali, this.perantau, this.kapal, this.robot);
    this.perantau.visible = false;

    this.pilih = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xfff4c2 }));
    this.pilih.visible = false;
    this.scene.add(this.pilih);
    this.hantu = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 0.96), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false }));
    this.hantu.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.97, 0.97, 0.97)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })));
    this.hantu.visible = false;
    this.scene.add(this.hantu);
    this.buatPenanda();
    this.buatPelampung();
    this.partikel = [];
    this.animasiRakit = null;
    this.butuhProps = true;
    this.detakSinyal = 0;
    this.semuaKotor();
  }

  buatLangit() {
    this.langit = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uAtas: { value: new THREE.Color() }, uBawah: { value: new THREE.Color() }, uMatahari: { value: new THREE.Vector3(0, 1, 0) }, uSiang: this.uniform.uSiang },
      vertexShader: 'varying vec3 vArah; void main(){ vArah = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: LANGIT_FRAG,
    }));
    this.langit.renderOrder = -1;
    this.scene.add(this.langit);
    // awan bulat lembut
    this.awan = new THREE.Group();
    const bahanAwan = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
    const bola = new THREE.SphereGeometry(1, 10, 8);
    let s = 7;
    const r = () => ((s = (s * 48271) % 2147483647) / 2147483647);
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const m = new THREE.Mesh(bola, bahanAwan);
        const u = 2 + r() * 3;
        m.scale.set(u * 1.3, u * 0.55, u);
        m.position.set(k * 3.2 - 5, r() * 1.2, r() * 3);
        g.add(m);
      }
      g.position.set(r() * 220 - 60, 48 + r() * 12, r() * 220 - 60);
      this.awan.add(g);
    }
    this.bahanAwan = bahanAwan;
    this.scene.add(this.awan);
  }

  // Laut di luar batas pulau agar tidak tampak tepi dunia.
  buatLautLuar() {
    const L = 260;
    const persegi = [[-L, -L, W + L, 0], [-L, D, W + L, D + L], [-L, 0, 0, D], [W, 0, W + L, D]];
    const pos = [], uv = [], lapis = [], cahaya = [], indeks = [];
    const y = LAUT + 0.88;
    for (const [x0, z0, x1, z1] of persegi) {
      const n = pos.length / 3;
      pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++) { lapis.push(0); cahaya.push(1, 1, 0); }
      indeks.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('lapis', new THREE.Float32BufferAttribute(lapis, 1));
    g.setAttribute('cahaya', new THREE.Float32BufferAttribute(cahaya, 3));
    g.setIndex(indeks);
    this.scene.add(new THREE.Mesh(g, this.bahan.air));
    const dasar = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: '#0f4f66' }));
    dasar.rotation.x = -Math.PI / 2;
    dasar.position.set(W / 2, 0.5, D / 2);
    this.dasarLaut = dasar;
    this.scene.add(dasar);
  }

  buatPenanda() {
    const g = new THREE.Group();
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 30, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    tiang.position.y = 16;
    const permata = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.92 }));
    permata.position.y = 2.2;
    g.add(tiang, permata);
    g.userData = { permata, tiang };
    this.penanda = g;
    this.scene.add(g);
  }

  buatPelampung() {
    const z = TEMPAT.zonaRakit;
    this.pelampung = new THREE.Group();
    for (let x = z.x0; x <= z.x1 + 1; x += (z.x1 + 1 - z.x0) / 3) for (let zz = z.z0; zz <= z.z1 + 1; zz += (z.z1 + 1 - z.z0) / 4) {
      if (x > z.x0 + 0.1 && x < z.x1 + 0.9 && zz > z.z0 + 0.1 && zz < z.z1 + 0.9) continue;
      const p = model.kotak(0.3, 0.3, 0.3, '#e0475b', x, LAUT + 0.95, zz);
      this.pelampung.add(p);
    }
    this.scene.add(this.pelampung);
  }

  setRingan(ringan) {
    this.ringan = ringan;
    this.ao = !ringan;
    this.awan.visible = !ringan;
    this.uniform.uGelombang.value = ringan ? 0 : 1;
    this.uniform.uJarak.value.set(ringan ? 32 : 70, ringan ? 62 : 150);
    this.camera.far = 400;
    this.resize();
    this.semuaKotor();
  }

  resize() {
    const w = this.wadah.clientWidth || 1, h = this.wadah.clientHeight || 1;
    this.renderer.setPixelRatio(this.ringan ? Math.min(1, window.devicePixelRatio) * 0.8 : Math.min(2, window.devicePixelRatio));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 84 : 72;
    this.camera.updateProjectionMatrix();
  }

  semuaKotor() {
    for (let cz = 0; cz < D / CH; cz++) for (let cx = 0; cx < W / CH; cx++) this.kotorChunk.add(cx + ',' + cz);
    this.butuhProps = true;
  }
  tandaiSel(x, z, r = 1) {
    for (let cz = Math.floor((z - r) / CH); cz <= Math.floor((z + r) / CH); cz++) {
      for (let cx = Math.floor((x - r) / CH); cx <= Math.floor((x + r) / CH); cx++) {
        if (cx >= 0 && cz >= 0 && cx < W / CH && cz < D / CH) this.kotorChunk.add(cx + ',' + cz);
      }
    }
  }

  // Bangun ulang chunk yang berubah. maks membatasi beban per bingkai.
  perbaruiChunk(maks = 8) {
    const w = this.game.dunia;
    if (w.kotor.size) {
      for (const i of w.kotor) { const [x, , z] = World.xyz(i); this.tandaiSel(x, z); }
      w.kotor.clear();
      this.butuhProps = true;
      this.detakSinyal = 0;
    }
    if (!this.kotorChunk.size) return;
    const peta = petaTinggi(w);
    this.peta = peta;
    let n = 0;
    for (const k of this.kotorChunk) {
      if (n++ >= maks) break;
      this.kotorChunk.delete(k);
      const [cx, cz] = k.split(',').map(Number);
      const lama = this.chunk.get(k);
      if (lama) for (const m of lama) { this.scene.remove(m); m.geometry.dispose(); }
      const hasil = bangunChunk(w, cx, cz, { peta, lampu: this.lampuNyala, sembunyi: this.sembunyi, ao: this.ao });
      const jadi = [];
      for (const jenis of ['padat', 'kaca', 'air']) {
        if (!hasil[jenis]) continue;
        const m = new THREE.Mesh(hasil[jenis], this.bahan[jenis]);
        m.renderOrder = jenis === 'padat' ? 0 : jenis === 'air' ? 1 : 2;
        this.scene.add(m);
        jadi.push(m);
      }
      this.chunk.set(k, jadi);
    }
  }

  perbaruiSinyal() {
    const r = this.game.rangkaianSekarang();
    this.sinyal = r;
    const nyala = [...r.lampu].filter(([, v]) => v).map(([i]) => World.xyz(i));
    const lama = this.lampuNyala.map((p) => p.join()).join(';');
    const kini = nyala.map((p) => p.join()).join(';');
    if (lama !== kini) {
      for (const [x, , z] of [...this.lampuNyala, ...nyala]) this.tandaiSel(x, z, 8);
      this.lampuNyala = nyala;
      this.butuhProps = true;
    }
    const kabel = [...r.jaring].map(Number).join('');
    if (kabel !== this.jejakKabel) { this.jejakKabel = kabel; this.butuhProps = true; }
  }

  bangunProps() {
    const w = this.game.dunia;
    this.butuhProps = false;
    for (const c of [...this.props.children]) { this.props.remove(c); c.traverse((o) => { if (o.userData.buang) o.geometry.dispose(); }); }
    this.animasiProps = [];
    if (!this.teksBibit) {
      this.teksBibit = new THREE.MeshLambertMaterial({ map: bibitTekstur('#4f9d3a', '#8fd068'), alphaTest: 0.4, side: THREE.DoubleSide });
      this.teksPadi = new THREE.MeshLambertMaterial({ map: bibitTekstur('#b79a2c', '#f0d65a'), alphaTest: 0.4, side: THREE.DoubleSide });
      this.bidang = new THREE.PlaneGeometry(0.9, 0.9);
    }
    const sambung = (id) => PENGHANTAR.has(id) || [B.LAMPU, B.S_CAHAYA, B.S_KAPAL, B.DAN, B.ATAU, B.TIDAK, B.POMPA, B.KINCIR, B.PANEL].includes(id);
    for (let i = 0; i < w.data.length; i++) {
      const id = w.data[i];
      if (!MODEL.has(id)) continue;
      const [x, y, z] = World.xyz(i);
      let o;
      if (id === B.BIBIT || id === B.PADI) {
        o = new THREE.Group();
        for (const a of [Math.PI / 4, -Math.PI / 4]) {
          const m = new THREE.Mesh(this.bidang, id === B.PADI ? this.teksPadi : this.teksBibit);
          m.rotation.y = a;
          m.position.y = 0.44;
          o.add(m);
        }
        if (id === B.BIBIT) o.scale.setScalar(0.6 + 0.4 * Math.min(1, (this.game.tumbuh[i] || 0) / 30));
      } else if (id === B.KINCIR) {
        o = model.buatKincir();
        if (TETANGGA.some(([a, b, c]) => w.get(x + a, y + b, z + c) === B.AIR)) this.animasiProps.push(o.userData.roda);
      } else if (id === B.PANEL) o = model.buatPanel();
      else {
        o = new THREE.Group();
        const n = this.sinyal?.jaringDari.get(i);
        const hidup = n !== undefined && this.sinyal.jaring[n];
        const warna = hidup ? model.mat('#ffd23f', { emissive: '#b07c00' }) : model.mat('#c9622f');
        const tinggi = w.padat(x, y - 1, z) && !MODEL.has(w.get(x, y - 1, z)) ? 0.14 : 0.5;
        o.add(model.kotak(0.26, 0.26, 0.26, warna, 0, tinggi, 0));
        for (const [dx, dy, dz] of TETANGGA) {
          const nid = w.get(x + dx, y + dy, z + dz);
          const dinding = !sambung(nid);
          if (dinding) continue;
          if (dy === 0) o.add(model.kotak(dx ? 0.52 : 0.14, 0.14, dz ? 0.52 : 0.14, warna, dx * 0.26, tinggi, dz * 0.26));
          else {
            const ujung = dy > 0 ? 1 : 0;
            o.add(model.kotak(0.14, Math.abs(ujung - tinggi) + 0.02, 0.14, warna, 0, (ujung + tinggi) / 2, 0));
          }
        }
      }
      o.position.set(x + 0.5, y, z + 0.5);
      this.props.add(o);
    }
    // cahaya lampu dan sorot mercusuar
    for (const [x, y, z] of this.lampuNyala) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.22, depthWrite: false }));
      s.userData.buang = true;
      s.position.set(x + 0.5, y + 0.5, z + 0.5);
      this.props.add(s);
      const d = TEMPAT.mercusuar.dudukan;
      if (x === d.x && y === d.y && z === d.z) {
        const sorot = new THREE.Group();
        const k = new THREE.Mesh(new THREE.ConeGeometry(2.6, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1b0', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
        k.userData.buang = true;
        k.rotation.z = Math.PI / 2;
        k.position.x = -13;
        sorot.add(k);
        sorot.position.copy(s.position);
        this.props.add(sorot);
        this.animasiProps.push({ sorot });
      }
    }
    // pipa pompa ke sawah
    if (this.game.pompaJalan) {
      for (const [x, y, z] of w.semuaDari(B.POMPA)) {
        const S = TEMPAT.sawah;
        const titik = [[x + 0.5, y + 0.8, z + 0.5], [x + 0.5, S.tanah + 2.2, z + 0.5], [S.x1 - 0.5, S.tanah + 2.2, S.saluranZ + 0.5], [S.x1 - 0.5, S.tanah + 0.9, S.saluranZ + 0.5]].map((p) => new THREE.Vector3(...p));
        const pipa = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik, false, 'catmullrom', 0.05), 48, 0.13, 8), model.mat('#3c7d8c'));
        pipa.userData.buang = true;
        this.props.add(pipa);
      }
    }
  }

  // ---------- efek ----------
  serpihan(x, y, z, id, n = 8) {
    if (this.partikel.length > 160) return;
    const warna = BLOK[id].warna;
    for (let i = 0; i < n; i++) {
      const m = model.kotak(0.12, 0.12, 0.12, warna, x + Math.random(), y + Math.random(), z + Math.random());
      this.scene.add(m);
      this.partikel.push({ m, v: [(Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3], umur: 0.7 });
    }
  }
  jatuhkan(daftar) {
    for (const r of daftar.slice(0, 60)) {
      const warna = BLOK[r.id].warna;
      const m = model.kotak(0.94, 0.94, 0.94, warna, r.x + 0.5, r.y + 0.5, r.z + 0.5);
      this.scene.add(m);
      this.partikel.push({ m, v: [(Math.random() - 0.5) * 1.4, 0, (Math.random() - 0.5) * 1.4], umur: 1.1, putar: true });
    }
  }

  mulaiUjiRakit(hasil) {
    this.hentikanUjiRakit();
    const w = this.game.dunia;
    const g = new THREE.Group();
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const bahan = new Map();
    for (const [x, y, z] of hasil.sel) {
      const id = w.get(x, y, z);
      if (!bahan.has(id)) {
        const peta = lapisBalok(id).map((l) => {
          const t = new THREE.CanvasTexture(this.kanvasTekstur[l]);
          t.colorSpace = THREE.SRGBColorSpace;
          return new THREE.MeshLambertMaterial({ map: t, transparent: id === B.KACA, alphaTest: id === B.DAUN ? 0.4 : 0 });
        });
        bahan.set(id, [peta[1], peta[1], peta[0], peta[2], peta[1], peta[1]]);
      }
      const m = new THREE.Mesh(geom, bahan.get(id));
      m.position.set(x + 0.5, y + 0.5, z + 0.5);
      g.add(m);
      this.sembunyi.add(x + z * W + y * W * D);
      this.tandaiSel(x, z);
    }
    const tengah = hasil.sel.reduce((a, [x, y, z]) => [a[0] + x + 0.5, Math.max(a[1], y + 1), a[2] + z + 0.5], [0, 0, 0]);
    const peti = model.buatPeti();
    const px = tengah[0] / hasil.sel.length, pz = tengah[2] / hasil.sel.length;
    peti.position.set(px, tengah[1] + 3, pz);
    this.scene.add(g, peti);
    const bawah = Math.min(...hasil.sel.map((s) => s[1]));
    const muka = LAUT + 0.88;
    const tinggiRakit = tengah[1] - bawah;
    const kosong = hasil.massaRakit / (hasil.daya / hasil.volume) / Math.max(1, hasil.sel.length);
    this.animasiRakit = {
      g, peti, sel: hasil.sel, t: 0, ok: hasil.ok,
      y0: muka - Math.min(kosong, tinggiRakit) - bawah,
      y1: hasil.ok ? muka - hasil.sarat - bawah : LAUT - 3.2 - bawah,
      atas: tengah[1],
    };
  }
  hentikanUjiRakit() {
    const a = this.animasiRakit;
    if (!a) return;
    this.scene.remove(a.g, a.peti);
    for (const [x, , z] of a.sel) this.tandaiSel(x, z);
    this.sembunyi.clear();
    this.animasiRakit = null;
  }

  // ---------- bingkai ----------
  bingkai(dt, pemain, target, hantu) {
    const game = this.game;
    this.uniform.uWaktu.value += dt;
    const t = this.uniform.uWaktu.value;
    // waktu hari
    const fase = (game.waktu % 600) / 600;
    const sudut = fase < 0.6 ? (fase / 0.6) * Math.PI : Math.PI + ((fase - 0.6) / 0.4) * Math.PI;
    const matahari = new THREE.Vector3(Math.cos(sudut), Math.sin(sudut), 0.35).normalize();
    const siang = THREE.MathUtils.smoothstep(matahari.y, -0.18, 0.28);
    this.uniform.uSiang.value = siang;
    const um = this.langit.material.uniforms;
    um.uMatahari.value.copy(matahari);
    um.uAtas.value.copy(WARNA.malamAtas).lerp(WARNA.siangAtas, siang);
    um.uBawah.value.copy(WARNA.malamBawah).lerp(WARNA.siangBawah, siang)
      .lerp(WARNA.senja, Math.max(0, 1 - Math.abs(matahari.y - 0.08) / 0.26) * 0.75);
    this.uniform.uKabut.value.copy(um.uBawah.value);
    this.hemi.intensity = 0.55 + 1.6 * siang;
    this.sinar.intensity = 0.15 + 1.3 * siang;
    this.sinar.position.copy(matahari.y > 0 ? matahari : matahari.clone().negate()).multiplyScalar(50);
    this.bahanAwan.opacity = 0.2 + 0.62 * siang;
    this.awan.position.x = ((t * 0.6) % 120) - 60;

    // kamera
    const kepala = new THREE.Vector3(pemain.x, pemain.y + 1.6, pemain.z);
    this.camera.rotation.set(pemain.pitch, pemain.yaw, 0);
    if (pemain.kameraLuar) {
      const arah = new THREE.Vector3(0, 0, 1).applyEuler(this.camera.rotation);
      let jarak = 0.5;
      while (jarak < 5) {
        const p = kepala.clone().addScaledVector(arah, jarak + 0.3);
        if (game.dunia.padat(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) break;
        jarak += 0.25;
      }
      this.camera.position.copy(kepala).addScaledVector(arah, jarak);
    } else this.camera.position.copy(kepala);
    this.perantau.visible = !!pemain.kameraLuar;
    this.perantau.position.set(pemain.x, pemain.y, pemain.z);
    this.perantau.rotation.y = pemain.yaw + Math.PI;
    this.perantau.userData.kaki.forEach((k, i) => { k.rotation.x = pemain.jalan ? Math.sin(t * 9) * 0.5 * (i ? 1 : -1) : 0; });
    this.langit.position.copy(this.camera.position);

    // Jali terbang di depan-kanan pemain
    const tunduk = THREE.MathUtils.clamp(pemain.pitch, -0.55, 0.55);
    const depan = new THREE.Vector3(-Math.sin(pemain.yaw) * Math.cos(tunduk), Math.sin(tunduk), -Math.cos(pemain.yaw) * Math.cos(tunduk));
    const kanan = new THREE.Vector3(Math.cos(pemain.yaw), 0, -Math.sin(pemain.yaw));
    // jarak ke samping mengikuti lebar layar, supaya tetap terlihat dan tidak menimpa tombol
    const setengahLebar = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect * 3.2;
    const tuju = kepala.clone().addScaledVector(depan, 3.2).addScaledVector(kanan, Math.min(2.1, setengahLebar * 0.72));
    tuju.y += 0.15 + Math.sin(t * 2.3) * 0.1;
    this.jali.visible = !pemain.judul;
    // di layar judul pulau dilihat dari jauh, jadi kabutnya dimundurkan
    if (pemain.judul) this.uniform.uJarak.value.set(90, 190);
    else this.uniform.uJarak.value.set(this.ringan ? 32 : 70, this.ringan ? 62 : 150);
    while (game.dunia.padat(Math.floor(tuju.x), Math.floor(tuju.y), Math.floor(tuju.z)) && tuju.y < H) tuju.y += 0.5;
    const jarakJ = this.jali.position.distanceTo(tuju);
    this.jali.position.lerp(tuju, Math.min(1, dt * (jarakJ > 8 ? 4 : 1.8)));
    this.jali.lookAt(jarakJ > 0.6 ? tuju : new THREE.Vector3(pemain.x, this.jali.position.y, pemain.z));
    this.jali.userData.sayap.forEach((s, i) => { s.rotation.z = Math.sin(t * (jarakJ > 0.6 ? 18 : 10)) * 0.6 * (i ? -1 : 1); });

    // kapal berlayar di barat
    this.kapal.visible = game.kapalAda || this.kapalPaksa === true;
    this.kapal.position.set(3 + Math.sin(t * 0.07) * 1.5, LAUT + 0.75 + Math.sin(t * 1.4) * 0.07, 74 + Math.sin(t * 0.12) * 9);
    this.kapal.rotation.z = Math.sin(t * 1.1) * 0.03;

    // robot
    this.robot.visible = !!game.bot;
    if (game.bot) {
      const b = game.bot;
      const p = new THREE.Vector3(b.x + 0.5, b.y, b.z + 0.5);
      if (this.robot.position.distanceTo(p) > 4) this.robot.position.copy(p);
      else this.robot.position.lerp(p, Math.min(1, dt * 10));
      this.robot.rotation.y = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][b.arah];
      this.robot.userData.bor.rotation.z = t * 8;
    }

    // penanda misi
    const m = misiDari(game.misiAktif);
    this.penanda.visible = !pemain.judul && !game.bebas && !game.misi[game.misiAktif]?.selesai;
    if (m) {
      const p = m.penanda;
      this.penanda.position.set(p.x + 0.5, p.y, p.z + 0.5);
      const jauh = Math.hypot(pemain.x - p.x, pemain.z - p.z);
      this.penanda.userData.tiang.visible = jauh > 9;
      this.penanda.userData.permata.visible = jauh > 4;
      this.penanda.userData.permata.rotation.y = t * 1.6;
      this.penanda.userData.permata.position.y = 2.2 + Math.sin(t * 2) * 0.25;
    }

    this.detakSinyal -= dt;
    if (this.detakSinyal <= 0) { this.detakSinyal = 0.4; this.perbaruiSinyal(); }
    this.perbaruiChunk(this.chunk.size < 36 ? 36 : 6);
    if (this.butuhProps) this.bangunProps();
    for (const a of this.animasiProps) {
      if (a.sorot) a.sorot.rotation.y = t * 0.8;
      else a.rotation.z = -t * 2.4;
    }

    for (let i = this.partikel.length - 1; i >= 0; i--) {
      const p = this.partikel[i];
      p.umur -= dt;
      p.v[1] -= 12 * dt;
      p.m.position.x += p.v[0] * dt; p.m.position.y += p.v[1] * dt; p.m.position.z += p.v[2] * dt;
      if (p.putar) { p.m.rotation.x += dt * 2; p.m.rotation.z += dt * 1.5; }
      if (p.umur <= 0) { this.scene.remove(p.m); this.partikel.splice(i, 1); }
    }

    const a = this.animasiRakit;
    if (a) {
      a.t += dt;
      const turun = Math.min(1, a.t / 1.2);
      const benam = THREE.MathUtils.smoothstep(a.t, 1.1, a.ok ? 2.6 : 4);
      const y = a.y0 + (a.y1 - a.y0) * benam + (a.ok ? Math.sin(a.t * 3) * 0.04 * benam : 0);
      a.g.position.y = y;
      a.peti.position.y = turun < 1 ? a.atas + a.y0 + 3 * (1 - turun * turun) : a.atas + y;
      if (a.t > 7) this.hentikanUjiRakit();
    }

    this.pilih.visible = !!target;
    if (target) this.pilih.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
    this.hantu.visible = !!hantu;
    if (hantu) this.hantu.position.set(hantu.x + 0.5, hantu.y + 0.5, hantu.z + 0.5);
    this.renderer.render(this.scene, this.camera);
  }
}

export { MUATAN_RAKIT };
