import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {keys,sstep,clamp,lerp,canvasTex} from './util.js';
export const CARS=[
  {id:'garuda',name:'Garuda RS',note:'Seimbang, mudah dikendalikan',vmax:84,acc:14.5,grip:1,boost:1,shape:{cab:0,roof:0,nose:0,tail:0,wing:1,flare:1}},
  {id:'komodo',name:'Komodo LT',note:'Paling kencang di lintasan lurus',vmax:89,acc:13.6,grip:.95,boost:1.1,shape:{cab:.16,roof:-.05,nose:.1,tail:.2,wing:2,flare:.8}},
  {id:'cakra',name:'Cakra GT',note:'Cengkeraman tinggi, jago tikungan',vmax:81,acc:14.8,grip:1.09,boost:.95,shape:{cab:-.22,roof:.07,nose:.04,tail:-.1,wing:3,flare:1.35}}];
export const PAINTS=[['Merah kawah',0xc4160c],['Jingga senja',0xf0520a],['Kuning kunyit',0xf2a900],['Toska laut',0x00837f],['Biru selat',0x0b3fae],['Putih mutiara',0xe9ebee],['Hitam obsidian',0x0b0c0f],['Ungu manggis',0x4a1242]];
const ZF=1.36,ZR=-1.34,RW=.345,G=(x,s)=>Math.exp(-x*x/(2*s*s));
const flat=(g,uv=true)=>{const n=g.index?g.toNonIndexed():g;for(const k in n.attributes)if(!['position','normal','uv'].includes(k))n.deleteAttribute(k);if(!n.attributes.uv)n.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n.attributes.position.count*2),2));return n};
function grid(fn,nu,nv,flip){const p=[],uv=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const q=fn(i/nu,j/nv);p.push(q[0],q[1],q[2]);uv.push(i/nu,j/nv)}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;flip?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
const box=(w,h,d,x,y,z,rx=0,ry=0,rz=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));return g};
function split(g,pick){const ix=g.index.array,out={};const pos=g.attributes.position;for(let i=0;i<ix.length;i+=3){const c=[0,0,0];for(let k=0;k<3;k++){c[0]+=pos.getX(ix[i+k])/3;c[1]+=pos.getY(ix[i+k])/3;c[2]+=pos.getZ(ix[i+k])/3}
    const t=Math.floor(i/6);(out[pick(t,c)]??=[]).push(ix[i],ix[i+1],ix[i+2])}
  const r={};for(const k in out){const q=g.clone();q.setIndex(out[k]);r[k]=flat(q)}return r}

