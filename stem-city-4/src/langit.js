// Langit, waktu, cuaca, dan air.
import * as THREE from 'three';
import { U, GLSL_H, GLSL_THERMAL } from './mats.js';
import { river, brook, RAWA, CURUG, SIZE, hAt } from './terrain.js';
import { clamp, lerp, damp, smooth, TAU, rng } from './util.js';

const KF = [ // jam, atas, kaki langit, cahaya, kuat, hemi atas, hemi bawah, kuat hemi
  [0, '#0d1b4a', '#2a4a86', '#9db8ff', 1.1, '#6f8fe0', '#2b4a55', 1.5],
  [4.6, '#1a2a63', '#5a5f9e', '#a9b6ff', 1.0, '#7a90dd', '#304a55', 1.5],
  [6, '#4f7fc4', '#ffb48a', '#ffb07a', 2.0, '#c9c4ff', '#5c6b4a', 1.8],
  [7.6, '#3f97dc', '#cdeeea', '#ffe0ad', 3.0, '#d5ecff', '#6d8a4e', 1.9],
  [12, '#2583d6', '#c3ecf2', '#fff3d6', 3.5, '#d9f0ff', '#7b9a55', 2.0],
  [16, '#3a8fd8', '#d9ecd9', '#ffe4a8', 3.1, '#d8eaff', '#7a8f50', 1.9],
  [17.8, '#4b62b5', '#ff9f6b', '#ff9a55', 2.3, '#d9b8ff', '#6b6248', 1.7],
  [19, '#1d2a6b', '#7a5a9e', '#a9a8ff', 1.1, '#8090e0', '#33485a', 1.5],
  [24, '#0d1b4a', '#2a4a86', '#9db8ff', 1.1, '#6f8fe0', '#2b4a55', 1.5],
].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], new THREE.Color(k[5]), new THREE.Color(k[6]), k[7]]);

export const env = { t: 8, laju: 1 / 60, tujuT: null, rain: 0, fog: 0, wind: 0.3, storm: 0, snow: 0, bow: 0, fly: 0, tR: 0, tF: 0, tW: 0.3, tS: 0, tSn: 0, tB: 0, kilat: 0, warna: null, gua: false };
export const malam = () => env.t < 5.4 || env.t > 18.4;

