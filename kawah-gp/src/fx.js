import * as THREE from 'three';
import {U} from './util.js';
// Partikel lembut: asap ban, debu, percikan air dan bunga api
export function makeFx(scene,smk,noRefl){
  const n=700,pos=new Float32Array(n*3),dat=new Float32Array(n*4),col=new Float32Array(n*3),P=[];for(let i=0;i<n;i++)P.push({l:0});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('dat',new THREE.BufferAttribute(dat,4));g.setAttribute('col',new THREE.BufferAttribute(col,3));
  const m=new THREE.ShaderMaterial({uniforms:{map:{value:smk},uH:{value:800}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec4 dat;attribute vec3 col;varying vec4 vd;varying vec3 vc;uniform float uH;void main(){vd=dat;vc=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(dat.x*uH/max(-p.z,.3),500.);}`,
    fragmentShader:`uniform sampler2D map;varying vec4 vd;varying vec3 vc;void main(){if(vd.y<.004)discard;vec2 q=gl_PointCoord-.5;float c=cos(vd.z),s=sin(vd.z);float a;if(vd.w>.5){a=smoothstep(.5,.0,length(q));gl_FragColor=vec4(vc*a*vd.y,0.);}else{a=min(1.,texture2D(map,mat2(c,-s,s,c)*q+.5).a*1.5)*vd.y;gl_FragColor=vec4(vc*a,a);}}`});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);noRefl.push(pts);let k=0;
  const F={m,light:new THREE.Color(1,1,1),emit(x,y,z,vx,vy,vz,o){const p=P[k=(k+1)%n];Object.assign(p,{x,y,z,vx,vy,vz,l:o.life,L:o.life,s:o.size,gr:o.grow||0,a:o.a,r:o.r,g:o.g,b:o.b,add:o.add?1:0,gv:o.gv||0,rot:Math.random()*7})},
   smoke(x,y,z,vx,vz,a=.3){const c=F.light;F.emit(x,y,z,vx*.25+(Math.random()-.5)*1.5,.7+Math.random(),vz*.25+(Math.random()-.5)*1.5,{life:1+Math.random()*.7,size:.8,grow:3.4,a,r:c.r*.9,g:c.g*.9,b:c.b*.92})},
   dust(x,y,z,vx,vz){const c=F.light;F.emit(x,y,z,vx*.35+(Math.random()-.5)*3,1+Math.random()*1.5,vz*.35+(Math.random()-.5)*3,{life:.9,size:.7,grow:3.5,a:.32,r:c.r*.55,g:c.g*.44,b:c.b*.3})},
   spray(x,y,z,vx,vz,a){const c=F.light;F.emit(x,y,z,vx*.55+(Math.random()-.5)*2,1.6+Math.random()*1.4,vz*.55+(Math.random()-.5)*2,{life:.55,size:.6,grow:4.4,a,r:c.r*.7,g:c.g*.76,b:c.b*.84,gv:-3})},
   sparks(x,y,z,vx,vz,q=10){for(let i=0;i<q;i++)F.emit(x,y+.3,z,vx*.6+(Math.random()-.5)*9,1+Math.random()*5,vz*.6+(Math.random()-.5)*9,{life:.35+Math.random()*.4,size:.13,a:1,r:14,g:6.5,b:1.6,add:1,gv:-13})},
   update(dt){for(let i=0;i<n;i++){const p=P[i];if(p.l>0){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy+=p.gv*dt;if(!p.add){const d=Math.exp(-1.8*dt);p.vx*=d;p.vz*=d}p.s+=p.gr*dt;const t=Math.max(0,p.l/p.L);pos.set([p.x,p.y,p.z],i*3);dat.set([p.s,p.a*(p.add?t:t*Math.min(1,(1-t)*8)),p.rot+p.l*.4,p.add],i*4);col.set([p.r,p.g,p.b],i*3)}else dat[i*4+1]=0}
     g.attributes.position.needsUpdate=g.attributes.dat.needsUpdate=g.attributes.col.needsUpdate=true}};
  // Jejak ban
  const S=1600,sp=new Float32Array(S*12),sa=new Float32Array(S*4),ix=[];for(let i=0;i<S;i++){const b=i*4;ix.push(b,b+1,b+2,b+1,b+3,b+2)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('a',new THREE.BufferAttribute(sa,1));sg.setIndex(ix);
  const sm=new THREE.Mesh(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:`attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float v;void main(){gl_FragColor=vec4(.008,.008,.009,v);}`}));sm.frustumCulled=false;sm.renderOrder=1;scene.add(sm);noRefl.push(sm);let si=0;
  F.skid=(L,x,y,z,rx,rz,a)=>{const w=.14,A=[x-rx*w,y,z-rz*w,x+rx*w,y,z+rz*w];if(L.p&&a>0){const d=Math.hypot(L.p[0]-A[0],L.p[2]-A[2]);if(d<.35)return;if(d<4){sp.set(L.p,si*12);sp.set(A,si*12+6);sa.set([L.a,L.a,a,a],si*4);si=(si+1)%S;sg.attributes.position.needsUpdate=sg.attributes.a.needsUpdate=true}}L.p=a>0?A:null;L.a=a};
  // Hujan
  const rn=2600,rp=new Float32Array(rn*6),re=new Float32Array(rn*2);for(let i=0;i<rn;i++){const x=Math.random(),y=Math.random(),z=Math.random();rp.set([x,y,z,x,y,z],i*6);re[i*2+1]=1}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));rg.setAttribute('e',new THREE.BufferAttribute(re,1));
  F.rain=new THREE.LineSegments(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uV:{value:new THREE.Vector3()},uCol:{value:F.light}},vertexShader:`attribute float e;uniform float uTime;uniform vec3 uV;varying float va;void main(){vec3 B=vec3(34.,18.,34.);vec3 p=position*B;p.y-=uTime*26.;p=mod(p-cameraPosition,B)-B*.5+cameraPosition;p-=(vec3(0.,-26.,0.)-uV)*e*.022;vec4 q=viewMatrix*vec4(p,1.);va=smoothstep(17.,5.,-q.z)*.30;gl_Position=projectionMatrix*q;}`,fragmentShader:`uniform vec3 uCol;varying float va;void main(){gl_FragColor=vec4(uCol*.9+.1,va);}`}));
  F.rain.frustumCulled=false;F.rain.visible=false;scene.add(F.rain);noRefl.push(F.rain);
  F.clear=()=>{P.forEach(p=>p.l=0);sa.fill(0);sg.attributes.a.needsUpdate=true};return F}
