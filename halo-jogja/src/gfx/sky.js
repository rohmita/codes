// Langit, matahari/bulan, kabut, hujan, abu, dan peta pantulan.
import * as THREE from 'three';
import { lerp, smooth } from '../util.js';
import { setNight, M } from './builder.js';

// jam, zenit, cakrawala, warna matahari, intensitas matahari, intensitas langit
const KEYS = [
  [0, '#0a1030', '#2a2647', '#8fa6e8', 0.45, 0.55],
  [4.8, '#141a44', '#4a3656', '#8fa6e8', 0.35, 0.55],
  [6, '#4a5e9c', '#f0a070', '#ffb070', 1.4, 0.8],
  [8, '#5a97d8', '#cfe0ea', '#ffe6c0', 2.6, 1.0],
  [12, '#3f86d4', '#cfe4f2', '#fff4e0', 3.0, 1.05],
  [15.8, '#568acb', '#eed9b4', '#ffdca6', 2.6, 1.0],
  [17.6, '#47528f', '#f39a50', '#ff8a3c', 1.9, 0.85],
  [18.6, '#241f55', '#a0475a', '#ff6a4a', 0.8, 0.8],
  [20, '#0c1236', '#362a4c', '#8fa6e8', 0.45, 0.6],
  [24, '#0a1030', '#2a2647', '#8fa6e8', 0.45, 0.55],
].map(([t, a, b, c, i, h]) => ({ t, top: new THREE.Color(a), hor: new THREE.Color(b), sun: new THREE.Color(c), i, h }));

