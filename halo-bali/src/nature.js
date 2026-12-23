// Medan, laut, langit, dan vegetasi.
import * as THREE from 'three';
import { T } from './textures.js';
import { clamp, lerp, smooth, noise, fbm, rng, sat } from './util.js';
import * as L from './layout.js';
import { uTime, uWind, uWet, uNight } from './geo.js';

export const uSun = { value: new THREE.Vector3(0.4, 0.5, 0.3).normalize() }, uSunCol = { value: new THREE.Color(1, 0.9, 0.75) }, uHor = { value: new THREE.Color(0.7, 0.8, 0.9) }, uZen = { value: new THREE.Color(0.15, 0.35, 0.7) }, uCloud = { value: 0.45 };

// ---------- langit ----------
const SKY = `uniform vec3 uSun,uSunCol,uHor,uZen; uniform float uTime,uNight,uCloud;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
vec3 skyBase(vec3 d){float y=max(d.y,0.);float s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,1.-exp(-y*3.6));float low=exp(-y*5.);c+=uSunCol*(pow(s,6.)*.16*low+pow(s,40.)*.22+pow(s,300.)*.5)*(1.-uNight*.7);return c;}
vec3 sky(vec3 d,bool full){vec3 c=skyBase(d);float s=max(dot(d,uSun),0.);
 if(full){float st=step(.9972,h21(floor(d.xz/(abs(d.y)+.25)*190.)));c+=st*uNight*smoothstep(.02,.35,d.y)*vec3(.7,.8,1.)*.8;c+=uSunCol*smoothstep(.99945,.9998,s)*22.*(1.-uNight);vec3 md=normalize(vec3(-uSun.x,abs(uSun.y)+.25,-uSun.z*.6-.2));c+=uNight*vec3(.9,.95,1.)*(smoothstep(.9993,.9995,dot(d,md))*2.2+pow(max(dot(d,md),0.),200.)*.14);}
 if(d.y>.005){vec2 p=d.xz/(d.y+.11)*1.15+uTime*.0035;float n=fb(p*1.1+fb(p*.6)*.8),cov=smoothstep(1.-uCloud-.14,1.-uCloud+.34,n+.12);float n2=fb(p*1.1+uSun.xz*.22+fb(p*.6)*.8);float lit=clamp(.62+(n-n2)*2.6,0.,1.);vec3 dark=mix(uHor*.62,uZen*.7,.35),lc=mix(dark,uSunCol*(1.-uNight*.94)*1.1+uHor*.45,lit);lc+=uSunCol*pow(s,14.)*.65*(1.-cov*.7)*(1.-uNight);c=mix(c,lc,cov*smoothstep(.005,.16,d.y)*.93);float ci=smoothstep(.5,.85,fb(vec2(p.x*.5,p.y*2.2)+7.))*.32;c=mix(c,uSunCol*(1.-uNight*.95)+uHor*.3,ci*(1.-cov)*smoothstep(.05,.3,d.y));}
 return c;}`;
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun, uSunCol, uHor, uZen, uTime, uNight, uCloud }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 vD;${SKY}\nvoid main(){vec3 d=normalize(vD);vec3 c=d.y<0.?mix(uHor,uHor*.45,smoothstep(0.,-.3,d.y)):sky(d,true);gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

// ---------- medan ----------
export function makeTerrain(scene) {
  const g = new THREE.Group(), tiles = [];
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.96 });
  const u = { tG: { value: T.grass.map }, tS: { value: T.sand.map }, tR: { value: T.rock.map }, tD: { value: T.dirt.map }, nG: { value: T.grass.normalMap }, nR: { value: T.rock.normalMap }, nS: { value: T.sand.normalMap }, uTime, uWet };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 splat; varying vec4 vSp; varying vec3 vWp; varying vec3 vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = splat; vWp = position; vWn = normal;');
    s.fragmentShader = 'uniform sampler2D tG,tS,tR,tD,nG,nR,nS; uniform float uTime,uWet; varying vec4 vSp; varying vec3 vWp; varying vec3 vWn; vec3 gNm; float gR; float gFlood;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 p = vWp.xz; vec4 w = vSp; float mac = texture2D(tG, p * 0.0071).g * 1.7 + texture2D(tD, p * 0.0023).g * 0.8;
        vec3 g1 = mix(texture2D(tG, p * 0.21).rgb, texture2D(tG, p * 0.047 + 0.3).rgb, 0.45) * (0.72 + mac * 0.62);
        vec3 sa = mix(texture2D(tS, p * 0.16).rgb, texture2D(tS, p * 0.031).rgb, 0.4);
        vec3 an = abs(vWn); vec3 rk = (texture2D(tR, vWp.zy * 0.085).rgb * an.x + texture2D(tR, vWp.xy * 0.085).rgb * an.z + texture2D(tR, p * 0.085).rgb * an.y) / (an.x + an.y + an.z);
        vec3 di = texture2D(tD, p * 0.17).rgb * (0.8 + mac * 0.3);
        float slope = smoothstep(0.80, 0.62, vWn.y); w.g = max(w.g, slope * (1.0 - w.b));
        float n = texture2D(tD, p * 0.09).r; float sw = smoothstep(0.3, 0.7, w.r + (n - 0.35) * 0.7), rw = smoothstep(0.3, 0.7, w.g + (n - 0.35) * 0.6), dw = smoothstep(0.3, 0.75, w.a + (n - 0.35) * 0.9);
        vec3 c = mix(g1, di, dw); c = mix(c, sa, sw); c = mix(c, rk, rw);
        // petak sawah: air di dataran undakan, rumput di pematang
        float fl = smoothstep(0.985, 0.999, vWn.y); float kind = texture2D(tD, floor(vWp.yy * 0.66) * 0.137 + 0.21).r; gFlood = w.b * fl * smoothstep(0.345, 0.31, kind);
        vec3 pad = mix(mix(vec3(0.17,0.29,0.045), vec3(0.34,0.38,0.075), smoothstep(0.3, 0.6, kind)), vec3(0.06,0.058,0.036), gFlood); c = mix(c, mix(g1 * vec3(0.9,1.12,0.8), pad * (0.75 + texture2D(tG, p * 0.3).g * 1.1), fl), w.b);
        float damp_ = smoothstep(1.1, -0.1, vWp.y + sin(p.y * 0.21 + uTime * 0.45) * 0.14) * sw; c *= 1.0 - damp_ * 0.42; c *= 1.0 - uWet * 0.3;
        gR = mix(0.96, 0.3, max(damp_ * 0.8, uWet * 0.45)); gR = mix(gR, 0.04, gFlood);
        gNm = mix(texture2D(nG, p * 0.21).xyz, texture2D(nS, p * 0.16).xyz, sw); gNm = mix(gNm, texture2D(nR, an.y > 0.7 ? p * 0.085 : (an.x > an.z ? vWp.zy : vWp.xy) * 0.085).xyz, rw); gNm = mix(gNm, vec3(0.5,0.5,1.0), gFlood);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', 'vec3 tn = gNm * 2.0 - 1.0; vec3 wn = normalize(vWn + vec3(tn.x, 0.0, -tn.y) * 0.75); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);');
  };
  const S = 100, splat = (x, z, h) => { const d = L.coastD(x, z), rd = L.roadDist(x, z), p = L.ulu(x, z), um = L.umaMask(x, z), lot = Math.hypot(x - L.LOT.x, z - L.LOT.z); const sand = (d < 80 ? smooth(54, 40, d) : 0) * (1 - smooth(0.05, 0.4, p)), rock = Math.max(p * smooth(15, 5, d), lot < 48 && h > -3 ? smooth(46, 36, lot) * (h > 7.5 ? 0.25 : 1) : 0, z < -650 ? smooth(70, 130, h) * 0.6 : 0, x < L.coastX(z) + 6 && Math.abs(z - L.LOT.z) < 9 && h > -2 ? 0.8 : 0); return [sand, rock, um * smooth(4, 12, rd) * smooth(2.5, 3.1, h), Math.max(smooth(4.5, 1.2, rd) * 0.8, Math.hypot(x - L.FOREST.x, z - L.FOREST.z) < 92 ? 0.75 : 0) * (1 - sand)]; };
  const make = (x0, z0, cell, skirt) => {
    const n = Math.round(S / cell), W = n + 1, P = [], N = [], Q = [], I = [];
    const vert = (x, z, dy) => { const h = L.heightAt(x, z), e = cell * 0.5, a = L.heightAt(x - e, z) - L.heightAt(x + e, z), b = L.heightAt(x, z - e) - L.heightAt(x, z + e), l = 1 / Math.hypot(a, 2 * e, b); P.push(x, h - dy, z); N.push(a * l, 2 * e * l, b * l); Q.push(...splat(x, z, h)); };
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) vert(x0 + i * cell, z0 + j * cell, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * W + i; I.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    const edge = (f, flip) => { const b = P.length / 3; for (let i = 0; i < W; i++) { const [x, z] = f(i); vert(x, z, 0); vert(x, z, skirt); } for (let i = 0; i < n; i++) { const q = b + i * 2; flip ? I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3) : I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } };
    edge((i) => [x0 + i * cell, z0], true); edge((i) => [x0 + i * cell, z0 + S], false); edge((i) => [x0, z0 + i * cell], false); edge((i) => [x0 + S, z0 + i * cell], true);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('splat', new THREE.Float32BufferAttribute(Q, 4)); geo.setIndex(I); geo.computeBoundingSphere(); return geo;
  };
  for (let z = -800; z < 800; z += S) for (let x = -800; x < 800; x += S) {
    let mx = -99; for (let j = 0; j <= S; j += 10) for (let i = 0; i <= S; i += 10) mx = Math.max(mx, L.heightAt(x + i, z + j)); if (mx < -6) continue;
    const fine = Math.hypot(x + 50 - L.UMA.x, z + 50 - L.UMA.z) < 200 || Math.abs(x + 50 - L.LOT.x) < 80 && Math.abs(z + 50 - L.LOT.z) < 80 || L.ulu(x + 50, z + 50) > 0;
    const far = new THREE.Mesh(make(x, z, 10, 4), mat), t = { x: x + 50, z: z + 50, x0: x, z0: z, far, near: null, fine }; far.receiveShadow = true; g.add(far); tiles.push(t);
  }
  // punggung bukit dan gunung di kejauhan
  { const P = [], I = [], n = 110, X0 = -2600, X1 = 3300, Z0 = -3100, Z1 = -798, C = [], c1 = [0.075, 0.115, 0.04], c2 = [0.2, 0.19, 0.17]; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = lerp(X0, X1, i / n), z = lerp(Z1, Z0, Math.pow(j / n, 1.4)), h = j ? L.farH(x, z) : Math.min(L.farH(x, -790), L.heightAt(clamp(x, -799, 799), -799)) - 1, t = smooth(260, 470, h + (noise(x * 0.01, z * 0.01) - 0.5) * 120), k = 0.8 + noise(x * 0.02, z * 0.02) * 0.4; P.push(x, h, z); C.push(...c1.map((a, q) => lerp(a, c2[q], t) * k)); if (i < n && j < n) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))); }
  scene.add(g); let q = 0;
  return { tiles, update(px, pz, R, force) {
    let built = 0;
    for (const t of tiles) { const d = Math.max(Math.abs(px - t.x), Math.abs(pz - t.z)); const near = d < R; if (near && !t.near && (force || built < 1)) { t.near = new THREE.Mesh(make(t.x0, t.z0, t.fine ? 1.25 : 2.5, 1.5), mat); t.near.receiveShadow = true; t.near.castShadow = t.fine; g.add(t.near); built++; } if (t.near) { const on = d < R + 20; t.near.visible = on; t.far.visible = !on; if (d > R + 260) { g.remove(t.near); t.near.geometry.dispose(); t.near = null; t.far.visible = true; } } }
  } };
}

