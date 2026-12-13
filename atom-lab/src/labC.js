// ===== 5. Model mekanika kuantum: awan elektron =====
LABS.push((()=>{
const e=Math.exp;
const ORB={'1s':{n:1,l:0,L:4.5,f:(x,y,z,r)=>e(-r),R:r=>e(-r)},'2s':{n:2,l:0,L:15,f:(x,y,z,r)=>(2-r)*e(-r/2),R:r=>(2-r)*e(-r/2)},'2p':{n:2,l:1,L:15,f:(x,y,z,r)=>z*e(-r/2),R:r=>r*e(-r/2)},
 '3s':{n:3,l:0,L:28,f:(x,y,z,r)=>(27-18*r+2*r*r)*e(-r/3),R:r=>(27-18*r+2*r*r)*e(-r/3)},'3p':{n:3,l:1,L:28,f:(x,y,z,r)=>z*(6-r)*e(-r/3),R:r=>r*(6-r)*e(-r/3)},'3d':{n:3,l:2,L:24,f:(x,y,z,r)=>(3*z*z-r*r)*e(-r/3),R:r=>r*r*e(-r/3)}};
const SUB=['s','p','d'],MAXP=9000;
const def=()=>({o:'1s',pts:[],run:false,bohr:false,seen:{}});const st=def();
const L={id:'orbital',name:'Model mekanika kuantum',short:'Awan elektron',sub:'Posisi elektron hanya bisa dinyatakan sebagai peluang',col:'sky',lvl:'Fase F · SMA 11',
 card:'Ukur posisi elektron berulang kali. Titik-titik hasil pengukuran membentuk awan orbital 1s, 2s, 2p, sampai 3d.',
 an:['Elektron dibayangkan beredar di lintasan melingkar seperti planet, sehingga posisinya selalu bisa ditentukan.','Pengukuran posisi elektron hidrogen satu per satu sampai ribuan kali, dengan lintasan Bohr sebagai pembanding dan grafik peluang jarak.','Setiap pengukuran berbeda; yang tetap hanyalah pola peluangnya. Jarak paling mungkin 1s sama dengan jari-jari Bohr, tetapi elektron juga ada di tempat lain; 2s punya simpul.'],
 hint:'Tekan Ukur atau spasi untuk mengukur posisi elektron',st,live:true};
const cache={};
function prep(o){if(cache[o])return cache[o];const O=ORB[o],L_=O.L;let mx=0;for(let i=0;i<46;i++)for(let j=0;j<46;j++)for(let k=0;k<46;k++){const x=-L_+2*L_*(i+.5)/46,y=-L_+2*L_*(j+.5)/46,z=-L_+2*L_*(k+.5)/46,r=Math.hypot(x,y,z),v=O.f(x,y,z,r)**2;if(v>mx)mx=v}
 const N=400,pr=[];let s=0,best=0,bi=0,mean=0;for(let i=0;i<N;i++){const r=(i+.5)/N*L_,v=r*r*O.R(r)**2;pr.push(v);s+=v;mean+=v*r;if(v>best){best=v;bi=r}}
 return cache[o]={mx:mx*1.15,pr:pr.map(v=>v/s),peak:bi,mean:mean/s}}
function measure(k){const O=ORB[st.o],c=prep(st.o),L_=O.L;for(let j=0;j<k&&st.pts.length<MAXP;j++){for(let t=0;t<200000;t++){const x=(R()*2-1)*L_,y=(R()*2-1)*L_,z=(R()*2-1)*L_,r=Math.hypot(x,y,z);if(R()*c.mx<O.f(x,y,z,r)**2){st.pts.push([x,z,r]);break}}}st.seen[st.o]=Math.max(st.seen[st.o]||0,st.pts.length)}
L.panel=()=>sec('Orbital hidrogen',ctlSeg('o',Object.keys(ORB).map(k=>[k,k+(ORB[k].l?k==='2p'||k==='3p'?'z':'z²':'')]),'Pilih orbital'))+sec('Pembanding','<div class="chips">'+chipT('bohr','Lintasan Bohr')+'</div>');
L.set=k=>{if(k==='o'){st.pts=[];prep(st.o)}};
L.bar=()=>chipA('one','Ukur 1×','go')+chipA('hund','Ukur 100×')+chipT('run','Terus')+chipA('clr','Hapus titik');
L.act={one:()=>measure(1),hund:()=>measure(100),clr:()=>{st.pts=[]},reset:()=>{st.pts=[];st.run=false;st.bohr=false}};
L.space=()=>{measure(1);refresh()};
L.leave=()=>{st.run=false};
L.tick=dt=>{if(st.run&&st.pts.length<MAXP){measure(25);return true}if(st.run)st.run=false;return false};
L.rows=()=>{const O=ORB[st.o],c=prep(st.o),p=st.pts;return[['Orbital',st.o],['Bilangan kuantum n, l',`n = ${O.n}, l = ${O.l} (${SUB[O.l]})`],['Pengukuran',fmt(p.length)],['Jarak rata-rata terukur',p.length?fmtA(St.mean(p.map(q=>q[2])),2)+' a₀':'–'],['Jarak paling mungkin (teori)',fmtA(c.peak,2)+' a₀',1],['Jari-jari Bohr n²a₀',fmt(O.n*O.n)+' a₀'],['Simpul radial · sudut',`${O.n-O.l-1} · ${O.l}`]]};
L.missions=[
 {t:'Ukur orbital 1s sebanyak 500 kali. Di mana elektron paling sering ditemukan?',ok:()=>(st.seen['1s']||0)>=500},
 {t:'Nyalakan lintasan Bohr. Apakah elektron selalu tepat di lingkaran itu?',ok:()=>st.bohr&&st.pts.length>=200},
 {t:'Ukur 2s sebanyak 500 kali dan temukan cincin kosong (simpul).',ok:()=>(st.seen['2s']||0)>=500},
 {t:'Bentuk awan p atau d seperti apa? Ukur salah satunya 1.000 kali.',ok:()=>['2p','3p','3d'].some(k=>(st.seen[k]||0)>=1000)}];
L.note='<b>Elektron tidak beredar pada lintasan.</b> Setiap pengukuran memberi posisi yang berbeda; hanya pola peluangnya yang bisa dihitung (orbital). Untuk 1s, jarak paling mungkin sama dengan jari-jari Bohr (a₀ = 0,053 nm), tetapi elektron juga bisa ditemukan lebih dekat atau lebih jauh. Titik digambar sebagai proyeksi pada bidang x–z.';
L.draw=(g,W,H)=>{const O=ORB[st.o],c=prep(st.o),wide=W>=620,S=wide?Math.min(H-24,W*.56):Math.min(W-24,H*.6),px=wide?12:(W-S)/2,py=wide?(H-S)/2:10,cx=px+S/2,cy=py+S/2,k=S/2/O.L;
 rr(g,px,py,S,S,10);g.strokeStyle=C.line;g.lineWidth=1;g.stroke();line(g,px,cy,px+S,cy,C.cvgrid,1);line(g,cx,py,cx,py+S,C.cvgrid,1);
 T(g,'x',px+S-10,cy-10,{s:12});T(g,'z',cx+10,py+12,{s:12});
 g.fillStyle=alpha(C.sky,st.pts.length>3000?.4:.6);const sz=st.pts.length>3000?1.4:2;st.pts.forEach(([x,z])=>g.fillRect(cx+x*k-sz/2,cy-z*k-sz/2,sz,sz));
 const lp=st.pts[st.pts.length-1];if(lp&&!st.run)disc(g,cx+lp[0]*k,cy-lp[1]*k,6,null,C.amber,2.5);
 if(st.bohr){disc(g,cx,cy,O.n*O.n*k,null,C.violet,2);T(g,'lintasan Bohr',cx+O.n*O.n*k*.72+6,cy-O.n*O.n*k*.72-8,{a:'left',c:C.violet,w:700,s:12.5})}
 disc(g,cx,cy,3.5,C.pink);
 const bar=Math.min(S*.3,k*(O.L>10?5:1));line(g,px+12,py+S-14,px+12+bar,py+S-14,C.ink,2);T(g,(O.L>10?'5':'1')+' a₀',px+12+bar/2,py+S-26,{s:12,c:C.ink});
 if(!st.pts.length)T(g,'Belum ada pengukuran',cx,cy+30,{s:14});
 // grafik peluang jarak
 const gx0=wide?px+S+44:40,gx1=W-16,gy0=wide?40:py+S+34,gy1=H-34,Rm=O.L,nb=40,X=r=>gx0+r/Rm*(gx1-gx0);
 T(g,'Peluang menemukan elektron pada jarak r',gx0-26,gy0-20,{a:'left',c:C.ink,w:700,s:12.5});
 const hist=new Array(nb).fill(0);st.pts.forEach(p=>{const b=Math.floor(p[2]/Rm*nb);if(b<nb)hist[b]++});const n=Math.max(1,st.pts.length);
 const th=c.pr,thb=new Array(nb).fill(0);th.forEach((v,i)=>thb[Math.floor(i/th.length*nb)]+=v);const ym=Math.max(...thb,...hist.map(h=>h/n))*1.1,Y=v=>gy1-v/ym*(gy1-gy0);
 hist.forEach((h,i)=>{if(!h)return;g.fillStyle=alpha(C.sky,.55);g.fillRect(X(i*Rm/nb)+1,Y(h/n),X(Rm/nb)-X(0)-2,gy1-Y(h/n))});
 g.strokeStyle=C.amber;g.lineWidth=2.5;g.beginPath();thb.forEach((v,i)=>{const x=X((i+.5)*Rm/nb);i?g.lineTo(x,Y(v)):g.moveTo(x,Y(v))});g.stroke();
 line(g,gx0,gy1,gx1,gy1,C.cvaxis,1.5);for(let r=0;r<=Rm;r+=Rm>10?5:1)T(g,r,X(r),gy1+13,{s:11.5});T(g,'r (a₀)',gx1,gy1+27,{a:'right',s:12});
 line(g,X(c.peak),gy0,X(c.peak),gy1,C.amber,1.2,[4,4]);badge(g,'paling mungkin '+fmtA(c.peak,1)+' a₀',X(c.peak),gy0+4,C.amber,{W,a:X(c.peak)>(gx0+gx1)/2?'right':'left',s:12});
 if(st.bohr)line(g,X(O.n*O.n),gy0+18,X(O.n*O.n),gy1,C.violet,1.5)};
L.pv=(g,w,h)=>{const r=rng(2),cx=w/2,cy=h/2+4;for(let i=0;i<900;i++){let x,z,d;do{x=(r()*2-1);z=(r()*2-1);d=Math.hypot(x,z)}while(r()>Math.exp(-d*4)*(1+3*z*z)*.9);g.fillStyle=alpha(C.sky,.6);g.fillRect(cx+x*w*.4,cy-z*h*.42,1.6,1.6)}disc(g,cx,cy,3,C.pink)};
return L})());