function shapeGeo(o){
  const zN=2.26+o.nose,zT=-2.2-o.tail,B={paint:[],glass:[],black:[],carbon:[],head:[],tail:[],metal:[]};
  const hw=keys([[zN,.70],[zN-.12,.80],[zN-.4,.89],[1.36,.93],[.6,.915],[0,.905],[-.6,.93],[-1.34,.95],[zT+.25,.92],[zT,.86]]);
  const deck=keys([[zN,.43],[zN-.12,.50],[zN-.45,.60],[1.3,.68],[.85,.78],[0,.84],[-.8,.89],[-1.5,.93],[zT+.2,.95],[zT,.94]]);
  const sh=keys([[zN,.41],[zN-.12,.485],[zN-.45,.62],[1.36,.73],[.7,.725],[0,.74],[-.6,.80],[-1.3,.89],[zT+.2,.90],[zT,.89]]);
  const low=z=>{let y=z>1.8?lerp(.15,.17,sstep(1.8,zN,z)):z<-1.75?lerp(.17,.34,sstep(-1.75,zT,z)):.15;
    for(const c of[ZF,ZR]){const R=.405,d=Math.abs(z-c);if(d<R)y=Math.max(y,RW+Math.sqrt(R*R-d*d))}return y};
  const side=q=>q<.55?lerp(.955,1,sstep(0,.55,q))-.028*Math.sin(q/.55*Math.PI):1-.105*Math.pow((q-.55)/.45,2.1);
  const S=(z,v)=>{const w=hw(z)+o.flare*(.035*G(z-ZF,.36)+.055*G(z-ZR,.42)),yl=low(z),ys=sh(z);let x,y;
    if(v<=.5){const q=v*2;y=lerp(yl,Math.max(ys,yl+.03),q);const qa=clamp((y-.15)/(ys-.15),0,1);x=w*side(qa)}
    else{const t=(v-.5)*2,y0=Math.max(ys,yl+.03);x=w*side(1)*(1-t);y=lerp(y0,deck(z),sstep(0,.9,t))+(.055*G(z-ZF,.4)+.03*G(z-ZR,.45))*Math.sin(Math.PI*Math.min(1,Math.pow(t,.55)))*(1-t*.6)}
    const e=x/w;let zz=z-.30*e*e*sstep(zN-1,zN,z)*1.0+.2*e*e*sstep(zT+.8,zT,z);return[x,y,zz]};
  const nZ=128,nV=44,mir=g=>{const m=g.clone();m.scale(-1,1,1);const ix=m.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}m.computeVertexNormals();return m};
  const zs=u=>lerp(zT,zN,u);
  // Satu badan utuh kiri–kanan agar normal di garis tengah mulus
  const body=grid((u,v)=>{const s=v<.5?v*2:(1-v)*2,q=S(zs(u),s);return[v<.5?q[0]:-q[0],q[1],q[2]]},nZ,nV*2,true);
  B.paint.push(flat(body));
  const patch=(z0,z1,v0,v1,mat,off=.006,nu=10,nv=5,skew=0,taper=0)=>{for(const m of[1,-1]){
      const f=(u,v)=>{const z=lerp(z0,z1,u),vv=lerp(v0,v1,taper?.5+(v-.5)*(1-taper*u):v)+skew*(u-.5),e=.004;const p=S(z,vv),a=S(z+e,vv),b=S(z,Math.min(1,vv+e));
        const A=[a[0]-p[0],a[1]-p[1],a[2]-p[2]],C=[b[0]-p[0],b[1]-p[1],b[2]-p[2]];let n=[A[1]*C[2]-A[2]*C[1],A[2]*C[0]-A[0]*C[2],A[0]*C[1]-A[1]*C[0]];const l=Math.hypot(...n)||1;const sg=(n[0]*p[0]+n[1]*(p[1]-.4))>0?1:-1;
        return[(p[0]+sg*n[0]/l*off)*m,p[1]+sg*n[1]/l*off,p[2]+sg*n[2]/l*off]};
      B[mat].push(flat(grid(f,nu,nv,m>0)))}};
  // Lampu depan: rumah gelap + dua bilah LED
  patch(zN-.52,zN-.13,.53,.70,'black',.004,12,6,-.05,.3);
  patch(zN-.47,zN-.16,.555,.59,'head',.012,12,2,-.05);
  patch(zN-.40,zN-.18,.63,.655,'head',.012,12,2,-.05);
  // Garis pintu, intake samping, ventilasi kap
  patch(.74,.752,.05,.5,'black',.003,1,16);patch(-.50,-.488,.05,.5,'black',.003,1,16);patch(-.5,.75,.05,.058,'black',.003,20,1);
  patch(-.92,-.55,.17,.40,'black',.006,8,6,.07,.35);patch(.80,.94,.10,.36,'black',.005,6,6,.03,.3);
  patch(1.02,1.42,.70,.80,'black',.005,8,4,.03,.2);patch(zN-.62,zN-.58,.72,1,'black',.003,2,8);
  patch(-1.75,-1.25,.62,.68,'black',.005,8,3);
  // Moncong
  const face=(z,x0,x1,y0,y1,mat,off,cv,nx=16)=>B[mat].push(flat(grid((u,v)=>{const x=lerp(x0,x1,u),e=x/.8;return[x,lerp(y0,y1,v),z+off-Math.sign(z)*cv*e*e]},nx,4,z<0)));
  const xn=S(zN,.3)[0];
  face(zN,-xn,xn,.15,.43,'paint',-.004,.235);face(zN,-.36,.36,.19,.355,'black',.006,.235);
  for(const m of[1,-1]){face(zN,m>0?.42:-.655,m>0?.655:-.42,.19,.37,'black',.006,.235)}
  for(const y of[.235,.275,.315])face(zN,-.34,.34,y,y+.012,'metal',.012,.235);
  // Buritan + lampu bilah penuh
  face(zT,-.86,.86,.33,.93,'black',.0,.17);face(zT,-.84,.84,.745,.93,'paint',-.012,.17,28);face(zT,-.80,.80,.685,.712,'tail',-.03,.17,28);for(const m of[1,-1])face(zT,m>0?.44:-.85,m>0?.85:-.44,.35,.575,'paint',-.014,.17);
  for(const m of[1,-1]){face(zT,m>0?.60:-.80,m>0?.80:-.60,.615,.675,'tail',-.026,.17);
    const e=new THREE.CylinderGeometry(.062,.055,.2,20,1,true);e.rotateX(Math.PI/2);e.translate(m*.17,.52,zT-.03);B.metal.push(flat(e));const e2=new THREE.CircleGeometry(.056,20);e2.rotateY(Math.PI);e2.translate(m*.17,.52,zT-.06);B.black.push(flat(e2))}
  for(let k=-3;k<=3;k++)B.carbon.push(flat(box(.014,.17,.5,k*.19,.25,zT+.16,.22)));
  B.carbon.push(flat(box(1.5,.02,.6,0,.31,zT+.2,.25)));
  // Splitter, sirip samping, lantai
  B.carbon.push(flat(grid((u,v)=>{const x=lerp(-.86,.86,u),e=x/.86;return[x,.115,lerp(zN-.55,zN+.07-.30*e*e,v)]},20,2,false)),flat(grid((u,v)=>{const x=lerp(-.86,.86,u),e=x/.86;return[x,.09+.025*v,zN+.07-.30*e*e]},20,1,true)));
  for(const m of[1,-1])B.carbon.push(flat(box(.10,.03,1.75,m*.90,.125,.02)),flat(box(.02,.10,.4,m*.95,.16,-.7)));
  B.black.push(flat(box(1.5,.25,zN-zT-.6,0,.27,0)));
  for(const z of[ZF,ZR])for(const m of[1,-1]){const c=new THREE.CylinderGeometry(.388,.388,.27,28,1,true,0,Math.PI);c.rotateZ(Math.PI/2);c.translate(m*.735,RW,z);const d=new THREE.CircleGeometry(.388,28,0,Math.PI);d.rotateY(Math.PI/2);d.translate(m*.60,RW,z);B.black.push(flat(c),flat(d))}
  // Kabin kaca
  const c=o.cab,rf=1.135+o.roof,zA=1.02+c,zB=-1.72+c*.3-o.tail*.4;
  const top=keys([[zA,.76],[zA-.35,.93],[zA-.78,rf-.035],[zA-1.12,rf],[zA-1.6,rf-.035],[(zA-1.6+zB)/2,rf-.13],[zB,.90]]);
  const cw=keys([[zA,.52],[zA-.3,.655],[zA-.8,.735],[zA-1.4,.745],[-1.1,.62],[zB,.36]]);
  const cab=(u,v)=>{const z=lerp(zB,zA,u),a=v*Math.PI,w=cw(z),yb=deck(z)-.10,yt=top(z),cs=Math.cos(a),sn=Math.sin(a);
    const x=w*Math.sign(cs)*Math.pow(Math.abs(cs),.72),y=yb+(yt-yb)*Math.pow(sn,.78);return[x*(1-.10*Math.pow(sn,1.2)),y,z-.26*(x/w)**2*sstep(zA-.6,zA,z)*1.0]};
  const nU=72,nW=56,cg=grid(cab,nU,nW,true);
  const parts=split(cg,(t)=>{const u=(Math.floor(t/nW)+.5)/nU,v=(t%nW+.5)/nW,vv=Math.min(v,1-v)*2,z=lerp(zB,zA,u);
    if(z<zA-.80&&z>zA-1.62&&vv>.5)return'paint';if(vv>.40&&vv<.5&&z<zA-.02)return'paint';if(z<zA-1.62&&vv<=.4&&z<zA-1.75)return'paint';
    if(z<zA-1.7&&vv>=.5)return Math.floor((zA-z)*13)%2?'black':'glass';return'glass'});
  for(const k in parts)B[k].push(parts[k]);
  // Spion
  for(const m of[1,-1]){const s=new THREE.SphereGeometry(1,14,10);s.scale(.105,.058,.075);s.translate(m*.93,.93,zA-.42);B.paint.push(flat(s));B.black.push(flat(box(.20,.018,.045,m*.82,.885,zA-.42,0,0,m*.35)))}
  // Sayap
  const wing=(y,z,w,ch,tilt)=>{B.carbon.push(flat(grid((u,v)=>{const a=v*2*Math.PI,x=lerp(-w,w,u),cx=Math.cos(a)*ch/2,cy=Math.sin(a)*.022+.03*Math.cos(a*1)*tilt;return[x,y+cy+.02*(x/w)**2,z+cx]},14,18,true)))};
  if(o.wing===1){wing(1.17,zT+.16,.80,.30,-1);for(const m of[1,-1]){B.carbon.push(flat(box(.018,.26,.13,m*.42,1.04,zT+.2,-.25)),flat(box(.014,.15,.36,m*.80,1.17,zT+.16)))}}
  if(o.wing===2){B.paint.push(flat(box(.018,.20,.8,0,1.0,zT+.62,-.09)));wing(1.02,zT+.08,.84,.24,-1.2);for(const m of[1,-1])B.paint.push(flat(box(.02,.17,.42,m*.83,.99,zT+.17,.05)))}
  if(o.wing===3){wing(1.34,zT+.04,.88,.34,-1.1);wing(1.40,zT-.12,.88,.14,-1.6);for(const m of[1,-1])B.carbon.push(flat(box(.02,.44,.10,m*.45,1.13,zT+.16,-.35)),flat(box(.014,.24,.46,m*.88,1.34,zT)));
    patch(zN-.75,zN-.45,.16,.20,'carbon',.03,6,2,.1)}
  const g={};for(const k in B)if(B[k].length)g[k]=mergeGeometries(B[k]);return g}