// ---------- laut ----------
export function makeWater(scene) {
  const S = 512, d = new Uint8Array(S * S * 4); for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i += 4) { const x = -900 + 1800 * (k + 0.5) / S, z = -900 + 1800 * (j + 0.5) / S, h = Math.abs(x) < 799 && Math.abs(z) < 799 ? L.heightAt(x, z) : -16; d[i] = clamp((h + 16) / 20, 0, 1) * 255; d[i + 1] = clamp(L.coastD(x, z) / 200 + 0.8, 0, 1) * 255; d[i + 3] = 255; }
  const dm = new THREE.DataTexture(d, S, S); dm.magFilter = dm.minFilter = THREE.LinearFilter; dm.needsUpdate = true;
  const nz = new Uint8Array(256 * 256 * 4); for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { const f = (a, b) => fbm(((x + a + 256) % 256) / 256 * 8, ((y + b + 256) % 256) / 256 * 8, 5, 8), c = f(0, 0), dx = f(1, 0) - c, dy = f(0, 1) - c; nz[i] = clamp(0.5 + dx * 9, 0, 1) * 255; nz[i + 1] = clamp(0.5 + dy * 9, 0, 1) * 255; nz[i + 2] = c * 255; nz[i + 3] = 255; }
  const nt = new THREE.DataTexture(nz, 256, 256); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = 8; nt.needsUpdate = true;
  const mk = (lake) => new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), vertexShader: `uniform float uTime; uniform sampler2D uD; varying vec3 vW; varying float vFogDepth;
    void main(){ vec4 w = modelMatrix * vec4(position,1.); ${lake ? '' : 'vec4 dd = texture2D(uD,(w.xz+900.)/1800.); float sh = smoothstep(.98,.55,dd.r); float cd=(dd.g-.8)*200.; w.y += (sin(w.x*.07+uTime*.9)+sin(w.z*.09-uTime*.75)+sin((w.x+w.z)*.031+uTime*.5)*1.6)*.17*sh; float br = pow(max(0.,sin(cd*.115+uTime*.62+sin(w.z*.02)*1.4)),7.); w.y += br*.95*smoothstep(-75.,-34.,cd)*smoothstep(2.,-16.,cd);'} vW = w.xyz; vec4 mv = viewMatrix*w; vFogDepth = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uD,uN; uniform vec3 fogColor; uniform float fogDensity,uLake; varying vec3 vW; varying float vFogDepth; ${SKY}
    void main(){ vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW); vec2 p = vW.xz; float t = uTime;
      vec3 a = texture2D(uN,p*.021+vec2(t*.011,t*.006)).xyz, b = texture2D(uN,p*.067-vec2(t*.016,-t*.012)).xyz, c = texture2D(uN,p*.0053+vec2(-t*.003,t*.0025)).xyz;
      float ds = 1./(1.+dist*.0045); vec2 n2 = (a.xy-.5)*.9+(b.xy-.5)*.8*ds+(c.xy-.5)*.9; vec3 N = normalize(vec3(n2.x*(uLake>.5?.45:1.)*.62,1.,n2.y*(uLake>.5?.45:1.)*.62));
      vec4 dd = texture2D(uD,(p+900.)/1800.); float dep = uLake>.5 ? 8. : max(0.,.0-(dd.r*20.-16.)); float cd=(dd.g-.8)*200.; if(abs(p.x)>890.||abs(p.y)>890.) { dep=16.; cd=-300.; }
      float day = 1.-uNight*.93; vec3 deep = uLake>.5?vec3(.012,.05,.055):vec3(.004,.05,.095), mid=vec3(.012,.24,.27), sha=vec3(.16,.52,.47);
      vec3 body = mix(sha,mid,smoothstep(.2,2.6,dep)); body = mix(body,deep,smoothstep(2.,8.5,dep)); body *= (uHor*.5+uSunCol*.55*max(uSun.y+.12,.08))*day+.012;
      float F = .02+.98*pow(1.-max(dot(N,V),0.),5.); F = min(F,.82); vec3 R = reflect(-V,N); R.y=abs(R.y)+.015; vec3 rs = sky(normalize(R),false);
      vec3 H = normalize(V+uSun); float sp = pow(max(dot(N,H),0.),420.)*9.+pow(max(dot(N,H),0.),70.)*.35; vec3 col = mix(body,rs,F)+uSunCol*sp*(1.-uNight*.9)*smoothstep(-.03,.06,uSun.y);
      float sss = pow(max(dot(V,-normalize(uSun+N*.35)),0.),4.)*.32; col += vec3(.05,.42,.36)*sss*day*uSunCol;
      float foam=0.; if(uLake<.5){ float fn=fb(p*.42+t*.12), fn2=fb(p*1.5-t*.2); float ph=cd*.115+t*.62+sin(p.y*.02)*1.4; float band=smoothstep(-82.,-30.,cd)*smoothstep(4.,-8.,cd); float cr=pow(max(0.,sin(ph)),9.); float tr=pow(max(0.,sin(ph-.85)),2.5)*smoothstep(-55.,-8.,cd); foam=band*(smoothstep(.42,.8,cr*1.05+fn*.46-.14)+tr*smoothstep(.52,.82,fn2*.7+fn*.5)*.5); foam+=smoothstep(.22,.01,dep)*smoothstep(.38,.66,fn2+.08)*.8; foam+=smoothstep(.66,.8,fn2*.6+fn*.55)*.12*smoothstep(-300.,-60.,cd); foam=clamp(foam,0.,1.); }
      col = mix(col,(uSunCol*.72*max(uSun.y+.22,.12)+uHor*.42)*day+.02,foam*.93); float al = uLake>.5?.94:clamp(smoothstep(0.,1.6,dep)*.82+F*.5+foam+.1,0.,1.);
      float f = 1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth); vec3 fc = skyBase(normalize(vec3(-V.x,.012,-V.z))); col = mix(col,mix(fogColor,fc,.8),f); gl_FragColor=vec4(col,max(al,f)); }` });
  const fin = (m, lake) => { Object.assign(m.uniforms, { uTime, uD: { value: dm }, uN: { value: nt }, uSun, uSunCol, uHor, uZen, uNight, uCloud, uLake: { value: lake ? 1 : 0 } }); return m; };
  // kisi rapat di dekat pantai, renggang di cakrawala
  const g = new THREE.PlaneGeometry(2, 2, 200, 200); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) for (const q of [0, 2]) { const v = P.array[i * 3 + q]; P.array[i * 3 + q] = Math.sign(v) * (Math.abs(v) * 620 + Math.pow(Math.abs(v), 6) * 5200); }
  const sea = new THREE.Mesh(g, fin(mk(false), false)); sea.frustumCulled = false; sea.renderOrder = 2; scene.add(sea);
  const lk = new THREE.Mesh(new THREE.CircleGeometry(L.LAKE.r + 24, 48).rotateX(-Math.PI / 2), fin(mk(true), true)); lk.position.set(L.LAKE.x, L.LAKE.y, L.LAKE.z); lk.renderOrder = 2; scene.add(lk);
  const rv = new THREE.PlaneGeometry(1, 1, 1, 60).rotateX(-Math.PI / 2), rp = rv.attributes.position; for (let i = 0; i < rp.count; i++) { const s = rp.getX(i), z = L.UMA.z + rp.getZ(i) * 215; let x = L.UMA.x; for (let k = 0; k < 8; k++) x = L.UMA.x + (-(z - L.UMA.z) * 0.36 - Math.sin(z * 0.03) * 16) / 0.86; rp.setXYZ(i, x + s * 9, 2.25, z); } rv.computeBoundingSphere(); const river = new THREE.Mesh(rv, lk.material); river.renderOrder = 2; scene.add(river);
  return { sea, update(px, pz) { sea.position.set(Math.round(px / 6.2) * 6.2, 0, Math.round(pz / 6.2) * 6.2); } };
}
export const seaY = (x, z, t) => { const cd = L.coastD(x, z), sh = smooth(-2, -14, cd); const br = Math.pow(Math.max(0, Math.sin(cd * 0.115 + t * 0.62 + Math.sin(z * 0.02) * 1.4)), 7) * 0.95 * smooth(-75, -34, cd) * smooth(2, -16, cd); return (Math.sin(x * 0.07 + t * 0.9) + Math.sin(z * 0.09 - t * 0.75) + Math.sin((x + z) * 0.031 + t * 0.5) * 1.6) * 0.17 * sh + br; };

