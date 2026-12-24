import * as THREE from 'three';
import { Q, clamp, lerp, mat, Geo, mtx, rng } from './gfx.js';
// jam, zenit, horizon, warna matahari, kuat matahari, kuat ambien, malam(0..1)
const KF = [
  [0, '#0b0a2e', '#2a1c5c', '#8fa4ff', .55, .75, 1], [4.6, '#14123f', '#4a2a6e', '#8fa4ff', .5, .75, 1], [5.8, '#3f4d96', '#ff9d7a', '#ffb27d', 1.3, .8, .45], [7.5, '#3f8fd8', '#ffe0bd', '#ffe3bd', 2.5, .95, 0],
  [11, '#2b86dd', '#bfe6f5', '#fff4e0', 3.1, 1.05, 0], [15, '#3183d2', '#d3e6ea', '#ffeecb', 2.9, 1, 0], [16.8, '#5a6fc4', '#ffb980', '#ffc27a', 2.7, .95, .05], [17.9, '#5b3f9c', '#ff6f7d', '#ff8a4f', 2.1, .9, .4], [18.7, '#2f2370', '#d9478f', '#ff6d76', .9, .85, .85], [20, '#0f0d38', '#3a2170', '#8fa4ff', .55, .75, 1], [24, '#0b0a2e', '#2a1c5c', '#8fa4ff', .55, .75, 1],
].map(([t, a, b, c, d, e, f]) => ({ t, a: new THREE.Color(a), b: new THREE.Color(b), c: new THREE.Color(c), d, e, f }));

export class Langit {
  constructor(scene, renderer) {
    this.scene = scene; this.jam = 16.6; this.hujan = 0; this.targetHujan = 0; this.malam = 0; this.jernih = 0; this.tEnv = -99;
    this.zen = new THREE.Color(); this.hor = new THREE.Color(); this.arah = new THREE.Vector3(0, 1, 0);
    const U = this.u = { zen: { value: this.zen }, hor: { value: this.hor }, sun: { value: this.arah }, sunC: { value: new THREE.Color() }, t: { value: 0 }, malam: { value: 0 }, hujan: { value: 0 }, jernih: { value: 0 } };
    this.kubah = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 zen,hor,sun,sunC;uniform float t,malam,hujan;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.62));float s=max(dot(v,sun),0.);
c+=sunC*(pow(s,6.)*.22*(1.-malam)+pow(s,90.)*.45);c+=sunC*smoothstep(.9994,.9998,s)*mix(6.,2.2,malam);
if(malam>.05){vec2 q=v.xz/(v.y+.35)*70.;float r=h(floor(q));float st=step(.985,r)*smoothstep(.42,.05,length(fract(q)-.5));c+=st*malam*smoothstep(.05,.3,v.y)*(.6+.4*sin(t*2.+r*90.));}
if(v.y>.015){vec2 p=v.xz/(v.y+.12);float k=fb(p*1.1+t*.006);float cv=smoothstep(mix(.52,.25,hujan),mix(.78,.6,hujan),k)*smoothstep(.015,.16,v.y);vec3 cc=mix(mix(hor*1.12+.08,vec3(1.),.45*(1.-malam)),zen,.25+.25*malam);cc=mix(cc,sunC,.25*pow(s,3.)*(1.-malam));cc=mix(cc,hor*.55+.1,hujan*.7);c=mix(c,cc,cv*mix(.85,.5,malam));}
c=mix(c,mix(hor,vec3(.5),.5)*.8,hujan*.35);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    this.kubah.frustumCulled = false; this.kubah.renderOrder = -10; scene.add(this.kubah);
    scene.fog = new THREE.Fog(0xffffff, 120, Q.level ? 760 : 420);
    this.sun = new THREE.DirectionalLight(0xffffff, 2); this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 1); scene.add(this.sun, this.sun.target, this.hemi);
    if (Q.level) { const s = this.sun; s.castShadow = true; s.shadow.mapSize.setScalar(Q.level === 2 ? 2048 : 1024); const r = Q.level === 2 ? 75 : 55; Object.assign(s.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); s.shadow.bias = -.0006; s.shadow.normalBias = .06; }
    if (Q.level) { this.pm = new THREE.PMREMGenerator(renderer); this.es = new THREE.Scene(); this.ek = new THREE.Mesh(this.kubah.geometry, this.kubah.material); this.es.add(this.ek); }
    // Laut
    this.laut = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform vec3 zen,hor,sun,sunC;uniform float t,malam,jernih,hujan;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float g(vec2 p){return n(p*.22+vec2(t*.35,t*.2))*.6+n(p*.55-vec2(t*.5,t*.1))*.28+n(p*1.6+t*.7)*.12;}
