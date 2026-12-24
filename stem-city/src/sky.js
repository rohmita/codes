// Langit, siang-malam, cuaca.
import * as THREE from 'three';
import { G, clamp, lerp, redam, kanvas, R } from './kit.js';
import { benda, mat, anim } from './world.js';

const KF = [ // jam, atas, cakrawala, matahari, kuat, ambien
  [0, '#0d2350', '#2c4f82', '#8fb2ff', .55, .95], [4.8, '#0d2350', '#2c4f82', '#8fb2ff', .55, .95], [6, '#4a7fb8', '#ffb482', '#ffc08a', 1.5, 1.25], [8, '#2b93e0', '#c2ecfb', '#fff3d8', 2.7, 1.6], [16, '#2b93e0', '#c2ecfb', '#fff3d8', 2.7, 1.6],
  [17.8, '#5a63b0', '#ff9d62', '#ffa868', 1.9, 1.35], [19.2, '#1a2a60', '#6a5593', '#a99be0', .6, 1], [20.5, '#0d2350', '#2c4f82', '#8fb2ff', .55, .95], [24, '#0d2350', '#2c4f82', '#8fb2ff', .55, .95]];
const c1 = new THREE.Color(), c2 = new THREE.Color(), KEL = new THREE.Color('#9fb0b8'), KELG = new THREE.Color('#3b4a58');
export function buatLangit(scene) {
  const L = G.langit = { jam: 9, tujuan: null, laju: 24 / (14 * 60), hujan: 0, salju: 0, angin: .15, awan: .2, pelangi: 0, tHujan: 0, tSalju: 0, tAngin: .15, tPelangi: 0, tint: null, malam: 0, cuaca: 'cerah', beku: false };
  const kub = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: new THREE.Vector3() }, w: { value: new THREE.Color() }, bin: { value: 0 }, bul: { value: new THREE.Vector3() }, tt: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,s,w,bul; uniform float bin,tt; float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){ vec3 n=normalize(d); float t=pow(clamp(n.y,0.,1.),.55); vec3 c=mix(b,a,t); float m=max(dot(n,s),0.); c+=w*(pow(m,900.)*3.+pow(m,40.)*.22+pow(m,6.)*.1)*step(-.12,s.y);
      vec3 g=floor(n*150.); float k=h(g); float r=length(fract(n*150.)-.5); c+=bin*step(.9965,k)*smoothstep(.45,.05,r)*step(0.02,n.y)*(.75+.25*sin(tt*2.+k*900.));
      float q=dot(n,bul); c=mix(c,vec3(1.,.97,.86),smoothstep(.99905,.9992,q)*step(.02,bul.y+.1)*clamp(bin*1.4,0.,1.)); c+=vec3(.5,.6,.9)*pow(max(q,0.),260.)*.35*bin;
      gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>

      }`,
  })); kub.frustumCulled = false; kub.renderOrder = -10; scene.add(kub);
  scene.fog = new THREE.Fog('#c2ecfb', 130, 720);
  const sun = new THREE.DirectionalLight('#fff', 2.5), hem = new THREE.HemisphereLight('#dff4ff', '#b7a77e', 1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const S = 60; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 330 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target, hem); L.sun = sun; L.hem = hem;
  // awan
  const pf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .25, transparent: true, opacity: .94 }), 130), dum = new THREE.Object3D(), aw = [];
  for (let i = 0; i < 26; i++) { const c = { x: R(-520, 620), z: R(-520, 520), y: R(95, 150), k: [] }; for (let k = 0; k < 5; k++) c.k.push([(k - 2) * R(8, 12), R(-2, 3), R(-5, 5), R(8, 15) * (1 - Math.abs(k - 2) * .18)]); aw.push(c); }
  pf.frustumCulled = false; scene.add(pf);
  // hujan & salju lewat shader: posisi dibungkus di sekitar kamera
  const partikel = (n, garis) => {
    const pos = [], u = []; for (let i = 0; i < n; i++) { const x = R(0, 1), y = R(0, 1), z = R(0, 1); pos.push(x, y, z); u.push(0); if (garis) { pos.push(x, y, z); u.push(1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('u', new THREE.Float32BufferAttribute(u, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, k: { value: 0 }, w: { value: 0 } },
      vertexShader: `attribute float u; uniform float t,w,k; uniform vec3 c; varying float a; void main(){ vec3 B=vec3(50.,30.,50.); vec3 p=position*B; p.y-=t*${garis ? '26.' : '2.6'}; p.x+=t*w*${garis ? '6.' : '3.'}; ${garis ? '' : 'p.x+=sin(t+position.z*40.)*.8; p.z+=cos(t*.8+position.x*40.)*.8;'} p=mod(p-c,B)-B*.5; p+=c; ${garis ? 'p.y+=u*.85; p.x-=u*w*.2;' : ''} a=step(position.x*.999,k); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); ${garis ? '' : 'gl_PointSize=min(14.,90./gl_Position.w);'} }`,
      fragmentShader: garis ? 'varying float a; void main(){ if(a<.5)discard; gl_FragColor=vec4(.78,.9,1.,.5); }' : 'varying float a; void main(){ if(a<.5||length(gl_PointCoord-.5)>.5)discard; gl_FragColor=vec4(1.,1.,1.,.92); }' });
    const q = garis ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); q.frustumCulled = false; q.visible = false; scene.add(q); return q;
  };
  const hj = partikel(1500, true), sj = partikel(1300, false);
  // pelangi: fisikanya benar, selalu berlawanan arah dengan matahari
  const pl = new THREE.Mesh(new THREE.RingGeometry(300, 345, 80, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, map: null })); {
    const g = pl.geometry, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5, (Math.hypot(p.getX(i), p.getY(i)) - 300) / 45);
    pl.material.map = kanvas(4, 128, (c, w, h) => { const q = c.createLinearGradient(0, h, 0, 0); ['rgba(140,90,220,0)', '#8d5fe0', '#3f7ff0', '#35c4c0', '#59c65a', '#ffd63d', '#ff9b3a', '#f2504f', 'rgba(242,80,79,0)'].forEach((x, i, a) => q.addColorStop(i / (a.length - 1), x)); c.fillStyle = q; c.fillRect(0, 0, w, h); }); }
  pl.renderOrder = -5; scene.add(pl);
  const arah = new THREE.Vector3(); let tEmbun = -1;

  L.aturJam = j => { L.tujuan = j; };
  L.aturCuaca = c => {
    const dulu = L.tHujan; L.cuaca = c; L.tHujan = c === 'hujan' ? 1 : 0; L.tSalju = c === 'salju' ? 1 : 0; L.tAngin = c === 'angin' ? 1 : c === 'hujan' ? .4 : .15;
    if (c === 'cerah' && dulu && L.jam > 6.3 && L.jam < 17.6) { L.tPelangi = 1; tEmbun = 45; } if (c === 'hujan' || c === 'salju') L.tPelangi = 0;
  };
  L.namaWaktu = () => L.jam < 5 || L.jam >= 19 ? 'malam' : L.jam < 10 ? 'pagi' : L.jam < 15 ? 'siang' : 'sore';
  L.update = (dt, t, cam, fokus) => {
    if (L.tujuan !== null) { let d = ((L.tujuan - L.jam) % 24 + 24) % 24; const v = Math.max(d * 1.6, 1.2) * dt; if (d < .05 || v >= d) { L.jam = L.tujuan; L.tujuan = null; } else L.jam = (L.jam + v) % 24; } else if (!L.beku) L.jam = (L.jam + dt * L.laju) % 24;
    L.hujan = redam(L.hujan, L.tHujan, .9, dt); L.salju = redam(L.salju, L.tSalju, .9, dt); L.angin = redam(L.angin, L.tAngin, 1, dt); L.pelangi = redam(L.pelangi, L.tPelangi, .7, dt); L.awan = redam(L.awan, L.tHujan ? 1 : L.tSalju ? .75 : .12, .8, dt);
    if (tEmbun > 0 && (tEmbun -= dt) <= 0) L.tPelangi = 0;
    let i = 0; while (KF[i + 1][0] < L.jam) i++; const A = KF[i], B = KF[i + 1], f = clamp((L.jam - A[0]) / (B[0] - A[0]), 0, 1), u = kub.material.uniforms;
    L.malam = L.jam > 12 ? clamp((L.jam - 17.6) / 1.6, 0, 1) : clamp((6.4 - L.jam) / 1.4, 0, 1);
    const kel = c2.copy(KEL).lerp(KELG, L.malam).clone();
    u.a.value.copy(c1.set(A[1])).lerp(c2.set(B[1]), f); if (L.tint) u.a.value.lerp(c2.set(L.tint), .75 - L.malam * .35); u.a.value.lerp(kel, L.awan * .75);
    u.b.value.copy(c1.set(A[2])).lerp(c2.set(B[2]), f); if (L.tint) u.b.value.lerp(c2.set(L.tint), .3); u.b.value.lerp(kel, L.awan * .7);
    const a = (L.jam - 6) / 12 * Math.PI; arah.set(Math.cos(a), Math.sin(a), .42).normalize(); u.s.value.copy(arah); u.bul.value.copy(arah).multiplyScalar(-1); u.bul.value.z = .5; u.bul.value.normalize();
    u.w.value.copy(c1.set(A[3])).lerp(c2.set(B[3]), f).multiplyScalar(1 - L.awan * .85); u.bin.value = L.malam * (1 - L.awan * .8); u.tt.value = t;
    scene.fog.color.copy(u.b.value); scene.fog.near = lerp(130, 40, Math.max(L.hujan * .6, L.salju)); scene.fog.far = lerp(760, 330, Math.max(L.hujan, L.salju));
    sun.color.copy(c1.set(A[3])).lerp(c2.set(B[3]), f); sun.intensity = lerp(A[4], B[4], f) * (1 - L.awan * .55); hem.intensity = lerp(A[5], B[5], f) * (1 - L.awan * .12); hem.color.copy(u.b.value).lerp(c1.set('#fff'), .45);
    const s = L.malam > .5 ? u.bul.value : arah; const y = Math.max(s.y, .22); sun.position.set(fokus.x + s.x * 150, fokus.y + y * 150, fokus.z + s.z * 150); sun.target.position.copy(fokus);
    kub.position.copy(cam.position);
    mat.jendela.emissiveIntensity = L.malam * .85; benda.pendar.material.uniforms.k.value = Math.max(L.malam, G.lampuPaksa || 0); benda.bohlam.material.color.set('#cfd6d2').lerp(c1.set('#ffe9b0'), Math.max(L.malam, G.lampuPaksa || 0)); benda.laut.material.uniforms.sinar.value = lerp(1, .42, L.malam) * (1 - L.awan * .2);
    benda.sandi.material.opacity = clamp((L.malam - .35) * 2, 0, 1);
    mat.jalan.color.setScalar(1 - L.hujan * .28).lerp(c1.set('#ffffff'), L.salju * .5); for (const r of benda.rumput) r.material.color.set('#8cc56a').lerp(c1.set('#f4fbff'), L.salju * .8);
    pf.material.color.set('#ffffff').lerp(c1.set('#76848e'), L.awan * .8); pf.material.emissiveIntensity = .28 * (1 - L.malam * .8) * (1 - L.awan * .5);
    let n = 0; const tampil = lerp(.55, 1, L.awan); aw.forEach((c, ci) => { c.x += dt * (2 + L.angin * 16); if (c.x > 640) c.x = -540; const v = ci / 26 < tampil ? 1 : .001; for (const k of c.k) { dum.position.set(c.x + k[0], c.y + k[1], c.z + k[2]); dum.scale.set(k[3] * v * (1 + L.awan * .5), k[3] * .55 * v, k[3] * .8 * v * (1 + L.awan * .5)); dum.updateMatrix(); pf.setMatrixAt(n++, dum.matrix); } }); pf.instanceMatrix.needsUpdate = true;
    for (const [q, k] of [[hj, L.hujan], [sj, L.salju]]) { q.visible = k > .03; if (q.visible) { const w = q.material.uniforms; w.t.value = t; w.c.value.copy(cam.position); w.k.value = k; w.w.value = L.angin; } }
    pl.material.opacity = L.pelangi * .62 * (1 - L.malam); pl.visible = pl.material.opacity > .01; if (pl.visible) { const h = Math.hypot(arah.x, arah.z); pl.position.set(cam.position.x - arah.x / h * 620, -40, cam.position.z - arah.z / h * 620); pl.lookAt(cam.position.x, -40, cam.position.z); }
  };
  return L;
}