// ---------- tanaman ----------
function leafMat(tex, { sway = 0.5, tr = 0.5, rough = 0.75, cut = 0.42, color = 0xffffff } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: cut, side: THREE.DoubleSide, roughness: rough, color, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime, uWind, uSun, uSunCol }); s.vertexShader = 'uniform float uTime,uWind; attribute float bend; varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      vec3 ip = instanceMatrix[3].xyz; float ph = ip.x * .13 + ip.z * .17; float gst = .6 + .4 * sin(uTime * .31 + ip.x * .01); transformed.xz += vec2(sin(uTime * 1.35 + ph), cos(uTime * 1.1 + ph * 1.3)) * bend * ${sway.toFixed(2)} * uWind * gst; transformed.y += sin(uTime * 3.1 + ph + position.x * 1.7 + position.z * 1.3) * bend * ${(sway * 0.22).toFixed(3)} * uWind;
      vWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
    #else
      vWp = (modelMatrix * vec4(transformed, 1.)).xyz;
    #endif`); s.fragmentShader = 'uniform vec3 uSun,uSunCol; varying vec3 vWp;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <emissivemap_fragment>', `vec3 vv = normalize(vWp - cameraPosition); float tl = pow(max(dot(vv, uSun), 0.), 3.) * ${tr.toFixed(2)} + ${(tr * 0.1).toFixed(3)}; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15,1.2,.5) * uSunCol * tl * max(uSun.y + .1, 0.) * 1.3;`); };
  m.customProgramCacheKey = () => 'daun' + sway + tr; return m;
}
class Mesher { constructor() { this.p = []; this.n = []; this.u = []; this.b = []; this.i = []; }
  v(p, n, u, v, b) { this.p.push(...p); this.n.push(...n); this.u.push(u, v); this.b.push(b); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('bend', new THREE.Float32BufferAttribute(this.b, 1)); g.setIndex(this.i); return g; }
  tube(pts, rs, seg, b0 = 0, b1 = 0, uv = 1) { const o = this.p.length / 3, n = pts.length; for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * 6.283, c = Math.cos(a), s = Math.sin(a), r = rs[i]; this.v([pts[i][0] + c * r, pts[i][1], pts[i][2] + s * r], [c, 0.1, s], j / seg * 2, pts[i][1] * uv, lerp(b0, b1, i / (n - 1))); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * (seg + 1) + j; this.i.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); } } }
