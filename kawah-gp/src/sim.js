import {clamp,lerp,wrapPi} from './util.js';
import {HALF,WALL} from './track.js';
export const GEARS=[0,14,25,37,49,62,76,99];
export function newCar(def){return{def,x:0,y:0,z:0,yaw:0,vx:0,vz:0,yr:0,st:0,s:0,d:0,i:0,prog:0,vf:0,vr:0,gear:1,rpm:0,nos:.4,nosOn:false,drift:false,dT:0,off:false,thr:0,brk:0,hitT:0,spin:0,p:{}}}
export function place(T,c,prog,d){const o=T.at(prog,d,c.p);c.x=o.x;c.y=o.y;c.z=o.z;c.yaw=Math.atan2(o.tx,o.tz);c.vx=c.vz=c.yr=c.st=c.vf=c.vr=0;c.i=o.i;c.s=o.s;c.d=d;c.prog=prog;c.drift=false}
function drivetrain(c,dt){const v=Math.abs(c.vf);let g=1;while(g<7&&v>GEARS[g]*.97)g++;if(g<c.gear&&v>GEARS[c.gear-1]*.86)g=c.gear;c.shift=g!==c.gear?.12:Math.max(0,(c.shift||0)-dt);c.gear=g;const a=GEARS[g-1]*.62,r=clamp((v-a)/(GEARS[g]-a),0,1);c.rpm=lerp(c.rpm,c.vf<1&&c.idle?c.thr*.9:.16+r*.84,Math.min(1,dt*14));c.spin+=c.vf*dt/.345}
// Fisika pemain: gaya arkade, tapi berbasis vektor kecepatan dan slip
export function stepPlayer(T,c,inp,dt,env){
  const D=c.def,sx=Math.sin(c.yaw),sz=Math.cos(c.yaw),rx=-sz,rz=sx;let vf=c.vx*sx+c.vz*sz,vr=c.vx*rx+c.vz*rz;
  c.off=Math.abs(c.d)>HALF+1.1;const grip=D.grip*(env.rain?.84:env.wet?.94:1)*(c.off?.72:1);
  c.st+=(inp.steer-c.st)*Math.min(1,dt*(Math.abs(inp.steer)>Math.abs(c.st)?5.2:9));
  const wantN=inp.nos&&c.nos>.01&&inp.thr>.1&&vf>6;c.nosOn=wantN&&(c.nosOn||c.nos>.08);if(c.nosOn)c.nos=Math.max(0,c.nos-dt*.24);
  c.thr=inp.thr;c.brk=inp.brk;
  const vm=D.vmax+(c.nosOn?14*D.boost:0)+(c.slip||0)*4,q=clamp(vf/vm,0,1.3);let a=inp.thr*(D.acc+(c.nosOn?9*D.boost:0))*(1-Math.pow(q,2.3))*(c.shift>0?.35:1);
  if(q>1)a-=(q-1)*60;a-=(1-inp.thr)*(vf>0?1.7:-1.7)*Math.min(1,Math.abs(vf));
  if(inp.brk>0)a-=inp.brk*(vf>.5?25*grip:vf>-12?8:0);if(inp.hb)a-=Math.sign(vf)*7;if(c.off)a-=clamp(vf*.16,-7,7);
  a-=c.p.g*5.5*Math.sign(sx*c.p.tx+sz*c.p.tz);vf+=a*dt;
  if((inp.hb||(inp.brk>.3&&Math.abs(c.st)>.55))&&vf>17&&!c.drift&&Math.abs(c.st)>.15){c.drift=true;c.dT=0}
  const ang=Math.atan2(vr,Math.max(Math.abs(vf),1));
  if(c.drift){c.dT+=dt;if(vf<11||(c.dT>.45&&Math.abs(ang)<.10&&!inp.hb))c.drift=false;else c.nos=Math.min(1,c.nos+dt*.17*clamp(Math.abs(ang)*3,0,1))}
  c.ang=ang;
  const G=27*grip,av=Math.abs(vf);let w=Math.min(av*Math.tan(.5*Math.abs(c.st))/2.7,G/Math.max(av,6)*(.25+.75*Math.abs(c.st)))*(c.drift?1.42:1)*(inp.hb?1.12:1);
  w*=-Math.sign(c.st)*Math.sign(vf);if(c.drift&&Math.abs(ang)>.62&&Math.sign(ang)===Math.sign(w))w*=clamp(1-(Math.abs(ang)-.62)*4,0,1);
  c.yr+=(w-c.yr)*Math.min(1,dt*(c.drift?6:10));c.yaw=wrapPi(c.yaw+c.yr*dt);
  const o2=vr,k=(c.drift?2.3:9)*grip;vr*=Math.exp(-k*dt);if(vf>5)vf=Math.sqrt(vf*vf+(o2*o2-vr*vr)*(c.drift?.72:.8));
  // Kecepatan lama dipertahankan arahnya, lalu bodi berputar di bawahnya
  c.vx=sx*vf+rx*vr;c.vz=sz*vf+rz*vr;c.x+=c.vx*dt;c.z+=c.vz*dt;c.vf=vf;c.vr=vr;
  const ps=c.s,o=T.project(c.x,c.z,c.i,c.p);c.i=o.i;c.s=o.s;c.d=o.d;let ds=c.s-ps;if(ds>T.L/2)ds-=T.L;if(ds<-T.L/2)ds+=T.L;c.prog+=ds;
  const lim=WALL-.95;c.hit=0;if(Math.abs(c.d)>lim){const sg=Math.sign(c.d),nx=-o.tz*sg,nz=o.tx*sg,e=Math.abs(c.d)-lim;c.x-=nx*e;c.z-=nz*e;const vn=c.vx*nx+c.vz*nz;if(vn>0){c.vx-=nx*vn*1.25;c.vz-=nz*vn*1.25;const f=1-clamp(vn*.018,0,.35)-.25*dt;c.vx*=f;c.vz*=f;c.hit=vn;const al=Math.atan2(o.tx,o.tz)+(Math.cos(c.yaw-Math.atan2(o.tx,o.tz))<0?Math.PI:0);c.yaw+=wrapPi(al-c.yaw)*clamp(vn*.03+dt*3,0,.5);if(vn>7)c.drift=false}c.d=sg*lim}
  c.y=T.at(c.s,c.d,c.p).y;c.nos=Math.min(1,c.nos+dt*.012);c.idle=env.idle;drivetrain(c,dt);
  if(c.drift&&Math.abs(ang)>.12)c.score=(c.score||0)+av*Math.abs(ang)*dt*2}
