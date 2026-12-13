// ===== 7. Korelasi & regresi =====
LABS.push((()=>{
const mk=(seed,f,k=12)=>{const r=rng(seed);return Array.from({length:k},()=>{const x=Math.round((.6+r()*8.8)*10)/10;return[x,clamp(Math.round(f(x,r)),2,98)]})};
const PRE={pos:()=>mk(11,(x,r)=>32+6.2*x+gauss(r)*6),neg:()=>mk(12,(x,r)=>92-6.5*x+gauss(r)*7),nol:()=>mk(13,(x,r)=>55+gauss(r)*17,14),
 lengkung:()=>mk(14,(x,r)=>92-3.4*(x-5)**2+gauss(r)*3,14),pencil:()=>[...mk(11,(x,r)=>32+6.2*x+gauss(r)*6),[9.4,14]]};
const def=()=>({pts:PRE.pos(),pre:'pos',reg:true,sq:false,guess:false,ctr:false,g1:40,g2:80,px:6,del:false});const st=def();
const L={id:'korelasi',name:'Korelasi & regresi',short:'Korelasi',sub:'Hubungan jam belajar dan nilai ulangan',col:'pink',lvl:'Fase E–F · SMA',
 card:'Tambah dan seret titik pada diagram pencar. Koefisien r dan garis regresi menyesuaikan, lalu coba kalahkan garisnya.',
 an:['Salah paham: r kecil berarti "tidak ada hubungan"; garis regresi ditarik asal lewat titik; korelasi kuat dikira sebab-akibat.','Diagram pencar yang bisa diedit, garis kuadrat terkecil, persegi sisa, dan garis tebakan milik murid.','Persegi sisa garis regresi paling kecil totalnya. Pola melengkung punya r ≈ 0 walau hubungannya jelas; satu pencilan menjatuhkan r.'],
 hint:'Ketuk untuk menambah titik · seret keluar grafik untuk menghapus',st};
let P={};
const fit=pts=>{const n=pts.length;if(n<2)return null;const mx=St.mean(pts.map(p=>p[0])),my=St.mean(pts.map(p=>p[1]));let sxx=0,syy=0,sxy=0;pts.forEach(([x,y])=>{sxx+=(x-mx)**2;syy+=(y-my)**2;sxy+=(x-mx)*(y-my)});if(sxx<1e-9)return null;const b=sxy/sxx,a=my-b*mx,r=syy>1e-9?sxy/Math.sqrt(sxx*syy):0;return{n,mx,my,a,b,r,sse:St.sum(pts.map(([x,y])=>(y-a-b*x)**2))}};
const gl=()=>{const b=(st.g2-st.g1)/8,a=st.g1-b;return{a,b,sse:St.sum(st.pts.map(([x,y])=>(y-a-b*x)**2))}};
const kuat=r=>{const a=Math.abs(r),s=r>0?'positif':'negatif';return a<.2?'sangat lemah':a<.4?'lemah '+s:a<.6?'sedang '+s:a<.8?'kuat '+s:'sangat kuat '+s};
L.panel=()=>sec('Tampilkan','<div class="chips">'+chipT('reg','Garis regresi')+chipT('sq','Persegi sisa')+chipT('guess','Garis tebakanmu')+chipT('ctr','Titik pusat (x̄, ȳ)')+'</div>')+sec('Prediksi',ctlRange('px','Jam belajar x',0,10,.5)+'<div class="check" id="pred"></div>');
L.out={px:v=>fmtA(v,1)+' jam'};
L.sync=()=>{const f=fit(st.pts);$('#pred').innerHTML=f?`ŷ = ${fmtA(f.a,2)} + ${fmtA(f.b,2)} × ${fmtA(st.px,1)} = <b>${fmtA(f.a+f.b*st.px,1)}</b>`:'Butuh minimal 2 titik dengan x berbeda'};
L.bar=()=>'<small>Data:</small>'+chipA('pos','Positif')+chipA('neg','Negatif')+chipA('nol','Tanpa pola')+chipA('lengkung','Melengkung')+chipA('pencil','+ Pencilan')+chipA('kosong','Kosongkan');
const setP=k=>{st.pts=PRE[k]();st.pre=k};
L.act={pos:()=>setP('pos'),neg:()=>setP('neg'),nol:()=>setP('nol'),lengkung:()=>setP('lengkung'),pencil:()=>setP('pencil'),kosong:()=>{st.pts=[];st.pre=''},reset:()=>Object.assign(st,def())};
L.rows=()=>{const f=fit(st.pts),G=gl();const r=[['Banyak titik n',fmt(st.pts.length)],['Koefisien korelasi r',f?fmt(f.r,3):'–',1],['Kekuatan',f?kuat(f.r):'–'],['Garis regresi',f?`ŷ = ${fmtA(f.a,2)} ${f.b<0?'−':'+'} ${fmtA(Math.abs(f.b),2)}x`:'–'],['Koef. determinasi r²',f?fmt(f.r**2,3):'–'],['Jumlah kuadrat sisa (regresi)',f?fmtA(f.sse,0):'–']];if(st.guess)r.push(['Jumlah kuadrat sisa (tebakanmu)',fmtA(G.sse,0)]);return r};
L.missions=[
 {t:'Buat korelasi sangat kuat: r ≥ 0,8 atau r ≤ −0,8.',ok:()=>{const f=fit(st.pts);return f&&Math.abs(f.r)>=.8&&st.pts.length>=5}},
 {t:'Buat r mendekati 0 (|r| < 0,1) dengan minimal 8 titik.',ok:()=>{const f=fit(st.pts);return f&&Math.abs(f.r)<.1&&st.pts.length>=8}},
 {t:'Nyalakan garis tebakanmu dan buat kuadrat sisanya ≤ 110% garis regresi.',ok:()=>{const f=fit(st.pts);return st.guess&&f&&gl().sse<=f.sse*1.1}},
 {t:'Pilih data Melengkung: r kecil, tetapi apakah benar tidak ada hubungan?',ok:()=>st.pre==='lengkung'}];
L.note=()=>{const f=fit(st.pts);return`<b>r mengukur seberapa lurus pola titik</b>, dari −1 sampai 1. Garis regresi adalah garis dengan jumlah kuadrat sisa terkecil (metode kuadrat terkecil). ${f?`Di sini r² = ${fmt(f.r**2,2)}: sekitar ${fmtA(f.r**2*100,0)}% variasi nilai searah dengan jam belajar.`:''} Korelasi kuat belum tentu sebab-akibat.`};
L.draw=(g,W,H)=>{const x0=52,x1=W-18,y0=44,y1=H-48,X=v=>x0+v/10*(x1-x0),Y=v=>y1-v/100*(y1-y0);Object.assign(P,{X,Y,x0,x1,y0,y1});const f=fit(st.pts);
 grid(g,x0,y0,x1,y1,X,Y,1,10,0,10,0,100);line(g,x0,y1,x1,y1,C.cvaxis,1.5);line(g,x0,y0,x0,y1,C.cvaxis,1.5);
 for(let v=0;v<=10;v+=2)T(g,v,X(v),y1+15,{s:12});for(let v=0;v<=100;v+=20)T(g,v,x0-8,Y(v),{a:'right',s:12});
 T(g,'jam belajar per minggu (x)',x1,y1+34,{a:'right',s:12.5});T(g,'nilai (y)',x0-30,y0-24,{a:'left',s:12.5,c:C.ink,w:700});
 const clip=()=>{g.save();g.beginPath();g.rect(x0,y0,x1-x0,y1-y0);g.clip()};
 const sqL=st.guess?gl():f;if(st.sq&&sqL){clip();st.pts.forEach(([x,y])=>{const yh=sqL.a+sqL.b*x,s=Math.abs(Y(y)-Y(yh)),dir=X(x)+s>x1?-1:1;g.fillStyle=alpha(st.guess?C.amber:C.violet,.18);g.strokeStyle=alpha(st.guess?C.amber:C.violet,.7);g.lineWidth=1;g.fillRect(X(x),Math.min(Y(y),Y(yh)),s*dir,s);g.strokeRect(X(x),Math.min(Y(y),Y(yh)),s*dir,s)});g.restore()}
 if(st.reg&&f){clip();line(g,X(0),Y(f.a),X(10),Y(f.a+10*f.b),C.pink,3);g.restore();
  const yp=f.a+f.b*st.px;if(yp>=0&&yp<=100){line(g,X(st.px),y1,X(st.px),Y(yp),C.pink,1.2,[4,4]);line(g,x0,Y(yp),X(st.px),Y(yp),C.pink,1.2,[4,4]);disc(g,X(st.px),Y(yp),6,C.cv,C.pink,3)}}
 if(st.guess){clip();line(g,X(0),Y(st.g1-(st.g2-st.g1)/8),X(10),Y(st.g2+(st.g2-st.g1)/8),C.amber,2.5,[8,5]);g.restore();[[1,st.g1],[9,st.g2]].forEach(([x,y])=>{rr(g,X(x)-11,Y(y)-11,22,22,6);g.fillStyle=C.amber;g.fill();line(g,X(x)-5,Y(y),X(x)+5,Y(y),'#3b2300',2)})}
 if(st.ctr&&f){line(g,X(f.mx),y0,X(f.mx),y1,C.green,1.2,[3,4]);line(g,x0,Y(f.my),x1,Y(f.my),C.green,1.2,[3,4]);disc(g,X(f.mx),Y(f.my),6,C.green);T(g,'(x̄, ȳ)',X(f.mx)+10,Y(f.my)-12,{a:'left',c:C.green,w:800})}
 st.pts.forEach(([x,y],i)=>disc(g,X(x),Y(y),7,P.di===i&&st.del?C.red:C.sky,C.cv,2));
 if(f)badge(g,'r = '+fmt(f.r,2),x1,y0-22,C.pink,{a:'right',W,s:15});
 if(st.del)T(g,'Lepas untuk menghapus',W/2,y0-22,{c:C.red,w:800})};
const inv=(x,y)=>[clamp((x-P.x0)/(P.x1-P.x0)*10,0,10),clamp((P.y1-y)/(P.y1-P.y0)*100,0,100)];
L.down=(x,y)=>{P.di=null;P.h=null;if(st.guess){const h=[[1,'g1'],[9,'g2']].find(([v,k])=>Math.hypot(P.X(v)-x,P.Y(st[k])-y)<22);if(h){P.h=h[1];return true}}
 const i=st.pts.findIndex(([px,py])=>Math.hypot(P.X(px)-x,P.Y(py)-y)<18);if(i>=0){P.di=i;return true}
 if(x>P.x0&&x<P.x1&&y>P.y0&&y<P.y1&&st.pts.length<60){const[a,b]=inv(x,y);st.pts.push([Math.round(a*10)/10,Math.round(b)]);st.pre=''}return false};
L.move=(x,y)=>{if(P.h){st[P.h]=Math.round(inv(x,y)[1]);return}if(P.di==null)return;st.del=x<P.x0-24||x>P.x1+24||y<P.y0-24||y>P.y1+24;const[a,b]=inv(x,y);st.pts[P.di]=[Math.round(a*10)/10,Math.round(b)];st.pre=''};
L.up=()=>{if(P.di!=null&&st.del)st.pts.splice(P.di,1);st.del=false;P.di=null;P.h=null};
L.hover=(x,y)=>{if(!P.X)return;if(st.guess&&[[1,'g1'],[9,'g2']].some(([v,k])=>Math.hypot(P.X(v)-x,P.Y(st[k])-y)<22))return'ns-resize';return st.pts.some(([px,py])=>Math.hypot(P.X(px)-x,P.Y(py)-y)<14)?'grab':'copy'};
L.pv=(g,w,h)=>{const r=rng(5);for(let i=0;i<22;i++){const x=r(),y=.15+.7*x+gauss(r)*.08;disc(g,16+x*(w-32),h-12-y*(h-24),5,C.sky)}line(g,16,h-12-.15*(h-24),w-16,h-12-.85*(h-24),C.pink,3)};
return L})());

