// ===== Data unsur 1–36: simbol, nama, neutron isotop umum, neutron isotop stabil =====
const EL=[['H','Hidrogen',0,[0,1]],['He','Helium',2,[1,2]],['Li','Litium',4,[3,4]],['Be','Berilium',5,[5]],['B','Boron',6,[5,6]],['C','Karbon',6,[6,7]],['N','Nitrogen',7,[7,8]],['O','Oksigen',8,[8,9,10]],['F','Fluorin',10,[10]],['Ne','Neon',10,[10,11,12]],
 ['Na','Natrium',12,[12]],['Mg','Magnesium',12,[12,13,14]],['Al','Aluminium',14,[14]],['Si','Silikon',14,[14,15,16]],['P','Fosfor',16,[16]],['S','Belerang',16,[16,17,18,20]],['Cl','Klorin',18,[18,20]],['Ar','Argon',22,[18,20,22]],['K','Kalium',20,[20,22]],['Ca','Kalsium',20,[20,22,23,24,26,28]],
 ['Sc','Skandium',24],['Ti','Titanium',26],['V','Vanadium',28],['Cr','Kromium',28],['Mn','Mangan',30],['Fe','Besi',30],['Co','Kobalt',32],['Ni','Nikel',30],['Cu','Tembaga',34],['Zn','Seng',34],['Ga','Galium',38],['Ge','Germanium',42],['As','Arsen',42],['Se','Selenium',46],['Br','Bromin',44],['Kr','Kripton',48]];
const SUP=n=>String(n).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;
function ball(g,x,y,r,c,label,lc){const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);gr.addColorStop(0,mix(c,'#ffffff',.55));gr.addColorStop(1,c);g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=gr;g.fill();if(label&&r>=7)T(g,label,x,y+.5,{c:lc||'#0b1426',w:800,s:Math.min(15,r*.95)})}

