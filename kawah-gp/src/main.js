import * as THREE from 'three';
import {U,clamp,lerp,wrapPi} from './util.js';
import {makeTrack,WALL} from './track.js';
import {CARS,PAINTS,buildCar} from './car.js';
import {makeSky,TIMES} from './sky.js';
import {buildWorld} from './world.js';
import {makeRenderer,QUAL} from './render.js';
import {makeFx} from './fx.js';
import {makeAudio} from './audio.js';
import {newCar,place,stepPlayer,stepAI,collide,autopilot} from './sim.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('kawahgp.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('kawahgp.'+k,JSON.stringify(v))}catch{}}};
const coarse=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const OPT={car:CARS.map(c=>[c.id,c.name]),paint:PAINTS.map((p,i)=>[i,p[0]]),mode:[['balap','Balapan'],['waktu','Adu waktu']],time:Object.entries(TIMES).map(([k,v])=>[k,v.name]),wx:[['cerah','Kering'],['basah','Basah'],['hujan','Hujan']],laps:[[1,'1'],[2,'2'],[3,'3'],[5,'5']],lvl:[['santai','Santai'],['sengit','Sengit'],['ganas','Ganas']],q:Object.entries(QUAL).map(([k,v])=>[k,v.name]),mus:[[1,'Nyala'],[0,'Mati']]};
const cfg={car:'garuda',paint:0,mode:'balap',time:'senja',wx:'basah',laps:2,lvl:'sengit',q:coarse?'sedang':'tinggi',mus:1,...store.get('cfg',{})};
for(const k in OPT)if(!OPT[k].some(o=>o[0]===cfg[k]))cfg[k]=OPT[k][0][0];
const fmt=t=>t==null||!isFinite(t)?'–':`${t/60|0}:${(t%60).toFixed(3).padStart(6,'0')}`;
const step=(p,t)=>new Promise(r=>{$('lb').style.width=p+'%';$('lt').textContent=t;setTimeout(r,30)});

