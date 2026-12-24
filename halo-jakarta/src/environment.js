// Sky, sun, day/night, rain, flood water and fireworks.
import * as THREE from 'three';
import { radial } from './textures.js';
import { FLOOD } from './mapdata.js';
import { clamp, damp, lerp } from './util.js';

// hour, sky top, horizon, sun colour, sun, hemi sky, hemi ground, hemi, exposure, night
const KEYS = [
  [0, 0x050a1c, 0x1a2444, 0x8fa8ff, 0.35, 0x4a5c96, 0x2a2430, 0.75, 1.05, 1],
  [5, 0x0b1430, 0x3a3560, 0x8fa8ff, 0.3, 0x55609a, 0x2e2830, 0.75, 1.05, 1],
  [6.2, 0x3b5f9e, 0xffab73, 0xffb070, 1.6, 0xa8b8e0, 0x6a5648, 0.85, 1.0, 0.35],
  [8, 0x3f86d6, 0xcfe2ee, 0xfff0d6, 2.6, 0xcfe2ff, 0x8a7a68, 0.95, 0.92, 0],
  [12, 0x2f74cc, 0xc6dcea, 0xfffaf0, 3.0, 0xd6e6ff, 0x948470, 1.0, 0.85, 0],
  [15.5, 0x3a7cc9, 0xdbdfdc, 0xffe9c0, 2.8, 0xd2dff5, 0x8f7c66, 0.95, 0.9, 0],
  [17.2, 0x44689f, 0xffbd75, 0xffa04a, 2.9, 0xc9b8cf, 0x7a5a46, 0.85, 0.98, 0.08],
  [18.1, 0x2c3f73, 0xff7a4a, 0xff6a33, 1.5, 0x9a86b8, 0x584048, 0.85, 1.05, 0.5],
  [19, 0x10183a, 0x4b355f, 0xa9b8ff, 0.35, 0x57649c, 0x2c2630, 0.8, 1.08, 0.95],
  [24, 0x050a1c, 0x1a2444, 0x8fa8ff, 0.35, 0x4a5c96, 0x2a2430, 0.75, 1.05, 1],
];

const ca = new THREE.Color(), cb = new THREE.Color();
function sample(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= hour) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  const col = (k, out) => out.copy(ca.set(a[k])).lerp(cb.set(b[k]), t);
  const num = (k) => lerp(a[k], b[k], t);
  return { col, num };
}

