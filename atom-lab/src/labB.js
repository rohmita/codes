// ===== 3. Model Rutherford: hamburan partikel alfa =====
LABS.push((()=>{
const def=()=>({model:'R',tgt:'Au',E:1,stream:false,queue:0,qt:0,parts:[],dead:[],bounces:[],cnt:{}});const st=def();
const Z={Au:79,Al:13};
const L={id:'rutherford',name:'Model atom Rutherford',short:'Rutherford',sub:'Partikel alfa ditembakkan ke lempeng logam tipis',col:'pink',lvl:'Fase E · SMA 10',
 card:'Tembakkan partikel alfa ke lempeng emas. Bandingkan hasilnya bila atom seperti roti kismis atau berinti kecil padat.',
 an:['Atom dibayangkan pejal dan penuh; inti dikira besar; hasil percobaan tidak dikaitkan dengan model yang diuji.','Partikel alfa melewati atom-atom lempeng tipis. Model Thomson dan Rutherford dapat ditukar, begitu pula logam emas dan aluminium.','Hampir semua partikel lurus (atom banyak ruang kosong), sedikit dibelokkan, sangat jarang memantul: muatan positif terpusat di inti kecil. Model Thomson tidak pernah memantulkan.'],
 hint:'Tekan Tembak atau spasi; nyalakan Terus untuk aliran',st,live:true};
let G={};
const key=()=>st.model+'-'+st.tgt;
const C3=()=>st.cnt[key()]||(st.cnt[key()]=[0,0,0]);
function geo(){const Hf=H-84,Ra=clamp(Math.min(Hf/8,W/14),18,46),rows=Math.max(3,Math.floor(Hf/(2*Ra))),top=(Hf-rows*2*Ra)/2+6,xc=W*.5;
 const atoms=[];for(let c=0;c<2;c++)for(let r=0;r<rows+(c?-1:0);r++){const r0=rng(c*31+r*7+1);atoms.push({x:xc+(c-.5)*Ra*1.75,y:top+Ra+r*2*Ra+(c?Ra:0),e:Array.from({length:6},()=>[r0()*TAU,.45+r0()*.45])})}
 G={Hf,Ra,atoms,top,bot:top+rows*2*Ra}}
L.layout=()=>{geo();st.parts=[];st.dead=[];st.bounces=[]};
L.enter=()=>geo();
function spawn(){if(!G.atoms)geo();if(st.parts.length>80)return false;st.parts.push({x:-4,y:G.top+4+R()*(G.bot-G.top-8),vx:260,vy:0,tr:[]})}
function force(p){const K=.5*260*260*(3/st.E)*(Z[st.tgt]/79),Ra=G.Ra,Ra3=Ra**3;let fx=0,fy=0,rmin=1e9;
 for(const a of G.atoms){const dx=p.x-a.x,dy=p.y-a.y,r2=dx*dx+dy*dy;if(r2>=Ra*Ra){rmin=Math.min(rmin,Math.sqrt(r2));continue}const r=Math.max(.8,Math.sqrt(r2));rmin=Math.min(rmin,r);
  const f=st.model==='R'?K*(1/(r*r)-r/Ra3):K*r/Ra3;fx+=f*dx/r;fy+=f*dy/r}return[fx,fy,rmin]}
function step(p,T){let t=0,guard=0;while(t<T&&guard++<6000){const[fx,fy,rm]=force(p);const h=Math.min(T-t,st.model==='R'?(rm<8?.00003:rm<26?.0002:.002):.002);p.vx+=fx*h;p.vy+=fy*h;p.x+=p.vx*h;p.y+=p.vy*h;t+=h;
 const l=p.tr[p.tr.length-1];if(!l||Math.hypot(l[0]-p.x,l[1]-p.y)>2.5){p.tr.push([p.x,p.y]);if(p.tr.length>500)p.tr.shift()}}}
L.panel=()=>sec('Model yang diuji',ctlSeg('model',[['T','Thomson (roti kismis)'],['R','Rutherford (berinti)']],'Model atom'))+sec('Lempeng & partikel',ctlSeg('tgt',[['Au','Emas (Z = 79)'],['Al','Aluminium (Z = 13)']],'Logam lempeng')+ctlRange('E','Energi partikel α',1,3,.5));
L.out={E:v=>'× '+fmtA(v,1)};
L.set=k=>{st.parts=[];st.dead=[];st.bounces=[];st.queue=0};
L.bar=()=>chipA('one','Tembak 1','go')+chipA('fifty','Tembak 50')+chipT('stream','Terus')+chipA('clr','Ulang hitungan');
L.act={one:spawn,fifty:()=>{st.queue+=50},clr:()=>{st.cnt[key()]=[0,0,0];st.dead=[];st.bounces=[]},reset:()=>{Object.assign(st,def());geo()}};
L.space=()=>{spawn();refresh()};
L.leave=()=>{st.stream=false;st.queue=0};
L.tick=dt=>{st.qt+=dt;const rate=st.queue>0?.05:st.stream?.12:1e9;while(st.qt>rate){st.qt-=rate;if(st.queue>0){if(spawn()!==false)st.queue--}else spawn()}if(st.qt>1)st.qt=0;
 const T=dt*(RM.matches?2:1);st.parts.forEach(p=>step(p,T));
 st.parts=st.parts.filter(p=>{if(p.x<-6||p.x>W+6||p.y<-6||p.y>G.Hf+6){const th=Math.atan2(Math.abs(p.vy),p.vx)*180/Math.PI,b=th<10?0:th<90?1:2;C3()[b]++;p.b=b;p.life=b===2?5:1.2;st.dead.push(p);if(b===2){st.bounces.push(p.tr);if(st.bounces.length>6)st.bounces.shift()}return false}return true});
 st.dead.forEach(p=>p.life-=dt);st.dead=st.dead.filter(p=>p.life>0).slice(-120);return true};
const tot=c=>c[0]+c[1]+c[2];
L.rows=()=>{const c=C3(),n=tot(c),pc=i=>n?` (${fmtA(c[i]/n*100,1)}%)`:'';return[['Model',st.model==='R'?'Rutherford':'Thomson'],['Lempeng',st.tgt==='Au'?'Emas':'Aluminium'],['Partikel ditembakkan',fmt(n)],['Tembus lurus (< 10°)',fmt(c[0])+pc(0)],['Dibelokkan (10°–90°)',fmt(c[1])+pc(1)],['Dipantulkan (> 90°)',fmt(c[2])+pc(2),1]]};
const has=(k,n)=>st.cnt[k]&&tot(st.cnt[k])>=n;
L.missions=[
 {t:'Tembakkan 100 partikel dengan model Rutherford. Berapa yang lurus?',ok:()=>has('R-Au',100)||has('R-Al',100)},
 {t:'Ganti ke model Thomson dan tembak 100. Adakah yang memantul?',ok:()=>has('T-Au',100)||has('T-Al',100)},
 {t:'Temukan partikel yang dipantulkan balik lebih dari 90°.',ok:()=>Object.entries(st.cnt).some(([k,c])=>k[0]==='R'&&c[2]>0)},
 {t:'Bandingkan emas dan aluminium (masing-masing 50 partikel, model Rutherford).',ok:()=>has('R-Au',50)&&has('R-Al',50)}];
L.note='<b>Hampir semua partikel alfa menembus lurus</b>: sebagian besar atom adalah ruang kosong. Sedikit yang dibelokkan dan sangat jarang yang memantul balik, jadi muatan positif dan hampir seluruh massa atom terpusat di inti yang sangat kecil. Model Thomson tidak bisa memantulkan partikel. Kelemahan model Rutherford: elektron yang mengelilingi inti seharusnya kehilangan energi dan jatuh ke inti. (Inti di layar diperbesar ribuan kali.)';
L.draw=(g,W,H)=>{if(!G.atoms)geo();const{Ra,atoms,Hf}=G;
 // lempeng
 g.fillStyle=alpha(st.tgt==='Au'?C.amber:C.mute,.05);g.fillRect(W*.5-Ra*1.9,0,Ra*3.8,Hf);
 atoms.forEach(a=>{if(st.model==='T'){disc(g,a.x,a.y,Ra-1,alpha(C.pink,.22),alpha(C.pink,.5),1);a.e.forEach(([t,d])=>disc(g,a.x+Math.cos(t)*d*Ra*.8,a.y+Math.sin(t)*d*Ra*.8,2.4,C.sky))}
  else{disc(g,a.x,a.y,Ra-1,null,alpha(C.ink,.12),1);a.e.forEach(([t,d])=>disc(g,a.x+Math.cos(t)*d*Ra,a.y+Math.sin(t)*d*Ra,1.8,alpha(C.sky,.8)));const gr=g.createRadialGradient(a.x,a.y,0,a.x,a.y,7);gr.addColorStop(0,alpha(C.amber,.8));gr.addColorStop(1,alpha(C.amber,0));g.fillStyle=gr;g.fillRect(a.x-7,a.y-7,14,14);disc(g,a.x,a.y,2.4,C.amber)}});
 const tr=(t,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();t.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
 st.bounces.forEach(t=>tr(t,alpha(C.pink,.85),2));
 st.dead.forEach(p=>{if(p.b!==2)tr(p.tr,alpha(p.b?C.violet:C.green,Math.min(.6,p.life*.5)),1.2)});
 st.parts.forEach(p=>{tr(p.tr,alpha(C.green,.6),1.4);disc(g,p.x,p.y,3.2,C.green)});
 T(g,'partikel α →',10,14,{a:'left',c:C.green,w:800,s:13});T(g,st.model==='R'?'inti diperbesar ribuan kali':'muatan positif tersebar merata',W-10,14,{a:'right',s:12});
 // diagram hasil
 const c=C3(),n=Math.max(1,tot(c)),y0=Hf+10,bw=W-40,lab=['tembus lurus','dibelokkan','dipantulkan'],cols=[C.green,C.violet,C.pink],lw=Math.min(110,W*.25);
 lab.forEach((t,i)=>{const y=y0+i*22+8;T(g,t,20,y,{a:'left',c:cols[i],w:700,s:12.5});rr(g,20+lw,y-6,bw-lw-60,12,6);g.fillStyle=alpha(C.ink,.07);g.fill();const w=(bw-lw-60)*c[i]/n;if(c[i]){rr(g,20+lw,y-6,Math.max(w,6),12,6);g.fillStyle=cols[i];g.fill()}T(g,fmt(c[i]),W-20,y,{a:'right',c:C.ink,w:800,s:13})})};
L.pv=(g,w,h)=>{for(let r=0;r<4;r++)for(let c=0;c<2;c++){const x=w/2+(c-.5)*30,y=22+r*34+(c?17:0);disc(g,x,y,16,null,alpha(C.ink,.15),1);disc(g,x,y,2.5,C.amber)}g.strokeStyle=C.green;g.lineWidth=1.6;for(let i=0;i<6;i++){const y=20+i*24;g.beginPath();g.moveTo(10,y);g.lineTo(w-10,y+(i===2?8:0));g.stroke()}g.strokeStyle=C.pink;g.lineWidth=2;g.beginPath();g.moveTo(10,90);g.lineTo(w/2-15,90);g.lineTo(20,40);g.stroke()};
return L})());

// ===== 4. Model Bohr: tingkat energi & spektrum hidrogen =====
LABS.push((()=>{
const En=n=>-13.6/(n*n),NM=6;
const SER=['','Lyman','Balmer','Paschen','Brackett','Pfund'];
function wl2rgb(l){let r=0,g_=0,b=0;if(l<440){r=-(l-440)/60;b=1}else if(l<490){g_=(l-440)/50;b=1}else if(l<510){g_=1;b=-(l-510)/20}else if(l<580){r=(l-510)/70;g_=1}else if(l<645){r=1;g_=-(l-645)/65}else r=1;const f=l<420?.3+.7*(l-380)/40:l>700?.3+.7*(750-l)/50:1;return`rgb(${[r,g_,b].map(v=>Math.round(255*Math.max(0,v)*Math.max(.3,f))).join(',')})`}
const pcol=l=>l<380?'#a78bfa':l>750?'#b91c1c':wl2rgb(l);
const def=()=>({n:1,ion:false,gas:false,E:1.89,ph:[],lines:{},last:null,dec:0,gasT:0,rec:0,rn:1,arrows:[],abs12:false,pass:false,ionSeen:false,ang:0});const st=def();
const L={id:'bohr',name:'Model atom Bohr',short:'Bohr',sub:'Elektron hanya boleh berada di tingkat energi tertentu',col:'violet',lvl:'Fase E · SMA 10',
 card:'Tembakkan foton ke atom hidrogen atau nyalakan lampu gasnya. Hanya energi tertentu yang diserap, dan spektrumnya berupa garis.',
 an:['Elektron dianggap bisa punya energi berapa saja; spektrum atom dikira pelangi utuh seperti cahaya matahari.','Atom hidrogen dengan 6 tingkat energi, foton yang energinya bisa diatur, lampu gas, diagram energi, dan layar spektrum.','Foton hanya diserap bila energinya tepat sama dengan selisih dua tingkat. Elektron yang turun memancarkan garis warna tertentu (deret Balmer).'],
 hint:'Atur energi foton lalu tekan Tembakkan, atau nyalakan lampu gas',st,live:true};
let P={};
const lam=(a,b)=>1240/(En(a)-En(b));
function emit(to){const from=st.n;const l=lam(from,to);const k=from+'-'+to;st.lines[k]=(st.lines[k]||0)+1;st.last={E:En(from)-En(to),l,ni:from,nf:to};if(to===2)st.balmer=(st.balmer||new Set).add(from);
 const a=R()*TAU;st.ph.push({x:P.cx+Math.cos(st.ang)*P.r(from),y:P.cy+Math.sin(st.ang)*P.r(from),vx:Math.cos(a)*300,vy:Math.sin(a)*300,l,out:true,life:2.2});st.arrows.push({a:from,b:to,c:pcol(l),life:2.5});jump(to)}
function jump(m){st.rn=st.n;st.n=m;st.jt=0;if(m>1)st.dec=.7+R()*.8}
L.panel=()=>sec('Foton yang ditembakkan',ctlRange('E','Energi foton',.5,14,.01)+'<div class="chips">'+[1.89,2.55,10.2,12.09,13.6].map(v=>`<button class="chip" data-a="pre" data-v="${v}">${fmtA(v,2)} eV</button>`).join('')+'</div>')+sec('Lampu gas hidrogen','<div class="chips">'+chipT('gas','Lucutan listrik')+'</div><p class="qx" style="margin:8px 0 0">Tumbukan elektron dalam tabung terus-menerus mengeksitasi atom.</p>');
L.out={E:v=>`${fmtA(v,2)} eV · ${fmt(1240/v)} nm`};
L.bar=()=>chipA('fire','Tembakkan foton','go')+chipA('clr','Kosongkan spektrum');
L.act={pre:b=>{st.E=+b.dataset.v},fire:()=>{if(st.ph.filter(p=>!p.out).length<4)st.ph.push({x:-10,y:P.cy||H*.4,vx:300,vy:0,l:1240/st.E,E:st.E,out:false,life:9})},clr:()=>{st.lines={};st.last=null;st.arrows=[]},reset:()=>{const k={abs12:st.abs12,pass:st.pass,ionSeen:st.ionSeen,balmer:st.balmer};Object.assign(st,def(),k)}};
L.space=()=>{L.act.fire();refresh()};
L.leave=()=>{st.gas=false};
L.tick=dt=>{st.ang+=dt*(RM.matches?.4:1.6)/Math.max(1,st.n**1.5)*2;st.jt=(st.jt||0)+dt;
 if(st.ion){st.rec-=dt;if(st.rec<=0){st.ion=false;st.rn=NM;st.n=2+Math.floor(R()*5);st.jt=0;st.dec=.8}}
 else if(st.n>1){st.dec-=dt*(st.gas?4:1);if(st.dec<=0){emit(st.gas&&st.n>2&&R()<.65?2:1+Math.floor(R()*(st.n-1)))}}
 else if(st.gas){st.gasT-=dt;if(st.gasT<=0){st.gasT=.2+R()*.3;const m=2+Math.floor(R()*5);st.flash=.3;jump(m)}}
 st.flash=Math.max(0,(st.flash||0)-dt);
 st.ph.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  if(!p.out&&!p.done&&P.r&&p.x>=P.cx-P.r(st.n)){p.done=true;if(st.ion)return;const d=p.E;const ionE=-En(st.n);
   if(d>=ionE-.02){st.ion=true;st.ionSeen=true;st.rec=2.2;st.last={E:d,l:p.l,ion:true};p.life=0;st.arrows.push({a:st.n,b:0,c:C.ink,life:2})}
   else{let m=0;for(let k=st.n+1;k<=NM;k++)if(Math.abs(En(k)-En(st.n)-d)<=.02)m=k;if(m){if(st.n===1&&m===2)st.abs12=true;st.arrows.push({a:st.n,b:m,c:pcol(p.l),life:2.5});jump(m);p.life=0;st.dec=1+R()*.6}else st.pass=true}}});
 st.ph=st.ph.filter(p=>p.life>0&&p.x>-20&&p.x<W+20&&p.y>-20&&p.y<H+20);st.arrows.forEach(a=>a.life-=dt);st.arrows=st.arrows.filter(a=>a.life>0);return true};
const region=l=>l<380?'ultraviolet (tak tampak)':l>750?'inframerah (tak tampak)':'cahaya tampak';
L.rows=()=>{const s=st.last;return[['Tingkat energi n',st.ion?'terionisasi':st.n],['Energi elektron Eₙ = −13,6/n²',st.ion?'0 eV':fmtA(En(st.n),2).replace('-','−')+' eV',1],['Foton terakhir',s?(s.ion?'diserap, elektron lepas':`${s.ni} → ${s.nf}: ${fmtA(s.E,2)} eV`):'–'],['Panjang gelombang',s?fmt(s.l)+' nm':'–'],['Daerah',s?region(s.l):'–'],['Deret',s&&!s.ion?SER[s.nf]||'–':'–']]};
L.missions=[
 {t:'Tembakkan foton 10,2 eV saat elektron di n = 1. Ke mana elektron pindah?',ok:()=>st.abs12},
 {t:'Tembakkan foton 5 eV. Apakah diserap?',ok:()=>st.pass},
 {t:'Nyalakan lampu gas sampai 4 garis Balmer (merah sampai ungu) muncul.',ok:()=>st.balmer&&st.balmer.size>=4},
 {t:'Beri energi cukup untuk melepas elektron (ionisasi).',ok:()=>st.ionSeen}];
L.note='<b>Elektron hanya boleh berada di tingkat energi tertentu</b> (Eₙ = −13,6/n² eV). Foton diserap hanya bila energinya tepat sama dengan selisih dua tingkat; saat elektron turun, ia memancarkan foton dengan energi selisih itu. Karena itu spektrum hidrogen berupa garis, bukan pelangi utuh. Kelemahan model Bohr: hanya cocok untuk atom berelektron satu. (Jari-jari lintasan tidak berskala.)';
L.draw=(g,W,H)=>{const sh=58,aw=W*.44,cx=aw/2+6,cy=(H-sh)/2,Rm=Math.min(aw/2-10,(H-sh)/2-14),r=n=>Rm*(n+.4)/(NM+.4);Object.assign(P,{cx,cy,r});
 for(let n=1;n<=NM;n++){disc(g,cx,cy,r(n),null,n===st.n&&!st.ion?alpha(C.violet,.8):alpha(C.ink,.16),n===st.n?2:1);if(r(n)-r(n-1)>11||n===1)T(g,n,cx+r(n)*.71+4,cy-r(n)*.71-4,{s:11.5})}
 const gl=g.createRadialGradient(cx,cy,0,cx,cy,14);gl.addColorStop(0,alpha(C.pink,.9));gl.addColorStop(1,alpha(C.pink,0));g.fillStyle=gl;g.fillRect(cx-14,cy-14,28,28);disc(g,cx,cy,5,C.pink);
 if(st.flash)disc(g,cx,cy,Rm*.98,alpha(C.ink,st.flash*.25));
 if(st.ion){const d=(2.2-st.rec)*120;disc(g,cx+Rm+d*.3,cy-d*.3,5,C.sky)}else{const k=Math.min(1,st.jt/.25),rr_=r(st.rn)+(r(st.n)-r(st.rn))*ease(k);disc(g,cx+Math.cos(st.ang)*rr_,cy+Math.sin(st.ang)*rr_,6,C.sky,C.cv,2)}
 st.ph.forEach(p=>{const c=pcol(p.l);g.strokeStyle=c;g.lineWidth=2.2;g.beginPath();const sp=Math.hypot(p.vx,p.vy),ux=p.vx/sp,uy=p.vy/sp,wl=clamp(p.l/40,5,30);for(let s=0;s<60;s+=2){const ph=s/wl*TAU,o=Math.sin(ph+performance.now()/80)*4;const x=p.x-ux*s-uy*o,y=p.y-uy*s+ux*o;s?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()});
 // diagram energi
 const dx0=aw+40,dx1=W-14,dy0=18,dy1=H-sh-24,Y=E=>dy0+(1-(E+14.2)/15)*(dy1-dy0);
 T(g,'Energi (eV)',dx0,dy0-6,{a:'left',s:12.5,c:C.ink,w:700});line(g,dx0,Y(0),dx1,Y(0),alpha(C.ink,.3),1,[4,4]);T(g,'0 · lepas',dx1,Y(0)-9,{a:'right',s:11.5});
 for(let n=1;n<=NM;n++){const y=Y(En(n)),on=n===st.n&&!st.ion;line(g,dx0+30,y,dx1-58,y,on?C.violet:alpha(C.ink,.45),on?3:1.5);if(n<=3||n===NM){T(g,'n='+n,dx0,y,{a:'left',s:12,c:on?C.ink:C.mute,w:on?800:600});T(g,fmtA(En(n),2),dx1,y,{a:'right',s:12})}}
 const mx=(dx0+30+dx1-58)/2;if(!st.ion)disc(g,mx,Y(En(st.n)),6,C.sky,C.cv,2);
 st.arrows.forEach((a,i)=>{const x=dx0+40+((i*37)%Math.max(30,(dx1-dx0-110))),y1=Y(En(a.a)),y2=a.b?Y(En(a.b)):Y(0);g.globalAlpha=Math.min(1,a.life);line(g,x,y1,x,y2,a.c,2.5);g.fillStyle=a.c;g.beginPath();const d=y2>y1?1:-1;g.moveTo(x,y2);g.lineTo(x-5,y2-d*8);g.lineTo(x+5,y2-d*8);g.fill();g.globalAlpha=1});
 // spektrum
 const sx0=74,sx1=W-74,sy=H-sh+8,shh=26,X=l=>sx0+(l-380)/(750-380)*(sx1-sx0);
 for(let l=380;l<750;l+=4){g.fillStyle=alpha(wl2rgb(l),.12);g.fillRect(X(l),sy,X(l+4)-X(l)+1,shh)}rr(g,sx0,sy,sx1-sx0,shh,4);g.strokeStyle=C.line2;g.lineWidth=1;g.stroke();
 let uv=0,ir=0;Object.entries(st.lines).forEach(([k,c])=>{const[a,b]=k.split('-').map(Number),l=lam(a,b);if(l<380)uv+=c;else if(l>750)ir+=c;else{g.globalAlpha=Math.min(1,.4+c*.15);g.fillStyle=wl2rgb(l);g.fillRect(X(l)-1.5,sy,3,shh);g.globalAlpha=1;T(g,fmt(l),X(l),sy+shh+11,{s:11})}});
 T(g,'UV: '+uv,sx0-8,sy+shh/2,{a:'right',s:12,c:uv?C.violet:C.mute,w:700});T(g,'IR: '+ir,sx1+8,sy+shh/2,{a:'left',s:12,c:ir?C.red:C.mute,w:700});T(g,'Spektrum emisi',sx0,sy-8,{a:'left',s:12,c:C.ink,w:700})};
L.pv=(g,w,h)=>{const cx=70,cy=h/2+4;[16,30,44,58].forEach((r,i)=>disc(g,cx,cy,r,null,alpha(C.ink,i===1?.7:.2),i===1?2:1));disc(g,cx,cy,4,C.pink);disc(g,cx+30,cy,5,C.sky);[[656,'#ff2a00'],[486,'#00c8ff'],[434,'#3b3bff'],[410,'#8a2be2']].forEach(([l,c],i)=>{g.fillStyle=c;g.fillRect(w-30-(656-l)*.5,30,4,h-60)})};
return L})());