// ===== 1. Model Dalton: reaksi = penataan ulang atom =====
LABS.push((()=>{
const MASS={H:1,C:12,N:14,O:16},RAD={H:.72,C:1,N:.95,O:1};
const COL=()=>({H:'#e2e8f0',C:'#64748b',N:C.sky,O:C.red});
const SH={H2:[['H',-.72,0],['H',.72,0]],O2:[['O',-.9,0],['O',.9,0]],N2:[['N',-.88,0],['N',.88,0]],C:[['C',0,0]],H2O:[['O',0,-.3],['H',-1.05,.62],['H',1.05,.62]],CO2:[['O',-1.75,0],['C',0,0],['O',1.75,0]],NH3:[['N',0,-.35],['H',-1.15,.55],['H',0,1.05],['H',1.15,.55]]};
const NM={H2:'H₂',O2:'O₂',N2:'N₂',C:'C',H2O:'H₂O',CO2:'CO₂',NH3:'NH₃'};
const RX={air:{n:'Air',A:['H2',2],B:['O2',1],P:['H2O',2]},co2:{n:'Karbon dioksida',A:['C',1],B:['O2',1],P:['CO2',1]},nh3:{n:'Amonia',A:['N2',1],B:['H2',3],P:['NH3',2]}};
const def=()=>({rx:'air',a:4,b:2,ph:'before',t:0,seen:{air:new Set,co2:new Set,nh3:new Set},left:false,nh3ok:false,airOk:false});const st=def();
const L={id:'dalton',name:'Model atom Dalton',short:'Dalton',sub:'Reaksi kimia hanya menata ulang atom',col:'amber',lvl:'Fase E · SMA 10',
 card:'Reaksikan molekul seperti bola-bola atom Dalton. Hitung atomnya dan timbang massanya sebelum dan sesudah reaksi.',
 an:['Atom dianggap bisa hilang atau berubah saat bereaksi; massa dikira berkurang; perbandingan unsur dalam senyawa dianggap bebas.','Molekul pereaksi berupa bola-bola atom yang bergerak menyusun produk, dengan timbangan digital dan sisa pereaksi.','Jumlah tiap jenis atom dan massa total tetap (Lavoisier); perbandingan massa H : O dalam air selalu 1 : 8 (Proust).'],
 hint:'Atur jumlah molekul, lalu tekan Reaksikan',st,live:false};
let P={};
const R_=()=>RX[st.rx];
const units=()=>{const r=R_();return Math.min(Math.floor(st.a/r.A[1]),Math.floor(st.b/r.B[1]))};
const mm=f=>St.sum(SH[f].map(([e])=>MASS[e]));
const res=()=>{const r=R_(),u=units();return{u,prod:u*r.P[1],la:st.a-u*r.A[1],lb:st.b-u*r.B[1],m0:st.a*mm(r.A[0])+st.b*mm(r.B[0])}};
const eqn=()=>{const r=R_(),c=k=>k>1?k+' ':'';return`${c(r.A[1])}${NM[r.A[0]]} + ${c(r.B[1])}${NM[r.B[0]]} → ${c(r.P[1])}${NM[r.P[0]]}`};
L.panel=()=>sec('Reaksi',ctlSeg('rx',Object.entries(RX).map(([k,r])=>[k,r.n]),'Pilih reaksi')+'<div class="check" id="eqn"></div>')+sec('Pereaksi',ctlRange('a','Molekul pereaksi 1',0,10,1)+ctlRange('b','Molekul pereaksi 2',0,10,1));
L.out={a:v=>v+' × '+NM[R_().A[0]],b:v=>v+' × '+NM[R_().B[0]]};
L.sync=()=>{$('#eqn').innerHTML='Persamaan: <b>'+eqn()+'</b>'};
L.set=k=>{st.ph='before';st.t=0};
L.bar=()=>chipA('go','Reaksikan','go')+chipA('back','Kembali ke awal');
L.act={go:()=>{if(st.ph!=='before'){st.ph='before'}st.ph='anim';st.t=0;build()},back:()=>{st.ph='before';st.t=0},reset:()=>{Object.assign(st,{rx:'air',a:4,b:2,ph:'before',t:0})}};
L.space=()=>{L.act.go();refresh()};
L.layout=()=>{if(st.ph!=='before')build()};
L.tick=dt=>{if(st.ph!=='anim')return false;st.t+=dt/(RM.matches?.3:1.4);if(st.t>=1){st.t=1;st.ph='after';const r=res();if(r.u>0){st.seen[st.rx].add(r.prod);if(st.rx==='air')st.airOk=true}if(r.la+r.lb>0&&r.u>0)st.left=true;if(st.rx==='nh3'&&r.prod===4&&r.la+r.lb===0)st.nh3ok=true;refresh()}return true};
const ratioTxt=()=>{const r=R_(),f=r.P[0],c={};SH[f].forEach(([e])=>c[e]=(c[e]||0)+MASS[e]);const ks=Object.keys(c);const gcd=(x,y)=>y?gcd(y,x%y):x,g_=ks.reduce((a,k)=>gcd(a,c[k]),0);const raw=ks.map(k=>c[k]).join(' : '),red=ks.map(k=>c[k]/g_).join(' : ');return`${ks.join(' : ')} = ${raw}`+(raw===red?'':` = ${red}`)};
L.rows=()=>{const r=res(),done=st.ph==='after';return[['Molekul produk',done?r.prod+' '+NM[R_().P[0]]:'belum bereaksi'],['Sisa pereaksi',done?(r.la||r.lb?[r.la&&r.la+' '+NM[R_().A[0]],r.lb&&r.lb+' '+NM[R_().B[0]]].filter(Boolean).join(', '):'tidak ada'):'–'],['Massa sebelum',fmt(r.m0)+' u'],['Massa sesudah',done?fmt(r.m0)+' u':'–',1],['Perbandingan massa dalam '+NM[R_().P[0]],ratioTxt()]]};
L.missions=[
 {t:'Reaksikan air. Bandingkan massa sebelum dan sesudah.',ok:()=>st.airOk},
 {t:'Buat reaksi yang menyisakan pereaksi.',ok:()=>st.left},
 {t:'Buat air dalam dua jumlah berbeda. Apakah perbandingan massa H : O berubah?',ok:()=>st.seen.air.size>=2},
 {t:'Buat tepat 4 molekul amonia tanpa sisa.',ok:()=>st.nh3ok}];
L.note='<b>Menurut Dalton, atom adalah bola pejal yang tidak dapat dibagi.</b> Dalam reaksi, atom tidak hilang atau berubah; atom hanya berpindah pasangan. Karena itu massa total tetap dan perbandingan massa unsur dalam senyawa selalu sama. Kelemahannya: model ini tidak bisa menjelaskan mengapa materi dapat bermuatan listrik.';
let AT=[];
function layout(list,box){const n=list.length;if(!n)return[];const cols=Math.max(1,Math.ceil(Math.sqrt(n*box.w/box.h))),rows=Math.ceil(n/cols),cw=box.w/cols,ch=box.h/rows,r=Math.min(cw*.15,ch*.24,15);
 return list.map((f,i)=>({f,x:box.x+cw*(i%cols+.5),y:box.y+ch*(Math.floor(i/cols)+.5),r}))}
function boxes(){const W_=W,H_=H,top=52,bh=H_*.62-top;return{B:{x:16,y:top+10,w:W_/2-40,h:bh-20},A:{x:W_/2+24,y:top+10,w:W_/2-40,h:bh-20}}}
function build(){const r=R_(),{B,A}=boxes(),u=units();const before=[...Array(st.a).fill(r.A[0]),...Array(st.b).fill(r.B[0])];
 const after=[...Array(u*r.P[1]).fill(r.P[0]),...Array(st.a-u*r.A[1]).fill(r.A[0]),...Array(st.b-u*r.B[1]).fill(r.B[0])];
 const lb=layout(before,B),la=layout(after,A);AT=[];const pool={};
 // molekul yang bereaksi: A pertama u*cA, B pertama u*cB
 lb.forEach((m,i)=>{const used=i<st.a?i<u*r.A[1]:(i-st.a)<u*r.B[1];SH[m.f].forEach(([e,dx,dy])=>{const a={e,fx:m.x+dx*m.r,fy:m.y+dy*m.r,r:m.r*RAD[e]};AT.push(a);if(used)(pool[e]=pool[e]||[]).push(a);else a.keep=m})});
 const leftMol=lb.filter((m,i)=>i<st.a?i>=u*r.A[1]:(i-st.a)>=u*r.B[1]);
 la.forEach((m,i)=>{if(i<u*r.P[1])SH[m.f].forEach(([e,dx,dy])=>{const a=pool[e].shift();a.tx=m.x+dx*m.r;a.ty=m.y+dy*m.r;a.tr=m.r*RAD[e]});else{const src=leftMol[i-u*r.P[1]];AT.filter(a=>a.keep===src).forEach((a,j)=>{const[,dx,dy]=SH[m.f][j];a.tx=m.x+dx*m.r;a.ty=m.y+dy*m.r;a.tr=m.r*RAD[a.e]})}})}
function scale(g,x,y,w,label,val,on){rr(g,x,y,w,46,10);g.fillStyle=C.card2;g.fill();g.strokeStyle=C.line2;g.lineWidth=1;g.stroke();rr(g,x+w*.18,y+8,w*.64,30,6);g.fillStyle=on?'#0b2a1c':'#111827';g.fill();T(g,val,x+w/2,y+23,{c:on?'#4ade80':'#64748b',w:800,s:17});T(g,label,x+w/2,y+60,{s:12.5})}
L.draw=(g,W,H)=>{const{B,A}=boxes(),col=COL(),r=res(),R0=R_();
 [[B,'Sebelum reaksi'],[A,'Sesudah reaksi']].forEach(([b,t])=>{rr(g,b.x-8,b.y-8,b.w+16,b.h+16,12);g.strokeStyle=C.line2;g.lineWidth=1.5;g.setLineDash([6,5]);g.stroke();g.setLineDash([]);T(g,t,b.x,b.y-22,{a:'left',c:C.ink,w:800,s:14})});
 const ax=W/2;g.fillStyle=C.amber;g.beginPath();g.moveTo(ax-10,B.y+B.h/2-12);g.lineTo(ax+8,B.y+B.h/2);g.lineTo(ax-10,B.y+B.h/2+12);g.fill();
 if(st.ph==='before'){const lb=layout([...Array(st.a).fill(R0.A[0]),...Array(st.b).fill(R0.B[0])],B);lb.forEach(m=>SH[m.f].forEach(([e,dx,dy])=>ball(g,m.x+dx*m.r,m.y+dy*m.r,m.r*RAD[e],col[e],e)));
  if(!lb.length)T(g,'Belum ada molekul',B.x+B.w/2,B.y+B.h/2);T(g,'Tekan Reaksikan',A.x+A.w/2,A.y+A.h/2,{s:14})}
 else{const k=ease(st.t);if(st.ph==='after'){g.globalAlpha=.22;AT.forEach(a=>ball(g,a.fx,a.fy,a.r,col[a.e]));g.globalAlpha=1}
  AT.forEach(a=>{const x=a.fx+(a.tx-a.fx)*k,y=a.fy+(a.ty-a.fy)*k-Math.sin(Math.PI*k)*40,rad=a.r+(a.tr-a.r)*k;ball(g,x,y,rad,col[a.e],a.e)})}
 // hitung atom
 const cnt={};[[st.a,R0.A[0]],[st.b,R0.B[0]]].forEach(([n,f])=>SH[f].forEach(([e])=>cnt[e]=(cnt[e]||0)+n));
 const yc=B.y+B.h+26;T(g,'Atom: '+Object.entries(cnt).map(([e,n])=>`${e} = ${n}`).join(', '),B.x,yc,{a:'left',c:C.ink,w:700});
 T(g,st.ph==='after'?'Atom: '+Object.entries(cnt).map(([e,n])=>`${e} = ${n}`).join(', ')+' (sama)':'',A.x,yc,{a:'left',c:C.green,w:700});
 const sy=Math.min(H-74,yc+22),sw=Math.min(220,W/2-40);scale(g,B.x+B.w/2-sw/2,sy,sw,'timbangan sebelum (u)',fmt(r.m0),true);scale(g,A.x+A.w/2-sw/2,sy,sw,'timbangan sesudah (u)',st.ph==='after'?fmt(r.m0):'– – –',st.ph==='after');
 const ys=Object.entries(col);let lx=16;ys.forEach(([e,c])=>{if(!Object.keys(cnt).includes(e))return;ball(g,lx+8,16,7,c);T(g,`${e} (${MASS[e]} u)`,lx+20,16,{a:'left',s:12.5});lx+=78})};
L.pv=(g,w,h)=>{const col=COL();[[40,60],[40,100],[90,80]].forEach(([x,y],i)=>{ball(g,x-9,y,9,i<2?col.H:col.O,'');ball(g,x+9,y,9,i<2?col.H:col.O,'')});g.fillStyle=C.amber;g.beginPath();g.moveTo(w/2-6,h/2);g.lineTo(w/2+8,h/2+10);g.lineTo(w/2-6,h/2+20);g.fill();[[w-90,70],[w-45,105]].forEach(([x,y])=>{ball(g,x,y-3,12,col.O,'');ball(g,x-13,y+8,8,col.H,'');ball(g,x+13,y+8,8,col.H,'')})};
return L})());

