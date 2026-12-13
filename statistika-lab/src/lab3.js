// ===== 5. Histogram & data berkelompok =====
LABS.push((()=>{
const gen=seed=>{const r=rng(seed);return Array.from({length:60},()=>clamp(Math.round(158+gauss(r)*7),138,180))};
const def=()=>{const d=gen(7);return{seed:7,d,p:5,lo:Math.floor(Math.min(...d)/5)*5,raw:true,poly:false,ogive:false,hov:-1,stg:false}};
const st=def();
const L={id:'histogram',name:'Histogram & data berkelompok',short:'Histogram',sub:'Tinggi badan 60 siswa dikelompokkan ke kelas interval',col:'sky',lvl:'Fase E · SMA',
 card:'Ubah lebar kelas dan batas bawah. Histogram, poligon, ogif, dan tabel frekuensi menyesuaikan seketika.',
 an:['Salah paham: histogram disamakan dengan diagram batang; rata-rata data kelompok dianggap sama persis dengan rata-rata asli.','60 data tinggi badan dikelompokkan ulang saat lebar kelas digeser, lengkap dengan tabel, poligon, dan ogif.','Bentuk histogram bergantung pada pilihan kelas; x̄ kelompok (pakai titik tengah) hanya perkiraan dari x̄ asli.'],
 hint:'Arahkan ke batang untuk melihat kelasnya',st};
let P={};
const cls=()=>{const out=[],d=st.d;let F=0;for(let lb=st.lo;lb<=Math.max(...d);lb+=st.p){const ub=lb+st.p-1,f=d.filter(v=>v>=lb&&v<=ub).length;F+=f;out.push({lb,ub,x:(lb+ub)/2,f,F})}return out};
const G=()=>{const c=cls(),n=st.d.length,m=St.sum(c.map(k=>k.f*k.x))/n;let i=c.findIndex(k=>k.F>=n/2);const k=c[i],Fb=i?c[i-1].F:0;const me=k.lb-.5+(n/2-Fb)/k.f*st.p;
 const mi=c.reduce((a,k,j)=>k.f>c[a].f?j:a,0),d1=c[mi].f-(mi?c[mi-1].f:0),d2=c[mi].f-(mi<c.length-1?c[mi+1].f:0);const mo=c[mi].lb-.5+(d1+d2?d1/(d1+d2):.5)*st.p;
 return{c,n,m,me,mo,mi,ma:St.mean(st.d),mea:St.median(st.d)}};
L.panel=()=>sec('Kelas interval',ctlRange('p','Lebar kelas p',2,10,1)+ctlRange('lo','Batas bawah kelas pertama',130,160,1))+sec('Tampilkan','<div class="chips">'+chipT('raw','Data mentah')+chipT('poly','Poligon frekuensi')+chipT('ogive','Ogif')+'</div>');
L.out={p:v=>v+' cm',lo:v=>v+' cm'};
L.sync=()=>{const i=$('#panel input[data-k=lo]');if(i){const mn=Math.min(...st.d);i.min=mn-9;i.max=mn;i.value=st.lo}};
L.set=k=>{if(k==='p'){st.stg=false;const mn=Math.min(...st.d);st.lo=clamp(st.lo,mn-st.p+1,mn)}};
L.bar=()=>chipA('baru','Data baru','go')+chipA('sturges','Aturan Sturges')+chipA('reset','Contoh awal');
L.act={baru:()=>{st.seed=1+Math.floor(R()*1e6);st.d=gen(st.seed);st.lo=Math.floor(Math.min(...st.d)/st.p)*st.p},
 sturges:()=>{const n=st.d.length,k=Math.round(1+3.3*Math.log10(n)),mn=Math.min(...st.d),mx=Math.max(...st.d);st.p=clamp(Math.ceil((mx-mn+1)/k),2,10);st.lo=mn;st.stg=true},
 reset:()=>Object.assign(st,def())};
L.rows=()=>{const s=G();return[['Banyak data n',fmt(s.n)],['Banyak kelas k',fmt(s.c.length)],['x̄ asli (60 data)',fmtA(s.ma,2)],['x̄ kelompok Σf·xᵢ / n',fmtA(s.m,2),1],['Selisih x̄',fmtA(Math.abs(s.m-s.ma),2)],['Median asli · kelompok',fmtA(s.mea,1)+' · '+fmtA(s.me,2)],['Modus kelompok',fmtA(s.mo,2)]]};
L.missions=[
 {t:'Perkecil lebar kelas jadi 2 cm. Bentuknya makin halus atau bergerigi?',ok:()=>st.p===2},
 {t:'Gunakan Aturan Sturges: k ≈ 1 + 3,3 log n.',ok:()=>st.stg},
 {t:'Nyalakan ogif, lalu baca median pada F = n/2.',ok:()=>st.ogive},
 {t:'Temukan pengelompokan dengan selisih x̄ di bawah 0,1.',ok:()=>{const s=G();return Math.abs(s.m-s.ma)<.1}}];
L.note='<b>Batang histogram saling menempel</b> karena tinggi badan adalah data kontinu: kelas 150–154 sebenarnya mencakup 149,5 sampai 154,5 (tepi kelas). Rata-rata data kelompok memakai titik tengah xᵢ, jadi hanya perkiraan.';
L.extra=()=>{const s=G();return`<h3>Tabel distribusi frekuensi</h3><div class="scroll"><table class="stack dt"><thead><tr><th>Kelas</th><th>Tepi kelas</th><th>Titik tengah xᵢ</th><th>f</th><th>f · xᵢ</th><th>F kumulatif</th></tr></thead><tbody>${s.c.map((k,i)=>`<tr${st.hov===i?' class="sel"':''}><td>${k.lb}–${k.ub}</td><td>${fmtA(k.lb-.5,1)}–${fmtA(k.ub+.5,1)}</td><td>${fmtA(k.x,1)}</td><td>${k.f}</td><td>${fmtA(k.f*k.x,1)}</td><td>${k.F}</td></tr>`).join('')}</tbody><tfoot><tr><td>Jumlah</td><td></td><td></td><td>${s.n}</td><td>${fmtA(St.sum(s.c.map(k=>k.f*k.x)),1)}</td><td></td></tr></tfoot></table></div>`};
L.draw=(g,W,H)=>{const s=G(),c=s.c,n=s.n,lo=c[0].lb-.5-st.p*.6,hi=c[c.length-1].ub+.5+st.p*.6,x0=44,x1=W-(st.ogive?44:18),X=v=>x0+(v-lo)/(hi-lo)*(x1-x0);
 const yR=st.raw?Math.max(56,H*.2):14,y0=yR+40,y1=H-48,fm=Math.max(...c.map(k=>k.f)),ym=Math.ceil((fm+1)/2)*2,Y=v=>y1-v/ym*(y1-y0);P={X,c,y0,y1,lo,hi,x0,x1};
 if(st.raw){const k={};T(g,'Data mentah',x0-34,10,{a:'left',s:12.5});st.d.forEach(v=>{k[v]=(k[v]||0)+1;disc(g,X(v),yR-(k[v]-1)*6.5,3,alpha(C.ink,.7))})}
 for(let v=0;v<=ym;v+=ym>12?4:2){line(g,x0,Y(v),x1,Y(v),C.cvgrid,1);T(g,v,x0-8,Y(v),{a:'right',s:12})}T(g,'f',x0-8,y0-16,{a:'right',c:C.ink,w:800});
 c.forEach((k,i)=>{const a=X(k.lb-.5),b=X(k.ub+.5),hot=st.hov===i;g.fillStyle=alpha(C.sky,hot?.7:.38);g.fillRect(a,Y(k.f),b-a,y1-Y(k.f));g.strokeStyle=C.sky;g.lineWidth=1.5;g.strokeRect(a,Y(k.f),b-a,y1-Y(k.f));if(k.f&&b-a>16)T(g,k.f,(a+b)/2,Y(k.f)-10,{c:C.ink,w:800,s:12.5})});
 line(g,x0,y1,x1,y1,C.cvaxis,1.5);
 const gap=X(st.p)-X(0),ev=Math.max(1,Math.ceil(44/gap));c.concat([{lb:c[c.length-1].ub+1}]).forEach((k,i)=>{const x=X(k.lb-.5);line(g,x,y1,x,y1+5,C.cvaxis,1);if(i%ev===0)T(g,fmtA(k.lb-.5,1),x,y1+16,{s:12})});
 T(g,'tinggi badan (cm)',x1,y1+34,{a:'right',s:12.5});
 if(st.poly){g.strokeStyle=C.amber;g.lineWidth=2.5;g.beginPath();g.moveTo(X(c[0].x-st.p),Y(0));c.forEach(k=>g.lineTo(X(k.x),Y(k.f)));g.lineTo(X(c[c.length-1].x+st.p),Y(0));g.stroke();c.forEach(k=>disc(g,X(k.x),Y(k.f),4,C.amber))}
 if(st.ogive){const Yo=v=>y1-v/n*(y1-y0);g.strokeStyle=C.green;g.lineWidth=2.5;g.beginPath();g.moveTo(X(c[0].lb-.5),Yo(0));c.forEach(k=>g.lineTo(X(k.ub+.5),Yo(k.F)));g.stroke();c.forEach(k=>disc(g,X(k.ub+.5),Yo(k.F),3.5,C.green));
  T(g,n,x1+8,Yo(n),{a:'left',c:C.green,s:12});T(g,n/2,x1+8,Yo(n/2),{a:'left',c:C.green,s:12});T(g,'F',x1+8,y0-16,{a:'left',c:C.green,w:800});
  line(g,x0,Yo(n/2),X(s.me),Yo(n/2),C.green,1.2,[4,4]);line(g,X(s.me),Yo(n/2),X(s.me),y1,C.green,1.2,[4,4]);badge(g,'Me ≈ '+fmtA(s.me,1),X(s.me),y1-14,C.green,{W})}
 line(g,X(s.ma),y0-6,X(s.ma),y1,C.amber,2);line(g,X(s.m),y0-6,X(s.m),y1,C.violet,2,[6,4]);
 const L1=s.ma<=s.m;badge(g,'x̄ asli '+fmtA(s.ma,1),X(s.ma),y0-20,C.amber,{a:L1?'right':'left',W});badge(g,'x̄ kelompok '+fmtA(s.m,1),X(s.m),y0-20,C.violet,{a:L1?'left':'right',W});
 if(st.hov>=0&&c[st.hov]){const k=c[st.hov];const t=`Kelas ${k.lb}–${k.ub} · f = ${k.f} · xᵢ = ${fmtA(k.x,1)}`;g.font=`700 13px ${FONT}`;const w=g.measureText(t).width+20;rr(g,W-w-10,y0+4,w,28,8);g.fillStyle=C.card2;g.fill();T(g,t,W-w/2-10,y0+18,{c:C.ink,w:700})}};
L.hover=(x,y)=>{if(!P.c)return;let h=-1;if(y>P.y0-20&&y<P.y1+4){const v=P.lo+(x-P.x0)/(P.x1-P.x0)*(P.hi-P.lo);h=P.c.findIndex(k=>v>=k.lb-.5&&v<k.ub+.5)}if(h!==st.hov){st.hov=h;refresh()}return h>=0?'pointer':'default'};
L.down=(x,y)=>{L.hover(x,y);return false};
L.pv=(g,w,h)=>{const f=[2,5,9,14,11,6,3];const bw=(w-40)/7;f.forEach((v,i)=>{g.fillStyle=alpha(C.sky,.45);g.fillRect(20+i*bw,h-14-v*8,bw,v*8);g.strokeStyle=C.sky;g.strokeRect(20+i*bw,h-14-v*8,bw,v*8)});g.strokeStyle=C.amber;g.lineWidth=2.5;g.beginPath();f.forEach((v,i)=>g.lineTo(20+(i+.5)*bw,h-14-v*8));g.stroke()};
return L})());