// ===== 6. Partikel penyusun atom =====
LABS.push((()=>{
const def=()=>({p:6,n:6,e:6});const st=def();
const L={id:'susun',name:'Partikel penyusun atom',short:'Proton–neutron–elektron',sub:'Proton menentukan unsur, neutron isotop, elektron ion',col:'pink',lvl:'Fase D–E · SMP–SMA',
 card:'Tambah dan kurangi proton, neutron, dan elektron. Lihat nama unsur, nomor massa, muatan, dan lambang atom berubah.',
 an:['Menambah neutron atau elektron dikira mengubah jenis unsur; elektron dikira berada di dalam inti; nomor massa dianggap jumlah semua partikel.','Atom dirakit dari proton, neutron, dan elektron dengan lambang atom (nomor massa A dan nomor atom Z), muatan, kestabilan inti, dan tabel periodik mini.','Hanya proton yang mengubah nama unsur. Neutron mengubah massa (isotop), elektron mengubah muatan (ion). A = Z + N.'],
 hint:'Ubah jumlah partikel di panel, atau ketuk unsur di tabel',st};
let P={};
const EK=[['p','Proton','pink',20],['n','Neutron','mute',30],['e','Elektron','sky',22]];
L.panel=()=>sec('Partikel','<div id="stps">'+EK.map(([k,t,c])=>`<div class="stp"><span><i class="dot" style="--c:var(--${c})"></i>${t}</span><button data-a="dec" data-k2="${k}" aria-label="Kurangi ${t}">−</button><b data-c="${k}"></b><button data-a="inc" data-k2="${k}" aria-label="Tambah ${t}">+</button></div>`).join('')+'</div>');
L.sync=()=>$$('#stps b').forEach(b=>b.textContent=st[b.dataset.c]);
L.bar=()=>'<small>Contoh:</small>'+chipA('h1','Hidrogen-1')+chipA('c12','Karbon-12')+chipA('c14','Karbon-14')+chipA('na','Ion Na⁺')+chipA('o2','Ion O²⁻')+chipA('nol','Kosongkan');
const set=(p,n,e)=>Object.assign(st,{p,n,e});
L.act={inc:b=>{const k=b.dataset.k2,m=EK.find(x=>x[0]===k)[3];st[k]=Math.min(m,st[k]+1)},dec:b=>{const k=b.dataset.k2;st[k]=Math.max(0,st[k]-1)},
 h1:()=>set(1,0,1),c12:()=>set(6,6,6),c14:()=>set(6,8,6),na:()=>set(11,12,10),o2:()=>set(8,8,10),nol:()=>set(0,0,0),reset:()=>set(6,6,6)};
const el=()=>st.p?EL[st.p-1]:null;
const kind=()=>{const q=st.p-st.e;return!st.p?'belum ada proton':q===0?'atom netral':q>0?`ion positif (kation ${q}+)`:`ion negatif (anion ${-q}−)`};
const stable=()=>{const x=el();return x&&x[3]?x[3].includes(st.n):false};
L.rows=()=>{const x=el(),q=st.p-st.e;return[['Unsur',x?`${x[1]} (${x[0]})`:'–',1],['Nomor atom Z = proton',st.p],['Neutron N',st.n],['Nomor massa A = Z + N',st.p+st.n],['Elektron',st.e],['Muatan = proton − elektron',q>0?'+'+q:q<0?'−'+(-q):'0'],['Jenis',kind()],['Inti',x?(stable()?'stabil':'tidak stabil (radioaktif)'):'–']]};
L.missions=[
 {t:'Buat atom karbon yang netral.',ok:()=>st.p===6&&st.e===6},
 {t:'Buat isotop karbon-14. Apa yang berbeda dari karbon-12?',ok:()=>st.p===6&&st.n===8},
 {t:'Buat ion natrium Na⁺.',ok:()=>st.p===11&&st.e===10},
 {t:'Buat ion bermuatan 2−. Unsurnya berubah atau tidak?',ok:()=>st.p>0&&st.p-st.e===-2}];
L.note='<b>Jumlah proton (nomor atom Z) menentukan jenis unsur.</b> Menambah neutron menghasilkan isotop unsur yang sama dengan massa berbeda; menambah atau melepas elektron menghasilkan ion. Proton dan neutron ada di inti, elektron di kulit di luar inti.';
const cells=Array.from({length:20},(_,i)=>{const z=i+1;return[z,z===1?[0,0]:z===2?[0,7]:z<=4?[1,z-3]:z<=10?[1,z-3]:z<=12?[2,z-11]:z<=18?[2,z-11]:[3,z-19]]});
L.tick=dt=>{st.t=(st.t||0)+dt;return!RM.matches};
L.draw=(g,W,H)=>{const wide=W>=620,aw=wide?W*.56:W,ah=wide?H:H*.44,ax=aw/2,ay=ah/2,Rm=Math.min(aw,ah)/2-14,x=el(),t=st.t||0;
 const SR=[.36,.56,.76,.96].map(f=>Rm*f),cap=[2,8,8,4];let left=st.e;const sh=cap.map(c=>{const k=Math.min(c,left);left-=k;return k});sh[3]+=left;
 SR.forEach((r,i)=>{if(i>0&&!sh[i]&&!sh[i-1])return;disc(g,ax,ay,r,null,alpha(C.ink,.14),1);T(g,'KLMN'[i],ax+r*.7+6,ay-r*.7-6,{s:11.5})});
 const A=st.p+st.n,nr=clamp(Rm*.06,4.5,9);
 for(let i=0;i<A;i++){const isP=Math.floor((i+1)*st.p/A)>Math.floor(i*st.p/A),a=i*2.39996,d=nr*1.1*Math.sqrt(i);ball(g,ax+Math.cos(a)*d,ay+Math.sin(a)*d,nr,isP?C.pink:'#94a3b8',isP?'+':'',isP?'#3b0a1e':'')}
 sh.forEach((k,i)=>{for(let j=0;j<k;j++){const a=j/k*TAU+t*(.6/(i+1));disc(g,ax+Math.cos(a)*SR[i],ay+Math.sin(a)*SR[i],5,C.sky,C.cv,1.5)}});
 if(!A&&!st.e)T(g,'Tambahkan proton, neutron, dan elektron',ax,ay,{s:14});
 // kartu lambang
 const ix=wide?aw+10:14,iy=wide?20:ah+10,s=wide?Math.min(130,(W-aw)*.42):Math.min(92,(H-ah)*.36);
 rr(g,ix,iy,s,s,14);g.fillStyle=C.card2;g.fill();g.strokeStyle=C.pink;g.lineWidth=2;g.stroke();
 T(g,x?x[0]:'?',ix+s*.56,iy+s*.56,{c:C.ink,w:800,s:s*.42});T(g,st.p+st.n,ix+s*.2,iy+s*.2,{c:C.ink,w:700,s:s*.15});T(g,st.p,ix+s*.2,iy+s*.84,{c:C.ink,w:700,s:s*.15});
 const q=st.p-st.e;if(q)T(g,(Math.abs(q)>1?Math.abs(q):'')+(q>0?'+':'−'),ix+s*.86,iy+s*.18,{c:q>0?C.red:C.sky,w:800,s:s*.16});
 const tx=wide?ix:ix+s+14,ty=wide?iy+s+22:iy+14;T(g,x?x[1]:'Belum ada unsur',tx,ty,{a:'left',c:C.ink,w:800,s:16});T(g,kind(),tx,ty+22,{a:'left',s:13});if(x)T(g,stable()?'inti stabil':'inti tidak stabil',tx,ty+42,{a:'left',s:13,c:stable()?C.green:C.amber,w:700});
 // tabel periodik mini 1–20
 const tw=wide?W-aw-24:W-28,tx0=wide?ix:14,ty0=wide?ty+64:iy+s+12,cs=Math.min(38,tw/8-3,(H-ty0-8)/4-3);P.cells=[];
 if(cs>=14)cells.forEach(([z,[r,c]])=>{const x0=tx0+c*(cs+3),y0=ty0+r*(cs+3),on=z===st.p;rr(g,x0,y0,cs,cs,5);g.fillStyle=on?alpha(C.pink,.35):C.card2;g.fill();if(on){g.strokeStyle=C.pink;g.lineWidth=2;g.stroke()}T(g,EL[z-1][0],x0+cs/2,y0+cs/2+1,{c:on?C.ink:C.mute,w:700,s:Math.max(10,cs*.38)});P.cells.push([z,x0,y0,cs])})};
L.down=(x,y)=>{const c=(P.cells||[]).find(([z,x0,y0,cs])=>x>=x0&&x<=x0+cs&&y>=y0&&y<=y0+cs);if(c){const z=c[0];set(z,EL[z-1][2],z)}return false};
L.hover=(x,y)=>(P.cells||[]).some(([z,x0,y0,cs])=>x>=x0&&x<=x0+cs&&y>=y0&&y<=y0+cs)?'pointer':'default';
L.pv=(g,w,h)=>{const cx=w/2-30,cy=h/2+4;[30,52].forEach(r=>disc(g,cx,cy,r,null,alpha(C.ink,.2),1));for(let i=0;i<12;i++){const a=i*2.4,d=5*Math.sqrt(i);ball(g,cx+Math.cos(a)*d,cy+Math.sin(a)*d,5,i%2?C.pink:'#94a3b8')}[[30,0],[30,Math.PI],[52,.5],[52,2],[52,3.6],[52,5]].forEach(([r,a])=>disc(g,cx+Math.cos(a)*r,cy+Math.sin(a)*r,4.5,C.sky));rr(g,w-80,h/2-26,56,56,10);g.strokeStyle=C.pink;g.lineWidth=2;g.stroke();T(g,'C',w-52,h/2+4,{c:C.ink,w:800,s:26})};
return L})());