const vert = `varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`;
const frag = `
uniform vec3 top, hor, sunCol, sunDir; uniform float night, cloud, t; varying vec3 vP;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*n(p); p*=2.1; a*=0.5; } return v; }
void main(){
  vec3 d = normalize(vP);
  float y = max(d.y, 0.0);
  vec3 col = mix(hor, top, pow(y, 0.55));
  float s = max(dot(d, sunDir), 0.0);
  col += sunCol * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.25) * (1.0 - cloud*0.7);
  if (d.y > 0.01) {
    vec2 uv = d.xz / (d.y + 0.18);
    float c = smoothstep(0.52 - cloud*0.3, 0.9 - cloud*0.3, fbm(uv*1.6 + vec2(t*0.006, 0.0)));
    vec3 cc = mix(hor*1.25 + sunCol*0.12, vec3(0.32,0.34,0.4), cloud) * mix(1.0, 0.45, night);
    col = mix(col, cc, c * smoothstep(0.01, 0.2, d.y) * 0.8);
    vec2 sp = d.xz / (d.y + 0.6) * 140.0;
    float star = step(0.985, h(floor(sp))) * smoothstep(0.35, 0.0, length(fract(sp) - 0.5));
    col += vec3(star) * night * (1.0 - c) * (1.0 - cloud) * 1.4;
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.time = 16.5;
    this.rain = 0;
    this.rainTarget = 0;
    this.ash = 0;
    this.night = 0;
    this.uniforms = {
      top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 }, cloud: { value: 0 }, t: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vert, fragmentShader: frag, side: THREE.BackSide, depthWrite: false, fog: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 18), mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    scene.add(this.dome);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a775e, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    const s = this.sun.shadow;
    s.mapSize.set(2048, 2048);
    Object.assign(s.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 });
    s.bias = -0.0004;
    s.normalBias = 0.5;
    scene.add(this.hemi, this.sun, this.sun.target);
    scene.fog = new THREE.Fog(0x88a0b0, 90, 620);

    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    this.envDome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), mat);
    this.envScene.add(this.envDome);
    this.envAge = 99;
    this.envTime = -99;
    scene.environmentIntensity = 0.45;

    const N = 2600;
    const pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = (Math.random() - 0.5) * 60;
      pos.set([x, y, z, x + 0.06, y - 0.8, z], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaac4e8, transparent: true, opacity: 0, depthWrite: false }));
    this.rainMesh.frustumCulled = false;
    scene.add(this.rainMesh);

    const ap = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) ap.set([(Math.random() - 0.5) * 50, Math.random() * 20, (Math.random() - 0.5) * 50], i * 3);
    const ag = new THREE.BufferGeometry();
    ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
    this.ashMesh = new THREE.Points(ag, new THREE.PointsMaterial({ color: 0xb8b2ac, size: 0.12, transparent: true, opacity: 0, depthWrite: false }));
    this.ashMesh.frustumCulled = false;
    scene.add(this.ashMesh);
  }

  update(dt, focus, camera, backdrop) {
    const t = ((this.time % 24) + 24) % 24;
    let i = 0;
    while (KEYS[i + 1].t < t) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = (t - a.t) / (b.t - a.t || 1);
    this.rain = lerp(this.rain, this.rainTarget, Math.min(1, dt * 0.5));
    const cloud = Math.max(this.rain, this.ash);
    const u = this.uniforms;
    u.top.value.copy(a.top).lerp(b.top, k);
    u.hor.value.copy(a.hor).lerp(b.hor, k);
    const grey = new THREE.Color(this.ash > this.rain ? '#77706a' : '#5d6678');
    const night = t < 12 ? 1 - smooth(5.2, 6.8, t) : smooth(17.2, 19, t);
    grey.multiplyScalar(1 - night * 0.7);
    u.top.value.lerp(grey, cloud * 0.75);
    u.hor.value.lerp(grey, cloud * 0.7);
    u.sunCol.value.copy(a.sun).lerp(b.sun, k);
    u.night.value = night;
    u.cloud.value = cloud;
    u.t.value += dt;
    this.night = night;

    // matahari terbit di timur, condong ke selatan
    const day = (t - 6) / 12;
    const sunUp = t > 5.5 && t < 18.8;
    const ang = sunUp ? Math.PI * Math.min(0.97, Math.max(0.04, day)) : Math.PI * 0.35;
    u.sunDir.value.set(Math.cos(ang), Math.max(0.08, Math.sin(ang)), 0.35).normalize();
    this.sun.color.copy(u.sunCol.value);
    this.sun.intensity = lerp(a.i, b.i, k) * (1 - cloud * 0.6);
    this.hemi.intensity = lerp(a.h, b.h, k) * (1.22 + cloud * 0.15);
    this.hemi.color.copy(u.top.value).lerp(new THREE.Color('#ffffff'), 0.55);
    this.sun.position.copy(u.sunDir.value).multiplyScalar(90).add(focus);
    this.sun.target.position.copy(focus);

    this.scene.fog.color.copy(u.hor.value).lerp(u.top.value, 0.2);
    this.scene.fog.near = lerp(110, 30, cloud);
    this.scene.fog.far = lerp(700, 260, cloud);
    this.dome.position.copy(camera.position);

    setNight(night);
    M.road.roughness = lerp(0.92, 0.18, this.rain);
    M.road.metalness = lerp(0, 0.35, this.rain);
    M.road.color.setScalar(lerp(1, 0.6, this.rain));
    M.ground.color.setScalar(lerp(1, 0.75, this.rain));

    for (const bd of backdrop || []) bd.m.color.copy(bd.base).multiplyScalar(1 - night * 0.75).lerp(u.hor.value, bd.far + cloud * 0.3);

    this.envAge += dt;
    if (this.envAge > 4 && Math.abs(t - this.envTime) > 0.2) {
      this.envAge = 0;
      this.envTime = t;
      const old = this.envRT;
      this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100);
      this.scene.environment = this.envRT.texture;
      old?.dispose();
    }
    this.scene.environmentIntensity = lerp(0.45, 0.9, night * 0.5 + this.rain * 0.5);

    this.rainMesh.material.opacity = this.rain * 0.5;
    this.rainMesh.visible = this.rain > 0.03;
    if (this.rainMesh.visible) {
      this.rainMesh.position.set(camera.position.x, camera.position.y - 14 + ((-u.t.value * 22) % 8 + 8) % 8, camera.position.z);
    }
    this.ashMesh.material.opacity = this.ash * 0.9;
    this.ashMesh.visible = this.ash > 0.03;
    if (this.ashMesh.visible) this.ashMesh.position.set(camera.position.x + Math.sin(u.t.value * 0.4), camera.position.y - 8 + ((-u.t.value * 1.2) % 4), camera.position.z);
  }
}
