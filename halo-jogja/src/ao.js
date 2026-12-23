// Ambient occlusion layar setengah resolusi dari depth buffer, dihaluskan sadar-kedalaman.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', COM = `varying vec2 u;uniform sampler2D tD;uniform mat4 iP;uniform vec2 px;uniform float near,far;
float lz(float d){return near*far/(far-d*(far-near));}vec3 vp(vec2 q){float d=texture2D(tD,q).r;vec4 p=iP*vec4(vec3(q,d)*2.-1.,1.);return p.xyz/p.w;}`;
export class AOPass extends Pass {
  constructor(cam, samples) {
    super(); this.cam = cam; this.needsSwap = true; this.rt = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, depthBuffer: false }); const un = { tD: { value: null }, iP: { value: cam.projectionMatrixInverse }, px: { value: new THREE.Vector2() }, near: { value: cam.near }, far: { value: cam.far }, asp: { value: 1 }, f: { value: 1 } };
    this.a = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: un, vertexShader: VS, fragmentShader: COM + `uniform float asp,f;void main(){vec3 p=vp(u);if(-p.z>90.){gl_FragColor=vec4(1.);return;}
      vec3 r=vp(u+vec2(px.x,0.))-p,l=p-vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y))-p,b=p-vp(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,R=.9,o=0.,s=min(R*f/-p.z*.5,.16);
      for(int i=0;i<${samples};i++){float k=(float(i)+.5)/${samples}.,a=float(i)*2.3999632+g;vec2 q=u+vec2(cos(a)/asp,sin(a))*s*k;vec3 v=vp(q)-p;float d=length(v);o+=max(dot(v/max(d,1e-4),n)-.1,0.)*smoothstep(R*1.5,R*.2,d);}
      o=1.-o*2.1/${samples}.;gl_FragColor=vec4(mix(clamp(o,0.,1.),1.,smoothstep(55.,90.,-p.z)));}` });
    this.b = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...un, tC: { value: null }, tA: { value: this.rt.texture } }, vertexShader: VS, fragmentShader: COM + `uniform sampler2D tC,tA;void main(){float z=lz(texture2D(tD,u).r),s=0.,w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 q=u+vec2(x,y)*px*2.;float k=exp(-abs(lz(texture2D(tD,q).r)-z)*6./max(1.,z*.12));s+=texture2D(tA,q).r*k;w+=k;}float a=s/max(w,.001);vec4 c=texture2D(tC,u);float l=dot(c.rgb,vec3(.3,.6,.1));gl_FragColor=vec4(c.rgb*mix(a,1.,smoothstep(1.2,4.,l)*.8),c.a);}` });
    this.q = new FullScreenQuad(this.a);
  }
  setSize(w, h) { this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.a.uniforms.px.value.set(1 / w, 1 / h); this.a.uniforms.asp.value = w / h; }
  render(r, wb, rb) { const u = this.a.uniforms; u.tD.value = rb.depthTexture; u.f.value = this.cam.projectionMatrix.elements[5]; this.b.uniforms.tC.value = rb.texture; this.q.material = this.a; r.setRenderTarget(this.rt); this.q.render(r); this.q.material = this.b; r.setRenderTarget(this.renderToScreen ? null : wb); this.q.render(r); }
}