function palm(seed, H) {
  const r = rng(seed), tr = new Mesher(), fr = new Mesher(), lean = r.range(0.6, 2.4), la = r() * 6.28, pts = [], rs = [];
  for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([Math.cos(la) * lean * t * t, H * t - (i ? 0 : 0.8), Math.sin(la) * lean * t * t]); rs.push(lerp(0.2, 0.105, Math.pow(t, 0.6)) + (i === 0 ? 0.12 : 0)); } tr.tube(pts, rs, 7, 0, 0.2, 0.5);
  const top = pts[9], n = 17; for (let k = 0; k < n; k++) { const a = k * 2.4 + r() * 0.3, el = lerp(1.25, -0.5, k / n) + r() * 0.15, Lf = r.range(3.3, 4.3), seg = 7, ca = Math.cos(a), sa = Math.sin(a); let x = 0, y = 0, ang = el; const row = []; for (let i = 0; i <= seg; i++) { const t = i / seg, w = 0.62 * Math.sin(Math.min(1, t * 1.15 + 0.13) * Math.PI * 0.86) + 0.06, dr = 0.32; row.push([0, 1, 2].map((q) => { const s = q - 1, px = top[0] + ca * x - sa * s * w, pz = top[2] + sa * x + ca * s * w, py = top[1] + y - Math.abs(s) * w * dr; const nn = [ca * 0.25 - Math.sin(ang) * ca * 0.5 - sa * s * 0.4, 0.85, sa * 0.25 - Math.sin(ang) * sa * 0.5 + ca * s * 0.4]; return fr.v([px, py, pz], nn, q / 2, t * 0.98 + 0.01, 0.2 + t * t * 0.6); })); x += Math.cos(ang) * Lf / seg; y += Math.sin(ang) * Lf / seg; ang -= lerp(0.16, 0.36, t); } for (let i = 0; i < seg; i++) for (const q of [0, 1]) { const A = row[i][q], B = row[i][q + 1], C = row[i + 1][q], D = row[i + 1][q + 1]; fr.i.push(A, C, B, B, C, D); } }
  for (let k = 0; k < 6; k++) { const a = k * 1.05, c = [top[0] + Math.cos(a) * 0.24, top[1] - 0.28 - (k % 2) * 0.14, top[2] + Math.sin(a) * 0.24], o = tr.p.length / 3; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 6; j++) { const th = i / 4 * Math.PI, f = j / 6 * 6.283, nn = [Math.sin(th) * Math.cos(f), Math.cos(th), Math.sin(th) * Math.sin(f)]; tr.v([c[0] + nn[0] * 0.15, c[1] + nn[1] * 0.18, c[2] + nn[2] * 0.15], nn, 0.1, 0.1, 0.2); } for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const q = o + i * 7 + j; tr.i.push(q, q + 1, q + 7, q + 1, q + 8, q + 7); } }
  return [tr.geo(), fr.geo()];
}
function crownTree(seed, { h, trunk, R, ry, cards, size, branches = 5, aerial = 0, multi = 0 }) {
  const r = rng(seed), tr = new Mesher(), lf = new Mesher(); const tk = (x, z, rad, H2, wob) => { const p = [], q = []; for (let i = 0; i <= 5; i++) { const t = i / 5; p.push([x + Math.sin(t * 3 + seed) * wob * t, H2 * t - (i ? 0 : 0.6), z + Math.cos(t * 2.3 + seed) * wob * t]); q.push(rad * (1 - t * 0.45) + (i === 0 ? rad * 0.7 : i === 1 ? rad * 0.15 : 0)); } tr.tube(p, q, 9, 0, 0.05, 0.4); return p[5]; };
  const top = tk(0, 0, trunk, h * 0.55, 0.3); for (let i = 0; i < multi; i++) { const a = i / multi * 6.28; tk(Math.cos(a) * trunk * 1.1, Math.sin(a) * trunk * 1.1, trunk * 0.45, h * 0.5, 0.5); }
  for (let i = 0; i < branches; i++) { const a = i / branches * 6.28 + r(), e = [top[0] + Math.cos(a) * R * 0.66, h * r.range(0.72, 0.98), top[2] + Math.sin(a) * R * 0.66]; tr.tube([[top[0], top[1] - 0.3, top[2]], [lerp(top[0], e[0], 0.45), lerp(top[1], e[1], 0.35), lerp(top[2], e[2], 0.45)], e], [trunk * 0.5, trunk * 0.32, trunk * 0.12], 6, 0.02, 0.16, 0.4); }
  for (let i = 0; i < aerial; i++) { const a = r() * 6.28, d = R * r.range(0.2, 0.75), x = Math.cos(a) * d, z = Math.sin(a) * d, y = h * r.range(0.55, 0.75), y1 = r() < 0.45 ? 0 : h * r.range(0.12, 0.4); tr.tube([[x, y1, z], [x + 0.05, y, z]], [0.045, 0.03], 4, 0.1, 0, 0.4); }
  for (let i = 0; i < cards; i++) { const a = r() * 6.28, u = r() * 2 - 0.62, d = Math.sqrt(Math.max(0, 1 - u * u * 0.7)) * r.range(0.62, 1), cx = Math.cos(a) * d * R, cz = Math.sin(a) * d * R, cy = h * 0.86 + clamp(u, -0.6, 1) * ry, nn = new THREE.Vector3(cx / R, (cy - h * 0.7) / ry * 0.8 + 0.25, cz / R).normalize(), s = size * r.range(0.75, 1.25), t = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), f = nn.clone().lerp(t, 0.62).normalize(), x = new THREE.Vector3(0, 1, 0).cross(f).normalize(), y = f.clone().cross(x), b = 0.1 + d * 0.16, q = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].map(([A, B, U, V]) => lf.v([cx + top[0] * 0.5 + (x.x * A + y.x * B) * s, cy + (x.y * A + y.y * B) * s, cz + top[2] * 0.5 + (x.z * A + y.z * B) * s], [nn.x, nn.y, nn.z], U, V, b)); lf.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  return [tr.geo(), lf.geo()];
}
function bananaPlant(seed) { const r = rng(seed), tr = new Mesher(), lf = new Mesher(); tr.tube([[0, -0.3, 0], [0.05, 1.1, 0], [0.02, 2.1, 0.04]], [0.17, 0.13, 0.08], 7, 0, 0.08, 0.5); for (let k = 0; k < 9; k++) { const a = k * 2.4, ca = Math.cos(a), sa = Math.sin(a), Lf = r.range(1.7, 2.4); let x = 0, y = 2, ang = r.range(0.7, 1.35); const row = []; for (let i = 0; i <= 6; i++) { const t = i / 6; row.push([-1, 0, 1].map((s) => lf.v([ca * x - sa * s * 0.34, y - Math.abs(s) * 0.09 + (s ? 0.05 : 0), sa * x + ca * s * 0.34], [ca * 0.3 - sa * s * 0.3, 0.85, sa * 0.3 + ca * s * 0.3], (s + 1) / 2, t, 0.08 + t * t * 0.35))); x += Math.cos(ang) * Lf / 6; y += Math.sin(ang) * Lf / 6; ang -= 0.3; } for (let i = 0; i < 6; i++) for (const q of [0, 1]) lf.i.push(row[i][q], row[i + 1][q], row[i][q + 1], row[i][q + 1], row[i + 1][q], row[i + 1][q + 1]); } return [tr.geo(), lf.geo()]; }
function bush(seed, R, n, s) { const r = rng(seed), lf = new Mesher(); for (let i = 0; i < n; i++) { const a = r() * 6.28, e = r(), d = R * Math.sqrt(1 - e * e * 0.7) * r.range(0.6, 1), c = [Math.cos(a) * d, e * R * 1.05 + 0.1, Math.sin(a) * d], nn = [c[0] / R * 0.8, 0.45 + e * 0.6, c[2] / R * 0.8], t = r() * 3.14, tl = (r() - 0.5) * 1.1, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([A, B]) => lf.v([c[0] + Math.cos(t) * A * s - Math.sin(t) * B * Math.sin(tl) * s, Math.max(-0.05, c[1] + B * Math.cos(tl) * s), c[2] + Math.sin(t) * A * s + Math.cos(t) * B * Math.sin(tl) * s], nn, (A + 1) / 2, (B + 1) / 2, 0.05 + e * 0.1)); lf.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); } return [null, lf.geo()]; }
function bambooClump(seed) { const r = rng(seed), tr = new Mesher(), lf = new Mesher(); for (let i = 0; i < 15; i++) { const a = r() * 6.28, d = r() * 0.7, H = r.range(7, 11), lean = r.range(0.8, 3.2), p = [], q = []; for (let k = 0; k <= 6; k++) { const t = k / 6; p.push([Math.cos(a) * (d + lean * t * t), H * (t - 0.12 * t * t * t), Math.sin(a) * (d + lean * t * t)]); q.push(lerp(0.055, 0.015, t)); } tr.tube(p, q, 5, 0, 0.6, 0.9); for (let k = 0; k < 9; k++) { const t = r.range(0.35, 1), c = [Math.cos(a) * (d + lean * t * t) + (r() - 0.5), H * (t - 0.12 * t * t * t) + (r() - 0.5) * 0.6, Math.sin(a) * (d + lean * t * t) + (r() - 0.5)], b = r() * 3.14, s = r.range(0.5, 0.95), v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([A, B]) => lf.v([c[0] + Math.cos(b) * A * s, c[1] + B * s * 0.7 - 0.2, c[2] + Math.sin(b) * A * s], [Math.cos(a) * 0.5, 0.7, Math.sin(a) * 0.5], (A + 1) / 2, (B + 1) / 2, 0.25 + t * 0.5)); lf.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); } } return [tr.geo(), lf.geo()]; }