let WG;function wheelGeo(){if(WG)return WG;
  const tyre=new THREE.LatheGeometry([[.235,-.135],[.30,-.142],[.33,-.128],[.345,-.09],[.345,.09],[.33,.128],[.30,.142],[.235,.135]].map(p=>new THREE.Vector2(...p)),44);tyre.rotateZ(Math.PI/2);
  const rim=[],barrel=new THREE.LatheGeometry([[.238,.135],[.225,.128],[.215,.05],[.21,-.13]].map(p=>new THREE.Vector2(...p)),44);barrel.rotateZ(-Math.PI/2);rim.push(flat(barrel));
  for(let k=0;k<10;k++){const a=k/10*Math.PI*2;for(const w of[-.09,.09]){const s=box(.028,.185,.02,0,.135,0,0,0,0);s.translate(.095,0,0);const p=s.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)-.05*(1-y/.23))}s.computeVertexNormals();s.rotateX(a+w);rim.push(flat(s))}}
  const hub=new THREE.CylinderGeometry(.045,.055,.05,18);hub.rotateZ(Math.PI/2);hub.translate(.075,0,0);rim.push(flat(hub));
  const disc=new THREE.CylinderGeometry(.165,.165,.02,36);disc.rotateZ(Math.PI/2);disc.translate(.02,0,0);
  const cal=box(.06,.11,.09,.02,.11,.09,-.6);
  WG={tyre:flat(tyre),rim:mergeGeometries(rim),disc:flat(disc),cal:flat(cal)};return WG}