// ===== 8. Papan Galton & distribusi normal =====
LABS.push((()=>{
const def=()=>({rows:10,p:.5,bins:Array(11).fill(0),total:0,balls:[],queue:0,qt:0,flow:false,theo:true,curve:true,sig:false,pMoved:false});const st=def();
const L={id:'normal',name:'Papan Galton & distribusi normal',short:'Normal',sub:'Banyak pilihan acak kecil membentuk kurva lonceng',col:'green',lvl:'Fase F · SMA',
 card:'Jatuhkan ratusan bola melewati paku. Tumpukannya membentuk distribusi binomial yang mendekati kurva normal.',
 an:['Salah paham: hasil acak dianggap tidak berpola; kurva normal dianggap rumus hafalan tanpa asal-usul.','Papan Galton: tiap paku memantulkan bola ke kanan dengan peluang p. Banyak baris dan p bisa diubah.','Tumpukan bola mendekati B(n, p) dan kurva normal dengan μ = np, σ = √(np(1 − p)); proporsi dalam μ ± σ dan μ ± 2σ bisa dihitung.'],
 hint:'Tekan tombol 1 bola, 20 bola, atau spasi',st,live:true};
let P={};
const mu=()=>st.rows*st.p,sg=()=>Math.sqrt(st.rows*st.p*(1-st.p));
const clear=()=>{st.bins=Array(st.rows+1).fill(0);st.total=0;st.balls=[];st.queue=0};
const spawn=()=>{if(st.balls.length>260)return;const path=[];for(let i=0;i<st.rows;i++)path.push(R()<st.p?1:0);st.balls.push({path,t:-1})};
L.panel=()=>sec('Papan',ctlRange('rows','Banyak baris paku n',4,14,1)+ctlRange('p','Peluang belok kanan p',.1,.9,.05))+
 sec('Tampilkan','<div class="chips">'+chipT('theo','Harapan binomial')+chipT('curve','Kurva normal')+chipT('sig','Wilayah μ ± σ, ± 2σ')+'</div>');
L.out={rows:v=>v,p:v=>fmt(v,2)};
L.bar=()=>chipA('one','1 bola','go')+chipA('twenty','20 bola')+chipT('flow','Aliran terus')+chipA('inst','+500 instan')+chipA('clr','Kosongkan');
L.set=k=>{if(k==='rows'||k==='p'){if(k==='p'&&Math.abs(st.p-.5)>1e-9)st.pMoved=true;clear()}};
L.act={one:()=>spawn(),twenty:()=>{st.queue+=20},inst:()=>{for(let j=0;j<500;j++){let k=0;for(let i=0;i<st.rows;i++)if(R()<st.p)k++;st.bins[k]++}st.total+=500},clr:clear,reset:()=>{Object.assign(st,def())}};
L.space=()=>{spawn();refresh()};
L.leave=()=>{st.flow=false};
const emp=()=>{const n=st.total;if(!n)return{m:NaN,s:NaN,w1:NaN,w2:NaN};let m=0;st.bins.forEach((c,k)=>m+=c*k);m/=n;let v=0;st.bins.forEach((c,k)=>v+=c*(k-m)**2);const M=mu(),S=sg();const w=t=>st.bins.reduce((a,c,k)=>a+(Math.abs(k-M)<=t*S+1e-9?c:0),0)/n;return{m,s:Math.sqrt(v/n),w1:w(1),w2:w(2)}};
const thw=t=>{let a=0;for(let k=0;k<=st.rows;k++)if(Math.abs(k-mu())<=t*sg()+1e-9)a+=binom(st.rows,k)*st.p**k*(1-st.p)**(st.rows-k);return a};
L.rows=()=>{const e=emp();return[['Bola di wadah',fmt(st.total)],['μ = np',fmtA(mu(),2)],['σ = √(np(1 − p))',fmtA(sg(),2)],['Rata-rata tumpukan',fmtA(e.m,2),1],['Simpangan baku tumpukan',fmtA(e.s,2)],
 ['Dalam μ ± σ (teori binomial)',`${fmtA(e.w1*100,1)}% (${fmtA(thw(1)*100,1)}%)`],['Dalam μ ± 2σ (teori binomial)',`${fmtA(e.w2*100,1)}% (${fmtA(thw(2)*100,1)}%)`]]};
L.missions=[
 {t:'Jatuhkan minimal 100 bola. Bentuk apa yang muncul?',ok:()=>st.total>=100},
 {t:'Ubah p (bukan 0,5), lalu jatuhkan 100 bola. Ke mana puncaknya bergeser?',ok:()=>st.pMoved&&Math.abs(st.p-.5)>1e-9&&st.total>=100},
 {t:'Pakai 14 baris dan 500 bola, lalu nyalakan Kurva normal.',ok:()=>st.rows===14&&st.total>=500&&st.curve},
 {t:'Nyalakan wilayah ±σ: berapa persen bola di dalam μ ± 2σ?',ok:()=>st.sig&&st.total>=200}];
L.note='<b>Setiap paku adalah satu percobaan:</b> ke kanan dengan peluang p. Banyak belokan kanan berdistribusi binomial B(n, p). Makin banyak baris, bentuknya makin mendekati kurva normal; untuk kurva normal, sekitar 68% data ada di μ ± σ dan 95% di μ ± 2σ.';
L.tick=dt=>{let ch=false;if(st.flow){st.qt+=dt;while(st.qt>.07){st.qt-=.07;spawn()}ch=true}if(st.queue>0){st.qt+=dt;while(st.qt>.06&&st.queue>0){st.qt-=.06;st.queue--;spawn()}ch=true}
 const sp=(st.flow||st.queue?11:7)*(RM.matches?3:1);st.balls.forEach(b=>{b.t+=dt*sp});const fin=st.balls.filter(b=>b.t>=st.rows+1);fin.forEach(b=>{st.bins[St.sum(b.path)]++;st.total++});if(fin.length)st.balls=st.balls.filter(b=>b.t<st.rows+1);return ch||st.balls.length>0||fin.length>0};
L.draw=(g,W,H)=>{const n=st.rows,cx=W/2,dx=Math.min((W-40)/(n+1.5),46),dy=Math.min(dx*.85,(H*.48)/(n+1)),y0=34,yb=y0+n*dy+6,yz=H-28,br=Math.max(2.5,Math.min(dx*.18,6));P={};
 // paku
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++)disc(g,cx+(j-i/2)*dx,y0+i*dy,2.8,C.mute);
 // corong
 line(g,cx-dx*.7,y0-30,cx-dx*.25,y0-14,C.line2,2);line(g,cx+dx*.7,y0-30,cx+dx*.25,y0-14,C.line2,2);
 // wadah
 for(let k=0;k<=n+1;k++){const x=cx+(k-.5-n/2)*dx;line(g,x,yb+4,x,yz,C.line2,1.2)}line(g,cx-(n/2+.5)*dx,yz,cx+(n/2+.5)*dx,yz,C.cvaxis,1.5);
 for(let k=0;k<=n;k++)T(g,k,cx+(k-n/2)*dx,yz+13,{s:12});T(g,'banyak belokan kanan',cx+(n/2+.5)*dx,yz+13,{a:'left',s:11.5});
 const binH=yz-yb-24,M=mu(),S=sg(),ex=k=>st.total*binom(n,k)*st.p**k*(1-st.p)**(n-k),pk=Math.max(...st.bins,st.total?ex(Math.round(M))*1.15:0,st.total?st.total*npdf(M,M,S)*1.1:0,1);
 const per=Math.min(2*br,binH/pk),Yv=v=>yz-v*per,stack=pk*2*br<=binH;
 const X=k=>cx+(k-n/2)*dx;
 if(st.sig&&st.total){[[2,.12],[1,.22]].forEach(([t,a])=>{g.beginPath();const lo=Math.max(-.5,M-t*S),hi=Math.min(n+.5,M+t*S);g.moveTo(X(lo),yz);for(let x=lo;x<=hi+1e-9;x+=.05)g.lineTo(X(x),Yv(st.total*npdf(x,M,S)));g.lineTo(X(hi),yz);g.closePath();g.fillStyle=alpha(C.violet,a);g.fill()});
  [-2,-1,1,2].forEach(t=>{const x=M+t*S;if(x>-.5&&x<n+.5){line(g,X(x),yz,X(x),yb+8,C.violet,1,[3,4]);T(g,(t>0?'+':'−')+(Math.abs(t)>1?'2':'')+'σ',X(x),yb+2,{c:C.violet,s:12,w:700})}})}
 st.bins.forEach((c,k)=>{const x=X(k);if(stack){for(let j=0;j<c;j++)disc(g,x,yz-br-j*2*br,br-.4,C.green)}else{g.fillStyle=alpha(C.green,.75);g.fillRect(x-dx/2+3,Yv(c),dx-6,yz-Yv(c))}
  if(c&&!stack&&dx>24)T(g,c,x,Yv(Math.max(c,st.theo?ex(k):0))-12,{s:11.5,c:C.ink})});
 if(st.theo&&st.total)for(let k=0;k<=n;k++)disc(g,X(k),Yv(ex(k)),4,C.cv,C.ink,2);
 if(st.curve&&st.total){g.strokeStyle=C.amber;g.lineWidth=2.5;g.beginPath();for(let x=-.5;x<=n+.5;x+=.05)g.lineTo(X(x),Yv(st.total*npdf(x,M,S)));g.stroke();
  line(g,X(M),yb+14,X(M),yz,C.amber,1.5,[5,4]);badge(g,'μ = '+fmtA(M,1),X(M),yb+18,C.amber,{W})}
 // bola yang sedang jatuh
 st.balls.forEach(b=>{let x,y;if(b.t<0){const f=b.t+1;x=cx;y=y0-30+f*(30-br-3)}else{const j=Math.min(Math.floor(b.t),n),f=b.t-j;const Rj=St.sum(b.path.slice(0,j));const xa=cx+(Rj-j/2)*dx,ya=y0+j*dy-br-3;
  if(j<n){const Rb=Rj+b.path[j],xb=cx+(Rb-(j+1)/2)*dx,yb2=y0+(j+1)*dy-br-3;x=xa+(xb-xa)*f;y=ya+(yb2-ya)*f-Math.sin(Math.PI*f)*dy*.35}else{x=xa;y=ya+f*(yz-ya-br)}}
  disc(g,x,y,br,C.sky)});
 T(g,`B(${n}; ${fmt(st.p,2)})`,14,16,{a:'left',c:C.ink,w:800,s:14})};
L.pv=(g,w,h)=>{const cx=w/2;for(let i=0;i<6;i++)for(let j=0;j<=i;j++)disc(g,cx+(j-i/2)*18,18+i*12,2,C.mute);const c=[1,5,12,18,12,5,1];c.forEach((v,k)=>{g.fillStyle=alpha(C.green,.75);g.fillRect(cx+(k-3)*18-7,h-10-v*3.2,14,v*3.2)});g.strokeStyle=C.amber;g.lineWidth=2.5;g.beginPath();for(let x=-3.5;x<=3.5;x+=.1)g.lineTo(cx+x*18,h-10-60*Math.exp(-x*x/3))
;g.stroke()};
return L})());