async function boot(){
  try{await Promise.all([document.fonts.load('700 40px "Saira Extra Condensed"'),document.fonts.load('500 16px "Saira Semi Condensed"')])}catch{}
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.25,6000);
  let X;try{X=makeRenderer($('c'),scene,cam)}catch{$('lt').textContent='Peramban ini belum mendukung WebGL 2, jadi game tidak bisa dijalankan. Coba Chrome, Edge, Firefox, atau Safari terbaru.';return}
  await step(12,'Menggelar aspal…');const T=makeTrack();
  const sky=makeSky(X.r,scene);
  await step(30,'Menumbuhkan hutan dan gunung…');const W=buildWorld(scene,T,sky);X.noRefl=W.noRefl;
  await step(72,'Merakit mobil…');const fx=makeFx(scene,W.smk,W.noRefl),au=makeAudio();
  const spot=new THREE.SpotLight(0xe4edff,0,95,.52,.65,1.25),pls=[0,1].map(()=>{const p=new THREE.PointLight(0xffc07a,0,26,1.4);scene.add(p);return p});scene.add(spot,spot.target);
  const S={st:'menu',t:0,cam:0,pl:null,cars:[],views:new Map(),shake:0,cy:0,cd:0,inp:{},auto:false,times:[]};
  const names=['Bima','Sekar','Raka','Ayu','Damar','Laras','Jaya'];
  const clearCars=()=>{for(const v of S.views.values())scene.remove(v.root);S.views.clear();S.cars=[]};
  const addCar=(def,col,o)=>{const c=Object.assign(newCar(def),{v:0,vd:0,skill:1,bias:0,laps:[],last:0,near:0,passT:0,skL:[{},{},{},{}]},o),v=buildCar(def,col);scene.add(v.root);S.views.set(c,v);S.cars.push(c);return c};
  const myDef=()=>CARS.find(c=>c.id===cfg.car);
  let ghost=null;
  const GK=()=>'ghost.'+cfg.wx;
  function grid(){clearCars();fx.clear();if(ghost){scene.remove(ghost.v.root);ghost=null}const race=cfg.mode==='balap',n=race?7:0,sk={santai:.86,sengit:.945,ganas:1.0}[cfg.lvl];
    for(let i=0;i<n;i++){const pi=(cfg.paint+1+i)%PAINTS.length;const c=addCar(CARS[(i+1)%3],PAINTS[pi][1],{name:names[i],skill:sk+(.035-.012*i),bias:(i%3-1)*.9});place(T,c,-9-i*8.5,i%2?2.9:-2.9);c.home=c.d}
    S.pl=addCar(myDef(),PAINTS[cfg.paint][1],{name:'Kamu'});place(T,S.pl,-9-n*8.5,n%2?2.9:-2.9);S.cy=S.pl.yaw;
    if(!race){const g=store.get(GK(),null);if(g?.p?.length){const d=CARS.find(c=>c.id===g.car)||CARS[0];ghost={g,v:buildCar(d,0,true),c:newCar(d)};scene.add(ghost.v.root);ghost.v.root.visible=false}}S.rec=[]}
  function showcase(){clearCars();if(ghost){scene.remove(ghost.v.root);ghost=null}fx.clear();S.pl=addCar(myDef(),PAINTS[cfg.paint][1],{name:'Kamu'});place(T,S.pl,-13,-.5);S.pl.st=-.55;S.pl.idle=true}
  function applyWx(){sky.set(cfg.time,cfg.wx==='hujan');W.setTime(sky.cur,cfg.wx==='cerah'?0:1,cfg.wx==='hujan');fx.rain.visible=cfg.wx==='hujan';fx.light.copy(sky.cur.low).lerp(new THREE.Color(1,1,1),.35).multiplyScalar(lerp(.85,.42,sky.cur.night));if(cfg.wx==='hujan')fx.light.multiplyScalar(.6);X.fin.uniforms.uSunC.value.copy(sky.cur.sun)}
  const env=()=>({wet:cfg.wx!=='cerah',rain:cfg.wx==='hujan'});

  // ---------- Menu ----------
  function drawMenu(){document.querySelectorAll('.seg').forEach(s=>{const k=s.dataset.k;s.replaceChildren(...OPT[k].map(([v,l])=>{const b=document.createElement('button');b.id=`o-${k}-${v}`;b.setAttribute('aria-pressed',cfg[k]===v);if(k==='paint'){b.style.backgroundColor='#'+PAINTS[v][1].toString(16).padStart(6,'0');b.setAttribute('aria-label',l);b.title=l}else b.textContent=l;
      b.onclick=()=>{au.start();cfg[k]=v;store.set('cfg',cfg);if(k==='car'||k==='paint')showcase();if(k==='time'||k==='wx')applyWx();if(k==='q')X.setQuality(QUAL[v],sky.sun),applyWx();if(k==='mus')au.mus=!!v;au.beep(520,.06,.1);drawMenu();$(b.id)?.focus()};return b}))});
    const d=myDef();$('cn').textContent=d.name;$('cd').textContent=d.note;$('s1').style.width=(d.vmax-70)/20*100+'%';$('s2').style.width=(d.acc-11)/4*100+'%';$('s3').style.width=(d.grip-.75)/.36*100+'%'}
  const show=(...a)=>['menu','hud','pause','res'].forEach(i=>$(i).hidden=!a.includes(i));
  function toMenu(){S.st='menu';S.auto=false;showcase();show('menu');drawMenu();S.t=0;$('go').focus({preventScroll:true})}
  function start(){au.start();document.activeElement?.blur();grid();S.st='count';S.cd=3.6;S.cdN=4;S.t=0;S.auto=!!S.demo;S.score=0;S.fin=0;$('drift').style.opacity=0;$('drift').textContent='';S.wrong=0;W.start.forEach(m=>m.color.setHex(0x220303));show('hud');$('rank').hidden=cfg.mode!=='balap';$('pt').textContent='/'+S.cars.length;$('pn').parentNode.style.visibility=cfg.mode==='balap'?'':'hidden';camInit=true;last=0;$('bt').textContent=bestTxt()}
  const bestTxt=()=>{const b=store.get('best.'+cfg.wx,null);return b?'Rekor '+fmt(b):''};
  const say=(t,small)=>{const m=$('msg');m.textContent=t;m.className=small?'s':'';void m.offsetWidth;m.classList.add('on')};
  function pause(){if(S.st!=='race'&&S.st!=='count')return;S.prev=S.st;S.st='pause';show('hud','pause');$('pr').focus()}
  function resume(){S.st=S.prev;show('hud');document.activeElement?.blur();last=0}
  $('go').onclick=start;$('pr').onclick=resume;$('px').onclick=start;$('pm').onclick=toMenu;$('ra').onclick=start;$('rm').onclick=toMenu;$('tP').onclick=pause;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',()=>{for(const k in K)K[k]=0});

  // ---------- Kendali ----------
  const K={},touch={L:0,R:0,G:0,B:0,N:0,D:0};let useTouch=coarse;
  const reset=()=>{if(S.st!=='race')return;const p=S.pl;place(T,p,p.prog,0);S.cy=p.yaw};
  addEventListener('keydown',e=>{const c=e.code;if(S.st!=='menu'&&S.st!=='done'&&/^(Arrow|Space)/.test(c)&&S.st!=='pause')e.preventDefault();if(e.repeat){return}K[c]=1;
    if(c==='KeyC'&&S.st!=='menu')S.cam=(S.cam+1)%4;if(c==='KeyR')reset();if(c==='Escape'||c==='KeyP')S.st==='pause'?resume():pause()});
  addEventListener('keyup',e=>{K[e.code]=0});
  for(const k in touch){const b=$('t'+k),f=v=>e=>{e.preventDefault();touch[k]=v;b.classList.toggle('on',!!v);au.start()};b.addEventListener('pointerdown',e=>{b.setPointerCapture?.(e.pointerId);f(1)(e)});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,f(0))}
  addEventListener('contextmenu',e=>e.preventDefault());
  let pad=null,pb=[];
  const rumble=(a,b,ms)=>{try{pad?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:clamp(a,0,1),weakMagnitude:clamp(b,0,1)})}catch{}};
  function readInput(){const i=S.inp;pad=null;try{for(const g of navigator.getGamepads?.()||[])if(g?.connected){pad=g;break}}catch{}
    i.steer=(K.KeyD||K.ArrowRight||touch.R?1:0)-(K.KeyA||K.ArrowLeft||touch.L?1:0);i.thr=K.KeyW||K.ArrowUp||touch.G?1:0;i.brk=K.KeyS||K.ArrowDown||touch.B?1:0;i.hb=!!(K.Space||touch.D);i.nos=!!(K.ShiftLeft||K.ShiftRight||touch.N);
    if(pad){const a=pad.axes[0]||0,b=n=>pad.buttons[n]?.value||0,ed=n=>{const v=b(n)>.5,r=v&&!pb[n];pb[n]=v;return r};if(Math.abs(a)>.09)i.steer=Math.sign(a)*Math.pow((Math.abs(a)-.09)/.91,1.4);i.steer=clamp(i.steer+b(15)-b(14),-1,1);i.thr=Math.max(i.thr,b(7));i.brk=Math.max(i.brk,b(6));i.hb=i.hb||b(1)>.5||b(5)>.5;i.nos=i.nos||b(0)>.5;
      const m=ed(3),o=ed(9),r=ed(2),x=ed(0);if(m&&S.st!=='menu')S.cam=(S.cam+1)%4;if(r)reset();if(o){if(S.st==='menu')start();else S.st==='pause'?resume():pause()}if(x&&S.st==='pause')resume()}return i}

  // ---------- Tampilan mobil ----------
  const f=V(),n=V(),r=V(),M=new THREE.Matrix4();
  function pose(c,v,dt){const p=c.p,sx=Math.sin(c.yaw),sz=Math.cos(c.yaw);n.set(-p.g*p.tx+p.bank*p.tz,1,-p.g*p.tz-p.bank*p.tx).normalize();f.set(sx,0,sz).addScaledVector(n,-(sx*n.x+sz*n.z)).normalize();r.crossVectors(n,f);M.makeBasis(r,n,f);v.root.quaternion.setFromRotationMatrix(M);v.root.position.set(c.x,c.y,c.z);
    const lt=clamp((c.yr||0)*c.vf*.0022,-.05,.05),pt=clamp((c.brk?.022:0)-(c.thr?.012:0),-.03,.03);v.rl=lerp(v.rl||0,c===S.pl?lt:c.p.k*c.vf*c.vf*.0011,Math.min(1,dt*7));v.pt=lerp(v.pt||0,pt*Math.min(1,c.vf/15),Math.min(1,dt*7));v.body.rotation.set(v.pt,0,-v.rl);const j=c.off?Math.sin(c.spin*3)*.02:Math.sin(c.spin*1.1)*.0025;v.body.position.y=j*Math.min(1,c.vf/10);
    v.wheels.forEach((w,i)=>{if(i<2)w.piv.rotation.y=-c.st*.42*(w.piv.scale.x<0?1:1);w.spin.rotation.x=c.spin%6.283});
    if(!v.hg)return;const nt=U.uNight.value,on=nt>.1;v.head.color.setRGB(1,1.05,1.15).multiplyScalar(on?7:2.6);const b=c.brk>0;v.tail.color.setRGB(1,.05,.02).multiplyScalar(b?9:on?3:1.1);t1.subVectors(cam.position,v.root.position);const D=t1.length(),fc=t1.dot(f)/(D||1),nr=clamp((D-3)/5,0,1);v.hg.forEach(s=>s.material.opacity=(on?.5:.06)*nr*clamp(fc*2.5,0,1));v.tg.forEach(s=>s.material.opacity=(b?.8:on?.35:0)*nr*clamp(-fc*2.5,0,1));
    v.flames.forEach((q,i)=>{q.visible=!!c.nosOn;if(c.nosOn)q.scale.set(1,1,.7+Math.random()*.7)})}
  function effects(c,dt){const sl=c===S.pl?Math.abs(c.vr):0,wet=cfg.wx!=='cerah',sp=c.vf,rx=-Math.cos(c.yaw),rz=Math.sin(c.yaw),fx0=Math.sin(c.yaw),fz=Math.cos(c.yaw);const near=c===S.pl||Math.hypot(c.x-S.pl.x,c.z-S.pl.z)<70;if(!near)return;
    const skid=c===S.pl&&(sl>4.5||(c.brk>.5&&sp>12&&S.inp.hb)||(c.thr>.9&&sp<9&&sp>.6));
    for(let i=0;i<4;i++){const s=i%2?1:-1,fr=i<2,x=c.x+rx*s*.84+fx0*(fr?1.36:-1.34),z=c.z+rz*s*.84+fz*(fr?1.36:-1.34);
      if(c===S.pl)fx.skid(c.skL[i],x,c.y+.012+(x-c.x)*c.p.g*c.p.tx+(z-c.z)*c.p.g*c.p.tz,z,rx,rz,skid&&!c.off&&(!fr||c.brk>.5)?(wet?.25:.6):0);
      if(fr)continue;if(skid&&!wet&&!c.off&&Math.random()<dt*42)fx.smoke(x,c.y+.15,z,c.vx,c.vz,clamp(sl*.035,.12,.4));if(c.off&&sp>5&&Math.random()<dt*30)fx.dust(x,c.y+.1,z,c.vx,c.vz);
      if(wet&&!c.off&&sp>16&&Math.random()<dt*sp*.55)fx.spray(x-fx0*.5,c.y+.12,z-fz*.5,c.vx,c.vz,clamp(sp*.0021,.03,.16)*(cfg.wx==='hujan'?1.5:1))}}

  // ---------- Kamera ----------
  let camInit=true;const cp=V(),cl=V(),t1=V(),t2=V();
  function camera(dt){const c=S.pl,sp=Math.abs(c.vf);let fov=56;
    if(S.st==='menu'){const w=innerWidth,h=innerHeight,a=c.yaw+.62+(calm?0:Math.sin(S.t*.13)*.55),d=w<h?8.4:6.3;cp.set(c.x+Math.sin(a)*d,c.y+1.15+Math.sin(S.t*.09)*.3,c.z+Math.cos(a)*d);const o=w<760?0:1.75;cl.set(c.x,c.y+(w<760?-.9:.35),c.z);cam.position.copy(cp);cam.lookAt(cl);if(o){t1.set(1,0,0).applyQuaternion(cam.quaternion);cam.position.addScaledVector(t1,-o)}cam.fov=w<h?48:40;cam.updateProjectionMatrix();return}
    if(S.st==='done'||S.fin){const k=(S.t/7|0)%3,tt=S.t%7;if(k===0){const a=c.yaw+2.3+tt*.2;cp.set(c.x+Math.sin(a)*6.5,c.y+1.3,c.z+Math.cos(a)*6.5)}else if(k===1){if(S.tvk!==(S.t/7|0)){S.tvk=S.t/7|0;const o=T.at(c.s+85,(T.at(c.s+85,0,{}).k>0?-1:1)*9.6,{});S.tv=V(o.x,o.y+1.1,o.z)}cp.copy(S.tv||cp)}else{const a=c.yaw+.5;cp.set(c.x+Math.sin(a)*5,c.y+.75,c.z+Math.cos(a)*5)}
      cam.position.copy(cp);cl.set(c.x,c.y+.7,c.z);cam.lookAt(cl);const D=cp.distanceTo(cl);cam.fov=clamp(55-D*.35,24,55);cam.updateProjectionMatrix();return}
    const va=sp>6?Math.atan2(c.vx,c.vz):c.yaw,fwd=c.vf>-1;let ty=c.yaw+(fwd&&sp>6?clamp(wrapPi(va-c.yaw),-.7,.7)*.62:0);const back=K.KeyB;S.cy+=wrapPi(ty-S.cy)*Math.min(1,dt*(camInit?999:6.5));const a=S.cy+(back?Math.PI:0),sx=Math.sin(a),sz=Math.cos(a);
    n.set(0,1,0).applyQuaternion(S.views.get(c).root.quaternion);const kk=sp/85;S.nz=lerp(S.nz||0,c.nosOn?1:0,Math.min(1,dt*4));const g=c.p.g*(sx*c.p.tx+sz*c.p.tz);
    const mode=S.cam;
    if(mode<2){const D=(mode?7.6:5.35)+kk*.55+S.nz*.7,H=mode?2.5:1.62;cp.set(c.x-sx*D,c.y+H-g*D*.75,c.z-sz*D);cl.set(c.x+sx*7,c.y+.95+g*7,c.z+sz*7);fov=57+kk*15+S.nz*10}
    else{const v=S.views.get(c),hood=mode===2;cp.set(0,hood?1.13:.55,hood?.75:2.55).applyQuaternion(v.root.quaternion).add(v.root.position);const q=back?-1:1;cl.set(0,hood?1.02:.55,20*q).applyQuaternion(v.root.quaternion).add(v.root.position);fov=64+kk*12+S.nz*9}
    S.shake*=Math.exp(-5*dt);const sh=calm?0:S.shake+(c.off?.03*Math.min(1,sp/20):0)+S.nz*.012+kk*kk*.006;cam.position.copy(cp);cam.position.x+=(Math.random()-.5)*sh;cam.position.y+=(Math.random()-.5)*sh;cam.position.z+=(Math.random()-.5)*sh;cam.lookAt(cl);if(mode<2)cam.rotateZ(clamp(c.yr*.045,-.035,.035));
    if(innerWidth<innerHeight)fov+=14;cam.fov=camInit?fov:lerp(cam.fov,fov,Math.min(1,dt*6));cam.updateProjectionMatrix();camInit=false}

  // ---------- HUD ----------
  const map=$('map'),mc=map.getContext('2d');let ms=0,mp=null;
  function drawMap(){const w=map.clientWidth,d=Math.min(2,devicePixelRatio||1);if(!w)return;if(ms!==w){ms=w;map.width=map.height=w*d;mp=new Path2D();const k=w/1560;for(let i=0;i<T.N;i+=6)mp.lineTo((T.x[i]+780)*k,(T.z[i]+780)*k);mp.closePath()}const k=ms/1560;mc.setTransform(d,0,0,d,0,0);mc.clearRect(0,0,ms,ms);mc.lineJoin='round';mc.strokeStyle='rgba(24,14,14,.8)';mc.lineWidth=8;mc.stroke(mp);mc.strokeStyle='#fff8ef';mc.lineWidth=3.2;mc.stroke(mp);
    const dot=(x,z,r,c)=>{mc.beginPath();mc.arc((x+780)*k,(z+780)*k,r,0,7);mc.fillStyle=c;mc.fill();mc.lineWidth=1.5;mc.strokeStyle='#1d1214';mc.stroke()};if(ghost?.v.root.visible)dot(ghost.c.x,ghost.c.z,4,'#4fe3d4');for(const c of S.cars)if(c!==S.pl)dot(c.x,c.z,4,'#e3d3c4');dot(S.pl.x,S.pl.z,6,'#ff4a1c')}
  let ht=0,rows=[];
  const order=()=>[...S.cars].sort((a,b)=>(a.done&&b.done)?a.done-b.done:a.done?-1:b.done?1:b.prog-a.prog);
  function hud(dt){const c=S.pl;$('sp').textContent=Math.round(Math.abs(c.vf)*3.6);$('ga').setAttribute('stroke-dasharray',(c.rpm*100).toFixed(1)+' 100');$('ga').setAttribute('stroke',c.rpm>.93?'#ff4a1c':'#fff8ef');$('gr').textContent=c.vf<-.5?'R':c.gear;$('nb').setAttribute('width',(252*c.nos).toFixed(0));
    $('drift').style.opacity=c.drift&&c.score>40?1:0;if(c.drift)$('drift').textContent='Drift '+Math.round(c.score);else if(c.score&&!c.drift){S.score=Math.max(S.score,c.score);c.score=0}
    $('tm').textContent=fmt(S.st==='count'?0:S.lt);if((ht-=dt)>0)return;ht=.12;const o=order(),i=o.indexOf(c);$('pn').textContent=i+1;const lp=clamp(Math.floor(c.prog/T.L)+1,1,999);$('lap').textContent=cfg.mode==='balap'?`Lap ${Math.min(lp,cfg.laps)}/${cfg.laps}`:`Lap ${lp}`;
    if(cfg.mode==='balap'){const R=$('rank');while(R.children.length<o.length){const l=document.createElement('li');l.append(...[0,0,0].map(()=>document.createElement('span')));R.append(l)}o.forEach((q,j)=>{const l=R.children[j],g=(c.prog-q.prog)/Math.max(18,q===c?1:Math.max(c.vf,q.vf));l.className=q===c?'me':'';l.children[0].textContent=j+1;l.children[1].textContent=q.name;l.children[2].textContent=q===c||S.st==='count'?'':(g>0?'+':'−')+Math.abs(g).toFixed(1)})}
    drawMap();useTouch!==!$('touch').hidden&&($('touch').hidden=!useTouch,document.body.classList.toggle('touch',useTouch))}
  addEventListener('touchstart',()=>useTouch=true,{passive:true});

  function lapCheck(c){const l=Math.floor(c.prog/T.L);if(l>c.last){c.last=l;if(l<1)return;const t=S.rt-(c.t0||0);c.t0=S.rt;c.laps.push(t);
      if(c===S.pl){S.lt=0;const kb='best.'+cfg.wx,b=store.get(kb,null),rec=!S.demo&&(!b||t<b);if(rec)store.set(kb,t);if(cfg.mode==='waktu'&&rec){store.set(GK(),{car:cfg.car,t,p:S.rec});}
        if(cfg.mode==='waktu'){const g=store.get(GK(),null);if(rec&&g?.p){if(ghost)scene.remove(ghost.v.root);ghost={g,v:buildCar(myDef(),0,true),c:newCar(myDef())};scene.add(ghost.v.root)}S.rec=[]}
        $('bt').textContent=bestTxt();if(cfg.mode==='waktu'||l<cfg.laps)say(rec?'Rekor baru '+fmt(t):cfg.mode==='balap'&&l===cfg.laps-1?'Lap terakhir':'Lap '+fmt(t),1);au.beep(880,.25)}
      if(cfg.mode==='balap'&&l>=cfg.laps&&!c.done){c.done=S.rt;if(c===S.pl)finish()}}}
  function finish(){S.fin=1;S.auto=true;S.t=0;S.tvk=-1;const o=order(),i=o.indexOf(S.pl);say(i===0?'Juara!':'Finis P'+(i+1));setTimeout(()=>{if(S.fin&&S.st==='race'){S.st='done';results(o);show('res');$('ra').focus()}},2600)}
  function results(o){const i=o.indexOf(S.pl);$('rh').textContent=i===0?'Juara pertama':i<3?`Podium, posisi ${i+1}`:`Finis di posisi ${i+1}`;$('rp').textContent=`Laju puncak ${Math.round(S.top*3.6)} km/jam. Drift terbaik ${Math.round(S.score)} poin.`;
    $('rb').replaceChildren(...o.map((c,j)=>{const r=document.createElement('tr');if(c===S.pl)r.className='me';const est=c.done||S.rt+(cfg.laps*T.L-c.prog)/62;const g=j===0?fmt(est):'+'+Math.max(.001,est-(o[0].done||est)).toFixed(3);for(const x of[j+1,c.name,g,c.laps.length?fmt(Math.min(...c.laps)):'–']){const d=document.createElement('td');d.textContent=x;r.append(d)}return r}))}
  S.top=0;S.lt=0;S.rt=0;

  // ---------- Simulasi ----------
  function sim(dt,go){const c=S.pl,e=env();let i=S.auto?autopilot(T,c):S.inp;if(!go){i={steer:i.steer,thr:0,brk:0,hb:false,nos:false};c.idle=true}
    if(go){S.rt+=dt;S.lt+=dt}
    // Slipstream
    c.slip=0;for(const o of S.cars)if(o!==c){const q=((o.prog-c.prog+T.L*1.5)%T.L)-T.L/2;if(q>5&&q<26&&Math.abs(o.d-c.d)<1.7)c.slip=1}
    stepPlayer(T,c,go?i:{...i,steer:i.steer},dt,{...e,idle:!go});if(!go){c.vx=c.vz=0;c.thr=S.auto?0:S.inp.thr;c.rpm=lerp(c.rpm,.12+c.thr*.8,Math.min(1,dt*6))}
    for(const a of S.cars)if(a!==c)stepAI(T,a,S.cars,c,dt,e,go);if(go)collide(T,S.cars,c,(v,a,b)=>{S.shake=Math.min(.35,v*.03);au.thud(v*.08);rumble(v*.1,v*.08,160);fx.sparks((a.x+b.x)/2,(a.y+b.y)/2+.3,(a.z+b.z)/2,c.vx,c.vz,Math.min(22,4+v*1.5|0))});
    if(c.hit>1.2){S.shake=Math.max(S.shake,Math.min(.4,c.hit*.03));if(c.hit>3){au.thud(c.hit*.07);rumble(c.hit*.08,.5,200)}const sg=Math.sign(c.d);fx.sparks(c.x-c.p.tz*sg*.95,c.y+.3,c.z+c.p.tx*sg*.95,c.vx,c.vz,Math.min(24,3+c.hit|0))}
    if(go)for(const a of S.cars)lapCheck(a);S.top=Math.max(S.top,c.vf);
    const al=Math.sin(c.yaw)*c.p.tx+Math.cos(c.yaw)*c.p.tz;S.wrong=al<-.35&&c.vf>4?S.wrong+dt:0;if(S.wrong>1.2){S.wrong=-1.5;say('Salah arah',1)}}
  let recT=0;const up=V(),pp=V();
  function frame(dt){U.uTime.value+=dt;S.t+=dt;readInput();const c=S.pl;
    if(S.st==='count'){S.cd-=dt;const q=Math.ceil(S.cd);if(q<S.cdN&&q>=1&&q<=3){S.cdN=q;say(q);au.beep(440,.2);W.start.forEach((m,i)=>i<=(3-q)*2&&m.color.setRGB(8,.3,.15))}if(S.cd<=0){S.st='race';S.rt=S.lt=S.top=0;say('Gas!');au.beep(880,.5);W.start.forEach(m=>m.color.setRGB(.2,6,.8));S.cars.forEach(k=>k.idle=false)}}
    if(S.st!=='pause'&&S.st!=='menu'){const go=S.st!=='count',N=Math.max(1,Math.ceil(dt*120));for(let i=0;i<N;i++)sim(dt/N,go);
      if(cfg.mode==='waktu'&&S.st==='race'){if((recT+=dt)>.1){recT=0;if(S.rec.length<3000)S.rec.push(+S.lt.toFixed(2),+c.x.toFixed(2),+c.z.toFixed(2),+c.yaw.toFixed(3))}
        if(ghost){const p=ghost.g.p,g=ghost.c,m=p.length/4;let i=clamp(Math.floor(S.lt*10)-2,0,m-2);while(i>0&&p[i*4]>S.lt)i--;while(i<m-2&&p[i*4+4]<S.lt)i++;const u=clamp((S.lt-p[i*4])/((p[i*4+4]-p[i*4])||1),0,1);ghost.v.root.visible=c.last>=0&&S.lt<ghost.g.t;g.x=lerp(p[i*4+1],p[i*4+5],u);g.z=lerp(p[i*4+2],p[i*4+6],u);g.yaw=p[i*4+3]+wrapPi(p[i*4+7]-p[i*4+3])*u;const o=T.project(g.x,g.z,-1,g.p);g.y=o.y;pose(g,ghost.v,dt)}}
      for(const a of S.cars)effects(a,dt)}
    for(const[k,v]of S.views)pose(k,v,S.st==='pause'?0:dt);camera(dt);if(S.st!=='pause')fx.update(dt);W.update(dt);
    // Cahaya mengikuti pemain
    const t=sky.cur,nt=U.uNight.value;sky.sun.target.position.set(c.x+Math.sin(S.cy)*22,c.y,c.z+Math.cos(S.cy)*22);if(S.st==='menu')sky.sun.target.position.set(c.x,c.y,c.z);const tx=2*X.q.range/X.q.shadow*2;sky.sun.target.position.x=Math.round(sky.sun.target.position.x/tx)*tx;sky.sun.target.position.z=Math.round(sky.sun.target.position.z/tx)*tx;sky.sun.position.copy(sky.sun.target.position).addScaledVector(t.dir,220);
    const tun=T.inTun(T.project(cam.position.x,cam.position.z,c.i,S.cq??={}).i)&&S.st!=='menu';S.tu=lerp(S.tu||0,tun?1:0,Math.min(1,dt*3));scene.environmentIntensity=sky.envI*lerp(1,.45,S.tu);sky.hemi.intensity=t.hemi*lerp(1,.5,S.tu);
    up.set(0,1,0).applyQuaternion(S.views.get(c).root.quaternion);f.set(0,0,1).applyQuaternion(S.views.get(c).root.quaternion);spot.position.set(c.x,c.y+.75,c.z).addScaledVector(f,2.2);spot.target.position.copy(spot.position).addScaledVector(f,20).addScaledVector(up,-1.0);spot.intensity=nt>.4?190*nt:0;
    let b=[1e9,1e9],bl=[null,null];for(const l of W.lamps){const d=(l.x-c.x)**2+(l.z-c.z)**2;if(d<b[0]){b[1]=b[0];bl[1]=bl[0];b[0]=d;bl[0]=l}else if(d<b[1]){b[1]=d;bl[1]=l}}pls.forEach((p,i)=>{p.position.copy(bl[i]);p.intensity=Math.max(nt*nt,S.tu*.8)*60*clamp(1.35-Math.sqrt(b[i])/40,0,1)});
    const u=X.fin.uniforms,kk=clamp(Math.abs(c.vf)/90,0,1);u.uBlur.value=calm||S.st==='menu'||S.fin?0:kk*kk*.13+(S.nz||0)*.07;u.uNos.value=S.st==='menu'?0:S.nz||0;u.uT.value=U.uTime.value%10;u.uExp.value=t.exp*lerp(1,1.35,S.tu);
    pp.copy(cam.position).addScaledVector(t.dir,1000).project(cam);cam.getWorldDirection(up);const vis=up.dot(t.dir)>.1&&cfg.wx!=='hujan'?clamp(1.5-Math.max(Math.abs(pp.x),Math.abs(pp.y)),0,1):0;u.uSunP.value.set(pp.x*.5+.5,pp.y*.5+.5,vis*(1-t.night*.8)*(1-S.tu*.6));
    fx.m.uniforms.uH.value=X.r.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));fx.rain.material.uniforms.uV.value.set(c.vx,0,c.vz).multiplyScalar(S.st==='menu'?0:.35);if(S.tu>.5&&cfg.wx==='hujan')fx.rain.visible=false;else fx.rain.visible=cfg.wx==='hujan';
    if(S.st!=='menu')hud(dt);if(S.st==='done'&&(S.rf=(S.rf||0)+dt)>1){S.rf=0;results(order())}
    let nr=0,nq=.5;for(const a of S.cars)if(a!==c){const d=Math.hypot(a.x-c.x,a.z-c.z),k=clamp(1-d/34,0,1);if(k>nr){nr=k;nq=a.rpm}}
    au.update({pause:S.st==='pause',menu:S.st==='menu',rpm:c.rpm,thr:c.thr||0,speed:Math.abs(c.vf),slip:clamp((Math.abs(c.vr)-3.5)*.12,0,1),off:c.off,nos:c.nosOn,wet:cfg.wx!=='cerah',rain:cfg.wx==='hujan',near:nr,nearRpm:nq});
    up.set(-c.p.g*c.p.tx+c.p.bank*c.p.tz,1,-c.p.g*c.p.tz-c.p.bank*c.p.tx).normalize();const rq=T.at(c.s,0,S.rq??={});X.render(dt,pp.set(rq.x,rq.y,rq.z),up)}
  await step(88,'Memanaskan ban…');
  au.mus=!!cfg.mus;X.setQuality(QUAL[cfg.q],sky.sun);applyWx();showcase();addEventListener('resize',X.size);
  let last=0;$('lb').style.width='100%';frame(.016);$('load').hidden=true;toMenu();
  const loop=now=>{requestAnimationFrame(loop);if(window.__hold)return;const dt=last?Math.min(.05,(now-last)/1000):.016;if(last)X.adapt((now-last)/1000);last=now;if(document.hidden)return;frame(dt)};requestAnimationFrame(loop);
  if(location.hash==='#uji')window.__k={V,S,T,X,W,cfg,frame,start,toMenu,sim,applyWx,showcase,grid,cam,fx,drawMenu,pause,hud};
}
boot().catch(e=>{console.error(e);$('lt').textContent='Gagal memuat: '+e.message});
