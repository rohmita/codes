// ===== 3. Kuartil & diagram kotak =====
LABS.push((()=>{
const PRE={awal:[12,15,17,18,20,21,22,22,24,25,27,30,33,38,45],kumpul:[20,22,23,24,24,25,25,26,26,27,28,29,30],sebar:[3,8,12,17,21,26,30,34,39,43,48,52,57],
 miring:[5,6,7,7,8,9,10,10,11,13,15,19,26,34,47],pencil:[12,15,17,18,20,21,22,22,24,25,27,30,33,38,58]};
const def=()=>({d:[...PRE.awal],fence:false});const st=def(),LO=0,HI=60;
const L={id:'kuartil',name:'Kuartil & diagram kotak',short:'Kuartil',sub:'Membagi data terurut menjadi empat bagian',col:'green',lvl:'Fase D–E · SMP–SMA',
 card:'Seret data waktu tempuh ke sekolah dan lihat kuartil membagi data, lalu diagram kotak-garis terbentuk.',
 an:['Salah paham: kuartil dianggap membagi rentang nilai jadi 4 sama panjang; kotak yang panjang dikira berisi lebih banyak data.','Data titik, deretan data terurut berwarna per kuartil, dan diagram kotak-garis yang sejajar pada satu sumbu.','Setiap bagian berisi jumlah data yang sama walau panjangnya berbeda; jangkauan melonjak karena pencilan, H tidak.'],
 hint:'Seret titik · ketuk area titik untuk menambah',st};
let P={};
const Q=()=>{const q=St.quart(st.d),H_=q.q3-q.q1,lf=q.q1-1.5*H_,uf=q.q3+1.5*H_;const out=st.d.filter(v=>v<lf||v>uf);return{...q,H:H_,lf,uf,out}};
L.panel=()=>sec('Data','<div class="chips">'+chipA('add','+ Data')+chipA('rem','− Data')+'</div>')+sec('Pencilan','<div class="chips">'+chipT('fence','Tandai pencilan')+'</div><p class="qx" style="margin:8px 0 0">Pencilan: data di luar Q1 − 1,5H atau Q3 + 1,5H.</p>');
L.bar=()=>'<small>Data:</small>'+chipA('awal','Contoh awal')+chipA('kumpul','Mengumpul')+chipA('sebar','Menyebar')+chipA('miring','Miring')+chipA('pencil','Ada pencilan');
const setD=a=>st.d=[...a];
L.act={awal:()=>setD(PRE.awal),kumpul:()=>setD(PRE.kumpul),sebar:()=>setD(PRE.sebar),miring:()=>setD(PRE.miring),pencil:()=>setD(PRE.pencil),
 add:()=>{if(st.d.length<30){const q=Q();st.d.push(clamp(Math.round(q.q1+R()*(q.q3-q.q1)),LO,HI))}},rem:()=>{if(st.d.length>4)st.d.pop()},reset:()=>Object.assign(st,def())};
L.rows=()=>{const q=Q();return[['Banyak data n',fmt(st.d.length)],['Minimum',fmtA(q.min)],['Kuartil bawah Q1',fmtA(q.q1,1)],['Median Q2',fmtA(q.q2,1)],['Kuartil atas Q3',fmtA(q.q3,1)],['Maksimum',fmtA(q.max)],
 ['Jangkauan = maks − min',fmtA(q.max-q.min)],['Jangkauan antarkuartil H',fmtA(q.H,1),1],['Simpangan kuartil H/2',fmtA(q.H/2,2)],['Pencilan',q.out.length?q.out.join('; '):'tidak ada']]};
L.missions=[
 {t:'Seret satu data jauh ke kanan, lalu nyalakan Tandai pencilan.',ok:()=>st.fence&&Q().out.length>0},
 {t:'Buat kotak sempit (H ≤ 6) tetapi jangkauan ≥ 30.',ok:()=>{const q=Q();return q.H<=6&&q.max-q.min>=30}},
 {t:'Buat median tepat di tengah kotak (minimal 8 data).',ok:()=>{const q=Q();return st.d.length>=8&&q.H>0&&Math.abs(q.q2-q.q1-(q.q3-q.q2))<1e-9}}];
L.note='<b>Kuartil membagi banyaknya data, bukan panjang sumbu.</b> Keempat warna di deretan terurut berisi jumlah data yang sama, walau bagian di diagram kotak berbeda panjang. Kotak memuat 50% data tengah; H tidak terpengaruh pencilan, jangkauan sangat terpengaruh. (Kuartil dihitung sebagai median separuh data.)';
L.draw=(g,W,H)=>{const d=st.d,n=d.length,q=Q(),QC=[C.sky,C.amber,C.green,C.violet];const x0=28,x1=W-28,X=v=>x0+(v-LO)/(HI-LO)*(x1-x0),u=(x1-x0)/(HI-LO);
 const yD=Math.round(H*.4),bh=Math.min(44,H*.1),yA=H-46,bS=Math.min(28,(W-24)/n-3),yB=Math.round(Math.max(H*.74,yD+28+bS+52+bh/2));const r=Math.min(11,Math.max(6,u*.62));Object.assign(P,{X,x0,x1,yD,r,pos:[]});
 const isOut=v=>st.fence&&(v<q.lf||v>q.uf);
 // garis bantu kuartil
 [q.q1,q.q2,q.q3].forEach(v=>{line(g,X(v),yD+4,X(v),yD+22,alpha(C.ink,.3),1.2,[4,5]);line(g,X(v),yD+28+bS+26,X(v),yB+bh/2,alpha(C.ink,.3),1.2,[4,5])});
 // diagram titik
 line(g,x0,yD,x1,yD,C.cvaxis,1.5);for(let v=LO;v<=HI;v+=5)line(g,X(v),yD,X(v),yD+(v%10?3:6),C.cvaxis,1);
 T(g,'Data (menit)',x0,14,{a:'left',s:12.5});
 const k={},rank=St.sorted(d);
 d.forEach((v,i)=>{k[v]=(k[v]||0)+1;const x=X(v),y=yD-r-2-(k[v]-1)*(2*r+1);P.pos[i]=[x,y];disc(g,x,y,r,isOut(v)?C.red:alpha(C.ink,.85))});
 // deretan terurut dengan warna kuartil
 const b=Math.min(28,(W-24)/n-3),sx=W/2-(n*(b+3)-3)/2,yS=yD+28;
 rank.forEach((v,i)=>{const c=QC[i<q.p1?0:i<q.p2?1:i<q.p3?2:3],on=[q.p1,q.p2,q.p3].some(p=>p===i);rr(g,sx+i*(b+3),yS,b,b,5);g.fillStyle=alpha(c,on?.15:.3);g.fill();g.strokeStyle=on?C.ink:c;g.lineWidth=on?2:1;g.stroke();T(g,v,sx+i*(b+3)+b/2,yS+b/2,{c:C.ink,w:700,s:Math.max(9,Math.min(13,b*.48))})});
 [q.p1,q.p2,q.p3].forEach((p,i)=>{const x=sx+p*(b+3)+b/2;line(g,x,yS-6,x,yS+b+6,C.ink,2);T(g,'Q'+(i+1),x,yS+b+16,{c:C.ink,w:800,s:12.5})});
 // diagram kotak-garis
 const nin=d.filter(v=>!isOut(v)),wl=Math.min(...nin),wr=Math.max(...nin);
 line(g,X(wl),yB,X(q.q1),yB,C.ink,2);line(g,X(q.q3),yB,X(wr),yB,C.ink,2);line(g,X(wl),yB-bh*.3,X(wl),yB+bh*.3,C.ink,2);line(g,X(wr),yB-bh*.3,X(wr),yB+bh*.3,C.ink,2);
 rr(g,X(q.q1),yB-bh/2,X(q.q3)-X(q.q1),bh,4);g.fillStyle=alpha(C.green,.22);g.fill();g.strokeStyle=C.green;g.lineWidth=2;g.stroke();line(g,X(q.q2),yB-bh/2,X(q.q2),yB+bh/2,C.ink,3);
 if(st.fence){[q.lf,q.uf].forEach(f=>{if(f>=LO&&f<=HI)line(g,X(f),yB-bh,X(f),yB+bh*.8,C.red,1.5,[5,4])});d.filter(isOut).forEach(v=>disc(g,X(v),yB,6,null,C.red,2.5))}
 // kurung H
 const yb=yB-bh/2-12;line(g,X(q.q1),yb,X(q.q3),yb,C.green,1.5);line(g,X(q.q1),yb,X(q.q1),yb+6,C.green,1.5);line(g,X(q.q3),yb,X(q.q3),yb+6,C.green,1.5);
 T(g,'H = '+fmtA(q.H,1),(X(q.q1)+X(q.q3))/2,yb-10,{c:C.green,w:800,s:13});
 axis(g,X,LO,HI,yA,5,{lab:10,title:'menit'})};
L.down=(x,y)=>{const i=P.pos.findIndex(p=>Math.hypot(p[0]-x,p[1]-y)<P.r+12);if(i>=0){P.di=i;return true}
 if(y<P.yD+6&&y>20&&st.d.length<30)st.d.push(clamp(Math.round((x-P.x0)/(P.x1-P.x0)*(HI-LO)+LO),LO,HI));return false};
L.move=x=>{if(P.di!=null)st.d[P.di]=clamp(Math.round((x-P.x0)/(P.x1-P.x0)*(HI-LO)+LO),LO,HI)};
L.up=()=>{P.di=null};
L.hover=(x,y)=>P.pos?(P.pos.some(p=>Math.hypot(p[0]-x,p[1]-y)<P.r+8)?'ew-resize':y<P.yD+6?'copy':'default'):undefined;
L.pv=(g,w,h)=>{const X=v=>20+v*(w-40)/50,y=h/2+24;line(g,X(5),y,X(18),y,C.ink,2);line(g,X(31),y,X(46),y,C.ink,2);rr(g,X(18),y-18,X(31)-X(18),36,4);g.fillStyle=alpha(C.green,.3);g.fill();g.strokeStyle=C.green;g.lineWidth=2;g.stroke();line(g,X(23),y-18,X(23),y+18,C.ink,3);
 [5,9,12,15,18,19,21,23,24,26,29,31,35,40,46].forEach((v,i)=>disc(g,X(v),y-46-(i%2)*10,4.5,[C.sky,C.amber,C.green,C.violet][Math.floor(i/3.75)]))};
return L})());