// ===== 2. Model Thomson: tabung sinar katode =====
LABS.push((()=>{
const def=()=>({V:0,B:0,Va:2,q:'e',metal:'Cu',plum:false,metals:new Set,deflSeen:false});const st=def();
const METAL={Cu:['Tembaga','#c2410c'],Fe:['Besi','#94a3b8'],Al:['Aluminium','#cbd5e1']};
const L={id:'thomson',name:'Model atom Thomson',short:'Thomson',sub:'Sinar katode dibelokkan medan listrik dan magnet',col:'green',lvl:'Fase E · SMA 10',
 card:'Atur tegangan pelat dan medan magnet pada tabung sinar katode. Ke mana berkas sinar berbelok, dan apa artinya?',
 an:['Sinar katode dianggap cahaya biasa; atom dianggap tidak punya bagian yang bermuatan.','Tabung sinar katode dengan pelat bermuatan, medan magnet, pilihan logam katode, dan partikel uji positif atau netral.','Berkas selalu belok ke pelat positif, apa pun logamnya: ada partikel negatif (elektron) di semua atom. Medan listrik dan magnet bisa saling meniadakan.'],
 hint:'Geser tegangan pelat dan medan magnet di panel',st,live:true};
let path=[],T0=0,tt=0;
// fisika dalam satuan ternormalisasi: x 0..1 sepanjang tabung, y dalam satuan jarak pelat (pelat di ±1)
const X0=.33,X1=.58;
function trace(){const qm=st.q==='e'?-1:st.q==='p'?1:0,v0=.6*Math.sqrt(st.Va/2);let x=0,y=0,vx=v0,vy=0,t=0;path=[[0,0,0]];const dt=.002;
 while(x<1&&t<8){let ax=0,ay=0;if(x>=X0&&x<=X1){ay+=qm*(-st.V/100)*2.2;ax+=qm*vy*st.B*3.7;ay+=-qm*vx*st.B*3.7}vx+=ax*dt;vy+=ay*dt;x+=vx*dt;y+=vy*dt;t+=dt;
  if(x>=X0&&x<=X1&&Math.abs(y)>=1){path.push([x,Math.sign(y),t]);path.hit='plat';break}if(Math.abs(y)>=1.55){path.push([x,Math.sign(y)*1.55,t]);path.hit='dinding';break}if(vx<=0){path.hit='balik';break}path.push([x,y,t])}
 if(x>=1)path.hit='layar';T0=t}
const yEnd=()=>path.hit==='layar'?path[path.length-1][1]:NaN;
L.panel=()=>sec('Medan pembelok',ctlRange('V','Tegangan pelat (atas +)',-100,100,5)+ctlRange('B','Medan magnet B',-1,1,.05))+
 sec('Sumber',ctlRange('Va','Tegangan pemercepat',1,5,.5)+ctlSeg('metal',Object.entries(METAL).map(([k,m])=>[k,m[0]]),'Logam katode'))+
 sec('Uji dugaan',ctlSeg('q',[['e','Sinar katode'],['p','Partikel +'],['n','Partikel netral']],'Jenis partikel')+'<div class="chips" style="margin-top:10px">'+chipT('plum','Model roti kismis')+'</div>');
L.out={V:v=>(v>0?'+':'')+fmt(v)+' V',B:v=>fmtA(v,2)+(v>0?' (keluar ⊙)':v<0?' (masuk ⊗)':''),Va:v=>fmtA(v,1)+' kV'};
L.set=k=>{if(st.V!==0&&st.q==='e'){st.metals.add(st.metal);st.deflSeen=true}trace()};
L.bar=()=>chipA('nol','Matikan medan')+chipA('seimbang','Contoh seimbang');
L.act={nol:()=>{st.V=0;st.B=0;trace()},seimbang:()=>{st.V=-60;st.B=Math.round(60/100*2.2/(3.7*.6*Math.sqrt(st.Va/2))*20)/20;trace()},reset:()=>{Object.assign(st,def());trace()}};
L.enter=()=>trace();
const dir=()=>{const y=yEnd();if(!Number.isFinite(y))return path.hit==='plat'?'menabrak pelat':'tidak sampai layar';if(Math.abs(y)<.04)return'lurus';const up=y>0;const plateSign=st.V>0?(up?'+':'−'):st.V<0?(up?'−':'+'):'';return(up?'ke atas':'ke bawah')+(plateSign&&st.B===0?` (ke pelat ${plateSign})`:'')};
L.rows=()=>{const y=yEnd();return[['Tegangan pelat',(st.V>0?'+':'')+st.V+' V'],['Medan magnet',fmtA(st.B,2)],['Kecepatan berkas (relatif)',fmtA(Math.sqrt(st.Va/2),2)],['Simpangan di layar',Number.isFinite(y)?fmtA(y*20,1)+' mm':'–',1],['Arah belok',dir()],['Partikel',st.q==='e'?'sinar katode (negatif)':st.q==='p'?'uji: bermuatan +':'uji: netral']]};
L.missions=[
 {t:'Beri tegangan pada pelat. Sinar katode belok ke pelat bermuatan apa?',ok:()=>st.deflSeen},
 {t:'Seimbangkan medan listrik dan magnet sampai berkas lurus kembali.',ok:()=>st.q==='e'&&st.V!==0&&st.B!==0&&Math.abs(yEnd())<.05},
 {t:'Ganti logam katode (minimal 2) dengan pelat bertegangan. Sinarnya berubah?',ok:()=>st.metals.size>=2},
 {t:'Nyalakan model roti kismis: di mana elektron berada?',ok:()=>st.plum}];
L.note='<b>Sinar katode selalu belok ke pelat positif</b>, jadi sinar itu bermuatan negatif, dan hasilnya sama untuk logam apa pun. Thomson menyimpulkan semua atom mengandung elektron. Karena atom netral, ia membayangkan atom sebagai bola bermuatan positif dengan elektron tersebar seperti kismis di roti. Kelemahannya: model ini tidak punya inti atom.';
L.tick=dt=>{tt+=dt;return true};
L.draw=(g,W,H)=>{if(!path.length)trace();const tx0=18,tx1=W-18,cy=H*.4,hh=Math.min(H*.3,W*.16),gap=hh/1.6,sx=tx0+58,ex=tx1-22,X=x=>sx+x*(ex-sx),Y=y=>cy-y*gap;
 // tabung
 rr(g,tx0,cy-hh,tx1-tx0,hh*2,hh*.6);g.fillStyle=alpha(C.sky,.05);g.fill();g.strokeStyle=alpha(C.ink,.35);g.lineWidth=2;g.stroke();
 // katode & anode
 rr(g,tx0+18,cy-hh*.45,10,hh*.9,3);g.fillStyle=METAL[st.metal][1];g.fill();T(g,'−',tx0+23,cy-hh*.45-12,{c:C.ink,w:800,s:16});T(g,'katode',tx0+23,cy+hh*.45+14,{s:12});
 rr(g,sx-6,cy-hh*.6,6,hh*.6-5,2);g.fillStyle=C.mute;g.fill();rr(g,sx-6,cy+5,6,hh*.6-5,2);g.fill();T(g,'anode +',sx-3,cy+hh*.6+14,{s:12});
 // pelat
 const pc=v=>v>0?C.red:v<0?C.sky:C.mute;rr(g,X(X0),Y(1)-6,X(X1)-X(X0),6,2);g.fillStyle=pc(st.V);g.fill();rr(g,X(X0),Y(-1),X(X1)-X(X0),6,2);g.fillStyle=pc(-st.V);g.fill();
 T(g,st.V>0?'+':st.V<0?'−':'0',X(X0)-12,Y(1)-3,{c:pc(st.V),w:800,s:16});T(g,st.V<0?'+':st.V>0?'−':'0',X(X0)-12,Y(-1)+3,{c:pc(-st.V),w:800,s:16});
 if(st.B){g.globalAlpha=Math.min(1,.25+Math.abs(st.B)*.6);for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=X(X0)+(i+.5)*(X(X1)-X(X0))/4,y=Y(.66-j*.66);disc(g,x,y,6,null,C.violet,1.5);if(st.B>0)disc(g,x,y,1.8,C.violet);else{line(g,x-3.5,y-3.5,x+3.5,y+3.5,C.violet,1.5);line(g,x-3.5,y+3.5,x+3.5,y-3.5,C.violet,1.5)}}g.globalAlpha=1}
 // layar berpendar
 rr(g,ex,cy-hh*.8,8,hh*1.6,3);g.fillStyle=alpha(C.green,.35);g.fill();T(g,'layar',ex+4,cy+hh*.8+14,{s:12});
 for(let k=-4;k<=4;k++)line(g,ex-4,Y(k*.35),ex,Y(k*.35),alpha(C.ink,.4),1);
 // berkas
 const bc=st.q==='e'?C.sky:st.q==='p'?C.pink:C.amber;g.strokeStyle=alpha(bc,.35);g.lineWidth=5;g.beginPath();path.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.stroke();g.strokeStyle=alpha(bc,.9);g.lineWidth=1.5;g.stroke();
 if(T0>0){const n=14;for(let i=0;i<n;i++){const t=((tt*.9+i/n*T0)%T0);let k=path.findIndex(p=>p[2]>=t);if(k<0)k=path.length-1;disc(g,X(path[k][0]),Y(path[k][1]),2.6,bc)}}
 const ye=yEnd();if(Number.isFinite(ye)){const gr=g.createRadialGradient(ex+4,Y(ye),0,ex+4,Y(ye),16);gr.addColorStop(0,alpha('#bbf7d0',.95));gr.addColorStop(1,alpha(C.green,0));g.fillStyle=gr;g.fillRect(ex-14,Y(ye)-16,36,32)}
 // keterangan bawah
 const by=cy+hh+28;T(g,'Arah belok: '+dir(),tx0,by,{a:'left',c:C.ink,w:800,s:15});
 const ok=st.q==='e'&&st.V!==0&&st.B!==0&&Math.abs(ye)<.05;T(g,ok?'Seimbang: gaya listrik = gaya magnet, jadi v = E/B':st.V===0&&st.B===0?'Tanpa medan, berkas lurus.':'',tx0,by+24,{a:'left',c:ok?C.green:C.mute,w:700,s:13.5});
 if(st.plum){const R=Math.min(H-by-30,W*.16,90),px=W-R-30,py=Math.min(H-R-14,by+R+4);if(R>24){disc(g,px,py,R,alpha(C.pink,.35),C.pink,2);const r0=rng(9);for(let i=0;i<14;i++){const a=r0()*TAU,d=Math.sqrt(r0())*R*.82;disc(g,px+Math.cos(a)*d,py+Math.sin(a)*d,4,C.sky);T(g,'−',px+Math.cos(a)*d,py+Math.sin(a)*d-.5,{c:'#04101f',w:800,s:9})}T(g,'bola positif + elektron',px,py+R+12,{s:12,c:C.ink,w:700})}}};
L.pv=(g,w,h)=>{const cy=h/2+6;rr(g,10,cy-34,w-20,68,24);g.strokeStyle=alpha(C.ink,.35);g.lineWidth=2;g.stroke();g.fillStyle=C.red;g.fillRect(w*.38,cy-26,w*.2,4);g.fillStyle=C.sky;g.fillRect(w*.38,cy+22,w*.2,4);g.strokeStyle=C.sky;g.lineWidth=2.5;g.beginPath();g.moveTo(30,cy);g.lineTo(w*.38,cy);g.quadraticCurveTo(w*.55,cy-2,w*.6,cy-14);g.lineTo(w-24,cy-30);g.stroke()};
return L})());
