// Preset grafis: Hemat (langsung), Tinggi (bayangan + bloom), Ultra (resolusi penuh + MSAA).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const PRESETS = {
  hemat: { ratio: 0.8, max: 1, shadows: false, post: false, samples: 0, shadow: 1024 },
  tinggi: { ratio: 1, max: 1.5, shadows: true, post: true, samples: 2, shadow: 2048 },
  ultra: { ratio: 1, max: 2, shadows: true, post: true, samples: 4, shadow: 4096 },
};

const Grade = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    float l = dot(c, vec3(0.299,0.587,0.114));
    c = mix(vec3(l), c, 1.12);
    c = mix(c*vec3(0.97,0.99,1.05), c*vec3(1.05,1.0,0.94), smoothstep(0.15,0.85,l));
    vec2 q = vUv - 0.5;
    c *= 1.0 - dot(q,q)*0.55;
    gl_FragColor = vec4(c,1.0);
  }`,
};

export class Post {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.composer = null;
  }
  apply(name, sun) {
    const p = PRESETS[name] || PRESETS.tinggi;
    this.preset = p;
    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio, p.max) * p.ratio);
    r.shadowMap.enabled = p.shadows;
    sun.castShadow = p.shadows;
    if (sun.shadow.mapSize.x !== p.shadow) {
      sun.shadow.mapSize.set(p.shadow, p.shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    this.scene.traverse((o) => { if (o.material) [o.material].flat().forEach((m) => { m.needsUpdate = true; }); });
    this.composer?.dispose();
    this.composer = null;
    if (p.post) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: p.samples });
      const c = new EffectComposer(r, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 0.92);
      c.addPass(this.bloom);
      c.addPass(new OutputPass());
      c.addPass(new ShaderPass(Grade));
      this.composer = c;
    }
    this.resize();
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
  }
  render(night) {
    if (this.composer) {
      this.bloom.strength = 0.18 + night * 0.45;
      this.bloom.threshold = 1.05 - night * 0.2;
      this.composer.render();
    } else this.renderer.render(this.scene, this.camera);
  }
}
