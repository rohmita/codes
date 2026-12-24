import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {U,rng,clamp,lerp,sstep,fbm,noise,canvasTex,noiseTex} from './util.js';
import {HALF,WALL} from './track.js';
import {glow} from './car.js';
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
export function buildWorld(scene,T,sky){
  const R=rng(77),W={noRefl:[],update:null},lampN=Math.round(T.L/46),lampS=T.L/lampN,tileN=Math.round(T.L/12);
  const {N}=T,add=(g,m,o={})=>{const q=new THREE.Mesh(g,m);Object.assign(q,o);scene.add(q);return q};
  // Pita mengikuti lintasan: cross = [[d,dy,u],...]
  const ribbon=(cross,vn,i0=0,i1=N,mask)=>{const p=[],uv=[],ix=[],m=cross.length,o={};
    const rows=i1-i0;for(let r=0;r<=rows;r++){const i=i0+r;T.at(i*T.ds,0,o);for(const q of cross){const d=q[0];p.push(o.x-o.tz*d,o.y+d*o.bank+q[1]+(q[3]?q[3](i,d,o):0),o.z+o.tx*d);uv.push(q[2],i/N*vn)}}
    for(let r=0;r<rows;r++){if(mask&&!mask(i0+r))continue;for(let k=0;k<m-1;k++){const a=r*m+k,b=a+m;ix.push(a,a+1,b,b,a+1,b+1)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g};
  // Aspal: kolam cahaya lampu, genangan, dan pantulan planar
  const lampGLSL=`float sL=vMapUv.y*${(T.L/tileN).toFixed(5)};float cell=sL/${lampS.toFixed(5)};float side=mod(floor(cell),2.)<.5?1.:-1.;float dl=(fract(cell)-.5)*${lampS.toFixed(4)};float dd=vLat-side*8.;float pool=exp(-(dl*dl)/110.-(dd*dd)/70.);`;
  const worldMat=(m,road)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float lat;varying float vLat;varying vec3 vWp;varying vec4 vRq;uniform mat4 uReflMat;').replace('#include <project_vertex>','#include <project_vertex>\nvLat=lat;vec4 wq=modelMatrix*vec4(transformed,1.);vWp=wq.xyz;vRq=uReflMat*wq;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uWet,uNight,uReflOn,uTime;uniform sampler2D tRefl,tNoise;varying float vLat;varying vec3 vWp;varying vec4 vRq;float pud;')
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float nz=texture2D(tNoise,vWp.xz*.013).r*.6+texture2D(tNoise,vWp.xz*.06).g*.4;pud=smoothstep(.50,.60,nz)*uWet;
        diffuseColor.rgb*=.82+.36*texture2D(tNoise,vWp.xz*.021).g;diffuseColor.rgb*=mix(1.,.5,uWet);roughnessFactor=mix(mix(roughnessFactor,.42,uWet),.06,pud);`)
       .replace('#include <normal_fragment_maps>',`vec3 gN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,gN,pud*.96));`)
       .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${lampGLSL}totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*pool*2.6*uNight*uNight;`)
       .replace('#include <opaque_fragment>',`${road?`if(uReflOn>.5&&uWet>.01){vec2 q=vRq.xy/vRq.w;vec2 w1=(texture2D(tNoise,vWp.xz*.35+uTime*.05).rg-.5);float ro=mix(1.,.12,pud);q+=w1*.03*ro+(normal.xy-gN.xy)*.05*ro;
          vec3 rf=vec3(0.);float tw=0.;for(int i=-3;i<=3;i++){float f=float(i);float w=1.-abs(f)*.22;rf+=min(texture2D(tRefl,q+vec2(0.,f*.013*ro)).rgb,vec3(6.))*w;tw+=w;}rf/=tw;
          float fr=.03+.97*pow(1.-clamp(dot(gN,normalize(vViewPosition)),0.,1.),4.);outgoingLight=mix(outgoingLight,rf,clamp(fr*mix(.55,1.15,pud),0.,.92)*uWet);}`:''}\n#include <opaque_fragment>`)};return m};
  const latAttr=g=>{const p=g.attributes.position,l=new Float32Array(p.count),o={};let h=0;for(let i=0;i<p.count;i++){T.project(p.getX(i),p.getZ(i),h,o);h=o.i;l[i]=o.d}g.setAttribute('lat',new THREE.BufferAttribute(l,1));return g};
  const asph=canvasTex(1024,1024,(g,w,h)=>{const im=g.createImageData(w,h),d=im.data;for(let i=0;i<w*h;i++){const x=i%w,y=i/w|0,u=x/w*15-7.5;let v=76+(R()-.5)*30+(noise(x*.03,y*.03125,32)-.5)*12;
      const e=Math.abs(Math.abs(u)-7.05);if(R()>.985)v+=34;v-=13*Math.exp(-((Math.abs(u+1.6)-.85)**2)/.12)+9*Math.exp(-((Math.abs(u-1.8)-.85)**2)/.15);
      let r=v,gg=v,b=v*1.03;if(e<.085){const q=.86-.25*R();r=lerp(v,226,q);gg=lerp(v,224,q);b=lerp(v,216,q)}
      d[i*4]=r;d[i*4+1]=gg;d[i*4+2]=b;d[i*4+3]=255}g.putImageData(im,0,0)});
  const nrm=canvasTex(512,512,(g,w,h)=>{const H=new Float32Array(w*h);for(let i=0;i<w*h;i++)H[i]=R()*.55+noise((i%w)*.25,(i/w|0)*.25,128)*.9;const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=H[y*w+x],b=H[y*w+(x+1)%w],c=H[((y+1)%h)*w+x];im.data.set([128+(a-b)*70,128+(a-c)*70,255,255],(y*w+x)*4)}g.putImageData(im,0,0)},false);
  nrm.repeat.set(3,2.4);
  const cr=[-7.5,-5,-2.5,0,2.5,5,7.5].map(d=>[d,0,(d+7.5)/15]);
  const roadM=worldMat(new THREE.MeshStandardMaterial({map:asph,normalMap:nrm,normalScale:new THREE.Vector2(.7,.7),roughness:.86,metalness:0}),true);
  const road=add(latAttr(ribbon(cr,tileN)),roadM,{receiveShadow:true,frustumCulled:false});
  // Bahu + lereng turun ke medan
  const shTex=canvasTex(512,512,(g,w,h)=>{const im=g.createImageData(w,h);for(let i=0;i<w*h;i++){const x=i%w,y=i/w|0,n=fbm(x/64,y/64,5,8),m=R();const s=clamp((n-.42)*5,0,1);const a=[lerp(112,64,s),lerp(98,82,s),lerp(74,36,s)];const k=.72+m*.4;im.data.set([a[0]*k,a[1]*k,a[2]*k,255],i*4)}g.putImageData(im,0,0)});
  const toT=(e)=>(i,d,o)=>{const x=o.x-o.tz*d,z=o.z+o.tx*d;return Math.min(0,T.height(x,z)-(o.y+d*o.bank)-e)};
  const shM=worldMat(new THREE.MeshStandardMaterial({map:shTex,roughness:.96}),false);
  for(const s of[1,-1]){let c=[[HALF,-.015,0],[9.5,-.05,.3],[WALL+.6,-.05,.6],[WALL+3.5,-.35,1],[WALL+9,0,1.9,toT(.5)]].map(q=>[q[0]*s,...q.slice(1)]);if(s<0)c.reverse();add(latAttr(ribbon(c,tileN)),shM,{receiveShadow:true,frustumCulled:false})}
  // Kerb di tikungan
  const kt=canvasTex(8,64,(g)=>{g.fillStyle='#e9e6e0';g.fillRect(0,0,8,64);g.fillStyle='#b5150f';g.fillRect(0,0,8,32)});const km=new THREE.MeshStandardMaterial({map:kt,roughness:.6});
  const ks=new Float32Array(N);for(let i=0;i<N;i++)for(let q=-10;q<=10;q++)ks[i]=Math.max(ks[i],Math.abs(T.k[T.w(i+q)]));
  for(const s of[1,-1]){let c=[[HALF-.05,.0,0],[HALF+.25,.055,.3],[HALF+1.0,.07,.9],[HALF+1.15,-.04,1]].map(q=>[q[0]*s,...q.slice(1)]);if(s<0)c.reverse();add(ribbon(c,Math.round(T.L/3),0,N,i=>ks[T.w(i)]>.0065),km,{receiveShadow:true,frustumCulled:false})}
  // Pagar baja
  const rm=new THREE.MeshStandardMaterial({color:0xaab0b6,metalness:.85,roughness:.38,side:THREE.DoubleSide});
  const notTun=i=>!T.inTun(T.w(i));
  for(const s of[1,-1])add(ribbon([[0,.42,0],[-.05,.5,.2],[0,.58,.4],[-.05,.68,.6],[0,.78,1]].map(q=>[(WALL+.25+q[0])*s,q[1],q[2]]),1,0,N,notTun),rm,{receiveShadow:true,castShadow:true,frustumCulled:false});
  // Penyebaran objek per petak agar bisa di-cull
  const scatter=(parts,ms,cell=260,shadow=true,tint)=>{const b={};ms.forEach((m,i)=>{const k=Math.floor(m.elements[12]/cell)+','+Math.floor(m.elements[14]/cell);(b[k]??=[]).push(m)});const out=[];
    for(const k in b)for(const[g,mt]of parts){const q=new THREE.InstancedMesh(g,mt,b[k].length);b[k].forEach((m,i)=>{q.setMatrixAt(i,m);if(tint){const c=tint(m);c&&q.setColorAt(i,c)}});q.castShadow=shadow;q.receiveShadow=true;q.computeBoundingSphere();scene.add(q);out.push(q)}return out};
  const mtx=(x,y,z,ry=0,s=1,sy=s,rx=0)=>new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0,'YXZ')),V3(s,sy,s));
  const at=(s,d)=>{const o=T.at(s,d,{});o.ry=Math.atan2(o.tx,o.tz);return o};
  {const m=[];for(let i=0;i<N;i+=1.34)for(const s of[1,-1]){if(!notTun(Math.round(i)))continue;const o=at(i*T.ds,(WALL+.33)*s);m.push(mtx(o.x,o.y+.3,o.z,o.ry))}scatter([[new THREE.BoxGeometry(.08,.95,.12),rm]],m,260,false)}
  // Medan
  {const S=2300,n=288,g=new THREE.PlaneGeometry(S,S,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=new Float32Array(p.count*3),hd=new Uint8Array((n+1)*(n+1)*4);
    for(let i=0;i<p.count;i++)p.setY(i,T.height(p.getX(i),p.getZ(i)));g.computeVertexNormals();const nn=g.attributes.normal,c=new THREE.Color(),A=new THREE.Color(0x6d8a30),B=new THREE.Color(0x3a5e25),K=new THREE.Color(0x4b4038),D=new THREE.Color(0xcdb287),Ash=new THREE.Color(0x2b2625);
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=fbm(x*.012,z*.012,4);c.copy(A).lerp(B,sstep(.35,.62,f));c.lerp(D,1-sstep(2.2,5.5,y+(f-.5)*3));c.lerp(K,sstep(.80,.62,nn.getY(i)));c.lerp(Ash,sstep(120,215,y+(f-.5)*90));col.set([c.r,c.g,c.b],i*3);const h=clamp((y+16)*6,0,255);hd.set([h,h,h,255],i*4)}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));
    const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tNoise;uniform float uNight,uTime,uWet;varying vec3 vWp;').replace('#include <color_fragment>',`#include <color_fragment>\nfloat a1=texture2D(tNoise,vWp.xz*.011).r,a2=texture2D(tNoise,vWp.xz*.09+vWp.y*.03).g,a3=texture2D(tNoise,vWp.xz*.5).b;diffuseColor.rgb*=(.45+1.1*a1)*(.55+.9*a2)*(.65+.7*a3)*mix(1.,.72,uWet);`)
       .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{float e=.02;vec2 q=vWp.xz*.035+vWp.y*.02;float n0=texture2D(tNoise,q).g;vec3 b=vec3(n0-texture2D(tNoise,q+vec2(e,0.)).g,0.,n0-texture2D(tNoise,q+vec2(0.,e)).g);normal=normalize(normal+(viewMatrix*vec4(b*1.6,0.)).xyz);}`)
       .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\nfloat cr=length(vWp.xz-vec2(-10.,-40.));float lv=smoothstep(.56,.72,texture2D(tNoise,vec2(atan(vWp.z+40.,vWp.x+10.)*1.6,vWp.y*.0035+uTime*.0008)).r)*smoothstep(110.,240.,vWp.y);totalEmissiveRadiance+=vec3(2.6,.42,.05)*(lv*.9+smoothstep(46.,20.,cr)*1.6)*(.35+uNight);`)};
    W.terrain=add(g,m,{receiveShadow:true});
    const ht=new THREE.DataTexture(hd,n+1,n+1);ht.magFilter=ht.minFilter=THREE.LinearFilter;ht.needsUpdate=true;
    // Laut
    const su=sky.u;W.sea=add(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,tN:U.tNoise,tH:{value:ht},uSun:su.uSun,uLow:su.uLow,uMid:su.uMid,uTop:su.uTop,uSunC:su.uSunC,uGrey:su.uGrey,uSea:{value:new THREE.Color()},uFog:{value:new THREE.Color()},uFd:{value:.001}},
      vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`uniform float uTime,uFd,uGrey;uniform sampler2D tN,tH;uniform vec3 uSun,uLow,uMid,uTop,uSunC,uSea,uFog;varying vec3 vW;
      vec2 g(vec2 p){float e=.004;float a=texture2D(tN,p).g;return vec2(a-texture2D(tN,p+vec2(e,0.)).g,a-texture2D(tN,p+vec2(0.,e)).g);}
      void main(){vec3 V=cameraPosition-vW;float D=length(V);V/=D;vec2 p=vW.xz;vec2 n=g(p*.006+uTime*.0035)*2.4+g(p*.021-uTime*.006)*1.6+g(p*.07+vec2(uTime*.012,0.))*1.1;n*=3./(1.+D*.0022);vec3 N=normalize(vec3(n.x,1.,n.y));
       float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 r=reflect(-V,N);r.y=abs(r.y);vec3 sk=mix(uLow,uMid,smoothstep(0.,.16,r.y));sk=mix(sk,uTop,smoothstep(.08,.62,r.y));sk=mix(sk,vec3(dot(sk,vec3(.25))),uGrey*.8);
       vec2 hu=p/2300.+.5;float h=-16.;if(hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.)h=texture2D(tH,hu).r*42.5-16.;float sh=smoothstep(-13.,0.,h);vec3 c=mix(uSea,uSea*2.2+vec3(.0,.07,.07)*length(uMid),sh*.8);
       c=mix(c,sk,F);float s=pow(max(dot(r,uSun),0.),340.);c+=uSunC*s*9.*(1.-uGrey);c+=uSunC*pow(max(dot(r,uSun),0.),24.)*.22*(1.-uGrey);
       float w=texture2D(tN,p*.03+uTime*.004).r;float fo=smoothstep(.0,.35,sin(h*1.5+uTime*.9+w*7.)*.5+w-.35)*smoothstep(-4.5,-.2,h);c=mix(c,vec3(.85)*(length(uMid)*.6+.03),fo*.75);
       c=mix(c,uFog,1.-exp(-uFd*uFd*D*D));gl_FragColor=vec4(c,1.);}`}))}
  // Vegetasi
  const wind=m=>{m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;transformed.xz+=vec2(sin(uTime*1.7+ph+position.y),cos(uTime*1.3+ph))*.018*position.y;\n#endif`)};return m};
  const frond=canvasTex(128,512,(g,w,h)=>{g.clearRect(0,0,w,h);for(let y=8;y<h-4;y+=5){const t=y/h,l=62*Math.pow(Math.sin(Math.PI*Math.min(1,t*.93+.07)),.6);for(const s of[1,-1]){g.strokeStyle=`rgb(${50+R()*45},${88+R()*50},${26+R()*20})`;g.lineWidth=4.2;g.beginPath();g.moveTo(64,y);g.quadraticCurveTo(64+s*l*.6,y+4,64+s*l,y+22);g.stroke()}}g.strokeStyle='#8a8a4a';g.lineWidth=4;g.beginPath();g.moveTo(64,0);g.lineTo(64,h);g.stroke()});
  frond.wrapS=frond.wrapT=THREE.ClampToEdgeWrapping;
  const palm=()=>{const tr=[];const H=8.5,cur=y=>1.5*(y/H)**2;const g=new THREE.CylinderGeometry(.14,.24,H,7,7,true);g.translate(0,H/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+cur(y))}g.computeVertexNormals();
    for(let k=0;k<16;k++){const f=new THREE.PlaneGeometry(1.15,4,2,6);f.translate(0,2,0);const q=f.attributes.position,l=[.45,.85,1.2][k%3],dr=[.19,.23,.26][k%3];for(let i=0;i<q.count;i++){const v=q.getY(i),x=q.getX(i);const a=l;q.setXYZ(i,x,Math.cos(a)*v-dr*v*v-Math.abs(x)*.5,Math.sin(a)*v*(1-.035*v))}f.computeVertexNormals();const nn=f.attributes.normal;for(let i=0;i<nn.count;i++){nn.setXYZ(i,nn.getX(i)*.3,.9,nn.getZ(i)*.3+.3)}f.rotateY(k*2.4);f.translate(cur(H),H-.05,0);tr.push(f)}return[g,mergeGeometries(tr)]};
  const bark=new THREE.MeshStandardMaterial({color:0x6a5844,roughness:.95}),fm=wind(new THREE.MeshStandardMaterial({map:frond,alphaTest:.42,side:THREE.DoubleSide,roughness:.62}));
  const leaf=canvasTex(256,256,(g)=>{g.clearRect(0,0,256,256);for(let i=0;i<430;i++){const a=R()*7,r=Math.sqrt(R())*104,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;const k=.55+R()*.6;g.fillStyle=`rgb(${96*k|0},${136*k|0},${50*k|0})`;g.save();g.translate(x,y);g.rotate(R()*7);g.beginPath();g.ellipse(0,0,13,5.2,0,0,7);g.fill();g.restore()}});
  const tree=()=>{const q=[],r=rng(5);for(let k=0;k<17;k++){const s=2.6+r()*1.8,f=new THREE.PlaneGeometry(s,s);f.rotateY(r()*7);f.rotateX((r()-.5)*1.5);const a=r()*7,b=r()*1.9,e=r()*1.7+.4;f.translate(Math.cos(a)*e,3.9+b*1.25,Math.sin(a)*e);const p=f.attributes.position,n=f.attributes.normal;for(let i=0;i<4;i++){const v=V3(p.getX(i),p.getY(i)-3.8,p.getZ(i)).normalize();n.setXYZ(i,v.x,v.y*.7+.4,v.z)}q.push(f)}
    const t=new THREE.CylinderGeometry(.12,.28,4,6,1,true);t.translate(0,2,0);return[t,mergeGeometries(q)]};
  const lm=wind(new THREE.MeshStandardMaterial({map:leaf,alphaTest:.45,side:THREE.DoubleSide,roughness:.8}));
  const occ=[];const free=(x,z,m)=>T.near(x,z)[0]>m&&!occ.some(o=>Math.hypot(x-o[0],z-o[1])<o[2]);
  W.occ=occ;
  {const o=at(70,-24);occ.push([o.x,o.z,20]);for(const s of[25,115]){const q=at(s,-24);occ.push([q.x,q.z,22])}}
  const pm=[],tm=[],tints=[1,2,3,4].map(i=>new THREE.Color().setHSL(.18+.045*i,.35,.62+.06*i));
  for(let s=0;s<T.L;s+=11)for(const sd of[1,-1]){const d=sd*(15.5+R()*9),o=at(s+R()*6,d),near=T.near(o.x,o.z);if(near[0]<14.5||(sd<0&&fbm(s*.006,3,2)<.52)||T.inTun(o.i)||occ.some(c=>Math.hypot(o.x-c[0],o.z-c[1])<c[2]))continue;const h=T.height(o.x,o.z);if(h<1)continue;
    (o.y<16&&R()<.75?pm:tm).push(mtx(o.x,h-.35,o.z,R()*7,.8+R()*.55))}
  for(let i=0;i<9000&&tm.length<2300;i++){const a=R()*6.283,r=230+R()*600,x=Math.cos(a)*r,z=Math.sin(a)*r,h=T.height(x,z);if(h<4||h>150||fbm(x*.012,z*.012,4)<.44||!free(x,z,19))continue;tm.push(mtx(x,h-.5,z,R()*7,1+R()*1.25,.9+R()*1.1))}
  for(let i=0;i<2500&&pm.length<620;i++){const a=R()*6.283,r=690+R()*160,x=Math.cos(a)*r,z=Math.sin(a)*r,h=T.height(x,z);if(h<2||h>9||!free(x,z,17))continue;pm.push(mtx(x,h-.4,z,R()*7,.8+R()*.6))}
  const pg=palm(),tg=tree(),tf=()=>tints[R()*4|0];
  scatter([[pg[0],bark],[pg[1],fm]],pm,230,true,tf);scatter([[tg[0],bark],[tg[1],lm]],tm,230,true,tf);
  // Rumput
  const gt=canvasTex(128,128,(g)=>{g.clearRect(0,0,128,128);for(let i=0;i<46;i++){const x=10+R()*108,k=.6+R()*.6;g.strokeStyle=`rgb(${104*k|0},${128*k|0},${48*k|0})`;g.lineWidth=2.6;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x,80,x+(R()-.5)*50,20+R()*70);g.stroke()}});gt.wrapS=gt.wrapT=THREE.ClampToEdgeWrapping;
  {const q=[];for(let k=0;k<3;k++){const f=new THREE.PlaneGeometry(1.1,.7);f.translate(0,.33,0);f.rotateY(k*1.05);const n=f.attributes.normal;for(let i=0;i<4;i++)n.setXYZ(i,0,1,0);q.push(f)}const m=[],o={};for(let i=0;i<15000;i++){const s=R()*T.L,sd=R()<.5?1:-1,e=R();const d=sd*(e<.35?8.9+R()*2:WALL+.7+R()*8);T.at(s,d,o);if(T.inTun(o.i)||ks[o.i]>.0065&&e<.35)continue;const ad=Math.abs(d);const y=ad<WALL+3.5?o.y-.06-Math.max(0,ad-WALL-.6)*.1:lerp(o.y-.35,T.height(o.x,o.z)-.5,(ad-WALL-3.5)/5.5);m.push(mtx(o.x,y,o.z,R()*7,.7+R()*.8,.5+R()*.9))}
    W.grass=scatter([[mergeGeometries(q),wind(new THREE.MeshStandardMaterial({map:gt,alphaTest:.4,side:THREE.DoubleSide,roughness:.9}))]],m,150,false,tf);W.noRefl.push(...W.grass)}
  // Batu
  {const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=V3().fromBufferAttribute(p,i),k=.7+.6*fbm(v.x*1.5+9,v.y*1.5+v.z*1.7+9,3);p.setXYZ(i,v.x*k,v.y*k*.75,v.z*k)}g.computeVertexNormals();const m=[];for(let i=0;i<420;i++){const s=R()*T.L,sd=R()<.5?1:-1,o=at(s,sd*(16+R()*26)),h=T.height(o.x,o.z);if(!free(o.x,o.z,15))continue;const k=.4+R()*R()*3;m.push(mtx(o.x,h,o.z,R()*7,k))}scatter([[g,new THREE.MeshStandardMaterial({color:0x5b5148,roughness:.92,normalMap:nrm})]],m)}
  // Lampu jalan
  const lampOn=new THREE.MeshBasicMaterial({color:0xffffff});W.lamps=[];
  {const pole=new THREE.MeshStandardMaterial({color:0x3a3f45,metalness:.7,roughness:.45}),a=[];const c1=new THREE.CylinderGeometry(.07,.12,8.4,8);c1.translate(0,4.2,0);const c2=new THREE.BoxGeometry(2.7,.09,.12);c2.translate(-1.25,8.35,0);const g=mergeGeometries([c1,c2]),hd=new THREE.BoxGeometry(1.1,.07,.3);hd.translate(-2.2,8.27,0);const m=[],pos=[];
    for(let i=0;i<lampN;i++){const s=(i+.5)*lampS,sd=i%2?-1:1,o=at(s,sd*(WALL+.95));W.lamps.push(V3(o.x+o.tz*sd*3,o.y+7.6,o.z-o.tx*sd*3));if(T.inTun(o.i))continue;m.push(mtx(o.x,o.y-.4,o.z,Math.atan2(-o.tx*sd*-1,o.tz*sd*-1)+Math.PI/2*0+(0),1))}
    // Orientasi: sumbu lokal -x mengarah ke lintasan
    m.length=0;for(let i=0;i<lampN;i++){const s=(i+.5)*lampS,sd=i%2?-1:1,o=at(s,sd*(WALL+.95));if(T.inTun(o.i))continue;const X=V3(-o.tz*sd,0,o.tx*sd),Y=V3(0,1,0),Z=V3().crossVectors(X,Y);const M=new THREE.Matrix4().makeBasis(X,Y,Z);M.setPosition(o.x,o.y-.4,o.z);m.push(M);const h=V3(-2.2,8.2,0).applyMatrix4(M);pos.push(h.x,h.y,h.z)}
    scatter([[g,pole],[hd,lampOn]],m,260,false);
    const pgm=new THREE.BufferGeometry();pgm.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));W.halo=new THREE.Points(pgm,new THREE.PointsMaterial({map:glow(),color:new THREE.Color(1.5,1.05,.6),size:5,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(W.halo)}
  // Papan sponsor (merek rekaan)
  const ad=(t,bg,fg,w=1024,h=160)=>canvasTex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let f=h*.72;const F=()=>g.font=`700 ${f}px "Saira Extra Condensed",sans-serif`;F();while(g.measureText(t).width>w*.9){f-=4;F()}g.fillText(t,w/2,h*.54)});
  const ads=[['KOPI TUBRUK','#4a1f10','#ffd9a0'],['BAN GARUDA','#f2c200','#111'],['ANGIN LAUT ENERGI','#006b6b','#fff'],['KAWAH GP','#c4160c','#fff'],['BENGKEL PAK DHE','#f4f1ea','#143c8c'],['SAMBAL TURBO','#e8400a','#fff']].map(a=>new THREE.MeshStandardMaterial({map:ad(...a),roughness:.5,emissive:0xffffff,emissiveIntensity:0}));ads.forEach(m=>m.emissiveMap=m.map);
  {const g=new THREE.BoxGeometry(.12,1.05,6.6);const u=g.attributes.uv;const by=ads.map(()=>[]);let q=0;
    const put=(s,sd)=>{const o=at(s,sd*(WALL-.05));if(T.inTun(o.i))return;by[(q++>>2)%6].push(mtx(o.x,o.y+.5,o.z,o.ry))};
    for(let s=-90;s<190;s+=6.8)put(s,1);for(let i=0;i<N;i+=2.27){const j=Math.round(i)%N;if(Math.abs(T.k[j])>.010)put(j*T.ds,T.k[j]>0?1:-1)}
    by.forEach((m,i)=>m.length&&scatter([[g,ads[i]]],m,400,false))}
  // Papan panah tikungan
  {const t=canvasTex(256,128,(g)=>{g.fillStyle='#111';g.fillRect(0,0,256,128);g.fillStyle='#ffcf1a';for(const x of[20,130]){g.beginPath();g.moveTo(x+60,14);g.lineTo(x+96,14);g.lineTo(x+46,64);g.lineTo(x+96,114);g.lineTo(x+60,114);g.lineTo(x+8,64);g.fill()}});
    const mk=f=>{const q=t.clone();if(f){q.repeat.x=-1}q.needsUpdate=true;return new THREE.MeshStandardMaterial({map:q,emissive:0xffffff,emissiveMap:q,emissiveIntensity:.35,side:THREE.FrontSide})};const ms=[mk(0),mk(1)],L=[[],[]];
    for(let i=0;i<N;i+=5){const k=T.k[i];if(Math.abs(k)<.0145||T.inTun(i))continue;const o=at(i*T.ds,(k>0?1:-1)*(WALL+.7));L[k>0?0:1].push(mtx(o.x,o.y+1.75,o.z,o.ry+Math.PI+(k>0?.35:-.35)))}
    L.forEach((m,i)=>m.length&&scatter([[new THREE.PlaneGeometry(2.2,1.1),ms[i]]],m,400,false))}
  // Gerbang start + tribun
  const steel=new THREE.MeshStandardMaterial({color:0x23272c,metalness:.7,roughness:.4}),white=new THREE.MeshStandardMaterial({color:0xd9dade,roughness:.6});
  const group=(s)=>{const o=at(s,0),g=new THREE.Group();g.position.set(o.x,o.y,o.z);g.rotation.y=o.ry;scene.add(g);return g};
  const M=(g,m,x,y,z,p)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;p.add(q);return q};
  const gantry=(s,tx,bg,fg)=>{const g=group(s);for(const x of[-12,12])M(new THREE.BoxGeometry(.6,8,.6),steel,x,3.6,0,g);M(new THREE.BoxGeometry(25,1.7,.7),steel,0,7.2,0,g);const m=new THREE.MeshStandardMaterial({map:ad(tx,bg,fg,2048,140),emissive:0xffffff,emissiveIntensity:.5,roughness:.5});m.emissiveMap=m.map;const p=M(new THREE.PlaneGeometry(23,1.45),m,0,7.2,-.37,g);p.rotation.y=Math.PI;return g};
  const sg=gantry(0,'KAWAH GP    KAWAH GP    KAWAH GP','#b5150f','#fff');gantry(1500,'KOPI TUBRUK    SEKALI TEGUK LANGSUNG GAS','#4a1f10','#ffd9a0');gantry(3150,'ANGIN LAUT ENERGI','#006b6b','#fff');
  W.start=[];for(let i=0;i<5;i++){const m=new THREE.MeshBasicMaterial({color:0x220303});const q=new THREE.Mesh(new THREE.CircleGeometry(.36,24),m);q.position.set(2.4-i*1.2,5.75,-.5);q.rotation.y=Math.PI;const b=M(new THREE.BoxGeometry(1.05,1.05,.3),steel,2.4-i*1.2,5.75,-.3,sg);sg.add(q);W.start.push(m)}
  {const ck=canvasTex(256,32,(g)=>{for(let x=0;x<16;x++)for(let y=0;y<2;y++){g.fillStyle=(x+y)%2?'#111':'#eee';g.fillRect(x*16,y*16,16,16)}});const l=M(new THREE.PlaneGeometry(15,1.8),new THREE.MeshStandardMaterial({map:ck,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),0,.02,0,sg);l.rotation.x=-Math.PI/2;l.castShadow=false}
  const crowd=canvasTex(1024,256,(g)=>{g.fillStyle='#2b2d31';g.fillRect(0,0,1024,256);const sk=['#c68a5e','#a86f45','#8b5a38'],cl=['#d6231a','#f0f0ec','#f2b705','#1b5fae','#0b8c80','#222','#e86a1c','#d9d9d9'];for(let y=0;y<8;y++)for(let x=0;x<82;x++){if(R()<.14)continue;const X=x*12.5+R()*4,Y=y*32+8+R()*4;g.fillStyle=cl[R()*8|0];g.fillRect(X,Y+9,9,15);g.fillStyle=sk[R()*3|0];g.beginPath();g.arc(X+4.5,Y+5,4.2,0,7);g.fill();if(R()<.12){g.fillStyle=cl[R()*8|0];g.fillRect(X-2,Y-6,10,7)}}});
  const cm=new THREE.MeshStandardMaterial({map:crowd,roughness:.9});
  for(const s of[25,70,115]){const g=group(s),Q=new THREE.Group();Q.position.x=17;Q.rotation.y=-Math.PI/2;g.add(Q);// lokal +x = kiri lintasan (sisi gunung)
    const sl=M(new THREE.PlaneGeometry(40,11.5),cm,0,4.6,-5.0,Q);sl.rotation.x=-Math.PI*.33;M(new THREE.BoxGeometry(40.6,1.3,.3),white,0,.9,.3,Q);const rf=M(new THREE.BoxGeometry(42,.25,12),white,0,11.6,-5.5,Q);rf.rotation.x=-.08;for(let x=-20;x<=20;x+=8)M(new THREE.BoxGeometry(.3,12,.3),steel,x,5.6,-10.5,Q);M(new THREE.BoxGeometry(41,9,.3),steel,0,3.8,-10.8,Q)}
  // Rumah & hotel dengan jendela menyala
  const win=canvasTex(256,256,(g)=>{g.fillStyle='#000';g.fillRect(0,0,256,256);for(let y=0;y<6;y++)for(let x=0;x<6;x++)if(R()<.62){g.fillStyle=['#ffcf8a','#ffe3b8','#ffb765'][R()*3|0];g.fillRect(x*42+10,y*42+9,22,24)}}),wall=canvasTex(256,256,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let y=0;y<6;y++)for(let x=0;x<6;x++){g.fillStyle='#39424c';g.fillRect(x*42+10,y*42+9,22,24);g.fillStyle='#ccc';g.fillRect(x*42+7,y*42+34,28,3)}});
  W.win=new THREE.MeshStandardMaterial({map:wall,emissive:0xffffff,emissiveMap:win,emissiveIntensity:0,roughness:.8});
  {const m=[],rf=[],cols=[0xf1e6d2,0xe9c9a0,0xd9dfe0,0xe6a889,0xb8cfc8,0xf3efe6].map(c=>new THREE.Color(c));const zones=[[-420,560,150,46],[420,640,120,26],[-700,120,130,40],[250,560,120,22],[-250,-690,110,24]];
    for(const[zx,zz,r,n]of zones)for(let i=0,c=0;i<n*14&&c<n;i++){const a=R()*7,q=Math.sqrt(R())*r,x=zx+Math.cos(a)*q,z=zz+Math.sin(a)*q,h=T.height(x,z),w=8+R()*7;if(h<2.5||!free(x,z,17+w))continue;c++;const H=R()<.2?15+R()*16:5.5+R()*4,ry=(R()*4|0)*.4;occ.push([x,z,w*.9]);const k=new THREE.Matrix4().compose(V3(x,h+H/2-2,z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ry),V3(w,H,w*.85));m.push(k);rf.push(new THREE.Matrix4().compose(V3(x,h+H-2+w*.11,z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ry),V3(w*.80,w*.24,w*.70)))}
    const rg=new THREE.CylinderGeometry(.05,1,1,4,1);rg.rotateY(Math.PI/4);rg.computeVertexNormals();
    scatter([[new THREE.BoxGeometry(1,1,1),W.win]],m,300,true,()=>cols[R()*6|0]);scatter([[rg,new THREE.MeshStandardMaterial({color:0x8a3a22,roughness:.85,flatShading:true})]],rf,300,true)}
  // Galeri beton di tebing
  {const[a,b]=T.tun,conc=new THREE.MeshStandardMaterial({color:0x8d8a84,roughness:.9,side:THREE.DoubleSide,normalMap:nrm});W.strip=new THREE.MeshBasicMaterial({color:new THREE.Color(4,3.4,2.6)});
    const o=11.9;add(ribbon([[-o,-.4,0],[-o,5.4,.4],[-o+1.6,6.9,.55],[-6,7.5,.7],[0,7.6,1],[6,7.4,1.3],[o+.5,6.6,1.6],[o+.5,6.0,1.7]],(b-a)/6,a,b),conc,{castShadow:true,receiveShadow:true,frustumCulled:false});
    add(ribbon([[o+.7,8.2,0],[-o-2.5,8.6,1],[-o-3,-1,2]],20,a,b),conc,{castShadow:true,receiveShadow:true,frustumCulled:false});
    for(const d of[-5,5])add(ribbon([[d-.16,7.32,0],[d+.16,7.32,1]],1,a,b,i=>(i%4)<3),W.strip,{frustumCulled:false}).material.side=THREE.DoubleSide;
    const m=[];for(let i=a;i<=b;i+=2.4){const q=at(i*T.ds,WALL+.7);m.push(mtx(q.x,q.y+3,q.z,q.ry))}scatter([[new THREE.BoxGeometry(.9,7.4,.7),conc]],m,260,true);
    add(ribbon([[WALL+.25,-.2,0],[WALL+.25,.85,1],[WALL+1.0,.85,1.4]],10,a,b),conc,{receiveShadow:true,frustumCulled:false})}
  // Asap gunung
  const smk=canvasTex(128,128,(g)=>{for(let i=0;i<26;i++){const x=64+(R()-.5)*54,y=64+(R()-.5)*54,r=16+R()*22,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.16)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}const q=g.createRadialGradient(64,64,22,64,64,62);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');g.globalCompositeOperation='destination-in';g.fillStyle=q;g.fillRect(0,0,128,128)});W.smk=smk;
  const pl=[];for(let i=0;i<26;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smk,transparent:true,depthWrite:false,fog:true,rotation:R()*7}));s.userData.t=i/26;scene.add(s);pl.push(s)}
  W.vents=pl;const ch=T.base(-10,-40)+70,tmp=new THREE.Color();
  W.setTime=(t,wet,rain)=>{const n=U.uNight.value;U.uWet.value=wet;lampOn.color.setRGB(1+7*n,1+4.7*n,1+2.4*n).multiplyScalar(n>.1?1:.55);W.halo.visible=n>.1;W.halo.material.opacity=n*.75;ads.forEach(m=>m.emissiveIntensity=n*.45);W.win.emissiveIntensity=n*2;const u=W.sea.material.uniforms;u.uSea.value.copy(t.sea);u.uFog.value.copy(scene.fog.color);u.uFd.value=scene.fog.density;W.t=t;W.rain=rain;tmp.copy(t.cloudD).lerp(t.cloud,.35);pl.forEach(s=>s.material.color.copy(tmp).multiplyScalar(.8))};
  W.update=dt=>{for(const s of pl){let t=(s.userData.t+=dt*.012);if(t>1)t=s.userData.t-=1;const k=Math.pow(t,.8);s.position.set(-10+t*t*260+Math.sin(t*9)*10,ch+k*250,-40-t*t*150);s.scale.setScalar(45+k*190);s.material.opacity=Math.min(1,t*8)*(1-t)*.85}};
  return W}
