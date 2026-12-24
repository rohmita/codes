// Efek: partikel, bekas ban, garis kecepatan, hujan, dan pasca-proses (bloom + blur kecepatan).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export class Particles {
  constructor(scene, max, additive) {
    this.max = max;
    this.head = 0;
    this.p = Array.from({ length: max }, () => ({ life: 0, v: new THREE.Vector3() }));
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.size = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 500 } },
      vertexShader: `attribute float size; attribute vec4 color; varying vec4 vC; uniform float scale;
        void main(){ vC = color; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = min(size*scale/max(0.5,-mv.z), 220.0); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord-0.5)*2.0; float a = smoothstep(1.0, 0.15, d)*vC.a; if(a<0.01) discard; gl_FragColor = vec4(vC.rgb, a); }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  emit(pos, vel, { color, life = 0.6, size = 0.4, grow = 0, gravity = 0, drag = 1, alpha = 1 }) {
    const i = this.head;
    this.head = (i + 1) % this.max;
    const q = this.p[i];
    q.life = q.max = life;
    q.size = size;
    q.grow = grow;
    q.gravity = gravity;
    q.drag = drag;
    q.alpha = alpha;
    q.v.copy(vel);
    this.pos.set([pos.x, pos.y, pos.z], i * 3);
    this.col.set([color.r, color.g, color.b, alpha], i * 4);
    this.size[i] = size;
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const q = this.p[i];
      if (q.life <= 0) continue;
      q.life -= dt;
      if (q.life <= 0) { this.size[i] = 0; this.col[i * 4 + 3] = 0; continue; }
      const d = Math.exp(-q.drag * dt);
      q.v.multiplyScalar(d);
      q.v.y -= q.gravity * dt;
      this.pos[i * 3] += q.v.x * dt;
      this.pos[i * 3 + 1] += q.v.y * dt;
      this.pos[i * 3 + 2] += q.v.z * dt;
      const u = q.life / q.max;
      this.col[i * 4 + 3] = q.alpha * Math.min(1, u * 2);
      this.size[i] = q.size + q.grow * (1 - u);
    }
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.color.needsUpdate = a.size.needsUpdate = true;
  }

  clear() {
    this.p.forEach((q) => (q.life = 0));
    this.size.fill(0);
    this.col.fill(0);
  }
}

export class Skids {
  constructor(scene, max = 700) {
    this.max = max;
    this.head = 0;
    this.pos = new Float32Array(max * 18);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x050508, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.mesh.frustumCulled = false;
    this.last = [null, null];
    scene.add(this.mesh);
  }

  add(wheel, point, right) {
    const a = point.clone().addScaledVector(right, -0.18);
    const b = point.clone().addScaledVector(right, 0.18);
    const prev = this.last[wheel];
    this.last[wheel] = [a, b];
    if (!prev || prev[0].distanceTo(a) > 6) return;
    const [c, d] = prev;
    this.pos.set([c.x, c.y, c.z, d.x, d.y, d.z, a.x, a.y, a.z, d.x, d.y, d.z, b.x, b.y, b.z, a.x, a.y, a.z], this.head * 18);
    this.head = (this.head + 1) % this.max;
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }

  lift() { this.last = [null, null]; }

  clear() {
    this.pos.fill(0);
    this.lift();
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

// Garis-garis di sekitar kamera: memberi rasa kecepatan, juga dipakai untuk hujan
export class Streaks {
  constructor(parent, count, color, opts) {
    this.opts = opts;
    this.items = Array.from({ length: count }, () => this.spawn({}, true));
    this.pos = new Float32Array(count * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.lines.frustumCulled = false;
    parent.add(this.lines);
  }

  spawn(o, anywhere) {
    const a = Math.random() * Math.PI * 2;
    const r = this.opts.minR + Math.random() * this.opts.spread;
    o.x = Math.cos(a) * r;
    o.y = Math.sin(a) * r * 0.7;
    o.z = anywhere ? -Math.random() * 45 : -45 - Math.random() * 10;
    return o;
  }

  update(dt, speed, opacity, fall = 0) {
    this.lines.material.opacity = opacity;
    this.lines.visible = opacity > 0.01;
    if (!this.lines.visible) return;
    this.items.forEach((o, i) => {
      o.z += speed * dt;
      o.y -= fall * dt;
      if (o.z > -1) this.spawn(o);
      if (o.y < -9) o.y += 18;
      const len = speed * this.opts.len;
      this.pos.set([o.x, o.y, o.z, o.x, o.y + fall * this.opts.len * 0.8, o.z - len], i * 6);
    });
    this.lines.geometry.attributes.position.needsUpdate = true;
  }
}

const SpeedShader = {
  uniforms: { tDiffuse: { value: null }, blur: { value: 0 }, chroma: { value: 0 }, vignette: { value: 0.9 }, flash: { value: new THREE.Vector4(0, 0, 0, 0) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float blur, chroma, vignette; uniform vec4 flash; varying vec2 vUv;
    void main(){
      vec2 dir = vUv - vec2(0.5, 0.52);
      float r = length(dir);
      float amt = blur * smoothstep(0.16, 0.75, r);
      vec3 c = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        float t = float(i) / 7.0;
        vec2 uv = vUv - dir * amt * t;
        float ca = chroma * r * r;
        c.r += texture2D(tDiffuse, uv - dir*ca).r;
        c.g += texture2D(tDiffuse, uv).g;
        c.b += texture2D(tDiffuse, uv + dir*ca).b;
      }
      c /= 8.0;
      c *= 1.0 - smoothstep(0.35, 0.95, r) * vignette * 0.55;
      c += flash.rgb * flash.a * smoothstep(0.2, 0.8, r);
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function makeComposer(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.55, 0.85);
  composer.addPass(bloom);
  const speed = new ShaderPass(SpeedShader);
  composer.addPass(speed);
  composer.addPass(new OutputPass());
  return { composer, bloom, speed: speed.uniforms };
}
