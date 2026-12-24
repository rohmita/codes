import * as THREE from 'three';
import {clamp,lerp,sstep,fbm,noise} from './util.js';
export const HALF=7.5, WALL=11.2;
// x, z, tinggi. Searah jalan: laut di kanan, gunung di kiri.
const P=[[-300,650,6],[-100,684,5],[120,692,5],[330,650,7],[500,530,10],[575,385,17],[485,262,25],[535,130,33],[668,70,37],[742,-70,34],[668,-222,28],[530,-268,25],[462,-392,22],[330,-520,20],[165,-492,24],[10,-560,27],[-140,-650,19],[-320,-600,14],[-410,-462,18],[-560,-408,23],[-692,-262,18],[-650,-95,13],[-505,-15,16],[-478,125,15],[-610,232,10],[-655,400,7],[-520,565,6]];
export function makeTrack(){
  const c=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],p[2],p[1])),true,'centripetal');c.arcLengthDivisions=6000;
  const pts0=c.getSpacedPoints(1600);let L=0;for(let i=0;i<1600;i++)L+=pts0[i].distanceTo(pts0[i+1]);
  const N=Math.round(L/3),pts=c.getSpacedPoints(N),ds=L/N;
  const f=()=>new Float32Array(N),T={N,L,ds,x:f(),y:f(),z:f(),tx:f(),tz:f(),k:f(),g:f(),bank:f(),line:f(),v:f()};
  const w=i=>((i%N)+N)%N;T.w=w;
  for(let i=0;i<N;i++){T.x[i]=pts[i].x;T.y[i]=pts[i].y;T.z[i]=pts[i].z}
  const smooth=(a,r,n)=>{for(let q=0;q<n;q++){const b=a.slice();for(let i=0;i<N;i++){let s=0;for(let j=-r;j<=r;j++)s+=b[w(i+j)];a[i]=s/(2*r+1)}}};
  smooth(T.y,8,3);
  for(let i=0;i<N;i++){const a=w(i-1),b=w(i+1),dx=T.x[b]-T.x[a],dz=T.z[b]-T.z[a],l=Math.hypot(dx,dz);T.tx[i]=dx/l;T.tz[i]=dz/l;T.g[i]=(T.y[b]-T.y[a])/(2*ds)}
  for(let i=0;i<N;i++){const a=w(i-2),b=w(i+2);let d=Math.atan2(T.tx[b],T.tz[b])-Math.atan2(T.tx[a],T.tz[a]);d=Math.atan2(Math.sin(d),Math.cos(d));T.k[i]=d/(4*ds)}
  smooth(T.k,3,2);
  for(let i=0;i<N;i++)T.bank[i]=clamp(T.k[i]*7,-.075,.075);
  smooth(T.bank,8,2);
  // Garis balap: tegangkan "karet" di dalam batas lintasan
  const K=4;for(let it=0;it<900;it++)for(let i=0;i<N;i++){const a=w(i-K),b=w(i+K),
    mx=(T.x[a]-T.tz[a]*T.line[a]+T.x[b]-T.tz[b]*T.line[b])/2,mz=(T.z[a]+T.tx[a]*T.line[a]+T.z[b]+T.tx[b]*T.line[b])/2;
    const d=(mx-T.x[i])*-T.tz[i]+(mz-T.z[i])*T.tx[i];T.line[i]=clamp(lerp(T.line[i],d,.6),-5,5)}
  smooth(T.line,4,1);
  // Kecepatan aman di tiap titik garis balap
  const lx=i=>T.x[i]-T.tz[i]*T.line[i],lz=i=>T.z[i]+T.tx[i]*T.line[i];
  for(let i=0;i<N;i++){const a=w(i-5),b=w(i+5),ax=lx(i)-lx(a),az=lz(i)-lz(a),bx=lx(b)-lx(i),bz=lz(b)-lz(i);
    const h=Math.atan2(ax*bz-az*bx,ax*bx+az*bz),r=Math.abs(h)/((Math.hypot(ax,az)+Math.hypot(bx,bz))/2);T.v[i]=Math.min(84,Math.sqrt(24/Math.max(r,1e-4)))}
  for(let q=0;q<2;q++){for(let i=N-1;i>=0;i--){const n=T.v[w(i+1)];T.v[i]=Math.min(T.v[i],Math.sqrt(n*n+2*15*ds))}}
  T.wrap=s=>((s%L)+L)%L;
  T.at=(s,d,o={})=>{s=T.wrap(s);const q=s/ds,i=Math.floor(q)%N,j=(i+1)%N,t=q-Math.floor(q);
    let tx=lerp(T.tx[i],T.tx[j],t),tz=lerp(T.tz[i],T.tz[j],t);const l=Math.hypot(tx,tz);tx/=l;tz/=l;
    o.i=i;o.tx=tx;o.tz=tz;o.g=lerp(T.g[i],T.g[j],t);o.bank=lerp(T.bank[i],T.bank[j],t);o.k=lerp(T.k[i],T.k[j],t);o.line=lerp(T.line[i],T.line[j],t);o.v=lerp(T.v[i],T.v[j],t);
    o.x=lerp(T.x[i],T.x[j],t)-tz*d;o.z=lerp(T.z[i],T.z[j],t)+tx*d;o.y=lerp(T.y[i],T.y[j],t)+d*o.bank;o.s=s;o.d=d;return o};
  T.project=(x,z,hint,o={})=>{let bi=0,bd=1e12;const full=hint==null||hint<0;
    for(let q=full?0:-14;q<(full?N:15);q++){const i=full?q:w(hint+q),d=(x-T.x[i])**2+(z-T.z[i])**2;if(d<bd){bd=d;bi=i}}
    const f=(x-T.x[bi])*T.tx[bi]+(z-T.z[bi])*T.tz[bi];const s=bi*ds+clamp(f,-ds,ds);T.at(s,0,o);
    const d=(x-o.x)*-o.tz+(z-o.z)*o.tx;o.y+=d*o.bank;o.d=d;o.i=bi;o.x=x;o.z=z;return o};
  // Rentang galeri beton di tebing timur
  T.tun=[T.project(690,70).i,T.project(690,-200).i];T.inTun=i=>i>=T.tun[0]&&i<=T.tun[1];
  // Medan pulau
  const V=[-10,-40];
  T.base=(x,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x),R=838+45*(noise(Math.cos(a)*2+9,Math.sin(a)*2+9)-.5)*2;
    const land=sstep(R+30,R-150,r);let h=lerp(-16,9,land)+land*(fbm(x*.006+50,z*.006+50,5)-.38)*62;
    const vr=Math.hypot(x-V[0],z-V[1]),va=Math.atan2(z-V[1],x-V[0]);
    const ridge=(noise(va*5+30,vr*.008)-.5)*.16+(fbm(x*.02,z*.02,3)-.5)*.12;
    h+=350*Math.pow(clamp(1-vr/430+ridge*sstep(430,250,vr)*sstep(20,120,vr),0,1),1.75);if(vr<40)h-=60*sstep(40,8,vr);return h};
  T.near=(x,z)=>{let bi=0,bd=1e12;for(let i=0;i<N;i+=6){const d=(x-T.x[i])**2+(z-T.z[i])**2;if(d<bd){bd=d;bi=i}}
    let b2=bd,bj=bi;for(let q=-6;q<=6;q++){const i=w(bi+q),d=(x-T.x[i])**2+(z-T.z[i])**2;if(d<b2){b2=d;bj=i}}return[Math.sqrt(b2),bj]};
  T.height=(x,z)=>{const h=T.base(x,z),r=Math.hypot(x,z);if(r>1050||r<200)return h;const[d,i]=T.near(x,z);if(d>95)return h;
    return lerp(T.y[i]-1.3,h,sstep(18,95,d))};
  return T}