export class Flora {
  constructor() { const bark = new THREE.MeshStandardMaterial({ map: T.bark.map, normalMap: T.bark.normalMap, roughness: 0.95 }), bam = new THREE.MeshStandardMaterial({ map: T.bamboo.map, roughness: 0.6, color: 0xb9cc7a }); const lm = leafMat(T.leaf, { sway: 0.5, tr: 0.4 });
    this.types = { palmA: [palm(1, 8.4), bark, leafMat(T.frond, { sway: 0.42, tr: 0.55, cut: 0.35 })], palmB: [palm(2, 10.6)], palmC: [palm(3, 6.6)], beringin: [crownTree(4, { h: 13.5, trunk: 1.15, R: 8.6, ry: 4.4, cards: 620, size: 1.25, branches: 9, aerial: 64, multi: 7 }), bark, lm], mangga: [crownTree(5, { h: 6.4, trunk: 0.2, R: 2.7, ry: 2, cards: 170, size: 0.8 }), bark, lm], hutan: [crownTree(9, { h: 14.5, trunk: 0.42, R: 4.8, ry: 3.4, cards: 260, size: 1.3, branches: 7, aerial: 8 }), bark, lm], kamboja: [crownTree(6, { h: 3.9, trunk: 0.15, R: 1.9, ry: 0.85, cards: 95, size: 0.55, branches: 8 }), bark, leafMat(T.frangi, { sway: 0.4, tr: 0.3 })], pisang: [bananaPlant(7), new THREE.MeshStandardMaterial({ color: 0x8a9a52, roughness: 0.8 }), leafMat(T.banana, { sway: 0.4, tr: 0.7 })], bambu: [bambooClump(8), bam, lm], bugenvil: [bush(10, 1.05, 60, 0.45), null, leafMat(T.bougain, { sway: 0.4, tr: 0.35 })], sepatu: [bush(11, 0.72, 40, 0.38), null, leafMat(T.hibis, { sway: 0.4, tr: 0.35 })], semak: [bush(12, 0.8, 34, 0.46), null, lm] };
    this.types.palmB[1] = this.types.palmC[1] = bark; this.types.palmB[2] = this.types.palmC[2] = this.types.palmA[2]; this.list = {}; this.cells = []; }
  add(type, x, y, z, s = 1, yaw = Math.random() * 6.28) { for (const n of L.nodes) if (n.round) { const d = Math.hypot(x - n.x, z - n.z); if (d > n.round - 7 && d < n.round + 10) return; } const C = 200, k = type + '|' + Math.floor(x / C) + '|' + Math.floor(z / C); (this.list[k] ||= []).push([x, y, z, s, yaw]); }
  flush(scene) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); let n = 0;
    for (const k in this.list) { const [t, i, j] = k.split('|'), [geos, bm, lm] = this.types[t], L2 = this.list[k], cell = { x: (+i + 0.5) * 200, z: (+j + 0.5) * 200, small: t === 'semak' || t === 'sepatu' || t === 'bugenvil' || t === 'pisang' || t === 'kamboja', g: new THREE.Group() }; [[geos[0], bm], [geos[1], lm]].forEach(([g, mt], w) => { if (!g) return; const im = new THREE.InstancedMesh(g, mt, L2.length); L2.forEach(([x, y, z, s, a], e) => { m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s * (0.92 + ((e * 7) % 5) * 0.04), s)); im.setMatrixAt(e, m); if (w) { const h = 0.82 + ((e * 13) % 10) * 0.036; im.setColorAt(e, c.setRGB(h, h * (0.97 + ((e * 5) % 4) * 0.02), h * 0.95)); } }); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); cell.g.add(im); }); scene.add(cell.g); this.cells.push(cell); n += L2.length; } this.count = n; this.list = {}; }
  update(px, pz, far, small) { for (const c of this.cells) { const d = Math.max(Math.abs(px - c.x), Math.abs(pz - c.z)) - 100; c.g.visible = d < (c.small ? small : far); } }
}