const skyShader = {
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = position;
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_Position = p.xyww;
    }`,
  fragmentShader: `
    uniform vec3 top, horizon, sunColor, sunDir;
    uniform float cloud, time, night;
    varying vec3 vDir;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.13; a *= 0.5; }
      return v;
    }
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 col = mix(horizon, top, pow(h, 0.55));
      float s = max(dot(d, sunDir), 0.0);
      col += sunColor * (pow(s, 8.0) * 0.18 + pow(s, 90.0) * 0.5) * (1.0 - cloud * 0.8);
      col += sunColor * smoothstep(0.9993, 0.9997, s) * 8.0 * (1.0 - cloud) * (1.0 - night * 0.8);
      if (d.y > 0.0) {
        vec2 uv = d.xz / (d.y + 0.18) * 1.3 + time * 0.006;
        float f = fbm(uv);
        float c = smoothstep(0.62 - cloud * 0.45, 0.95 - cloud * 0.3, f) * smoothstep(0.0, 0.16, d.y);
        vec3 lit = mix(horizon * 1.08 + sunColor * 0.22 * (0.4 + s), top * 0.55 + horizon * 0.35, smoothstep(0.6, 1.0, f));
        lit = mix(lit, vec3(dot(lit, vec3(0.33))) * 0.72, cloud * 0.75);
        col = mix(col, lit, c * 0.93);
        vec2 sg = floor(d.xz / (d.y + 0.4) * 260.0);
        col += vec3(step(0.9972, hash(sg))) * night * (1.0 - c) * (1.0 - cloud) * smoothstep(0.1, 0.4, d.y) * 0.85;
      }
      if (d.y < 0.0) col = mix(horizon, horizon * 0.35, min(-d.y * 4.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export class Environment {
  constructor(game, M) {
    const { scene, renderer, quality } = game;
    this.game = game;
    this.M = M;
    this.hour = 15.7;
    this.night = 0;
    this.rain = 0;
    this.rainTarget = 0;
    this.wet = 0;
    this.flood = 0;
    this.floodTarget = 0;
    this.weatherTimer = 240;
    this.forced = null;
    this.time = 0;
    this.lastEnv = -99;
    this.sunDir = new THREE.Vector3(0, 1, 0);

    this.uniforms = {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunColor: { value: new THREE.Color() },
      sunDir: { value: this.sunDir }, cloud: { value: 0.25 }, time: { value: 0 }, night: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({ ...skyShader, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    scene.add(this.sky);
    this.envScene = new THREE.Scene();
    this.envScene.add(new THREE.Mesh(this.sky.geometry, skyMat));
    this.pmrem = new THREE.PMREMGenerator(renderer);

    scene.fog = new THREE.FogExp2(0xcccccc, 0.0021);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = quality.shadow > 0;
    if (quality.shadow) {
      this.sun.shadow.mapSize.set(quality.shadow, quality.shadow);
      const c = this.sun.shadow.camera;
      c.left = c.bottom = -75;
      c.right = c.top = 75;
      c.near = 10;
      c.far = 420;
      this.sun.shadow.bias = -0.0004;
      this.sun.shadow.normalBias = 0.6;
    }
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    scene.add(this.hemi);

    // A small pool of real lights that follows the nearest street lamps.
    this.points = [];
    for (let i = 0; i < quality.lights; i++) {
      const l = new THREE.PointLight(0xffbd72, 0, 26, 1.6);
      scene.add(l);
      this.points.push(l);
    }
    this.head = new THREE.SpotLight(0xfff2d0, 0, 60, 0.55, 0.6, 1.2);
    scene.add(this.head, this.head.target);
    this.lampTimer = 0;

    const N = quality.rain;
    const pos = new Float32Array(N * 6);
    this.drops = [];
    for (let i = 0; i < N; i++) this.drops.push([(Math.random() - 0.5) * 60, Math.random() * 28, (Math.random() - 0.5) * 60]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc4d8ee, transparent: true, opacity: 0, depthWrite: false }));
    this.rainMesh.frustumCulled = false;
    scene.add(this.rainMesh);

    const water = new THREE.MeshStandardMaterial({ color: 0x7a6448, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.9, normalMap: game.waterNormal, normalScale: new THREE.Vector2(0.35, 0.35) });
    const fg = new THREE.PlaneGeometry(FLOOD.x1 - FLOOD.x0, FLOOD.z1 - FLOOD.z0);
    const uv = fg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 26);
    fg.rotateX(-Math.PI / 2);
    this.floodMesh = new THREE.Mesh(fg, water);
    this.floodMesh.position.set((FLOOD.x0 + FLOOD.x1) / 2, -0.5, (FLOOD.z0 + FLOOD.z1) / 2);
    this.floodMesh.visible = false;
    scene.add(this.floodMesh);

    this.sparkTexture = radial('rgba(255,255,255,1)');
    this.fireworks = [];
    this.fireworkRate = 0;
    this.fireworkTimer = 0;
  }

  setWeather(kind) {
    this.forced = kind;
    this.rainTarget = kind === 'rain' ? 1 : 0;
    this.floodTarget = kind === 'rain' ? this.floodTarget : 0;
  }

  setFlood(on) {
    this.floodTarget = on ? 0.75 : 0;
  }

  depth(x, z) {
    if (this.flood < 0.02 || x < FLOOD.x0 || x > FLOOD.x1 || z < FLOOD.z0 || z > FLOOD.z1) return 0;
    const edge = Math.min(x - FLOOD.x0, FLOOD.x1 - x, z - FLOOD.z0, FLOOD.z1 - z);
    return this.flood * clamp(edge / 5 + 0.3, 0, 1);
  }

  burst(x, y, z) {
    const N = 260;
    const pos = new Float32Array(N * 3), vel = [];
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = 18 * (0.85 + Math.random() * 0.3);
      const r = Math.sqrt(1 - u * u);
      vel.push([r * Math.cos(a) * s, u * s, r * Math.sin(a) * s]);
      pos.set([x, y, z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const color = new THREE.Color().setHSL(Math.random(), 0.95, 0.62).multiplyScalar(2.5);
    const m = new THREE.PointsMaterial({ color, size: 3.2, map: this.sparkTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    this.game.scene.add(p);
    this.fireworks.push({ p, vel, life: 2.4 });
    this.game.audio.boom();
  }

  updateFireworks(dt) {
    if (this.fireworkRate > 0 && (this.fireworkTimer -= dt) <= 0) {
      this.fireworkTimer = this.fireworkRate * (0.5 + Math.random());
      this.burst((Math.random() - 0.5) * 150, 38 + Math.random() * 55, -90 + (Math.random() - 0.5) * 60);
    }
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const f = this.fireworks[i];
      f.life -= dt;
      const a = f.p.geometry.attributes.position;
      f.vel.forEach((v, k) => {
        v[0] *= 1 - 1.4 * dt;
        v[1] = v[1] * (1 - 1.4 * dt) - 7 * dt;
        v[2] *= 1 - 1.4 * dt;
        a.setXYZ(k, a.getX(k) + v[0] * dt, a.getY(k) + v[1] * dt, a.getZ(k) + v[2] * dt);
      });
      a.needsUpdate = true;
      f.p.material.opacity = clamp(f.life / 1.4, 0, 1);
      if (f.life <= 0) {
        this.game.scene.remove(f.p);
        f.p.geometry.dispose();
        f.p.material.dispose();
        this.fireworks.splice(i, 1);
      }
    }
  }

  update(dt, camera, focus) {
    const { game, M } = this;
    this.time += dt;
    this.hour = (this.hour + dt / 60) % 24;

    // Passing showers when no mission controls the weather.
    if (!this.forced && (this.weatherTimer -= dt) <= 0) {
      const raining = this.rainTarget > 0;
      this.rainTarget = raining ? 0 : 1;
      this.weatherTimer = raining ? 300 + Math.random() * 300 : 60 + Math.random() * 50;
    }
    this.rain = damp(this.rain, this.rainTarget, 0.35, dt);
    this.wet = damp(this.wet, this.rainTarget, this.rainTarget ? 0.2 : 0.04, dt);
    this.flood += clamp(this.floodTarget - this.flood, -dt * 0.25, dt * 0.25);

    const s = sample(this.hour);
    const u = this.uniforms;
    s.col(1, u.top.value);
    s.col(2, u.horizon.value);
    s.col(3, u.sunColor.value);
    const gloom = this.rain * 0.7;
    const grey = (c, k) => {
      const l = (c.r + c.g + c.b) / 3;
      c.r = lerp(c.r, l * k, this.rain * 0.8);
      c.g = lerp(c.g, l * k, this.rain * 0.8);
      c.b = lerp(c.b, l * k * 1.06, this.rain * 0.8);
    };
    grey(u.top.value, 0.75);
    grey(u.horizon.value, 0.8);
    this.night = s.num(9);
    u.night.value = this.night;
    u.cloud.value = 0.28 + this.rain * 0.72;
    u.time.value = this.time;

    // Sun by day, moon by night, sharing one shadow-casting light.
    const day = this.hour > 5.6 && this.hour < 18.6;
    const t = day ? (this.hour - 5.6) / 13 : (((this.hour - 18.6 + 24) % 24) / 11);
    const el = Math.max(0.09, Math.sin(Math.PI * clamp(t, 0, 1)) * 1.15);
    const az = lerp(1.9, -1.9, t);
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * 0.75 - 0.1).normalize();
    this.sun.color.copy(u.sunColor.value);
    this.sun.intensity = s.num(4) * (1 - gloom);
    const snap = 150 / (this.sun.shadow.mapSize.x || 1024);
    const fx = Math.round(focus.x / snap) * snap, fz = Math.round(focus.z / snap) * snap;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + this.sunDir.x * 200, this.sunDir.y * 200, fz + this.sunDir.z * 200);
    s.col(5, this.hemi.color);
    s.col(6, this.hemi.groundColor);
    this.hemi.intensity = s.num(7) * (1 - this.rain * 0.1);

    game.scene.fog.color.copy(u.horizon.value);
    game.scene.fog.density = 0.00145 + this.rain * 0.004 + (this.hour > 5 && this.hour < 8 ? 0.0012 : 0);
    game.renderer.toneMappingExposure = s.num(8);
    this.sky.position.copy(camera.position);

    if (Math.abs(this.hour - this.lastEnv) > 0.35 || Math.abs(this.rain - (this.envRain ?? 0)) > 0.2) {
      this.lastEnv = this.hour;
      this.envRain = this.rain;
      const old = this.envTarget;
      this.envTarget = this.pmrem.fromScene(this.envScene, 0.02, 1, 1000);
      game.scene.environment = this.envTarget.texture;
      old?.dispose();
    }
    game.scene.environmentIntensity = 0.7;

    // City lights.
    const n = this.night;
    for (const m of M.facades) m.emissiveIntensity = n * 0.95;
    M.sign.emissiveIntensity = n * 0.55;
    M.glow.emissiveIntensity = 0.25 + n * 1.35;
    M.flood.emissiveIntensity = n * 0.26;
    M.pool.opacity = n * (0.55 + this.wet * 0.3);
    game.vmats.head.emissiveIntensity = 0.15 + n * 3;

    // Wet streets become mirrors.
    M.asphalt.roughness = lerp(0.92, 0.16, this.wet);
    M.asphalt.metalness = this.wet * 0.35;
    M.asphalt.color.setScalar(1 - this.wet * 0.35);
    M.paving.roughness = lerp(0.9, 0.35, this.wet);
    M.mark.roughness = lerp(0.6, 0.2, this.wet);

    if ((this.lampTimer -= dt) <= 0) {
      this.lampTimer = 0.4;
      const near = game.lamps
        .map((l) => [(l.x - focus.x) ** 2 + (l.z - focus.z) ** 2, l])
        .sort((a, b) => a[0] - b[0]);
      this.points.forEach((p, i) => near[i] && p.position.set(near[i][1].x, near[i][1].y, near[i][1].z));
    }
    for (const p of this.points) p.intensity = n * 55;
    const v = game.player.vehicle;
    if (v && n > 0.15) {
      const f = v.forward();
      this.head.intensity = n * 260;
      this.head.position.set(v.pos.x + f.x * (v.spec.len / 2 - 0.2), v.pos.y + 1.1, v.pos.z + f.z * (v.spec.len / 2 - 0.2));
      this.head.target.position.set(v.pos.x + f.x * 18, 0, v.pos.z + f.z * 18);
    } else this.head.intensity = 0;

    // Rain streaks around the camera.
    this.rainMesh.visible = this.rain > 0.03;
    this.rainMesh.material.opacity = this.rain * 0.45;
    if (this.rainMesh.visible) {
      const a = this.rainMesh.geometry.attributes.position;
      const c = camera.position;
      this.drops.forEach((d, i) => {
        d[1] -= dt * 26;
        if (d[1] < -6) d[1] += 28;
        const x = c.x + d[0], y = c.y + d[1] - 8, z = c.z + d[2];
        a.setXYZ(i * 2, x, y, z);
        a.setXYZ(i * 2 + 1, x + 0.12, y + 0.9, z + 0.05);
      });
      a.needsUpdate = true;
    }

    this.floodMesh.visible = this.flood > 0.02;
    this.floodMesh.position.y = this.flood + Math.sin(this.time * 1.4) * 0.015;
    if (this.floodMesh.visible) this.floodMesh.material.normalMap?.offset.set(this.time * 0.02, this.time * 0.013);
    this.updateFireworks(dt);
  }
}