// ===== 9. Sampel & populasi =====
LABS.push((()=>{
const N=400,COLS=20;const r0=rng(21);
const POP=Array.from({length:N},(_,i)=>{const es=i%COLS>=16;return Math.round(clamp(Math.exp(.95+.5*gauss(r0))+(es?2.6:0),.3,10)*10)/10});
const ESP=POP.map((_,i)=>i).filter(i=>i%COLS>=16),ALL=POP.map((_,i)=>i);
const MU=St.mean(POP),SIG=St.sd(POP);
const def=()=>({n:10,how:'acak',means:[],last:[],small:false,big:false,biasDone:false});const st=def();
const L={id:'sampel',name:'Sampel & populasi',short:'Sampel',sub:'Jam main gawai per hari dari 400 siswa',col:'violet',lvl:'Fase F · SMA',
 card:'Ambil sampel acak dari 400 siswa berkali-kali. Sebaran rata-rata sampel menyempit saat n bertambah, kecuali bila sampelnya bias.',
 an:['Salah paham: rata-rata sampel pasti sama dengan rata-rata populasi; sampel besar selalu menjamin hasil benar walau cara memilihnya bias.','400 siswa dalam satu kotak; sampel acak atau sampel bias (hanya anggota klub e-sport) diambil berulang kali.','x̄ berubah-ubah; sebarannya menyempit ±σ/√n dan berbentuk lonceng walau populasinya miring. Sampel bias tetap meleset.'],
 hint:'Tekan Ambil 1 sampel atau spasi',st};
let P={};
const take=()=>{const pool=st.how==='acak'?ALL:ESP,k=Math.min(st.n,pool.length),a=[...pool];for(let i=0;i<k;i++){const j=i+Math.floor(R()*(a.length-i));[a[i],a[j]]=[a[j],a[i]]}st.last=a.slice(0,k);st.means.push(St.mean(st.last.map(i=>POP[i])))};
const chk=()=>{const c=st.means.length;if(c>=200&&st.how==='acak'){if(st.n<=5)st.small=true;if(st.n>=40)st.big=true}if(c>=100&&st.how==='bias')st.biasDone=true};
L.panel=()=>sec('Cara mengambil sampel',ctlRange('n','Ukuran sampel n',2,60,1)+ctlSeg('how',[['acak','Acak dari semua'],['bias','Hanya klub e-sport']],'Cara mengambil sampel'));
L.bar=()=>chipA('one','Ambil 1 sampel','go')+chipA('hund','100 sampel')+chipA('clr','Ulang sebaran');
L.out={n:v=>v+' siswa'};
L.set=k=>{if(k==='n'||k==='how'){st.means=[];st.last=[]}};
L.act={one:()=>{take();chk()},hund:()=>{for(let i=0;i<100;i++)take();chk()},clr:()=>{st.means=[];st.last=[]},reset:()=>{const{small,big,biasDone}=st;Object.assign(st,def(),{small,big,biasDone})}};
L.space=()=>{take();chk();refresh()};
L.rows=()=>{const m=st.means,ls=st.last.map(i=>POP[i]);return[['μ populasi (N = 400)',fmtA(MU,2)+' jam'],['σ populasi',fmtA(SIG,2)],['x̄ sampel terakhir',ls.length?fmtA(St.mean(ls),2):'–'],['Banyak sampel diambil',fmt(m.length)],['Rata-rata semua x̄',m.length?fmtA(St.mean(m),2):'–',1],['Simpangan baku x̄',m.length>1?fmtA(St.sd(m),3):'–'],['Perkiraan teori σ/√n',fmtA(SIG/Math.sqrt(st.n),3)]]};
L.missions=[
 {t:'Ambil 1 sampel. Apakah x̄ sama persis dengan μ?',ok:()=>st.means.length>=1},
 {t:'Ambil 200 sampel acak dengan n ≤ 5.',ok:()=>st.small},
 {t:'Ulangi 200 sampel acak dengan n ≥ 40. Sebarannya menyempit?',ok:()=>st.big},
 {t:'Pakai cara "Hanya klub e-sport" untuk 100 sampel. Masih dekat μ?',ok:()=>st.biasDone}];
L.note='<b>x̄ berubah dari sampel ke sampel.</b> Makin besar n, sebaran x̄ makin sempit (kira-kira σ/√n) dan bentuknya mendekati lonceng walau data populasinya miring. Sampel yang bias tetap meleset, sebesar apa pun n.';
const hist=(g,vals,bw,X,y0,y1,col,lo,hi)=>{const c={};vals.forEach(v=>{const k=Math.floor((v-lo)/bw);c[k]=(c[k]||0)+1});const mx=Math.max(1,...Object.values(c));Object.entries(c).forEach(([k,v])=>{const a=X(lo+k*bw),b=X(lo+(+k+1)*bw);g.fillStyle=alpha(col,.55);g.fillRect(a,y1-v/mx*(y1-y0),Math.max(1,b-a-1),v/mx*(y1-y0))})};
L.draw=(g,W,H)=>{const wide=W>=640,gs=wide?Math.min(H-50,W*.42):Math.min(W-24,H*.4),cell=gs/COLS,gx=wide?14:(W-gs)/2,gy=wide?(H-gs)/2+8:30;
 const sel=new Set(st.last);T(g,'Populasi: 400 siswa',gx,gy-14,{a:'left',c:C.ink,w:700});
 // blok klub e-sport
 rr(g,gx+16*cell-2,gy-2,4*cell+4,gs+4,6);g.strokeStyle=alpha(C.pink,.6);g.lineWidth=1.5;g.setLineDash([4,4]);g.stroke();g.setLineDash([]);T(g,'klub e-sport',gx+18*cell,gy+gs+12,{c:C.pink,s:12,w:700});
 POP.forEach((v,i)=>{const x=gx+(i%COLS+.5)*cell,y=gy+(Math.floor(i/COLS)+.5)*cell;disc(g,x,y,cell*.36,mix(C.sky,C.pink,clamp(v/8,0,1)));if(sel.has(i))disc(g,x,y,cell*.5,null,C.ink,2)});
 // grafik kanan / bawah
 const bx0=wide?gx+gs+50:40,bx1=W-16,by0=wide?14:gy+gs+30,by1=H-30,hh=by1-by0,lo=0,hi=10,X=v=>bx0+(v-lo)/(hi-lo)*(bx1-bx0);
 const r1=[by0+16,by0+hh*.3],r2=[by0+hh*.38,by0+hh*.5],r3=[by0+hh*.6,by1];
 T(g,'Populasi',bx0,r1[0]-8,{a:'left',s:12.5,c:C.ink,w:700});hist(g,POP,.5,X,r1[0],r1[1],C.sky,0,10);line(g,bx0,r1[1],bx1,r1[1],C.cvaxis,1);
 T(g,'Sampel terakhir',bx0,r2[0]-8,{a:'left',s:12.5,c:C.ink,w:700});line(g,bx0,r2[1],bx1,r2[1],C.cvaxis,1);st.last.forEach((i,j)=>disc(g,X(POP[i]),r2[1]-6-(j%3)*5,3.5,alpha(C.ink,.8)));
 if(st.last.length){const m=St.mean(st.last.map(i=>POP[i]));tri(g,X(m),r2[1]+2,6,C.violet)}
 T(g,`Sebaran x̄ dari ${fmt(st.means.length)} sampel (n = ${st.n})`,bx0,r3[0]-8,{a:'left',s:12.5,c:C.ink,w:700});hist(g,st.means,.2,X,r3[0]+10,r3[1],C.violet,0,10);
 axis(g,X,lo,hi,r3[1],1,{lab:2});T(g,'jam',bx1,r3[1]+30,{a:'right',s:12});
 line(g,X(MU),r1[0],X(MU),r3[1],C.amber,1.8,[5,4]);badge(g,'μ = '+fmtA(MU,2),X(MU),r1[0]+2,C.amber,{a:'left',W});
 if(st.means.length>1){const m=St.mean(st.means),s=St.sd(st.means);g.fillStyle=alpha(C.violet,.12);g.fillRect(X(m-s),r3[0]+6,X(m+s)-X(m-s),r3[1]-r3[0]-6);T(g,'±1 SB',X(m+s)+4,r3[0]+14,{a:'left',c:C.violet,s:12,w:700})}};
L.pv=(g,w,h)=>{const r=rng(4);for(let i=0;i<120;i++){const x=i%15,y=Math.floor(i/15);disc(g,18+x*11,20+y*15,4,mix(C.sky,C.pink,r()*.8));if(r()<.12)disc(g,18+x*11,20+y*15,6.5,null,C.ink,1.5)}const c=[1,3,7,11,7,3,1];c.forEach((v,k)=>{g.fillStyle=alpha(C.violet,.7);g.fillRect(w-95+k*12,h-14-v*5,10,v*5)})};
return L})());
