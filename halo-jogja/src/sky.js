// Langit, awan, bintang, siklus siang-malam, cahaya lingkungan, dan Gunung Merapi.
import * as THREE from 'three';
import { clamp, lerp, smooth, fbm, TAU } from './util.js';
import { U } from './mat.js';
const K = [ // sin(elevasi), puncak, cakrawala, pendar matahari, kabut, warna matahari, kuat, langit-ke-tanah
  [-.3, '#0a1020', '#1b2438', '#141a2c', '#0a0f1b', '#8fa8d8', .32], [-.1, '#0a1230', '#3a2c46', '#7a3c3c', '#231f33', '#8fa8d8', .22], [.0, '#33416a', '#c98062', '#ff7a3a', '#8a6464', '#ff7a3c', .9],
  [.12, '#5a7396', '#efbd8e', '#ffa04c', '#c99a7c', '#ffa35c', 3.1], [.3, '#4a78ae', '#dcd9cc', '#ffdca6', '#b9bfc0', '#ffd9a6', 4.2], [1, '#3a70b4', '#bcd2e2', '#fff0d0', '#a9c0d2', '#fff1de', 4.9]];
const A = new THREE.Color(), B = new THREE.Color();
export class Sky {
  constructor(scene, renderer, q) {
    this.scene = scene; this.r = renderer; this.t = 17.1; this.rain = 0; this.cloud = .35; this.last = -9;
    this.u = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3() }, time: U.uTime, night: U.uNight, cloud: { value: .35 }, env: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform vec3 zen,hor,glow,sun,moon;uniform float time,night,cloud,env;
      float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+7.1;a*=.5;}return r;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.55));
      float low=exp(-y*5.);c+=glow*(pow(s,5.)*.34*low+pow(s,28.)*.4)*(1.-cloud*.7);c=mix(c,glow,pow(s,3.)*low*.42*(1.-cloud*.7));
      if(v.y>.0&&night>.2){vec2 g=v.xz/(v.y+.35)*150.;vec2 id=floor(g);float st=step(.9935,h(id))*smoothstep(.5,.0,length(fract(g)-.5));c+=st*night*night*night*vec3(.9,.95,1.1)*(.5+.5*sin(time*3.+h(id+3.)*60.))*smoothstep(0.,.2,v.y);
        float m=dot(v,moon);c+=smoothstep(.99965,.9998,m)*vec3(1.6,1.55,1.4)*(.75+.25*n(v.xy*90.))+pow(max(m,0.),300.)*.12;}
      c+=glow*smoothstep(.99955,.9998,dot(v,sun))*(env>.5?3.:22.)*(1.-cloud*.96);
      if(v.y>.015){vec2 p=v.xz/(v.y+.12)*1.15+time*vec2(.0035,.0018);float f=fb(p+fb(p*1.7)*.45),k=smoothstep(.62-cloud*.42,.95-cloud*.25,f);float l=fb(p+sun.xz*.16);float sh=clamp((f-l)*2.6+.55,0.,1.);
        vec3 lit=mix(mix(hor,zen,.45)*.72,mix(vec3(1.),glow,.55)*(.35+1.1*dot(hor,vec3(.33))),sh)+glow*pow(s,6.)*.7*(1.-k*.6);lit=mix(lit,hor*.55,smoothstep(.6,1.,cloud)*.8);c=mix(c,lit,k*smoothstep(.015,.16,v.y)*.93);}
      if(v.y<0.)c=mix(hor,hor*.35,smoothstep(0.,-.25,v.y));gl_FragColor=vec4(c,1.);}` });
    const dome = this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), mat); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), mat)); this.pm = new THREE.PMREMGenerator(renderer);
    const L = this.sun = new THREE.DirectionalLight(0xffffff, 4); L.castShadow = true; const S = q > 1 ? 4096 : q > 0 ? 2048 : 1024; L.shadow.mapSize.set(S, S); const R = this.R = q > 1 ? 85 : 62; Object.assign(L.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 420 }); L.shadow.bias = -.0004; L.shadow.normalBias = .06; L.shadow.radius = 2.2; scene.add(L, L.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a66, .3); scene.add(this.hemi);
    // Merapi: kerucut cekung dengan alur lahar
    const g = new THREE.PlaneGeometry(1, 1, 180, 70), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) + .5, v = P.getY(i) + .5, a = u * TAU, r = 60 + Math.pow(1 - v, 1.9) * 2300, rid = fbm(u, v * .3, 24, 4, 3), y = v * 940 + (rid - .5) * 130 * Math.sin(v * 3.1) + (v > .97 ? Math.sin(a * 2) * 22 : 0); P.setXYZ(i, Math.cos(a) * r * (1 + (rid - .5) * .12), y, -Math.sin(a) * r * (1 + (rid - .5) * .12)); } g.computeVertexNormals();
    this.mu = { hor: this.u.hor, zen: this.u.zen, sun: this.u.sun, glow: this.u.glow, k: { value: .6 } }; const mm = new THREE.ShaderMaterial({ side: 2, uniforms: this.mu, vertexShader: 'varying vec3 n;varying vec3 p;void main(){n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n,p;uniform vec3 hor,zen,sun,glow;uniform float k;void main(){vec3 N=normalize(n);if(N.y<0.)N=-N;float l=max(dot(N,normalize(sun+vec3(0.,.12,0.))),0.);vec3 a=mix(vec3(.07,.11,.07),vec3(.17,.15,.14),smoothstep(420.,700.,p.y));vec3 c=a*(l*glow*2.6+mix(hor,zen,.6)*.8);float f=mix(.96,.52,smoothstep(0.,620.,p.y));gl_FragColor=vec4(mix(c,mix(hor,zen,.32),f),1.);}' });
    const mer = this.mer = new THREE.Mesh(g, mm); mer.position.set(150, -40, -4300); scene.add(mer); const mer2 = new THREE.Mesh(g, mm); mer2.scale.set(1.05, .82, 1); mer2.position.set(-950, -40, -5200); mer2.rotation.y = 1.4; scene.add(mer2);
    const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.uTime, hor: this.u.hor, glow: this.u.glow }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float time;uniform vec3 hor,glow;float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float c=u.y*.55+.12,w=.04+u.y*.2;float a=smoothstep(w,0.,abs(u.x-c-(n(vec2(u.y*5.-time*.05,3.))-.5)*.1));a*=.35+.65*n(vec2(u.x*14.-time*.03,u.y*9.-time*.12));a*=smoothstep(0.,.05,u.y)*smoothstep(1.,.35,u.y);gl_FragColor=vec4(mix(hor,glow,.3)*1.05,a*.6);}' }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1300, 700), sm); pl.position.set(630, 1190, -4250); scene.add(pl);
  }
  update(dt, cam, focus) {
    const T = this.t, a = (T - 6) / 24 * TAU, u = this.u, s = u.sun.value.set(-Math.cos(a) * -1, Math.sin(a), .34).normalize(), e = s.y; s.x *= 1; // terbit di timur, terbenam di barat
    u.moon.value.set(-s.x * .8, Math.max(.35, -s.y), -.5).normalize(); let i = 0; while (i < K.length - 2 && K[i + 1][0] < e) i++; const p = K[i], q = K[i + 1], f = clamp((e - p[0]) / (q[0] - p[0]), 0, 1), mix = (o, k) => o.lerpColors(A.set(p[k]), B.set(q[k]), f), cl = this.cloud, gray = smooth(.55, 1, cl);
    mix(u.zen.value, 1); mix(u.hor.value, 2); mix(u.glow.value, 3); mix(U.uFog.value, 4); const L = lerp(p[6], q[6], f), lum = clamp(e * 1.6 + .25, .03, .8); A.setRGB(.5 * lum, .54 * lum, .58 * lum); u.zen.value.lerp(A, gray * .85); u.hor.value.lerp(A.multiplyScalar(1.2), gray * .85); U.uFog.value.lerp(A, gray * .85); u.cloud.value = cl;
    const night = this.night = smooth(.1, -.09, e); U.uNight.value = Math.max(night, gray * .35); U.uGlow.value.copy(u.glow.value).multiplyScalar((1 - gray) * (1 - night * .8)); U.uDen.value = lerp(.0015, .0034, this.rain); const day = e > -.02; const dir = U.uSun.value.copy(day ? s : u.moon.value);
    this.sun.color.copy(mix(A, 5)); this.sun.intensity = L * 1.3 * (1 - gray * .82) * (day ? smooth(-.02, .06, e) : smooth(-.02, -.1, e)); const tx = this.R * 2 / this.sun.shadow.mapSize.x * 4, fx = Math.round(focus.x / tx) * tx, fz = Math.round(focus.z / tx) * tx; this.sun.target.position.set(fx, 0, fz); const lh = Math.max(dir.y, .09); this.sun.position.set(fx + dir.x * 200, lh * 200, fz + dir.z * 200);
    this.hemi.color.copy(u.zen.value).lerp(u.hor.value, .8); this.hemi.groundColor.copy(U.uFog.value).multiplyScalar(.75); this.hemi.intensity = .9 + night * 7; this.dome.position.copy(cam.position); this.scene.environmentIntensity = .85;
    if (Math.abs(T - this.last) > .07 || Math.abs(cl - (this.lc ?? -1)) > .06) { this.last = T; this.lc = cl; u.env.value = 1; const old = this.rt; this.rt = this.pm.fromScene(this.envScene, 0, .1, 100); u.env.value = 0; this.scene.environment = this.rt.texture; old && old.dispose(); }
  }
}