// ===== 6. Peluang empiris =====
LABS.push((()=>{
const MODES={koin:{n:'Koin',o:['Angka','Gambar'],p:[.5,.5],ev:0},dadu:{n:'Dadu',o:['1','2','3','4','5','6'],p:Array(6).fill(1/6),ev:5},
 dua:{n:'Dua dadu',o:Array.from({length:11},(_,i)=>String(i+2)),p:Array.from({length:11},(_,i)=>(6-Math.abs(i-5))/36),ev:10},
 spin:{n:'Spinner',o:['Merah','Biru','Kuning'],p:[.5,.25,.25],ev:0}};
const MAX=20000;
const def=()=>({mode:'koin',seq:new Uint8Array(MAX),n:0,cnt:[0,0],ev:0,auto:false,roll:0,last:-1,faces:[1,1],ang:-Math.PI/2,ang0:0,ang1:0});
const st=def();
const L={id:'peluang',name:'Peluang empiris',short:'Peluang',sub:'Frekuensi relatif mendekati peluang teoretis',col:'amber',lvl:'Fase D–E · SMP–SMA',
 card:'Lempar koin, dadu, dua dadu, atau putar spinner ribuan kali dan saksikan frekuensi relatif mendekati peluangnya.',
 an:['Salah paham: 10 lemparan koin harus 5 Angka; setelah beberapa Angka, Gambar "lebih mungkin"; semua jumlah dua dadu sama peluangnya.','Percobaan berulang (1, 10, 100 kali, atau otomatis) dengan grafik frekuensi relatif terhadap banyak percobaan.','Hasil awal melompat-lompat, lalu menetap di dekat garis peluang teoretis (hukum bilangan besar). Jumlah 7 paling sering.'],
 hint:'Ketuk batang untuk memilih kejadian yang diamati',st,live:true};
let P={};
const M=()=>MODES[st.mode];
function pick(){const m=M();if(st.mode==='dua'){const a=1+Math.floor(R()*6),b=1+Math.floor(R()*6);st.faces=[a,b];return a+b-2}let r=R(),i=0;while(i<m.p.length-1&&r>=m.p[i]){r-=m.p[i];i++}if(st.mode==='dadu')st.faces=[i+1,1];return i}
function toss(k,anim){for(let j=0;j<k&&st.n<MAX;j++){const i=pick();st.cnt[i]++;st.seq[st.n++]=i;st.last=i}
 if(st.mode==='spin'&&st.last>=0){const m=M();let a=0;for(let i=0;i<st.last;i++)a+=m.p[i];const tgt=-Math.PI/2+(a+m.p[st.last]*(.15+.7*R()))*TAU;st.ang0=st.ang;st.ang1=tgt+TAU*(anim?3:1)+Math.ceil((st.ang-tgt)/TAU)*TAU}
 st.roll=anim&&!RM.matches?.6:.001;if(st.n>=MAX)st.auto=false}
L.panel=()=>sec('Percobaan',ctlSeg('mode',Object.entries(MODES).map(([k,m])=>[k,m.n]),'Jenis percobaan'));
L.bar=()=>chipA('t1','Lempar 1×','go')+chipA('t10','10×')+chipA('t100','100×')+chipT('auto','Otomatis')+chipA('clear','Ulang hitungan');
L.set=k=>{if(k==='mode'){const m=M();Object.assign(st,{n:0,cnt:m.o.map(()=>0),ev:m.ev,auto:false,last:-1})}};
L.act={t1:()=>toss(1,true),t10:()=>toss(10,false),t100:()=>toss(100,false),clear:()=>{st.n=0;st.cnt=M().o.map(()=>0);st.auto=false;st.last=-1},reset:()=>{st.mode='koin';L.set('mode')}};
L.space=()=>{toss(1,true);refresh()};
L.leave=()=>{st.auto=false};
const ex=()=>{const m=M(),f=st.cnt[st.ev]||0;return{m,f,rel:st.n?f/st.n:NaN,p:m.p[st.ev]}};
const pf=p=>{const m=M();if(st.mode==='dua')return`${Math.round(p*36)}/36`;if(st.mode==='dadu')return'1/6';return p===.5?'1/2':'1/4'};
L.rows=()=>{const e=ex();return[['Banyak percobaan n',fmt(st.n)],['Kejadian diamati',(st.mode==='dua'?'jumlah ':'')+e.m.o[st.ev]],['Frekuensi kejadian f',fmt(e.f)],['Frekuensi relatif f/n',fmt(e.rel,3),1],['Peluang teoretis P',pf(e.p)+' ≈ '+fmt(e.p,3)],['Frekuensi harapan n × P',fmtA(st.n*e.p,1)],['Selisih |f/n − P|',fmt(Math.abs(e.rel-e.p),3)]]};
L.missions=[
 {t:'Lakukan 10 percobaan. Apakah hasilnya pas dengan teori?',ok:()=>st.n>=10},
 {t:'Lanjutkan sampai 1.000 percobaan. Selisihnya mengecil?',ok:()=>st.n>=1000},
 {t:'Dua dadu: jumlah berapa yang paling sering? Ketuk batangnya (minimal 200 lemparan).',ok:()=>st.mode==='dua'&&st.ev===5&&st.n>=200},
 {t:'Spinner: buktikan Merah muncul sekitar setengah dari 500 putaran.',ok:()=>st.mode==='spin'&&st.n>=500&&st.ev===0&&Math.abs(st.cnt[0]/st.n-.5)<.04}];
L.note='<b>Frekuensi relatif = f/n.</b> Dengan sedikit percobaan hasilnya bisa jauh dari peluang teoretis; makin banyak percobaan, makin dekat (hukum bilangan besar). Koin tidak punya ingatan: setelah lima Angka, peluang Gambar tetap 1/2.';
L.tick=dt=>{let ch=false;if(st.auto){toss(Math.min(40,1+Math.floor(st.n/25)),false);ch=true}if(st.roll>0){st.roll=Math.max(0,st.roll-dt);const t=1-st.roll/.6;st.ang=st.ang0+(st.ang1-st.ang0)*(st.roll<=.001?1:1-(1-t)**3);if(st.roll===0)st.ang=st.ang1;ch=true}return ch};
function die(g,x,y,s,v){rr(g,x-s/2,y-s/2,s,s,s*.18);g.fillStyle='#f8fafc';g.fill();g.strokeStyle=C.line2;g.lineWidth=2;g.stroke();const q=s*.26,pp={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]}[v];pp.forEach(([a,b])=>disc(g,x+a*q,y+b*q,s*.085,v===1?'#dc2626':'#0b1426'))}
L.draw=(g,W,H)=>{const m=M(),k=m.o.length,ow=Math.min(W*.34,H*.46),top=H*.5,P2=PAL();
 // benda
 const cx=ow/2+8,cy=top/2+6,rolling=st.roll>0.001;
 if(st.mode==='koin'){const v=rolling?(Math.floor(st.roll*20)%2):st.last,sx=rolling?Math.abs(Math.cos(st.roll*40)):1,r=ow*.32;g.save();g.translate(cx,cy);g.scale(Math.max(.08,sx),1);disc(g,0,0,r,C.amber,alpha(C.ink,.3),3);disc(g,0,0,r*.8,null,alpha('#000',.25),2);T(g,v===1?'G':'A',0,2,{c:'#3b2300',w:800,s:r*.9});g.restore();if(!rolling&&st.last>=0)T(g,m.o[st.last],cx,cy+r+20,{c:C.ink,w:800,s:15})}
 else if(st.mode==='dadu'||st.mode==='dua'){const two=st.mode==='dua',s=Math.min(ow*(two?.36:.5),top*.5);const f=rolling?[1+Math.floor(R()*6),1+Math.floor(R()*6)]:st.faces;if(st.last<0&&!rolling)f[0]=f[1]=1;
  if(two){die(g,cx-s*.6,cy,s,f[0]);die(g,cx+s*.6,cy,s,f[1]);if(!rolling&&st.last>=0)T(g,`${f[0]} + ${f[1]} = ${f[0]+f[1]}`,cx,cy+s/2+22,{c:C.ink,w:800,s:15})}else{die(g,cx,cy,s,f[0]);if(!rolling&&st.last>=0)T(g,'muncul '+f[0],cx,cy+s/2+22,{c:C.ink,w:800,s:15})}}
 else{const r=Math.min(ow*.38,top*.38),cols=[C.red,C.sky,C.amber];let a=-Math.PI/2;m.p.forEach((p,i)=>{g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,r,a,a+p*TAU);g.closePath();g.fillStyle=alpha(cols[i],.8);g.fill();g.strokeStyle=C.cv;g.lineWidth=2;g.stroke();a+=p*TAU});
  g.save();g.translate(cx,cy);g.rotate(st.ang);g.fillStyle=C.ink;g.beginPath();g.moveTo(r*.9,0);g.lineTo(-r*.15,-r*.08);g.lineTo(-r*.15,r*.08);g.closePath();g.fill();g.restore();disc(g,cx,cy,r*.1,C.ink);if(!rolling&&st.last>=0)T(g,m.o[st.last],cx,cy+r+18,{c:C.ink,w:800,s:15})}
 // diagram batang frekuensi relatif
 const bx0=ow+40,bx1=W-14,by0=26,by1=top-30,ymax=Math.min(1,Math.max(...m.p)*1.8,Math.max(.2,...st.cnt.map(c=>st.n?c/st.n*1.1:0))),Yb=v=>by1-Math.min(v,ymax)/ymax*(by1-by0),sw=(bx1-bx0)/k;P={bx0,sw,by0,by1,k};
 T(g,'Frekuensi relatif',bx0-30,10,{a:'left',s:12.5});[0,ymax/2,ymax].forEach(v=>{line(g,bx0,Yb(v),bx1,Yb(v),C.cvgrid,1);T(g,fmt(v,2),bx0-6,Yb(v),{a:'right',s:11.5})});
 m.o.forEach((o,i)=>{const bw=Math.min(sw*.7,60),x=bx0+sw*i+(sw-bw)/2,v=st.n?st.cnt[i]/st.n:0,on=i===st.ev;rr(g,x,Yb(v),bw,by1-Yb(v),4);g.fillStyle=on?alpha(C.amber,.9):alpha(C.mute,.45);g.fill();line(g,x-3,Yb(m.p[i]),x+bw+3,Yb(m.p[i]),on?C.ink:alpha(C.ink,.6),2,[4,3]);T(g,st.mode==='spin'?o:o.slice(0,6),x+bw/2,by1+13,{s:sw<34?11:12.5,c:on?C.ink:C.mute,w:on?800:600})});
 T(g,'- - teori',bx1,10,{a:'right',s:12});
 // grafik garis f/n terhadap n
 const lx0=46,lx1=W-16,ly0=top+30,ly1=H-34,pe=m.p[st.ev],lm=Math.min(1,Math.max(.4,pe*2.4)),Xl=i=>lx0+i/Math.max(st.n,10)*(lx1-lx0),Yl=v=>ly1-Math.min(v,lm)/lm*(ly1-ly0);
 T(g,`Frekuensi relatif "${(st.mode==='dua'?'jumlah ':'')+m.o[st.ev]}" setelah n percobaan`,lx0-30,top+12,{a:'left',c:C.ink,w:700,s:13});
 [0,lm/2,lm].forEach(v=>{line(g,lx0,Yl(v),lx1,Yl(v),C.cvgrid,1);T(g,fmt(v,2),lx0-6,Yl(v),{a:'right',s:11.5})});line(g,lx0,ly1,lx1,ly1,C.cvaxis,1.5);
 line(g,lx0,Yl(pe),lx1,Yl(pe),C.green,2,[6,5]);T(g,'P = '+fmt(pe,3),lx1,Yl(pe)-11,{a:'right',c:C.green,w:800,s:12.5});
 T(g,'0',lx0,ly1+14,{s:12});T(g,fmt(Math.max(st.n,10)),lx1,ly1+14,{a:'right',s:12});T(g,'n',(lx0+lx1)/2,ly1+14,{s:12});
 if(st.n){g.strokeStyle=C.amber;g.lineWidth=2;g.beginPath();let c=0;const step=Math.max(1,Math.floor(st.n/700));for(let i=0;i<st.n;i++){if(st.seq[i]===st.ev)c++;if(i%step===0||i===st.n-1)g.lineTo(Xl(i+1),Yl(c/(i+1)))}g.stroke();disc(g,Xl(st.n),Yl(c/st.n),4.5,C.amber)}};
L.down=(x,y)=>{if(!P.sw)return false;const i=Math.floor((x-P.bx0)/P.sw);if(i>=0&&i<P.k&&y>P.by0-10&&y<P.by1+22)st.ev=i;return false};
L.hover=(x,y)=>{if(!P.sw)return;const i=Math.floor((x-P.bx0)/P.sw);return i>=0&&i<P.k&&y>P.by0-10&&y<P.by1+22?'pointer':'default'};
L.pv=(g,w,h)=>{const r=rng(3);g.strokeStyle=C.amber;g.lineWidth=2;g.beginPath();let c=0;for(let i=1;i<=300;i++){if(r()<1/6)c++;g.lineTo(16+i/300*(w-32),h-20-Math.min(c/i,.5)/.5*(h-50))}g.stroke();line(g,16,h-20-(1/6)/.5*(h-50),w-16,h-20-(1/6)/.5*(h-50),C.green,2,[6,5]);die(g,w-44,40,40,6)};
return L})());