// ===== 7. Konfigurasi elektron =====
LABS.push((()=>{
const AUF=[[1,0],[2,0],[2,1],[3,0],[3,1],[4,0],[3,2],[4,1]],CAP=[2,6,10],SL='spd',GOL=['','IA','IIA','IIIB','IVB','VB','VIB','VIIB','VIIIB','VIIIB','VIIIB','IB','IIB','IIIA','IVA','VA','VIA','VIIA','VIIIA'];
const def=()=>({Z:11,ord:'energi',shell:true,vis:new Set([11])});const st=def();
const L={id:'konfigurasi',name:'Konfigurasi elektron',short:'Konfigurasi',sub:'Elektron mengisi subkulit dari energi terendah',col:'amber',lvl:'Fase F · SMA 11',
 card:'Geser nomor atom 1–36. Elektron mengisi subkulit menurut aturan Aufbau dan Hund, lalu tunjukkan letak unsur di tabel periodik.',
 an:['Kulit dikira selalu diisi penuh berurutan (kalium ditulis 2 8 9); letak unsur di tabel periodik dihafal tanpa alasan.','Diagram kotak orbital yang terisi satu per satu (Aufbau, Hund, Pauli), model kulit, dan tabel periodik 1–36 yang bisa diketuk.','4s terisi sebelum 3d, jadi K = 2 8 8 1. Elektron valensi dan kulit terluar menentukan golongan dan periode; Cr dan Cu adalah pengecualian.'],
 hint:'Geser nomor atom, atau ketuk unsur di tabel periodik',st};
let P={};
function conf(Z){const c=AUF.map(()=>0);let left=Z;AUF.forEach(([n,l],i)=>{const k=Math.min(CAP[l],left);c[i]=k;left-=k});if(Z===24){c[5]=1;c[6]=5}if(Z===29){c[5]=1;c[6]=10}return c}
function pos(Z){return Z===1?[1,1]:Z===2?[1,18]:Z<=4?[2,Z-2]:Z<=10?[2,Z+8]:Z<=12?[3,Z-10]:Z<=18?[3,Z]:Z<=20?[4,Z-18]:[4,Z-18]}
const block=Z=>{const g_=pos(Z)[1];return Z===2||g_<=2?'s':g_<=12?'d':'p'};
function info(Z){const c=conf(Z),sh=[0,0,0,0];AUF.forEach(([n],i)=>sh[n-1]+=c[i]);const[per,gr]=pos(Z),b=block(Z);let val;
 if(b==='d')val=c[5]+c[6];else val=sh[per-1];return{c,sh,per,gr,b,val}}
const str=(Z,ord)=>{const c=conf(Z);let idx=AUF.map((_,i)=>i).filter(i=>c[i]);if(ord==='kulit')idx.sort((a,b)=>AUF[a][0]-AUF[b][0]||AUF[a][1]-AUF[b][1]);return idx.map(i=>AUF[i][0]+SL[AUF[i][1]]+SUP(c[i])).join(' ')};
L.panel=()=>sec('Unsur',ctlRange('Z','Nomor atom Z',1,36,1))+sec('Tampilan',ctlSeg('ord',[['energi','Urutan energi'],['kulit','Urutan kulit']],'Cara menulis konfigurasi')+'<div class="chips">'+chipT('shell','Model kulit')+'</div>');
L.out={Z:v=>v+' · '+EL[v-1][0]};
L.set=k=>{if(k==='Z')st.vis.add(st.Z)};
L.bar=()=>chipA('dn','− 1 elektron')+chipA('up','+ 1 elektron','go')+'<small>Contoh:</small>'+[11,19,26,29].map(z=>`<button class="chip" data-a="go" data-z="${z}">${EL[z-1][1]}</button>`).join('');
L.act={up:()=>{st.Z=Math.min(36,st.Z+1);st.vis.add(st.Z)},dn:()=>{st.Z=Math.max(1,st.Z-1);st.vis.add(st.Z)},go:b=>{st.Z=+b.dataset.z;st.vis.add(st.Z)},reset:()=>{st.Z=11}};
L.space=()=>{L.act.up();refresh()};
L.rows=()=>{const i=info(st.Z),x=EL[st.Z-1];return[['Unsur',`${x[1]} (${x[0]})`],['Konfigurasi',str(st.Z,st.ord),1],['Kulit K L M N',i.sh.filter((v,k)=>v||k<i.per).join(' ')],['Elektron valensi',i.val+(i.b==='d'?' (ns + (n−1)d)':'')],['Periode',i.per],['Golongan',GOL[i.gr]+` (golongan ${i.gr})`],['Blok',i.b]]};
const sameGroup=()=>{const m={};[...st.vis].forEach(z=>{const b=block(z);if(b!=='d'){const g_=pos(z)[1];m[g_]=(m[g_]||0)+1}});return Object.values(m).some(v=>v>=2)};
L.missions=[
 {t:'Pilih kalium (Z = 19). Mengapa 2 8 8 1, bukan 2 8 9?',ok:()=>st.vis.has(19)},
 {t:'Temukan unsur pertama yang mulai mengisi 3d.',ok:()=>st.Z===21},
 {t:'Temukan pengecualian: kromium atau tembaga.',ok:()=>st.Z===24||st.Z===29},
 {t:'Bandingkan dua unsur segolongan A. Apa yang sama?',ok:sameGroup}];
L.note='<b>Elektron mengisi subkulit dari energi terendah</b> (Aufbau): 1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p. Dalam satu subkulit, elektron mengisi orbital satu per satu dulu (Hund), dan setiap orbital berisi paling banyak 2 elektron berlawanan arah (Pauli). Kulit terluar menentukan periode; elektron valensi menentukan golongan. Cr dan Cu memilih 3d setengah penuh atau penuh karena lebih stabil.';
function arrow(g,x,y,h,up,c){const d=up?-1:1;line(g,x,y-d*h/2,x,y+d*h/2,c,2);g.fillStyle=c;g.beginPath();g.moveTo(x,y+d*h/2);g.lineTo(x-4,y+d*h/2-d*6);g.lineTo(x+4,y+d*h/2-d*6);g.fill()}
L.draw=(g,W,H)=>{const i=info(st.Z),x=EL[st.Z-1],wide=W>=640;
 T(g,`${x[1]} (${x[0]}) · Z = ${st.Z}`,16,20,{a:'left',c:C.ink,w:800,s:16});
 let fs=wide?19:16;const s=str(st.Z,st.ord);g.font=`800 ${fs}px ${FONT}`;while(g.measureText(s).width>W-32&&fs>11){fs--;g.font=`800 ${fs}px ${FONT}`}T(g,s,16,48,{a:'left',c:C.amber,w:800,s:fs});
 // rantai urutan
 const cw=(W-32)/8;AUF.forEach(([n,l],k)=>{const f=i.c[k],full=f===CAP[l],x0=16+k*cw;rr(g,x0,68,cw-14,24,8);g.fillStyle=full?alpha(C.green,.25):f?alpha(C.amber,.3):C.card2;g.fill();if(f&&!full){g.strokeStyle=C.amber;g.lineWidth=1.5;g.stroke()}T(g,n+SL[l]+(f?SUP(f):''),x0+(cw-14)/2,80,{c:f?C.ink:C.mute,w:700,s:Math.min(13,cw*.26)});if(k<7)T(g,'→',x0+cw-7,80,{s:12})});
 // kotak orbital
 const pt=Math.max(150,H*.32),tableH=Math.min(4*34,H*.3),oy0=108,oy1=H-tableH-24,rh=(oy1-oy0)/4,inl=rh<44,b=Math.min(26,rh*.8,(wide?W*.62:W-80)/(inl?15:13));
 for(let n=1;n<=4;n++){const y=oy0+rh*(n-.5);T(g,`n=${n} (${'KLMN'[n-1]})`,16,y,{a:'left',s:12.5,c:i.sh[n-1]?C.ink:C.mute,w:700});let xx=92;
  AUF.map((a,k)=>[a,k]).filter(([[nn]])=>nn===n).sort((p,q)=>p[0][1]-q[0][1]).forEach(([[nn,l],k])=>{const m=CAP[l]/2,f=i.c[k];if(inl){T(g,n+SL[l],xx,y,{a:'left',s:12});xx+=24}else T(g,n+SL[l],xx,y-b/2-8,{a:'left',s:11.5});for(let j=0;j<m;j++){const bx=xx+j*b;g.strokeStyle=f?C.amber:C.line2;g.lineWidth=1.2;g.strokeRect(bx,y-b/2,b,b);const ups=Math.min(f,m),dns=Math.max(0,f-m);if(j<ups)arrow(g,bx+b*.34,y,b*.7,true,C.ink);if(j<dns)arrow(g,bx+b*.66,y,b*.7,false,C.ink)}xx+=m*b+(inl?10:16)})}
 // model kulit
 if(st.shell&&wide){const R0=Math.min(W*.17,(oy1-oy0)/2-6),cx=W-R0-20,cy=(oy0+oy1)/2;disc(g,cx,cy,7,C.pink);i.sh.forEach((k,j)=>{if(!k&&j>=i.per)return;const r=R0*(j+1)/4;disc(g,cx,cy,r,null,alpha(C.ink,.2),1);for(let q=0;q<k;q++){const a=q/k*TAU-Math.PI/2;disc(g,cx+Math.cos(a)*r,cy+Math.sin(a)*r,3.2,C.sky)}});T(g,i.sh.filter((v,k)=>v||k<i.per).join(' · '),cx,cy+R0+12,{c:C.ink,w:800,s:13})}
 // tabel periodik 1–36
 const tw=(W-24)/18,th=Math.min(32,tableH/4-2),ty0=H-4*(th+2)-8;P.cells=[];const BC={s:C.sky,p:C.amber,d:C.violet};
 for(let z=1;z<=36;z++){const[pe,gr]=pos(z),x0=12+(gr-1)*tw,y0=ty0+(pe-1)*(th+2),on=z===st.Z;rr(g,x0+1,y0,tw-2,th,4);g.fillStyle=alpha(BC[block(z)],on?.6:.16);g.fill();if(on){g.strokeStyle=C.ink;g.lineWidth=2;g.stroke()}T(g,EL[z-1][0],x0+tw/2,y0+th/2+1,{c:on?C.ink:C.mute,w:700,s:Math.max(9.5,Math.min(13,tw*.42))});P.cells.push([z,x0,y0,tw,th])}
 const lx=12+2.4*tw,ly=ty0+th/2;[['blok s',C.sky],['blok d',C.violet],['blok p',C.amber]].forEach(([t,c],k)=>{g.fillStyle=alpha(c,.6);g.fillRect(lx+k*72,ly-5,10,10);T(g,t,lx+k*72+15,ly,{a:'left',c,w:700,s:12.5})})};
const hit=(x,y)=>(P.cells||[]).find(([z,x0,y0,w,h])=>x>=x0&&x<=x0+w&&y>=y0&&y<=y0+h);
L.down=(x,y)=>{const c=hit(x,y);if(c){st.Z=c[0];st.vis.add(st.Z)}return false};
L.hover=(x,y)=>hit(x,y)?'pointer':'default';
L.pv=(g,w,h)=>{const y=h/2;[['1s',1],['2s',1],['2p',3],['3s',1]].forEach(([t,m],k)=>{const x0=18+k*58;for(let j=0;j<m;j++){g.strokeStyle=C.amber;g.lineWidth=1.2;g.strokeRect(x0+j*16,y-8,16,16);arrow(g,x0+j*16+5,y,11,true,C.ink);if(k<3)arrow(g,x0+j*16+11,y,11,false,C.ink)}T(g,t,x0+8,y-18,{s:11})});for(let z=0;z<18;z++)for(let r=0;r<3;r++){if(r<2&&z>1&&z<12)continue;if(r===0&&z>0&&z<17)continue;g.fillStyle=alpha(z<2?C.sky:z<12?C.violet:C.amber,.4);g.fillRect(12+z*((w-24)/18),h-40+r*11,(w-24)/18-2,9)}};
return L})());