/** rumput dan padi mengikuti pemain: kisi instans yang digeser per petak */
export class Grass {
  constructor(scene, n = 9000) {
    const mk = (tex, w, h) => { const ms = new Mesher(); for (const a of [0, 1.05, 2.1]) { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, q = [ms.v([-c, 0, -s], [0, 1, 0], 0, 0.02, 0), ms.v([c, 0, s], [0, 1, 0], 1, 0.02, 0), ms.v([c, h, s], [0, 1, 0], 1, 1, 0.4), ms.v([-c, h, -s], [0, 1, 0], 0, 1, 0.4)]; ms.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); } const im = new THREE.InstancedMesh(ms.geo(), leafMat(tex, { sway: 0.34, tr: 0.35, cut: 0.35, color: tex === T.blade ? 0x8f9478 : 0xffffff }), n); im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false; scene.add(im); return im; };
    this.g = mk(T.blade, 1.1, 0.27); this.r = mk(T.rice, 0.95, 0.72); this.n = n; this.c = [1e9, 1e9]; this.on = true;
  }
  update(px, pz, B) {
    if (!this.on) { this.g.visible = this.r.visible = false; return; } this.g.visible = this.r.visible = true;
    const S = 0.86, half = Math.floor(Math.sqrt(this.n) / 2), cx = Math.round(px / 7) * 7, cz = Math.round(pz / 7) * 7; if (cx === this.c[0] && cz === this.c[1]) return; this.c = [cx, cz];
    const a = this.g.instanceMatrix.array, b = this.r.instanceMatrix.array; let i = 0, j = 0; const gx = Math.round(cx / S), gz = Math.round(cz / S), ga = this.g, gb = this.r, put = (A, k, x, y, z, s, t) => { const c = Math.cos(t) * s, d = Math.sin(t) * s, o = k * 16; A[o] = c; A[o + 1] = 0; A[o + 2] = -d; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = s; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = d; A[o + 9] = 0; A[o + 10] = c; A[o + 11] = 0; A[o + 12] = x; A[o + 13] = y; A[o + 14] = z; A[o + 15] = 1; };
    for (let v = -half; v < half; v++) for (let u = -half; u < half; u++) { const X = gx + u, Z = gz + v, r1 = noise(X * 3.7 + 0.5, Z * 5.3 + 0.5), r2 = noise(X * 7.1 + 90.5, Z * 2.9 + 0.5), x = X * S + (r1 - 0.5) * S * 1.4, z = Z * S + (r2 - 0.5) * S * 1.4; const dd = Math.hypot(x - px, z - pz) / (half * S); if (dd > 1) continue; if (L.roadDist(x, z) < 3 || L.coastD(x, z) < 50) continue; const h = L.heightAt(x, z), sl = Math.abs(L.heightAt(x + 0.6, z) - h) + Math.abs(L.heightAt(x, z + 0.6) - h); if (B(x, z, h)) continue; const um = L.umaMask(x, z), fade = 1 - smooth(0.7, 1, dd); if (um > 0.5 && sl < 0.12 && h > 3) { put(b, j++, x, h - 0.04, z, (0.75 + r1 * 0.5) * (0.4 + 0.6 * fade), r2 * 9); } else if (sl < 1.1 && noise(x * 0.09, z * 0.09) > 0.34 && Math.hypot(x - L.FOREST.x, z - L.FOREST.z) > 70) put(a, i++, x, h - 0.03, z, (0.6 + r1 * 0.75) * (0.3 + 0.7 * fade), r2 * 9); }
    ga.count = i; gb.count = j; ga.instanceMatrix.needsUpdate = gb.instanceMatrix.needsUpdate = true;
  }
}
