// Rantai pasca-proses: AO ruang layar, bloom, berkas cahaya, dan gradasi warna.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';

const Grade = {
  uniforms: { tDiffuse: { value: null }, uExp: { value: 1 }, uSunS: { value: new THREE.Vector3() }, uRay: { value: 0 }, uRayC: { value: new THREE.Color(1, 0.8, 0.5) }, uBlur: { value: 0 }, uT: { value: 0 }, uNight: { value: 0 }, uAsp: { value: 1.7 }, uHit: { value: 0 }, uWarm: { value: 0 }, uUnder: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uExp,uRay,uBlur,uT,uNight,uAsp,uHit,uWarm,uUnder; uniform vec3 uSunS,uRayC;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 agx(vec3 v){const mat3 m=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879143);const mat3 mi=mat3(1.19688,-.0528968,-.0529716,-.0980209,1.15190,-.0980434,-.0990297,-.0989612,1.15107);v=m*v;v=clamp((log2(max(v,1e-6))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;float l=dot(v,vec3(.2126,.7152,.0722));v=pow(max(v,0.),vec3(1.12));v=mix(vec3(l),v,1.12);v=mi*v;return clamp(v,0.,1.);}
  void main(){ vec2 c=vUv-.5; vec3 col; if(uBlur>.002){col=vec3(0.);float w=smoothstep(.12,.6,length(c));for(int i=0;i<7;i++){col+=texture2D(tDiffuse,vUv-c*uBlur*w*(float(i)+hash(vUv+uT)*.9)/7.).rgb;}col/=7.;}else{vec2 ca=c*dot(c,c)*.0035;col=vec3(texture2D(tDiffuse,vUv+ca).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-ca).b);}
   if(uRay>.01){vec2 d=(uSunS.xy-vUv)/26.;float s=0.,k=1.;vec2 p=vUv+d*hash(vUv+uT);for(int i=0;i<26;i++){if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)break;float l=dot(texture2D(tDiffuse,p).rgb,vec3(.3,.5,.2));s+=smoothstep(1.1,3.2,l)*k;k*=.955;p+=d;}col+=uRayC*s/26.*uRay*(1.-smoothstep(0.,1.3,length((uSunS.xy-vUv)*vec2(uAsp,1.))));}
   col*=uExp; col=mix(col,col*vec3(.2,.75,.85)+vec3(0.,.02,.03),uUnder); col=agx(col); float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,1.2); col=mix(col,col*vec3(1.07,1.,.9),uWarm*.3*smoothstep(.15,.9,l)); col=mix(col,col*vec3(.9,1.,1.1),(1.-smoothstep(0.,.45,l))*.35);
   col*=1.-dot(c,c)*.4; col=mix(col,vec3(.55,.03,.02)*(.4+l),uHit*smoothstep(.2,.75,length(c))); col+=(hash(vUv*913.+uT)-.5)*.016; gl_FragColor=vec4(col,1.); }`,
};
export class Post {
  constructor(renderer, scene, camera) { this.r = renderer; this.scene = scene; this.camera = camera; this.v = new THREE.Vector3(); this.q = null; }
  build(q) {
    if (this.c) this.c.dispose(); const s = this.r.getSize(new THREE.Vector2()), pr = this.r.getPixelRatio(); const rt = new THREE.WebGLRenderTarget(s.x * pr, s.y * pr, { type: THREE.HalfFloatType, samples: q.msaa }); this.c = new EffectComposer(this.r, rt); this.c.setPixelRatio(pr); this.c.setSize(s.x, s.y);
    if (q.ao) { const a = new N8AOPass(this.scene, this.camera, s.x, s.y); a.configuration.aoRadius = 1.6; a.configuration.distanceFalloff = 1.2; a.configuration.intensity = 2.6; a.configuration.halfRes = q.ao < 2; a.configuration.gammaCorrection = false; a.configuration.transparencyAware = false; a.configuration.color = new THREE.Color(0.02, 0.02, 0.04); a.setQualityMode(q.ao < 2 ? 'Performance' : 'Medium'); this.c.addPass(a); this.ao = a; } else this.c.addPass(new RenderPass(this.scene, this.camera));
    if (q.bloom) { this.bloom = new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), 0.22, 0.6, 1.05); this.c.addPass(this.bloom); } this.g = new ShaderPass(Grade); this.c.addPass(this.g); if (q.smaa) this.c.addPass(new SMAAPass(s.x * pr, s.y * pr)); this.q = q; this.size(s.x, s.y);
  }
  size(w, h) { this.c.setPixelRatio(this.r.getPixelRatio()); this.c.setSize(w, h); this.g.uniforms.uAsp.value = w / h; }
  render(o, dt) {
    const u = this.g.uniforms; this.v.copy(o.sun).multiplyScalar(500).add(this.camera.position).project(this.camera); const vis = this.v.z < 1 && Math.abs(this.v.x) < 1.5 && Math.abs(this.v.y) < 1.5; u.uSunS.value.set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5, 0); u.uRay.value = this.q.rays && vis ? o.ray : 0; u.uRayC.value.copy(o.sunCol); u.uExp.value = o.exp; u.uBlur.value = this.q.rays ? o.blur : 0; u.uT.value = (performance.now() % 1000) / 1000; u.uHit.value = o.hit; u.uWarm.value = o.warm; u.uUnder.value = o.under ? 1 : 0; this.c.render(dt);
  }
}