// ===== 4. Simpangan baku =====
LABS.push((()=>{
const PRE={awal:[9,11,14,15,17,20],sama:[14,14,14,14,14,14],kubu:[7,7,8,19,20,20]};
const def=()=>({b:[...PRE.awal],c:0,k:1,div:'n',band:true,sq:true,cMoved:false});const st=def(),LO=-5,HI=45;
const L={id:'simpangan',name:'Ragam & simpangan baku',short:'Simpangan',sub:'Sebaran data diukur dari luas persegi simpangan',col:'violet',lvl:'Fase E · SMA',
 card:'Setiap data punya simpangan dari rata-rata. Kuadratnya tampil sebagai persegi; simpangan baku adalah sisi persegi rata-ratanya.',
 an:['Salah paham: rumus s dihafal tanpa makna; murid bingung mengapa simpangan dikuadratkan dan menyangka s berubah bila semua data ditambah.','Batang simpangan dari x̄ dan persegi seluas (x − x̄)². Slider menambah dan mengalikan seluruh data.','Σ(x − x̄) selalu 0; rata-rata luas persegi = s². Data + c tidak mengubah s, data × k mengalikan s dengan k.'],
 hint:'Seret titik ke kiri atau kanan',st};
let P={};
const xs=()=>st.b.map(v=>st.k*v+st.c);
const S=()=>{const x=xs(),n=x.length,m=St.mean(x),dev=x.map(v=>v-m),ss=St.sum(dev.map(d=>d*d)),dv=st.div==='n'?n:n-1;return{x,n,m,dev,ss,v:ss/dv,s:Math.sqrt(ss/dv)}};
L.panel=()=>sec('Ubah semua data',ctlRange('c','Tambah semua dengan c',-5,5,1)+ctlRange('k','Kalikan semua dengan k',.5,2,.25))+
 sec('Hitung & tampilkan',ctlSeg('div',[['n','Pembagi n (populasi)'],['n1','Pembagi n − 1 (sampel)']],'Pembagi ragam')+'<div class="chips">'+chipT('sq','Persegi simpangan')+chipT('band','Pita x̄ ± s')+'</div>')+
 sec('Data','<div class="chips">'+chipA('add','+ Data')+chipA('rem','− Data')+'</div>');
L.out={c:v=>(v>0?'+':'')+fmt(v),k:v=>'× '+fmtA(v,2)};
L.set=k=>{if(k==='c'&&st.c!==0)st.cMoved=true};
L.bar=()=>'<small>Data:</small>'+chipA('awal','Contoh awal')+chipA('sama','Semua sama')+chipA('kubu','Dua kubu')+chipA('acak','Acak')+chipA('nol','c = 0, k = 1');
L.act={awal:()=>st.b=[...PRE.awal],sama:()=>st.b=[...PRE.sama],kubu:()=>st.b=[...PRE.kubu],acak:()=>{st.b=st.b.map(()=>clamp(Math.round(14+gauss()*4.5),4,20))},nol:()=>{st.c=0;st.k=1},
 add:()=>{if(st.b.length<10)st.b.push(clamp(Math.round(14+gauss()*4),4,20))},rem:()=>{if(st.b.length>2)st.b.pop()},reset:()=>{const m=st.cMoved;Object.assign(st,def());st.cMoved=m}};
L.rows=()=>{const s=S();return[['Banyak data n',fmt(s.n)],['Rata-rata x̄',fmtA(s.m,2)],['Σ(x − x̄) (selalu 0)',fmtA(Math.abs(St.sum(s.dev))<1e-9?0:St.sum(s.dev),2)],['Σ(x − x̄)²',fmtA(s.ss,2)],[`Ragam s² = Σ(x − x̄)² / ${st.div==='n'?'n':'(n − 1)'}`,fmtA(s.v,2)],['Simpangan baku s = √s²',fmtA(s.s,2),1]]};
L.missions=[
 {t:'Buat simpangan baku s = 0. Seperti apa datanya?',ok:()=>S().s<1e-9},
 {t:'Geser slider c. Apakah s ikut berubah?',ok:()=>st.cMoved},
 {t:'Kalikan semua data dengan 2. Apa yang terjadi pada s?',ok:()=>st.k===2},
 {t:'Dengan c = 0 dan k = 1, buat s ≥ 8 hanya dengan menyeret titik.',ok:()=>st.c===0&&st.k===1&&S().s>=8}];
L.note='<b>Simpangan positif dan negatif selalu saling menghapus</b> (jumlahnya 0), jadi setiap simpangan dikuadratkan menjadi luas persegi. Ragam = rata-rata luas persegi; simpangan baku = sisi persegi rata-rata itu, kembali ke satuan data.';
L.draw=(g,W,H)=>{const s=S(),n=s.n,wide=W>=640;const A=wide?{x:0,y:0,w:W*.56,h:H}:{x:0,y:0,w:W,h:H*.56},B=wide?{x:W*.56,y:0,w:W*.44,h:H}:{x:0,y:H*.56,w:W,h:H*.44};
 const x0=A.x+22,x1=A.x+A.w-18,X=v=>x0+(v-LO)/(HI-LO)*(x1-x0),u=(x1-x0)/(HI-LO),yA=A.y+A.h-36,top=A.y+34,lh=(yA-12-top)/n;Object.assign(P,{X,x0,x1,pos:[]});
 if(!wide)line(g,0,B.y,W,B.y,C.line,1);else line(g,B.x,10,B.x,H-10,C.line,1);
 if(st.band){g.fillStyle=alpha(C.violet,.12);g.fillRect(X(s.m-s.s),top-8,X(s.m+s.s)-X(s.m-s.s),yA-top+8);T(g,'x̄ − s',X(s.m-s.s),yA-8,{c:C.violet,s:12,w:700});T(g,'x̄ + s',X(s.m+s.s),yA-8,{c:C.violet,s:12,w:700})}
 line(g,X(s.m),top-14,X(s.m),yA,C.amber,2);badge(g,'x̄ = '+fmtA(s.m,2),X(s.m),top-18,C.amber,{W:A.x+A.w});
 s.x.forEach((v,i)=>{const y=top+lh*(i+.5),dv=s.dev[i],c=dv>=0?C.green:C.pink;line(g,x0,y,x1,y,C.cvgrid,1);rr(g,Math.min(X(s.m),X(v)),y-4,Math.abs(X(v)-X(s.m)),8,3);g.fillStyle=alpha(c,.6);g.fill();
  disc(g,X(v),y,Math.min(11,lh*.36),C.sky,C.cv,2);P.pos[i]=[X(v),y];const lab=(dv>0?'+':'')+fmtA(dv,1);T(g,lab,X(v)+(dv>=0?16:-16),y,{a:dv>=0?'left':'right',c,w:800,s:12.5})});
 axis(g,X,LO,HI,yA,5,{lab:10});
 // persegi
 if(!st.sq){T(g,'Nyalakan "Persegi simpangan"',B.x+B.w/2,B.y+B.h/2,{s:14});return}
 const pad=14,bx=B.x+pad,bw=B.w-2*pad,upH=(B.h-2*pad)*.6,by=B.y+pad+16;let q=u*2.5,lay;
 const flow=q=>{let x=0,y=0,rh=0,out=[];for(let i=0;i<n;i++){const sd=Math.abs(s.dev[i])*q;if(x+sd>bw&&x>0){x=0;y+=rh+8;rh=0}out.push([x,y,sd]);x+=sd+8;rh=Math.max(rh,sd)}return{out,h:y+rh}};
 for(let t=0;t<60;t++){lay=flow(q);if(lay.h<=upH-16&&s.s*q<=Math.min((B.h-2*pad)*.4-30,bw*.45))break;q*=.92}
 T(g,'(x − x̄)² sebagai persegi',bx,B.y+pad+2,{a:'left',c:C.ink,w:700});
 lay.out.forEach(([x,y,sd],i)=>{const c=s.dev[i]>=0?C.green:C.pink;rr(g,bx+x,by+y,sd,sd,2);g.fillStyle=alpha(c,.25);g.fill();g.strokeStyle=c;g.lineWidth=1.5;g.stroke();if(sd>38)T(g,fmtA(s.dev[i]**2,1),bx+x+sd/2,by+y+sd/2,{c:C.ink,s:12,w:700})});
 const ay=B.y+pad+upH+6,as=s.s*q;rr(g,bx,ay,as,as,2);g.fillStyle=alpha(C.violet,.3);g.fill();g.strokeStyle=C.violet;g.lineWidth=2;g.setLineDash([5,4]);g.stroke();g.setLineDash([]);
 const tx=bx+Math.max(as,4)+12;T(g,'rata-rata luas = s² = '+fmtA(s.v,2),tx,ay+10,{a:'left',c:C.ink,w:700});T(g,'sisi = s = '+fmtA(s.s,2),tx,ay+30,{a:'left',c:C.violet,w:800,s:15});
 if(Math.abs(q/u-1)>.02)T(g,'persegi digambar '+fmtA(q/u,1)+'× skala sumbu',tx,ay+50,{a:'left',s:12})};
L.down=(x,y)=>{const i=P.pos.findIndex(p=>Math.hypot(p[0]-x,p[1]-y)<22);if(i>=0){P.di=i;return true}return false};
L.move=x=>{if(P.di==null)return;const v=(x-P.x0)/(P.x1-P.x0)*(HI-LO)+LO;st.b[P.di]=clamp(Math.round((v-st.c)/st.k),4,20)};
L.up=()=>{P.di=null};
L.hover=(x,y)=>P.pos?(P.pos.some(p=>Math.hypot(p[0]-x,p[1]-y)<18)?'ew-resize':'default'):undefined;
L.pv=(g,w,h)=>{const d=[-5,-3,0,1,3,4];line(g,90,14,90,h-12,C.amber,2);d.forEach((v,i)=>{const y=22+i*21,c=v>=0?C.green:C.pink;rr(g,Math.min(90,90+v*9),y-3,Math.abs(v*9),6,3);g.fillStyle=c;g.fill();disc(g,90+v*9,y,6,C.sky)});let x=w-140;[5,3,4].forEach((s,i)=>{rr(g,x,h-24-s*11,s*11,s*11,2);g.fillStyle=alpha(i%2?C.pink:C.green,.3);g.fill();g.strokeStyle=i%2?C.pink:C.green;g.stroke();x+=s*11+6})};
return L})());