float isl(vec2 p){vec2 q=abs(p-vec2(0.,10.))-vec2(175.,182.);float a=length(max(q,0.))+min(max(q.x,q.y),0.)-40.;return min(a,length(p-vec2(292.,64.))-30.);}
void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;float e=.35,a=g(w.xz);float am=1.6/(1.+D*.012);vec3 N=normalize(vec3((a-g(w.xz+vec2(e,0)))/e*am,1.,(a-g(w.xz+vec2(0,e)))/e*am));
float f=pow(1.-max(dot(N,V),0.),4.)*.8+.06;vec3 R=reflect(-V,N);vec3 sky=mix(hor,zen,smoothstep(0.,.6,max(R.y,0.)));
float sh=isl(w.xz);vec3 deep=mix(vec3(.16,.16,.08),vec3(.0,.13,.22),jernih),shal=mix(vec3(.33,.33,.16),vec3(.05,.55,.55),jernih);vec3 c=mix(shal,deep,smoothstep(2.,46.,sh))*mix(1.,.22,malam);
c=mix(c,sky,f);c+=sunC*pow(max(dot(R,sun),0.),220.)*2.2*(1.-hujan);
float fo=smoothstep(.55,.75,n(w.xz*.7+t*.3)+.35*sin(sh*.55-t*1.1))*smoothstep(15.,5.,sh);c=mix(c,vec3(1.)*mix(1.,.35,malam),fo*.75);
c=mix(c,hor,smoothstep(220.,1150.,D));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.laut.position.y = -.9; scene.add(this.laut);
    // Gunung di kejauhan
    const g = new Geo(), R = rng(9); [[-520, -980, 560, 330], [-120, -1120, 480, 230], [420, -1050, 620, 270], [-1000, -500, 520, 210], [980, -620, 480, 180]].forEach(([x, z, r, h]) => { const c = new THREE.CylinderGeometry(r * .07, r, h, 26, 6), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / h + .5, k = 1 - .38 * Math.sin(yy * Math.PI) + (R() - .5) * .06; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.add(c, mtx(x, h / 2 - 12, z), '#fff', .35); });
    this.gunung = new THREE.Mesh(g.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); scene.add(this.gunung);
    // Hujan
    const NR = Q.level ? 1400 : 600, a = new Float32Array(NR * 6); for (let i = 0; i < NR; i++) { const x = (Math.random() - .5) * 60, y = Math.random() * 26, z = (Math.random() - .5) * 60; a.set([x, y, z, x + .06, y + .75, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.tetes = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: .4 })); this.tetes.frustumCulled = false; this.tetes.visible = false; scene.add(this.tetes);
  }
  update(dt, t, fokus, kam, laju) {
    this.jam = (this.jam + dt * laju) % 24; let i = 0; while (KF[i + 1].t < this.jam) i++;
    const A = KF[i], B = KF[i + 1], k = (this.jam - A.t) / (B.t - A.t);
    this.hujan = lerp(this.hujan, this.targetHujan, 1 - Math.exp(-dt * .7));
    this.zen.lerpColors(A.a, B.a, k); this.hor.lerpColors(A.b, B.b, k); const m = this.malam = lerp(A.f, B.f, k), hj = this.hujan;
    this.u.sunC.value.lerpColors(A.c, B.c, k); this.u.t.value = t; this.u.malam.value = m; this.u.hujan.value = hj; this.u.jernih.value = lerp(this.u.jernih.value, this.jernih, 1 - Math.exp(-dt * .5));
    // Matahari terbit di timur (+x), terbenam di barat; malam memakai arah bulan
    const siang = this.jam > 5.6 && this.jam < 18.8, th = siang ? (this.jam - 5.6) / 13.2 * Math.PI : ((this.jam + (this.jam < 12 ? 24 : 0) - 18.8) / 10.8) * Math.PI;
    this.arah.set(Math.cos(th), Math.max(Math.sin(th), .075), siang ? .42 : -.5).normalize();
    const s = this.sun; s.color.copy(this.u.sunC.value); s.intensity = lerp(A.d, B.d, k) * (1 - hj * .75); this.hemi.intensity = lerp(A.e, B.e, k) * (Q.level ? .85 : 1.5) * (1 - hj * .15); this.hemi.color.copy(this.hor).lerp(this.zen, .4).lerp(new THREE.Color(1, 1, 1), .35); 
    const gx = Math.round(fokus.x / 2) * 2, gz = Math.round(fokus.z / 2) * 2; s.target.position.set(gx, 0, gz); s.position.set(gx, 0, gz).addScaledVector(this.arah, 200);
    this.scene.fog.color.copy(this.hor).multiplyScalar(1 - hj * .25); this.scene.fog.near = lerp(140, 40, hj); this.scene.fog.far = lerp(Q.level ? 820 : 420, 300, hj);
    this.kubah.position.copy(kam.position); this.gunung.material.color.copy(this.hor).lerp(new THREE.Color('#2b2050'), .32);
    this.tetes.visible = hj > .06; if (this.tetes.visible) { this.tetes.material.opacity = hj * .42; this.tetes.position.set(kam.position.x, kam.position.y - 13 - (t * 26 % 8), kam.position.z); }
    if (this.pm && Math.abs(t - this.tEnv) > 14) { this.tEnv = t; const o = this.env; this.env = this.pm.fromScene(this.es, 0, 1, 2000); this.scene.environment = this.env.texture; this.scene.environmentIntensity = .55; o?.dispose(); }
  }
}
