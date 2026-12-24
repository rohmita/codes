// Dunia: langit, jalan, medan, dan dekorasi tiap daerah.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, mod, clamp } from './util.js';
import { HALF_W } from './track.js';
import { textTexture } from './vehicles.js';

export const THEMES = {
  jakarta: {
    skyTop: '#05061a', skyMid: '#1d1650', horizon: '#c2418f', fog: '#2a1a55', fogNear: 120, fogFar: 760,
    ground: '#111022', ground2: '#1a1838', sun: '#8fb4ff', sunI: 0.9, hemiSky: '#6a5acd', hemiGround: '#241a3a', hemiI: 1.25,
    road: '#23232f', roadRough: 0.28, roadMetal: 0.5, rail: '#20e3ff', rail2: '#ff3df0', stars: 0.8, sunDir: [-0.5, 0.45, 0.6], sunSize: 0.022, exposure: 1.15, bloom: 0.85,
  },
  bromo: {
    skyTop: '#1c2463', skyMid: '#7a4a8f', horizon: '#ffa25e', fog: '#d98a78', fogNear: 160, fogFar: 1000,
    ground: '#6d5148', ground2: '#a07a5c', sun: '#ffd2a1', sunI: 2.4, hemiSky: '#b79bd6', hemiGround: '#6a4a3c', hemiI: 0.95,
    road: '#3a3238', roadRough: 0.75, roadMetal: 0.05, rail: '#ffc914', rail2: '#ff7a3d', stars: 0.25, sunDir: [0.75, 0.13, 0.64], sunSize: 0.045, exposure: 1.0, bloom: 0.5,
  },
  bali: {
    skyTop: '#2147a8', skyMid: '#d86a8c', horizon: '#ffd27a', fog: '#f0a98a', fogNear: 200, fogFar: 1100,
    ground: '#2f6b3c', ground2: '#63994a', sun: '#ffe0b0', sunI: 2.6, hemiSky: '#9fd0ff', hemiGround: '#4d6b3a', hemiI: 1.0,
    road: '#363944', roadRough: 0.65, roadMetal: 0.1, rail: '#13b5a3', rail2: '#f7f5ee', stars: 0, sunDir: [-0.85, 0.17, 0.3], sunSize: 0.05, exposure: 1.0, bloom: 0.45,
  },
};

const col = (c) => new THREE.Color(c);