const geoCache={};let M;
// Batasi kilau matahari supaya bloom tidak meledak di permukaan licin
const tame=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=min(outgoingLight,vec3(2.2));\n#include <opaque_fragment>')};return m};
function mats(){if(M)return M;
  const cf=canvasTex(32,32,(g)=>{g.fillStyle='#17181a';g.fillRect(0,0,32,32);g.fillStyle='#26282b';g.fillRect(0,0,16,16);g.fillRect(16,16,16,16)});cf.repeat.set(20,20);
  M={glass:new THREE.MeshPhysicalMaterial({color:0x05070a,roughness:.2,metalness:0,clearcoat:1,clearcoatRoughness:.16,envMapIntensity:1.5}),
    black:new THREE.MeshStandardMaterial({color:0x08090a,roughness:.55,metalness:.2,side:THREE.DoubleSide}),carbon:new THREE.MeshPhysicalMaterial({color:0x1a1c1f,map:cf,roughness:.35,metalness:.4,clearcoat:.8,side:THREE.DoubleSide}),
    metal:new THREE.MeshStandardMaterial({color:0x9a9da3,roughness:.25,metalness:1,side:THREE.DoubleSide}),tyre:new THREE.MeshStandardMaterial({color:0x0c0c0d,roughness:.88}),
    rim:new THREE.MeshStandardMaterial({color:0x3c3f45,roughness:.28,metalness:1,side:THREE.DoubleSide}),disc:new THREE.MeshStandardMaterial({color:0x77797d,roughness:.35,metalness:1}),cal:new THREE.MeshStandardMaterial({color:0xffb400,roughness:.4})};Object.values(M).forEach(tame);return M}
