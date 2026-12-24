import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {U} from './util.js';
export const QUAL={rendah:{name:'Rendah',dpr:.8,msaa:0,shadow:1024,refl:0,range:45},sedang:{name:'Sedang',dpr:1,msaa:2,shadow:2048,refl:0,range:60},tinggi:{name:'Tinggi',dpr:1.5,msaa:4,shadow:2048,refl:.5,range:60},ultra:{name:'Ultra',dpr:2,msaa:4,shadow:4096,refl:.75,range:80}};
const Final={uniforms:{tDiffuse:{value:null},uBlur:{value:0},uExp:{value:1},uSunP:{value:new THREE.Vector3()},uSunC:{value:new THREE.Color()},uT:{value:0},uNos:{value:0},uC:{value:new THREE.Vector2(.5,.55)},uAsp:{value:1.7}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uBlur,uExp,uT,uNos,uAsp;uniform vec3 uSunP,uSunC;uniform vec2 uC;varying vec2 vUv;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 aces(vec3 v){v*=.72;const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(b*v,0.,1.);}
 void main(){float j=hash(vUv*917.+uT);vec2 d=vUv-uC;vec2 da=vec2(d.x*uAsp,d.y);float r=length(da);
  float car=1.-smoothstep(.16,.42,length((vUv-vec2(.5,.33))*vec2(uAsp*.62,1.)));
  float am=uBlur*smoothstep(.12,1.,r)*(1.-car);vec3 c=vec3(0.);
  if(am>.002){for(int i=0;i<10;i++){float t=(float(i)+j)/10.;c+=min(texture2D(tDiffuse,vUv-d*am*t).rgb,vec3(40.));}c/=10.;}else c=min(texture2D(tDiffuse,vUv).rgb,vec3(40.));
  float ca=(.0012+uNos*.004)*r*r;c.r=mix(c.r,min(texture2D(tDiffuse,vUv+d*ca).r,40.),.6*(1.-min(1.,am*30.)));
  if(uSunP.z>0.){vec2 q=vUv,s=(uSunP.xy-vUv)/18.*.85;q+=s*j;float a=0.;float w=1.;for(int i=0;i<18;i++){vec3 k=texture2D(tDiffuse,q).rgb;a+=smoothstep(1.4,6.,max(k.r,k.g))*w;w*=.94;q+=s;}c+=uSunC*a*.022*uSunP.z*exp(-length((uSunP.xy-vUv)*vec2(uAsp,1.))*1.9);}
  c*=uExp;c*=1.-.30*smoothstep(.45,1.15,length((vUv-.5)*vec2(uAsp*.72,1.)));
  c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.10);c=mix(c*vec3(.97,1.,1.05),c*vec3(1.03,1.,.965),smoothstep(.15,.7,l));
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(hash(vUv*vec2(1231.,771.)+uT)-.5)*.022;gl_FragColor=vec4(c,1.);}`};
export function makeRenderer(canvas,scene,camera){
  const r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
  r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;
  const X={r,q:QUAL.tinggi,scale:1,fin:null,noRefl:[],road:null};let comp,bloom,rrt;
  const vc=new THREE.PerspectiveCamera(),pl=new THREE.Plane(),nw=new THREE.Vector3(),rp=new THREE.Vector3(),cp=new THREE.Vector3(),vw=new THREE.Vector3(),la=new THREE.Vector3(),tg=new THREE.Vector3(),rot=new THREE.Matrix4(),clip=new THREE.Vector4(),qv=new THREE.Vector4();
  X.setQuality=(q,sun)=>{X.q=q;X.scale=1;sun.shadow.mapSize.set(q.shadow,q.shadow);sun.shadow.map?.dispose();sun.shadow.map=null;const c=sun.shadow.camera,R=q.range;c.left=c.bottom=-R;c.right=c.top=R;c.near=10;c.far=420;c.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=2.2;
    comp?.dispose();const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:q.msaa});comp=new EffectComposer(r,rt);comp.renderToScreen=true;comp.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.32,.55,1.15);comp.addPass(bloom);X.fin=new ShaderPass(Final);comp.addPass(X.fin);
    rrt?.dispose();rrt=q.refl?new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}):null;X.size()};
  X.size=()=>{const w=innerWidth,h=innerHeight;if(!w||!h||!comp)return;const p=Math.min(devicePixelRatio||1,X.q.dpr)*X.scale;r.setPixelRatio(p);r.setSize(w,h,false);comp.setPixelRatio(p);comp.setSize(w,h);rrt?.setSize(Math.max(2,w*p*X.q.refl|0),Math.max(2,h*p*X.q.refl|0));camera.aspect=w/h;camera.updateProjectionMatrix();X.fin.uniforms.uAsp.value=w/h};
  // Pantulan planar jalan basah (metode bidang miring seperti Reflector)
  const reflect=(p,n)=>{rp.copy(p);nw.copy(n);cp.setFromMatrixPosition(camera.matrixWorld);vw.subVectors(rp,cp);if(vw.dot(nw)>0)return false;vw.reflect(nw).negate().add(rp);rot.extractRotation(camera.matrixWorld);la.set(0,0,-1).applyMatrix4(rot).add(cp);tg.subVectors(rp,la).reflect(nw).negate().add(rp);
    vc.position.copy(vw);vc.up.set(0,1,0).applyMatrix4(rot).reflect(nw);vc.lookAt(tg);vc.near=camera.near;vc.far=camera.far;vc.updateMatrixWorld();vc.projectionMatrix.copy(camera.projectionMatrix);
    U.uReflMat.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(nw,rp).applyMatrix4(vc.matrixWorldInverse);clip.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=vc.projectionMatrix,e=P.elements;qv.x=(Math.sign(clip.x)+e[8])/e[0];qv.y=(Math.sign(clip.y)+e[9])/e[5];qv.z=-1;qv.w=(1+e[10])/e[14];clip.multiplyScalar(2/clip.dot(qv));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.003;e[14]=clip.w;
    vc.projectionMatrixInverse.copy(P).invert();return true};
  X.render=(dt,p,n)=>{r.shadowMap.needsUpdate=true;U.uReflOn.value=0;
    if(rrt&&U.uWet.value>.01){camera.updateMatrixWorld();if(reflect(p,n)){const h=X.noRefl.filter(o=>o.visible);h.forEach(o=>o.visible=false);U.tRefl.value=null;r.setRenderTarget(rrt);r.clear();r.render(scene,vc);r.setRenderTarget(null);h.forEach(o=>o.visible=true);U.tRefl.value=rrt.texture;U.uReflOn.value=1}}
    comp.render(dt)};
  X.bloom=v=>{bloom.strength=v};
  // Resolusi dinamis: jaga laju bingkai
  let acc=0,cnt=0;X.adapt=dt=>{if(dt>1)return;acc+=dt;if(++cnt<50&&acc<1.5)return;const f=acc/cnt;acc=cnt=0;const s=X.scale;if(f>1/48&&s>.5)X.scale=Math.max(.5,s*.88);else if(f<1/58&&s<1)X.scale=Math.min(1,s*1.05);if(Math.abs(X.scale-s)>.01)X.size()};
  return X}