export class Langit {
  constructor(scene, renderer) {
    this.scene = scene; const S = this;
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(2048, 2048); sh.camera.near = 1; sh.camera.far = 260; const R = 62; Object.assign(sh.camera, { left: -R, right: R, top: R, bottom: -R }); sh.bias = -0.0006; sh.normalBias = 0.06;
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 2); scene.add(this.sun, this.sun.target, this.hemi);
    scene.fog = new THREE.FogExp2('#cde', 0.0035);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uD: U.uSunD, uT: U.uT, uN: U.uNight, uCl: { value: 0.4 }, uDark: { value: 0 }, uThermal: U.uThermal, uXray: U.uXray, uM: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop,uHor,uSun,uD,uM; uniform float uT,uN,uCl,uDark,uThermal,uXray;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.05+3.1; a*=.5; } return s; }
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.62,y),.62));
        float s=max(dot(d,uD),0.); c+=uSun*(pow(s,7.)*.16+pow(s,260.)*.9+smoothstep(.9993,.9996,s)*3.)*(1.-uN)*(1.-uDark);
        float m=max(dot(d,uM),0.); c+=vec3(.75,.85,1.)*(smoothstep(.9987,.9991,m)*1.2+pow(m,90.)*.22)*uN;
        if(uN>.05){ vec2 g=d.xz/(d.y+.35)*46.; vec2 id=floor(g); float r=h2(id); vec2 o=vec2(h2(id+3.),h2(id+7.))*.7+.15; float st=smoothstep(.11,0.,length(fract(g)-o))*step(.86,r)*(.55+.45*sin(uT*2.+r*90.)); c+=vec3(.9,.95,1.)*st*uN*smoothstep(.02,.3,y); }
        vec2 q=d.xz/(d.y+.14)*1.15+uT*vec2(.006,.003); float f=fb(q*1.6); float cl=smoothstep(1.-uCl*.95,1.32-uCl*.8,f+.28)*smoothstep(.015,.2,d.y); float li=smoothstep(.2,.9,fb(q*1.6+uD.xz*.28));
        vec3 cc=mix(mix(uHor,vec3(1.),.72),mix(uHor,uTop,.45)*.82,li*.75); cc=mix(cc,cc*vec3(.42,.47,.56),uDark); cc=mix(cc,uTop*1.6+.05,uN*.8);
        c=mix(c,cc,cl*.92); if(d.y<0.) c=mix(uHor,uHor*.8,smoothstep(0.,-.3,d.y)); c=mix(c,vec3(.05,.03,.25),uThermal); c*=1.-uXray*.75; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -5; scene.add(this.dome);
    this._hujan(); this._pelangi(); this._kunang();
    this._a = new THREE.Color(); this._b = new THREE.Color();
  }
  _hujan() {
    const n = 2600, p = new Float32Array(n * 6), R = rng(3), id = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = R() * 44, y = R() * 26, z = R() * 44; p.set([x, y, z, x, y, z], i * 6); id[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(id, 1));
    this.rainM = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uEye: U.uEye, uWind: U.uWind, uA: { value: 0 } },
      vertexShader: `attribute float e; uniform float uT,uWind; uniform vec3 uEye; varying float vA; void main(){ vec3 p=position; p.y-=uT*24.; p.x+=uT*uWind*5.; vec3 b=uEye-vec3(22.,11.,22.); p=mod(p-b,vec3(44.,26.,44.))+b; p.y+=e*.75; p.x-=e*uWind*.16; vA=e; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: 'varying float vA; uniform float uA; void main(){ gl_FragColor=vec4(.82,.93,1.,uA*(.15+.5*vA)); }' }));
    this.rainM.frustumCulled = false; this.rainM.visible = false;
    const q = new Float32Array(1600 * 3); for (let i = 0; i < q.length; i++) q[i] = R() * 44;
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(q, 3));
    this.snowM = new THREE.Points(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uEye: U.uEye, uA: { value: 0 } },
      vertexShader: `uniform float uT; uniform vec3 uEye; void main(){ vec3 p=position; p.y-=uT*2.2; p.x+=sin(uT+position.z)*.9; vec3 b=uEye-vec3(22.,11.,22.); p=mod(p-b,vec3(44.,26.,44.))+b; vec4 m=viewMatrix*vec4(p,1.); gl_PointSize=clamp(90./-m.z,1.5,16.); gl_Position=projectionMatrix*m; }`,
      fragmentShader: 'uniform float uA; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(1.,1.,1.,uA*(1.-d*1.6)); }' }));
    this.snowM.frustumCulled = false; this.snowM.visible = false; this.scene.add(this.rainM, this.snowM);
  }
  _pelangi() {
    this.bow = new THREE.Mesh(new THREE.RingGeometry(300, 350, 90, 1, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } },
      vertexShader: 'varying float r; void main(){ r=(length(position.xy)-300.)/50.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying float r; uniform float uA; void main(){ vec3 c=clamp(abs(mod((1.-r)*4.8+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); float a=smoothstep(0.,.2,r)*smoothstep(1.,.8,r); gl_FragColor=vec4(mix(c,vec3(1.),.15),a*uA*.6); }' }));
    this.bow.visible = false; this.scene.add(this.bow);
  }
  _kunang() {
    const n = 420, p = new Float32Array(n * 3), R = rng(9); for (let i = 0; i < n * 3; i++) p[i] = R();
    this.tulis = null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('tuju', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.flyM = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uEye: U.uFocus, uHt: U.uHt, uA: { value: 0 }, uW: { value: 0 }, uC: { value: new THREE.Color('#d8ff5a') } },
      vertexShader: `precision highp float; ${GLSL_H} attribute vec3 tuju; uniform float uT,uW; uniform vec3 uEye; varying float vB; void main(){ vec2 w=mod(position.xz*80.-uEye.xz,80.)+uEye.xz-40.; vec3 p=vec3(w.x,0.,w.y); p.x+=sin(uT*.5+position.y*40.)*2.; p.z+=cos(uT*.4+position.x*40.)*2.; p.y=tinggi(p.xz)+.5+position.y*4.+sin(uT+position.x*30.)*.5; p=mix(p,tuju+sin(uT*2.+position*40.)*.12,uW);
        vB=mix(pow(.5+.5*sin(uT*1.8+position.x*50.),3.),1.,uW); vec4 m=viewMatrix*vec4(p,1.); gl_PointSize=clamp((130.+uW*260.)/-m.z,2.,30.); gl_Position=projectionMatrix*m; }`,
      fragmentShader: 'uniform float uA; uniform vec3 uC; varying float vB; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uC*(1.-d)*(1.-d)*2.2+vec3(1.)*pow(max(0.,1.-d),6.),max(0.,1.-d)*vB*uA); }' }));
    this.flyM.frustumCulled = false; this.scene.add(this.flyM);
  }
  /** Kunang-kunang menulis kata di langit. */
  tulisan(txt, pos, yaw) {
    const c = document.createElement('canvas'); c.width = 260; c.height = 48; const x = c.getContext('2d', { willReadFrequently: true }); x.font = '800 40px Grandstander, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(txt, 130, 26, 250);
    const d = x.getImageData(0, 0, 260, 48).data, pts = []; for (let j = 0; j < 48; j += 2) for (let i = 0; i < 260; i += 2) if (d[(j * 260 + i) * 4 + 3] > 120) pts.push([i - 130, 24 - j]);
    if (!pts.length) return; const a = this.flyM.geometry.attributes.tuju, n = a.count, s = 0.17;
    for (let i = 0; i < n; i++) { const q = pts[Math.floor((i + 0.5) * pts.length / n) % pts.length]; a.setXYZ(i, pos.x + Math.cos(yaw) * q[0] * s, pos.y + q[1] * s, pos.z - Math.sin(yaw) * q[0] * s); }
    a.needsUpdate = true; this.tulis = 26;
  }
  update(dt, eye, focus, tenang) {
    if (env.tujuT != null) { let d = env.tujuT - env.t; if (d < 0) d += 24; const step = Math.min(d, dt * 7); env.t = (env.t + step) % 24; if (d - step < 0.02) env.tujuT = null; } else env.t = (env.t + dt * env.laju) % 24;
    const e = env; for (const [a, b, k] of [['rain', 'tR', 0.8], ['fog', 'tF', 0.7], ['wind', 'tW', 0.8], ['storm', 'tS', 0.8], ['snow', 'tSn', 0.3], ['bow', 'tB', 0.5]]) e[a] = damp(e[a], e[b], k, dt);
    let i = 0; while (KF[i + 1][0] <= e.t) i++; const A = KF[i], B = KF[i + 1], t = (e.t - A[0]) / (B[0] - A[0]);
    const u = this.dome.material.uniforms, dark = clamp(e.rain * 0.55 + e.storm * 0.35 + e.fog * 0.2), n = 1 - smooth(4.6, 6.2, e.t) + smooth(17.9, 19.2, e.t); U.uNight.value = clamp(n);
    const grey = this._a.set('#8fa3ad').multiplyScalar(lerp(1, 0.32, n));
    u.uTop.value.lerpColors(A[1], B[1], t).lerp(grey, dark * 0.75); u.uHor.value.lerpColors(A[2], B[2], t).lerp(this._b.copy(grey).multiplyScalar(1.15), dark * 0.7);
    if (e.warna) { u.uTop.value.lerp(this._b.set(e.warna), 0.72); u.uHor.value.lerp(this._b, 0.4); }
    u.uSun.value.lerpColors(A[3], B[3], t); u.uDark.value = dark; u.uCl.value = 0.42 + dark * 0.45;
    const a = (e.t - 6) / 12 * Math.PI, day = e.t > 5.6 && e.t < 18.4; const sd = U.uSunD.value.set(Math.cos(a) * 0.8, Math.sin(a) * 0.95 + 0.06, 0.42).normalize(); const a2 = ((e.t + (e.t < 12 ? 24 : 0)) - 18) / 12 * Math.PI; u.uM.value.set(Math.cos(a2) * 0.7, Math.sin(a2) * 0.7 + 0.12, 0.5).normalize();
    const dir = day ? sd : u.uM.value, low = day ? smooth(-0.02, 0.2, sd.y) : 1; if (e.kilat > 0) e.kilat = Math.max(0, e.kilat - dt * 3.5);
    if (e.storm > 0.5 && !tenang && Math.random() < dt * 0.16) { e.kilat = 1; this.onKilat?.(); }
    this.sun.color.copy(u.uSun.value); this.sun.intensity = lerp(A[4], B[4], t) * (1 - dark * 0.72) * lerp(0.35, 1, low) * (e.gua ? 0 : 1) + e.kilat * 4;
    this.hemi.color.lerpColors(A[5], B[5], t).lerp(this._b.set('#ffffff'), 0.15); this.hemi.groundColor.lerpColors(A[6], B[6], t); this.hemi.intensity = lerp(A[7], B[7], t) * (1 - dark * 0.18) * (e.gua ? 0.5 : 1) + e.kilat * 2;
    const s = 4; this.sun.target.position.set(Math.round(focus.x / s) * s, Math.round(focus.y / s) * s, Math.round(focus.z / s) * s); this.sun.position.copy(this.sun.target.position).addScaledVector(dir.y < 0.24 ? this._v ||= new THREE.Vector3() : dir, 130); if (dir.y < 0.24) this.sun.position.copy(this.sun.target.position).addScaledVector(this._v.set(dir.x, 0.26, dir.z).normalize(), 130);
    const f = this.scene.fog; f.color.copy(u.uHor.value).lerp(u.uTop.value, 0.12); f.density = e.gua ? 0.06 : (e.kabut || 0.0019) + e.rain * 0.003 + e.fog * 0.03 + e.snow * 0.004; if (e.gua) f.color.set('#05060d'); if (U.uThermal.value > 0.5) f.color.set('#0a0638'); if (U.uXray.value > 0.3) f.color.multiplyScalar(0.25);
    U.uFogC.value.copy(f.color); U.uFogD.value = f.density; U.uSkyC.value.lerpColors(u.uHor.value, u.uTop.value, 0.45); U.uSunC.value.copy(this.sun.color).multiplyScalar(this.sun.intensity / 3); U.uWind.value = e.wind + e.storm * 0.5; U.uSnow.value = e.snow; U.uWet.value = damp(U.uWet.value, e.rain, e.rain > 0.3 ? 0.4 : 0.06, dt);
    const g = !e.gua; this.dome.visible = g; this.rainM.visible = g && e.rain > 0.03; this.rainM.material.uniforms.uA.value = e.rain; this.snowM.visible = g && e.snow > 0.05; this.snowM.material.uniforms.uA.value = e.snow;
    this.bow.visible = g && e.bow > 0.02 && day; this.bow.material.uniforms.uA.value = e.bow * (1 - dark * 0.5); this.bow.position.set(eye.x - sd.x * 420, -30, eye.z - sd.z * 420); this.bow.lookAt(eye.x, 30, eye.z);
    e.fly = damp(e.fly, n > 0.5 && e.rain < 0.3 && g ? 1 : 0, 0.6, dt); const fu = this.flyM.material.uniforms; if (this.tulis != null) { this.tulis -= dt; if (this.tulis <= 0) this.tulis = null; } fu.uW.value = damp(fu.uW.value, this.tulis != null ? 1 : 0, 1.4, dt); fu.uA.value = Math.max(e.fly, fu.uW.value); this.flyM.visible = fu.uA.value > 0.02;
  }
}

/* ---------- Air ---------- */
const airMat = o => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uMode: { value: o } },
  vertexShader: `precision highp float; attribute vec2 arus; attribute float sisi; varying vec3 vW; varying vec2 vF; varying float vS; uniform float uT; uniform int uMode; void main(){ vec4 w=modelMatrix*vec4(position,1.); if(uMode==1) w.y+=sin(w.x*.06+uT*.9)*.16+sin(w.z*.09+uT*1.2)*.14; vW=w.xyz; vF=arus; vS=sisi; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; ${GLSL_H} ${GLSL_THERMAL} varying vec3 vW; varying vec2 vF; varying float vS; uniform float uT,uMurk,uNight,uFogD,uThermal,uXray,uSnow; uniform vec3 uSkyC,uSunC,uSunD,uFogC; uniform int uMode; uniform sampler2D uVit;
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec2 p=vW.xz; vec2 fl=uMode==0? vF : vec2(.25,.12); float k1=fract(uT*.35),k2=fract(uT*.35+.5); float w1=1.-abs(k1*2.-1.); vec2 a=p*.42-fl*k1*3.2,b=p*.42+7.3-fl*k2*3.2; float n=mix(ns(b*1.7)*.6+ns(b*4.1)*.4,ns(a*1.7)*.6+ns(a*4.1)*.4,w1);
   float n2=mix(ns(b*1.7+.35)*.6+ns(b*4.1+.35)*.4,ns(a*1.7+.35)*.6+ns(a*4.1+.35)*.4,w1); float gr=tinggi(p); float d=max(0.,vW.y-gr);
   vec3 V=normalize(cameraPosition-vW); vec3 N=normalize(vec3((n-n2)*1.1,1.,(n-.5)*.35)); float fr=pow(1.-max(dot(N,V),0.),3.);
   float vit=texture2D(uVit,p/${SIZE.toFixed(1)}+.5).r; float mk=uMode==0? uMurk*smoothstep(94.,108.,p.y) : uMode==1? uMurk*.25*smoothstep(420.,330.,p.y) : 0.;
   vec3 sh=uMode==1? vec3(.18,.78,.72):vec3(.20,.72,.62), dp=uMode==1? vec3(.03,.36,.52):uMode==2? vec3(.10,.30,.24):vec3(.03,.36,.40); vec3 c=mix(sh,dp,smoothstep(.1,uMode==1?6.:2.6,d)); c=mix(c,mix(vec3(dot(c,vec3(.33))),c,.45)*1.02,(1.-vit)*.75); c=mix(c,vec3(.46,.38,.24),mk*.85);
   vec3 li=uSunC*.55*max(uSunD.y,.25)+uSkyC*.62; c*=clamp(li,0.,1.5)*mix(1.,.8,uNight); c=mix(c,uSkyC,fr*.62);
   vec3 Hh=normalize(V+uSunD); c+=uSunC*pow(max(dot(N,Hh),0.),180.)*1.3*(1.-mk);
   float fo=smoothstep(.55,.05,d+(n-.5)*.5); float rif=uMode==0? smoothstep(.70,.8,n)*smoothstep(.9,2.4,length(vF)+(vS))*.8 : uMode==1? smoothstep(.8,.86,n)*.35 : 0.; c=mix(c,vec3(1.)*clamp(li+.15,0.,1.1),clamp(fo*.75+rif,0.,.92)*(1.-mk*.4));
   float al=smoothstep(0.,.25,d)*mix(.72,.96,smoothstep(.2,2.4,d)+mk*.3); if(uSnow>.01) c=mix(c,vec3(.86,.94,1.),uSnow*.35);
   if(uThermal>.01) c=mix(c,panas(.04+n*.05),uThermal); c*=1.-uXray*.7; float ds=distance(cameraPosition,vW); c=mix(c,uFogC,1.-exp(-uFogD*uFogD*ds*ds)); gl_FragColor=vec4(c,al);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }` });
export function buildAir(scene) {
  const pita = (list, extra) => {
    const pos = [], ar = [], si = [], idx = [], W = 6;
    list.forEach((r, i) => { const v = 0.7 + (list[Math.max(0, i - 1)].l - r.l) * 3.2; for (let j = 0; j <= W; j++) { const s = (j / W * 2 - 1) * (r.w + extra); pos.push(r.x - r.tz * s, r.l, r.z + r.tx * s); ar.push(r.tx * v, r.tz * v); si.push(v * 0.4); } });
    for (let i = 0; i < list.length - 1; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j; idx.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('arus', new THREE.Float32BufferAttribute(ar, 2)); g.setAttribute('sisi', new THREE.Float32BufferAttribute(si, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  };
  const isi = g => { const n = g.attributes.position.count; g.setAttribute('arus', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('sisi', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; };
  const m0 = airMat(0); const a = new THREE.Mesh(pita(river.filter(r => r.z < 334), 3.5), m0), b = new THREE.Mesh(pita(brook, 1.5), m0);
  const laut = new THREE.Mesh(isi(new THREE.PlaneGeometry(2600, 1300, 60, 40).rotateX(-Math.PI / 2)), airMat(1)); laut.position.set(0, 0, 318 + 650);
  const rawa = new THREE.Mesh(isi(new THREE.CircleGeometry(RAWA.r + 14, 40).rotateX(-Math.PI / 2)), airMat(2)); rawa.position.set(RAWA.x, RAWA.l, RAWA.z);
  // air terjun
  const pts = [], uv = [], ix = [], nx = 8, ny = 16; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const t = j / ny, u = i / nx * 2 - 1; const z = CURUG.zTop + 2 + Math.sqrt(t) * 9 + (1 - u * u) * 0.9; pts.push(CURUG.x + u * (5.2 + t * 1.6), lerp(CURUG.top + 0.4, CURUG.bot - 0.6, Math.pow(t, 1.25)), z); uv.push(i / nx, t); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.setIndex(ix);
  const cm = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 v; varying vec3 vW; void main(){ v=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `varying vec2 v; varying vec3 vW; uniform float uT,uFogD,uThermal,uXray,uNight; uniform vec3 uSkyC,uSunC,uFogC; float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    void main(){ float n=ns(vec2(v.x*16.,v.y*5.-uT*2.4))*.6+ns(vec2(v.x*34.,v.y*9.-uT*3.6))*.4; float e=smoothstep(0.,.1,v.x)*smoothstep(1.,.9,v.x); vec3 c=mix(vec3(.36,.78,.80),vec3(1.),smoothstep(.38,.62,n+v.y*.16)); c*=clamp(uSunC*.42+uSkyC*.62,0.,1.3); float ds=distance(cameraPosition,vW); c=mix(c,uFogC,1.-exp(-uFogD*uFogD*ds*ds)); c=mix(c,vec3(.05,.03,.3),uThermal); c*=1.-uXray*.7; gl_FragColor=vec4(c,e*(.72+n*.3));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const curug = new THREE.Mesh(cg, cm);
  // kabut percikan
  const n = 130, q = new Float32Array(n * 3), R = rng(4); for (let i = 0; i < n * 3; i++) q[i] = R(); const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(q, 3));
  const mist = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uSkyC: U.uSkyC, uSunC: U.uSunC, uThermal: U.uThermal }, vertexShader: `uniform float uT; varying float a; void main(){ float t=fract(position.y+uT*.12); vec3 p=vec3(${CURUG.x.toFixed(1)}+(position.x-.5)*(13.+t*12.),${(CURUG.bot - 0.5).toFixed(1)}+t*9.,-144.5+(position.z-.3)*(6.+t*12.)); a=sin(t*3.14)*.26; vec4 m=viewMatrix*vec4(p,1.); gl_PointSize=min(260.,1700./-m.z*(.5+t)); gl_Position=projectionMatrix*m; }`,
    fragmentShader: 'varying float a; uniform vec3 uSkyC,uSunC; uniform float uThermal; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(uSkyC,vec3(1.),.5)*clamp(uSunC*.4+.5,0.,1.),a*pow(max(0.,1.-d),1.5)*(1.-uThermal)); }' })); mist.frustumCulled = false;
  laut.renderOrder = 1; rawa.renderOrder = 1; a.renderOrder = 2; b.renderOrder = 2; curug.renderOrder = 3; mist.renderOrder = 4;
  scene.add(a, b, laut, rawa, curug, mist); return { laut, curug, mist };
}