const tmp={};
export function autopilot(T,c){const v=Math.max(c.vf,6),o=T.at(c.s+5+v*.42,0,tmp);const t=T.at(c.s+5+v*.42,o.line,tmp);const a=wrapPi(Math.atan2(t.x-c.x,t.z-c.z)-c.yaw);const vt=T.at(c.s+v*.18,0,tmp).v*.96;return{steer:clamp(-a*4.2,-1,1),thr:c.vf<vt?1:0,brk:c.vf>vt+2?clamp((c.vf-vt)/6,.2,1):0,hb:false,nos:false}}
// Lawan bergerak di koordinat lintasan (s, d) mengikuti garis balap
export function stepAI(T,a,cars,pl,dt,env,go){
  const o=T.at(a.prog,0,tmp),vmax=a.def.vmax*a.skill;let rb=pl?clamp((pl.prog-a.prog)/500,-.07,.09):0;
  let vt=Math.min(o.v*a.skill*(env.rain?.9:env.wet?.96:1)*(1+rb),vmax*(1+rb));let tgt=clamp(o.line+a.bias,-HALF+1,HALF-1);a.near=0;
  for(const b of cars){if(b===a)continue;const g=b.prog-a.prog,q=((g+T.L*1.5)%T.L)-T.L/2;if(q>0&&q<9+a.v*.45){const dd=b.d-a.d,cl=a.v-b.vf;if(Math.abs(dd)<2.7&&(cl>-1||q<9)){const sd=a.pass||(a.pass=(b.d>0?-1:1));tgt=clamp(b.d+sd*3.1,-HALF+1,HALF-1);a.passT=1.1;if(q<8&&Math.abs(dd)<2.1)vt=Math.min(vt,b.vf-1)}}
    else if(q>-6&&q<=0&&Math.abs(b.d-a.d)<3){const sg=Math.sign(a.d-b.d)||1;tgt=clamp(b.d+sg*2.9,-HALF+1,HALF-1)}}
  a.passT-=dt;if(a.passT<0)a.pass=0;if(!go)vt=0;
  const pv=a.v;a.v+=clamp((vt-a.v)*2.2,-21,a.def.acc*.93*(1-Math.pow(clamp(a.v/(vmax*1.12),0,1),2)))*dt;a.v=Math.max(0,a.v);
  const vd=clamp((tgt-a.d)*1.1,-1,1)*Math.min(4.2,a.v*.16);a.vd+=(vd-a.vd)*Math.min(1,dt*3.2);a.d=clamp(a.d+a.vd*dt,-WALL+1,WALL-1);
  a.prog+=a.v*dt;a.vf=a.v;a.brk=pv>a.v+.05?1:0;a.thr=a.brk?0:1;
  const p=T.at(a.prog,a.d,a.p);a.x=p.x;a.y=p.y;a.z=p.z;a.i=p.i;a.s=p.s;const sl=Math.atan2(a.vd,Math.max(a.v,4));a.kick=(a.kick||0)*Math.exp(-3*dt);a.yaw=Math.atan2(p.tx,p.tz)-sl+p.k*1.2+a.kick;a.st=clamp(-p.k*14,-1,1);a.vx=Math.sin(a.yaw)*a.v;a.vz=Math.cos(a.yaw)*a.v;a.idle=!go;drivetrain(a,dt)}