function skyMesh(t) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: col(t.skyTop) }, mid: { value: col(t.skyMid) }, hor: { value: col(t.horizon) },
      sunDir: { value: new THREE.Vector3(...t.sunDir).normalize() }, sunCol: { value: col(t.sun) },
      sunSize: { value: t.sunSize }, stars: { value: t.stars }, time: { value: 0 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 top, mid, hor, sunDir, sunCol; uniform float sunSize, stars, time;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        float a=hash(vec3(i,1.)), b=hash(vec3(i+vec2(1,0),1.)), c=hash(vec3(i+vec2(0,1),1.)), d=hash(vec3(i+vec2(1,1),1.));
        return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.14, 0.6, h));
        float s = max(dot(d, sunDir), 0.0);
        c += sunCol * (smoothstep(1.0 - sunSize*0.06 - 0.0006, 1.0 - sunSize*0.06, s) * 2.2 + pow(s, 60.0)*0.45 + pow(s, 8.0)*0.22);
        vec2 uv = d.xz / (d.y + 0.25);
        float cl = noise(uv*2.2 + time*0.006)*0.6 + noise(uv*6.0 - time*0.01)*0.4;
        c = mix(c, mix(hor, sunCol, 0.35), smoothstep(0.55, 0.85, cl) * smoothstep(0.02, 0.12, h) * (1.0 - smoothstep(0.2, 0.45, h)) * 0.55);
        vec3 g = floor(d * 260.0);
        float st = step(0.9975, hash(g)) * stars * smoothstep(0.1, 0.4, h);
        c += st * (0.6 + 0.4*sin(time*2.0 + hash(g+1.0)*40.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// pita yang mengikuti lintasan antara dua offset samping
function ribbon(track, d0, d1, h0, h1, vScale = 1 / 16, from = 0, to = track.n) {
  const pos = [], uv = [], idx = [];
  const p = new THREE.Vector3();
  for (let i = from; i <= to; i++) {
    const s = i * track.step;
    track.point(s, d0, h0, p);
    pos.push(p.x, p.y, p.z);
    track.point(s, d1, h1, p);
    pos.push(p.x, p.y, p.z);
    uv.push(0, s * vScale, 1, s * vScale);
    if (i < to) {
      const a = (i - from) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function instanced(geo, mat, list) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  const dummy = new THREE.Object3D();
  list.forEach((o, i) => {
    dummy.position.set(o.x, o.y, o.z);
    dummy.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    dummy.scale.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    if (o.color) m.setColorAt(i, col(o.color));
  });
  m.count = list.length;
  m.computeBoundingSphere();
  return m;
}

export function buildWorld(scene, track, themeId, seed) {
  const t = THEMES[themeId];
  const R = rng(seed ^ 0x9e3779b9);
  const group = new THREE.Group();
  scene.add(group);
  const updaters = [];

  scene.fog = new THREE.Fog(t.fog, t.fogNear, t.fogFar);
  const sky = skyMesh(t);
  group.add(sky);
  updaters.push((time, cam) => { sky.position.copy(cam.position); sky.material.uniforms.time.value = time; });

  const hemi = new THREE.HemisphereLight(t.hemiSky, t.hemiGround, t.hemiI);
  const sun = new THREE.DirectionalLight(t.sun, t.sunI);
  sun.position.set(t.sunDir[0], Math.max(t.sunDir[1], 0.45), t.sunDir[2]).multiplyScalar(100);
  group.add(hemi, sun);

  /* ----- medan ----- */
  const SIZE = 1700, SEG = 170;
  const ground = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  const gp = ground.attributes.position;
  const colors = [];
  const cell = 60, hash = new Map();
  for (let i = 0; i < track.n; i++) {
    const p = track.pos[i];
    const key = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell);
    (hash.get(key) || hash.set(key, []).get(key)).push(i);
  }
  const nearest = (x, z) => {
    let best = 1e9, y = 0;
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      for (const i of hash.get(cx + a + ',' + (cz + b)) || []) {
        const p = track.pos[i];
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < best) { best = d; y = p.y - Math.abs(Math.sin(track.bank[i])) * HALF_W * 1.2; }
      }
    }
    return { dist: Math.sqrt(best), y };
  };
  const noise = (x, z) => Math.sin(x * 0.013) * Math.cos(z * 0.017) + Math.sin(x * 0.041 + 2) * Math.sin(z * 0.033) * 0.5;
  const c1 = col(t.ground), c2 = col(t.ground2), tmp = new THREE.Color();
  const amp = themeId === 'jakarta' ? 0.5 : themeId === 'bromo' ? 16 : 9;
  const heightAt = (x, z) => {
    const n = nearest(x, z);
    const far = clamp((n.dist - 26) / 90, 0, 1);
    const base = n.dist < 1e8 ? n.y - 1.1 : -10;
    const wild = noise(x, z) * amp + (themeId === 'jakarta' ? -14 : -8);
    let y = base * (1 - far) + wild * far;
    if (themeId === 'bali' && x < -430) y = -30; // laut di barat
    return { y, dist: n.dist };
  };
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    const h = heightAt(x, z);
    gp.setY(i, h.y);
    tmp.copy(c1).lerp(c2, clamp(noise(x * 2.7, z * 2.1) * 0.5 + 0.5, 0, 1));
    if (themeId === 'bali' && x < -390) tmp.set('#e8c98f');
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  group.add(new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })));

  /* ----- jalan ----- */
  const roadTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = t.road;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = R() < 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${v},${v},${v},${R() * 0.09})`;
      g.fillRect(R() * w, R() * h, 2, 2);
    }
    g.fillStyle = 'rgba(0,0,0,.22)';
    for (const x of [0.2, 0.33, 0.67, 0.8]) g.fillRect(x * w - 9, 0, 18, h);
    g.fillStyle = '#f7f5ee';
    g.fillRect(10, 0, 8, h);
    g.fillRect(w - 18, 0, 8, h);
    for (const x of [0.25, 0.75]) g.fillRect(x * w - 3, 0, 6, h * 0.45);
    g.fillStyle = '#ffc914';
    g.fillRect(w / 2 - 9, 0, 6, h * 0.6);
    g.fillRect(w / 2 + 3, 0, 6, h * 0.6);
  }, true);
  group.add(new THREE.Mesh(ribbon(track, -HALF_W, HALF_W, 0, 0),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: t.roadRough, metalness: t.roadMetal, side: THREE.DoubleSide, envMapIntensity: 1.4 })));

  const kerbTex = canvasTex(16, 64, (g) => {
    g.fillStyle = '#e63b2e';
    g.fillRect(0, 0, 16, 32);
    g.fillStyle = '#f7f5ee';
    g.fillRect(0, 32, 16, 32);
  }, true);
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.6, side: THREE.DoubleSide });
  const skirtMat = new THREE.MeshStandardMaterial({ color: '#171724', roughness: 0.9, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    group.add(new THREE.Mesh(ribbon(track, side * HALF_W, side * (HALF_W + 1.2), 0.02, 0.14, 1 / 5), kerbMat));
    group.add(new THREE.Mesh(ribbon(track, side * (HALF_W + 1.2), side * (HALF_W + 2.6), 0.14, -3.2), skirtMat));
    const neon = new THREE.MeshBasicMaterial({ color: side < 0 ? t.rail : t.rail2, side: THREE.DoubleSide });
    neon.color.multiplyScalar(themeId === 'jakarta' ? 2.2 : 0.9);
    group.add(new THREE.Mesh(ribbon(track, side * (HALF_W + 1.35), side * (HALF_W + 1.35), 0.75, 0.98), neon));
  }
  const posts = [];
  for (let i = 0; i < track.n; i += 2) for (const side of [-1, 1]) {
    const p = track.point(i * track.step, side * (HALF_W + 1.4), 0.45);
    posts.push({ x: p.x, y: p.y, z: p.z, ry: track.theta[i] });
  }
  group.add(instanced(new THREE.BoxGeometry(0.16, 0.9, 0.16), skirtMat, posts));

  /* ----- panel boost & ramp ----- */
  const chev = canvasTex(128, 128, (g) => {
    g.fillStyle = '#062a33';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#3dfcff';
    g.lineWidth = 18;
    for (const y of [20, 62, 104]) {
      g.beginPath();
      g.moveTo(14, y - 14);
      g.lineTo(64, y + 16);
      g.lineTo(114, y - 14);
      g.stroke();
    }
  }, true);
  const padMat = new THREE.MeshBasicMaterial({ map: chev, color: new THREE.Color(1.6, 1.6, 1.6), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const pad of track.pads) {
    const i0 = Math.round(pad.s / track.step), i1 = i0 + Math.round(pad.len / track.step);
    group.add(new THREE.Mesh(ribbon(track, pad.d - pad.w / 2, pad.d + pad.w / 2, 0.05, 0.05, 1 / 9, i0, i1), padMat));
  }
  updaters.push((time) => { chev.offset.y = (time * 1.8) % 1; });
  const rampMat = new THREE.MeshStandardMaterial({ color: '#ffc914', emissive: '#a66a00', emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 0.4 });
  for (const r of track.ramps) {
    const pos = [], idx = [];
    const steps = 8;
    const p = new THREE.Vector3();
    for (let i = 0; i <= steps; i++) {
      const s = r.s + (i / steps) * r.len, h = (i / steps) * r.height + 0.05;
      for (const [d, y] of [[r.d - r.w / 2, h], [r.d + r.w / 2, h], [r.d - r.w / 2, 0], [r.d + r.w / 2, 0]]) {
        track.point(s, d, y, p);
        pos.push(p.x, p.y, p.z);
      }
      if (i < steps) {
        const a = i * 4;
        idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4, a, a + 4, a + 2, a + 4, a + 6, a + 2, a + 1, a + 3, a + 5, a + 5, a + 3, a + 7);
      }
    }
    const a = steps * 4;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, rampMat));
  }

  /* ----- gerbang start ----- */
  const gate = (s, label, sub, bg, fg, edge) => {
    const g = new THREE.Group();
    const pole = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.4, metalness: 0.5 });
    for (const x of [-HALF_W - 2.2, HALF_W + 2.2]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 11, 0.9), pole);
      m.position.set(x, 4, 0);
      g.add(m);
    }
    const tex = textTexture(sub ? [label, sub] : [label], { w: 1024, h: 192, bg, fg, edge, size: sub ? 80 : 110 });
    for (const rot of [0, Math.PI]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2 + 5.3, 4), new THREE.MeshBasicMaterial({ map: tex }));
      b.position.set(0, 8, rot ? 0.05 : -0.05);
      b.rotation.y = rot ? 0 : Math.PI;
      g.add(b);
    }
    const f = track.frame(s);
    g.position.copy(f.pos);
    g.rotation.y = f.theta;
    group.add(g);
  };
  gate(0, 'NUSA KILAT', null, '#ffc914', '#1a1c2c', '#e63b2e');
  const gateText = {
    jakarta: [['SELAMAT NGEBUT', 'JAKARTA'], ['HATI-HATI', 'BANYAK BAJAJ']],
    bromo: [['SUGENG RAWUH', 'BROMO'], ['AWAS PASIR', 'DAN MANTAN']],
    bali: [['RAHAJENG', 'BALI'], ['PELAN DIKIT', 'PEMANDANGAN BAGUS']],
  }[themeId];
  gate(track.length * 0.34, gateText[0][0], gateText[0][1], '#13b5a3', '#ffffff', '#ffc914');
  gate(track.length * 0.69, gateText[1][0], gateText[1][1], '#e63b2e', '#fff6c2', '#ffc914');
  const checker = canvasTex(256, 32, (g) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) {
      g.fillStyle = (x + y) % 2 ? '#111' : '#fff';
      g.fillRect(x * 16, y * 16, 16, 16);
    }
  });
  const line = new THREE.Mesh(ribbon(track, -HALF_W, HALF_W, 0.04, 0.04, 1 / 3, 0, 1),
    new THREE.MeshBasicMaterial({ map: checker, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
  group.add(line);

  // tempat di tepi jalan, menjauh dari semua ruas lintasan
  const roadside = (count, minOff, maxOff, clear = minOff - 2) => {
    const out = [];
    for (let tries = 0; out.length < count && tries < count * 4; tries++) {
      const i = Math.floor(R() * track.n);
      const side = R() < 0.5 ? -1 : 1;
      const off = minOff + R() * (maxOff - minOff);
      const p = track.pos[i].clone().addScaledVector(track.right[i], side * off);
      const h = heightAt(p.x, p.z);
      if (h.dist < clear) continue;
      if (themeId === 'bali' && p.x < -400) continue;
      out.push({ x: p.x, y: h.y, z: p.z, side, theta: track.theta[i] });
    }
    return out;
  };

  const themeBuilders = { jakarta, bromo, bali };
  themeBuilders[themeId]({ group, track, R, roadside, updaters, t, heightAt });

  return {
    group,
    sky,
    update: (time, cam, dt) => updaters.forEach((u) => u(time, cam, dt)),
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        o.geometry?.dispose?.();
        for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); }
      });
    },
  };
}

/* ========== JAKARTA MALAM ========== */
function windowTexture(R, hue) {
  return canvasTex(128, 256, (g) => {
    g.fillStyle = '#0b0c1c';
    g.fillRect(0, 0, 128, 256);
    for (let y = 6; y < 250; y += 12) for (let x = 6; x < 122; x += 14) {
      const r = R();
      if (r < 0.55) continue;
      g.fillStyle = r > 0.93 ? '#ff5fd2' : r > 0.86 ? '#3dfcff' : `hsl(${hue},80%,${55 + R() * 30}%)`;
      g.fillRect(x, y, 9, 6);
    }
  });
}

function jakarta({ group, track, R, roadside, updaters }) {
  const boxG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  for (const hue of [42, 205, 285]) {
    const tex = windowTexture(R, hue);
    const mat = new THREE.MeshStandardMaterial({ color: '#1b1d38', roughness: 0.5, metalness: 0.4, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.95 });
    const list = roadside(120, 28, 190, 27).map((p) => {
      const sx = 10 + R() * 16;
      return { x: p.x, y: p.y - 2, z: p.z, ry: p.theta, sx, sy: 18 + R() * R() * 90, sz: sx * (0.7 + R() * 0.6) };
    });
    group.add(instanced(boxG, mat, list));
  }
  // lampu jalan
  const lamps = [];
  for (let i = 0; i < track.n; i += 14) {
    const side = (i / 14) % 2 ? 1 : -1;
    const p = track.point(i * track.step, side * (HALF_W + 2.4), 0);
    lamps.push({ p, ry: track.theta[i], side });
  }
  group.add(instanced(new THREE.CylinderGeometry(0.12, 0.18, 8, 6).translate(0, 4, 0), new THREE.MeshStandardMaterial({ color: '#2a2c48' }),
    lamps.map(({ p }) => ({ x: p.x, y: p.y, z: p.z }))));
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.1) });
  group.add(instanced(new THREE.SphereGeometry(0.38, 8, 6), bulbMat, lamps.map(({ p }) => ({ x: p.x, y: p.y + 8, z: p.z }))));
  // papan reklame neon
  const ads = [['WARKOP 24 JAM', '#1a1c2c', '#3dfcff'], ['SATE MADURA', '#2a0a2e', '#ffc914'], ['NASI GORENG GILA', '#2b0b0b', '#ff8a5c'],
    ['ES KOPI SUSU', '#062a26', '#7dffcf'], ['TAMBAL BAN', '#1a1c2c', '#ff5fd2'], ['MARTABAK LEGIT', '#201a05', '#ffe066']];
  const spots = roadside(30, 16, 24, 15);
  spots.forEach((p, i) => {
    const [txt, bg, fg] = ads[i % ads.length];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.6), new THREE.MeshBasicMaterial({ map: textTexture([txt], { bg, fg, edge: fg, h: 168, size: 68 }), side: THREE.DoubleSide, color: new THREE.Color(1.25, 1.25, 1.25) }));
    m.position.set(p.x, p.y + 6 + R() * 6, p.z);
    m.rotation.y = p.theta + Math.PI - p.side * 0.5;
    group.add(m);
  });
  // tugu dengan lidah api emas di tengah kota
  const stone = new THREE.MeshStandardMaterial({ color: '#d9d4e8', emissive: '#4a4480', emissiveIntensity: 0.7, roughness: 0.6 });
  const tugu = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4, 9, 130, 4).translate(0, 65, 0), stone);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(9, 4, 7, 4).translate(0, 133, 0), stone);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(6, 18, 7).translate(0, 146, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.3), fog: false }));
  tugu.add(shaft, cup, flame);
  tugu.position.y = -12;
  group.add(tugu);
  // lampu sorot langit
  const beamMat = new THREE.MeshBasicMaterial({ color: '#8a6bff', transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beams = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.ConeGeometry(14, 320, 12, 1, true).rotateX(Math.PI).translate(0, 160, 0), beamMat);
    const a = (i / 5) * 6.28;
    b.position.set(Math.cos(a) * 180, -10, Math.sin(a) * 180);
    group.add(b);
    beams.push(b);
  }
  updaters.push((time) => beams.forEach((b, i) => { b.rotation.z = Math.sin(time * 0.4 + i * 2) * 0.45; b.rotation.x = Math.cos(time * 0.3 + i) * 0.35; }));
}

/* ========== BROMO FAJAR ========== */
function mountain(radius, height, color, R, crater = 0) {
  const g = new THREE.CylinderGeometry(radius * (crater || 0.02), radius, height, 26, 10, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + Math.sin(a * 13) * 0.06 + Math.sin(a * 5 + y * 0.05) * 0.08;
    p.setXYZ(i, x * k, y + (y < height / 2 - 0.1 ? (R() - 0.5) * 3 : 0), z * k);
  }
  g.translate(0, height / 2, 0);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
}

function bromo({ group, R, roadside, updaters }) {
  const main = mountain(150, 120, '#5b4a52', R, 0.3);
  main.position.set(0, -25, 0);
  group.add(main);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(40, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.8, 0.15) }));
  glow.position.set(0, 90, 0);
  group.add(glow);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + R() * 0.3;
    const m = mountain(120 + R() * 140, 70 + R() * 130, i % 3 ? '#4a3b5c' : '#6a4a5e', R);
    m.position.set(Math.cos(a) * (660 + R() * 120), -40, Math.sin(a) * (660 + R() * 120));
    group.add(m);
  }
  // asap kawah
  const c = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,235,225,.75)');
    r.addColorStop(1, 'rgba(255,235,225,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const puffs = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c, transparent: true, depthWrite: false }));
    group.add(s);
    puffs.push({ s, o: i / 26, x: (R() - 0.5) * 24, z: (R() - 0.5) * 24 });
  }
  updaters.push((time) => puffs.forEach((p) => {
    const u = (time * 0.04 + p.o) % 1;
    p.s.position.set(p.x + u * u * 110, 90 + u * 150, p.z + u * 25);
    p.s.scale.setScalar(25 + u * 90);
    p.s.material.opacity = Math.sin(u * Math.PI) * 0.8;
  }));
  // cemara gunung
  const trunk = new THREE.CylinderGeometry(0.25, 0.35, 2, 5).translate(0, 1, 0);
  const tiers = mergeGeometries([0, 1, 2].map((i) => new THREE.ConeGeometry(2.4 - i * 0.55, 3, 7).translate(0, 2.8 + i * 1.7, 0)));
  const trees = roadside(420, 16, 150, 16).map((p) => ({ x: p.x, y: p.y - 0.3, z: p.z, s: 0.8 + R() * 1.1, ry: R() * 6 }));
  group.add(instanced(trunk, new THREE.MeshStandardMaterial({ color: '#4a3128' }), trees));
  group.add(instanced(tiers, new THREE.MeshStandardMaterial({ color: '#2f4a44', roughness: 1, flatShading: true }), trees));
  const rocks = roadside(300, 14, 110, 14).map((p) => ({ x: p.x, y: p.y, z: p.z, sx: 0.6 + R() * 2.5, sy: 0.4 + R() * 1.6, sz: 0.6 + R() * 2.5, ry: R() * 6 }));
  group.add(instanced(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#70564e', flatShading: true, roughness: 1 }), rocks));
  // umbul-umbul warna-warni
  const flags = roadside(90, 13.5, 15, 13).map((p, i) => ({ x: p.x, y: p.y + 4.6, z: p.z, ry: p.theta, color: ['#e63b2e', '#f7f5ee', '#ffc914', '#13b5a3'][i % 4] }));
  group.add(instanced(new THREE.BoxGeometry(0.1, 9, 0.1), new THREE.MeshStandardMaterial({ color: '#c9a36b' }), flags.map((f) => ({ ...f, color: null }))));
  group.add(instanced(new THREE.PlaneGeometry(1.1, 6).translate(0.6, 1.2, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), flags));
  // balon udara di langit fajar
  const balloons = [];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    const color = ['#e63b2e', '#ffc914', '#13b5a3', '#7b4bd6'][i % 4];
    const env = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 12), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, flatShading: true }));
    env.scale.y = 1.15;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 3), new THREE.MeshStandardMaterial({ color: '#6b4a2b' }));
    basket.position.y = -13;
    b.add(env, basket);
    const a = R() * 6.28, r = 200 + R() * 260;
    b.position.set(Math.cos(a) * r, 70 + R() * 70, Math.sin(a) * r);
    group.add(b);
    balloons.push({ b, y: b.position.y, o: R() * 6 });
  }
  updaters.push((time) => balloons.forEach((q) => { q.b.position.y = q.y + Math.sin(time * 0.5 + q.o) * 4; }));
}

/* ========== BALI SENJA ========== */
function bali({ group, track, R, roadside, updaters, t }) {
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 2600, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    fog: false,
    uniforms: { time: { value: 0 }, deep: { value: col('#14507a') }, shallow: { value: col('#1fb5ad') }, sky: { value: col(t.horizon) }, sunDir: { value: new THREE.Vector3(...t.sunDir).normalize() }, fogCol: { value: col(t.fog) } },
    vertexShader: `varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.0); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec3 w; uniform float time; uniform vec3 deep, shallow, sky, sunDir, fogCol;
      void main(){
        vec2 p = w.xz;
        float a = sin(p.x*0.09 + time*1.3) + sin(p.y*0.13 - time*1.1) + sin((p.x+p.y)*0.21 + time*2.0)*0.6;
        float b = cos(p.x*0.17 - time*0.9) + cos(p.y*0.07 + time*0.7) + sin((p.x-p.y)*0.33 + time*2.4)*0.5;
        vec3 n = normalize(vec3(a*0.07, 1.0, b*0.07));
        vec3 v = normalize(cameraPosition - w);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        vec3 c = mix(deep, shallow, smoothstep(-900.0, -420.0, w.x));
        c = mix(c, sky, fres*0.8);
        float spec = pow(max(dot(reflect(-sunDir, n), v), 0.0), 120.0);
        c += vec3(1.6,1.2,0.7)*spec*2.0;
        float foam = smoothstep(0.75, 1.0, sin(w.x*0.12 + time*1.6 + sin(p.y*0.04)*2.0)) * smoothstep(-470.0, -425.0, w.x);
        c = mix(c, vec3(1.0), foam*0.7);
        float d = length(cameraPosition - w);
        c = mix(c, fogCol, smoothstep(500.0, 1500.0, d));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sea.position.set(-1215, -9, 0);
  group.add(sea);
  updaters.push((time) => { sea.material.uniforms.time.value = time; });

  // kelapa
  const trunkParts = [];
  for (let i = 0; i < 6; i++) {
    trunkParts.push(new THREE.CylinderGeometry(0.28 - i * 0.02, 0.34 - i * 0.02, 1.8, 6).rotateZ(-i * 0.045).translate(i * i * 0.05, i * 1.7 + 0.9, 0));
  }
  const fronds = [];
  for (let i = 0; i < 8; i++) {
    const f = new THREE.PlaneGeometry(5.2, 1.3, 6, 1);
    const p = f.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const u = (p.getX(v) + 2.6) / 5.2;
      p.setY(v, p.getY(v) * (1 - u * 0.85));
      p.setZ(v, -u * u * 2.4 + u * 1.0);
    }
    f.rotateX(-Math.PI / 2).translate(2.6, 0, 0).rotateY((i / 8) * Math.PI * 2);
    f.translate(1.8, 10.8, 0);
    fronds.push(f);
  }
  const frondG = mergeGeometries(fronds);
  frondG.computeVertexNormals();
  const palms = roadside(330, 14, 90, 14).map((p) => ({ x: p.x, y: p.y - 0.4, z: p.z, s: 0.75 + R() * 0.7, ry: R() * 6.28 }));
  group.add(instanced(mergeGeometries(trunkParts), new THREE.MeshStandardMaterial({ color: '#8a6440', roughness: 1 }), palms));
  group.add(instanced(frondG, new THREE.MeshStandardMaterial({ color: '#2f9e4f', side: THREE.DoubleSide, roughness: 0.8, flatShading: true }), palms));

  // candi bentar (gapura terbelah) mengapit jalan
  const brick = new THREE.MeshStandardMaterial({ color: '#b5523b', roughness: 0.9, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: '#e7d3ae', roughness: 0.8 });
  for (const frac of [0.12, 0.47, 0.83]) {
    const s = track.length * frac, f = track.frame(s);
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      let y = 0;
      for (let i = 0; i < 7; i++) {
        const w = 6 - i * 0.75, h = 2.2 - i * 0.12;
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.4 - i * 0.3), brick);
        b.position.set((side * w) / 2, y + h / 2, 0);
        const c = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.3, 3.8 - i * 0.3), trim);
        c.position.set((side * (w + 0.5)) / 2, y + h, 0);
        g.add(b, c);
        y += h;
      }
      g.position.copy(f.pos).addScaledVector(f.right, -side * (HALF_W + 2.2));
      g.position.y -= 1;
      // sumbu x lokal = -right; sisi datar gapura menghadap jalan
      g.rotation.y = f.theta;
      group.add(g);
    }
  }
  // payung upacara
  const umb = roadside(110, 13.5, 17, 13).map((p, i) => ({ x: p.x, y: p.y, z: p.z, color: i % 2 ? '#ffc914' : '#f7f5ee' }));
  group.add(instanced(new THREE.CylinderGeometry(0.08, 0.08, 4, 5).translate(0, 2, 0), trim, umb.map((u) => ({ ...u, color: null }))));
  group.add(instanced(new THREE.ConeGeometry(1.8, 1, 10, 1, true).translate(0, 4.2, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), umb));
  // layang-layang
  const kites = [];
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const color = ['#e63b2e', '#ffc914', '#13b5a3', '#ffffff'][i % 4];
    const k = new THREE.Mesh(new THREE.CircleGeometry(4, 4), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    k.scale.y = 1.3;
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 20).translate(0, -15, 0), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    g.add(k, tail);
    const a = R() * 6.28, r = 120 + R() * 300;
    g.position.set(Math.cos(a) * r, 55 + R() * 55, Math.sin(a) * r);
    g.rotation.y = R() * 6.28;
    group.add(g);
    kites.push({ g, p: g.position.clone(), o: R() * 6 });
  }
  updaters.push((time) => kites.forEach((q) => {
    q.g.position.set(q.p.x + Math.sin(time * 0.7 + q.o) * 6, q.p.y + Math.sin(time * 1.1 + q.o) * 3, q.p.z);
    q.g.rotation.z = Math.sin(time * 0.9 + q.o) * 0.25;
  }));
}