export function makePaint(hex){return tame(new THREE.MeshPhysicalMaterial({color:hex,metalness:.42,roughness:.34,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.15,side:THREE.DoubleSide}))}
let glowTex;export function glow(){return glowTex??=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.2,'rgba(255,255,255,.45)');r.addColorStop(.5,'rgba(255,255,255,.1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)})}
let aoTex;
export function buildCar(def,color,ghost){
  const g=geoCache[def.id]??=shapeGeo(def.shape),m=mats(),root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const paint=makePaint(color),head=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}),tail=new THREE.MeshBasicMaterial({color:0xff1408,side:THREE.DoubleSide});
  const gm=ghost&&new THREE.MeshBasicMaterial({color:0x58e6d9,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending});
  for(const k in g){const q=new THREE.Mesh(g[k],gm||({paint,head,tail}[k]||m[k]));if(!ghost){q.castShadow=k==='paint'||k==='glass'||k==='carbon';q.receiveShadow=k==='paint'}body.add(q)}
  const wg=wheelGeo(),wheels=[];
  for(const[z,sx]of[[ZF,1],[ZF,-1],[ZR,1],[ZR,-1]]){const piv=new THREE.Group(),spin=new THREE.Group();piv.position.set(sx*(z<0?.845:.83),RW,z);if(sx<0)piv.scale.x=-1;
    for(const k of['tyre','rim','disc']){const q=new THREE.Mesh(wg[k],gm||m[k]);q.castShadow=k==='tyre'&&!ghost;spin.add(q)}
    if(!ghost)piv.add(new THREE.Mesh(wg.cal,m.cal));piv.add(spin);root.add(piv);wheels.push({piv,spin})}
  const out={root,body,wheels,paint,head,tail,def,flames:[],glows:[]};if(ghost)return out;
  aoTex??=canvasTex(64,128,(c)=>{c.filter='blur(9px)';c.fillStyle='#000';c.fillRect(13,14,38,100)});
  const ao=new THREE.Mesh(new THREE.PlaneGeometry(2.9,5.7),new THREE.MeshBasicMaterial({map:aoTex,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));ao.rotation.x=-Math.PI/2;ao.position.y=.03;root.add(ao);
  const zT=-2.2-def.shape.tail,zN=2.26+def.shape.nose;
  for(const x of[-.17,.17]){const f=new THREE.Mesh(new THREE.ConeGeometry(.075,1,12,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,3.2,6),transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));f.geometry=f.geometry.clone();f.geometry.rotateX(-Math.PI/2);f.geometry.translate(0,0,-.5);f.position.set(x,.52,zT-.05);f.visible=false;body.add(f);out.flames.push(f)}
  const sp=(c,x,y,z,s)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:glow(),color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));q.position.set(x,y,z);q.scale.setScalar(s);body.add(q);return q};
  out.hg=[sp(0xdfeaff,-.62,.55,zN-.05,1.1),sp(0xdfeaff,.62,.55,zN-.05,1.1)];out.tg=[sp(0xff1a08,-.62,.68,zT-.12,1),sp(0xff1a08,.62,.68,zT-.12,1)];
  return out}