// Tabrakan antar mobil dalam bingkai lintasan
export function collide(T,cars,pl,onHit){for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j];const q=((b.prog-a.prog+T.L*1.5)%T.L)-T.L/2,dd=b.d-a.d,LN=4.55,WD=2.02;if(Math.abs(q)>=LN||Math.abs(dd)>=WD)continue;
    const pa=a===pl,pb=b===pl,ea=pb?1:pa?0:.5; // pemain tidak pernah digeser paksa
    if(WD-Math.abs(dd)<(LN-Math.abs(q))*.9){const s=Math.sign(dd)||1,e=WD-Math.abs(dd);const va=pa?lat(a):a.vd,vb=pb?lat(b):b.vd,rv=(va-vb)*s;
      if(pa||pb){const P=pa?a:b,A=pa?b:a,sg=pa?-s:s;push(P,sg*e*.5,Math.max(0,rv)*.75*sg);A.d=clamp(A.d-sg*e*.5,-WALL+1,WALL-1);A.vd-=sg*Math.max(0,rv)*.8;A.kick=clamp((A.kick||0)+sg*Math.max(0,rv)*.015,-.35,.35);if(rv>1.5)onHit(rv,a,b)}
      else{a.d-=s*e*ea;b.d+=s*e*(1-ea);if(rv>0){a.vd-=s*rv*.6;b.vd+=s*rv*.6}}}
    else{const s=Math.sign(q)||1,F=s>0?b:a,K=s>0?a:b,rv=K.vf-F.vf,e=LN-Math.abs(q);const sh=(c,x,dv)=>{if(c===pl){const t=c.p;c.x+=t.tx*x;c.z+=t.tz*x;c.vx+=t.tx*dv;c.vz+=t.tz*dv}else{c.prog+=x;c.v=Math.max(0,c.v+dv)}};
      sh(K,-e*(K===pl?.35:.6),rv>0?-rv*.62:0);sh(F,e*(F===pl?.35:.6),rv>0?rv*.55:0);if(rv>2&&(pa||pb))onHit(rv,a,b)}}}
const lat=c=>c.vx*-c.p.tz+c.vz*c.p.tx;
const push=(c,x,dv)=>{const t=c.p;c.x+=-t.tz*x;c.z+=t.tx*x;c.vx+=-t.tz*dv;c.vz+=t.tx*dv};
