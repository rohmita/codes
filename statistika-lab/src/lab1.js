// ===== 1. Penyajian data =====
LABS.push((()=>{
const TOP=[
 {t:'Transportasi',q:'Transportasi ke sekolah',c:['Jalan kaki','Sepeda','Motor','Angkot','Mobil'],f:[6,4,10,5,3]},
 {t:'Buah',q:'Buah favorit',c:['Mangga','Pisang','Jeruk','Apel','Semangka'],f:[8,5,7,3,5]},
 {t:'Ekskul',q:'Ekskul pilihan',c:['Pramuka','Futsal','Tari','Robotik','Paduan suara'],f:[9,7,4,6,2]}];
const def=()=>({topic:0,f:[...TOP[0].f],view:'bar',unit:1,sel:-1,hov:-1,dragged:false});
const st=def();
const L={id:'sajian',name:'Penyajian data',short:'Penyajian',sub:'Satu data, empat cara menyajikan',col:'sky',lvl:'Fase D · SMP',
 card:'Ubah hasil survei, lalu lihat tabel turus, diagram batang, lingkaran, dan piktogram berubah bersama.',
 an:['Salah paham: diagram lingkaran dan batang dianggap memuat informasi berbeda; sudut juring ditebak, bukan dihitung.','Satu tabel frekuensi terhubung ke empat bentuk diagram. Tinggi batang bisa diseret langsung.','Sudut juring f/n × 360° dihitung ulang saat batang ditarik, dan semua diagram tetap sepadan.'],
 hint:'Seret puncak batang untuk mengubah frekuensi',st,live:false};
const n=()=>St.sum(st.f),cats=()=>TOP[st.topic].c;
let PX={};// geometri terakhir
L.panel=()=>sec('Data survei',ctlSeg('topic',TOP.map((t,i)=>[i,t.t]),'Topik survei')+'<div id="stps"></div>')+
 sec('Tampilan',ctlSeg('view',[['tally','Turus'],['bar','Batang'],['pie','Lingkaran'],['picto','Piktogram']],'Jenis diagram')+'<div id="unitC">'+ctlSeg('unit',[[1,'1 ikon = 1'],[2,'1 ikon = 2']],'Nilai satu ikon')+'</div>');
L.bar=()=>chipA('survey','Survei acak 30 murid','go')+chipA('clear','Kosongkan')+chipA('reset','Contoh awal');
L.sync=()=>{const el=$('#stps');if(!el)return;const P=PAL();
 if(el.dataset.t!=st.topic){el.dataset.t=st.topic;el.innerHTML=cats().map((c,i)=>`<div class="stp"><span><i class="dot" style="--c:${P[i]}"></i>${c}</span><button data-a="dec" data-i="${i}" aria-label="Kurangi ${c}">−</button><b></b><button data-a="inc" data-i="${i}" aria-label="Tambah ${c}">+</button></div>`).join('')}
 el.querySelectorAll('b').forEach((b,i)=>b.textContent=st.f[i]);$('#unitC').hidden=st.view!=='picto';
 $('#hint span').textContent=st.view==='bar'?'Seret puncak batang untuk mengubah frekuensi':st.view==='pie'?'Ketuk juring untuk melihat cara menghitung sudutnya':'Ubah frekuensi dengan tombol + dan − di panel'};
L.set=k=>{if(k==='topic'){st.f=[...TOP[st.topic].f];st.sel=-1}};
L.act={inc:b=>{const i=+b.dataset.i;st.f[i]=Math.min(40,st.f[i]+1)},dec:b=>{const i=+b.dataset.i;st.f[i]=Math.max(0,st.f[i]-1)},
 survey:()=>{const w=TOP[st.topic].f,s=St.sum(w);st.f=st.f.map(()=>0);for(let k=0;k<30;k++){let r=R()*s,i=0;while(r>=w[i]){r-=w[i];i++}st.f[i]++}},
 clear:()=>{st.f=st.f.map(()=>0)},reset:()=>{const d=def();d.topic=st.topic;d.f=[...TOP[st.topic].f];d.view=st.view;Object.assign(st,d)}};
L.rows=()=>{const N=n(),mx=Math.max(...st.f),mo=N?cats().filter((c,i)=>st.f[i]===mx).join(', '):'–';
 return[['Banyak data n',fmt(N)],['Modus (terbanyak)',mo,1],['Frekuensi modus',fmt(mx)],['Persentase modus',N?fmtA(mx/N*100,1)+'%':'–'],['Sudut juring modus',N?fmtA(mx/N*360,1)+'°':'–']]};
L.missions=[
 {t:'Seret puncak sebuah batang untuk mengubah frekuensinya.',ok:()=>st.dragged},
 {t:'Buat total responden tepat 40 murid.',ok:()=>n()===40},
 {t:'Jadikan satu kategori tepat setengah lingkaran (180°).',ok:()=>n()>0&&st.f.some(f=>f*2===n())},
 {t:'Di diagram lingkaran, buat dua juring sama besar.',ok:()=>st.view==='pie'&&st.f.some((f,i)=>f>0&&st.f.some((h,j)=>j!==i&&h===f))}];
L.note='<b>Datanya sama, wajahnya berbeda.</b> Batang memudahkan membandingkan banyaknya; lingkaran memperlihatkan bagian dari keseluruhan, dengan sudut juring = f/n × 360°. Piktogram perlu keterangan nilai satu ikon.';
L.extra=()=>{const N=n(),P=PAL();return`<h3>Tabel distribusi frekuensi · ${esc(TOP[st.topic].q)}</h3><div class="scroll"><table class="stack dt"><thead><tr><th>Kategori</th><th>Frekuensi f</th><th>Persentase f/n × 100%</th><th>Sudut juring f/n × 360°</th></tr></thead><tbody>${cats().map((c,i)=>`<tr${st.sel===i?' class="sel"':''}><td><span class="dot" style="--c:${P[i]}"></span>${c}</td><td>${st.f[i]}</td><td>${N?fmtA(st.f[i]/N*100,1):0}%</td><td>${N?fmtA(st.f[i]/N*360,1):0}°</td></tr>`).join('')}</tbody><tfoot><tr><td>Jumlah</td><td>${N}</td><td>${N?100:0}%</td><td>${N?360:0}°</td></tr></tfoot></table></div>`};

function person(g,x,y,s,c,half){g.save();if(half){g.beginPath();g.rect(x-s/2,y-s/2,s/2,s);g.clip()}g.fillStyle=c;disc(g,x,y-s*.28,s*.19,c);rr(g,x-s*.27,y-s*.04,s*.54,s*.52,s*.22);g.fill();g.restore();if(half){g.strokeStyle=c;g.lineWidth=1;g.setLineDash([2,2]);rr(g,x-s*.27,y-s*.04,s*.54,s*.52,s*.22);g.stroke();g.setLineDash([])}}
function wrapLabel(g,s,x,y,w){g.font=`600 13px ${FONT}`;if(g.measureText(s).width<=w||!s.includes(' ')){T(g,s,x,y,{c:C.ink});return}const p=s.split(' ');T(g,p[0],x,y-8,{c:C.ink});T(g,p.slice(1).join(' '),x,y+8,{c:C.ink})}
L.draw=(g,W,H)=>{const P=PAL(),f=st.f,N=n(),k=f.length,cs=cats();
 if(st.view==='bar'){const x0=52,x1=W-16,y0=44,y1=H-58,ym=Math.max(10,Math.ceil((Math.max(...f)+2)/5)*5),Y=v=>y1-v/ym*(y1-y0),sw=(x1-x0)/k,bw=Math.min(sw*.58,90);
  PX={x0,x1,y0,y1,ym,sw};const step=ym>20?5:2;
  for(let v=0;v<=ym;v+=step){line(g,x0,Y(v),x1,Y(v),C.cvgrid,1);T(g,fmt(v),x0-10,Y(v),{a:'right',s:12.5})}
  T(g,'Frekuensi (murid)',x0-40,20,{a:'left',s:13,c:C.ink,w:700});line(g,x0,y1,x1,y1,C.cvaxis,1.5);
  f.forEach((v,i)=>{const bx=x0+sw*i+(sw-bw)/2,top=Y(v),hot=st.hov===i;rr(g,bx,top,bw,y1-top,6);g.fillStyle=alpha(P[i],hot?.95:.75);g.fill();
   rr(g,bx+bw/2-16,top-5,32,10,5);g.fillStyle=P[i];g.fill();line(g,bx+bw/2-7,top,bx+bw/2+7,top,C.cv,1.5);
   T(g,fmt(v),bx+bw/2,top-20,{c:C.ink,w:800,s:15});wrapLabel(g,cs[i],bx+bw/2,y1+22,sw-4)})}
 else if(st.view==='pie'){const wide=W>=600,cx=wide?W*.36:W/2,cy=wide?H/2+10:H*.42,Rr=Math.max(40,wide?Math.min(H*.36,W*.26):Math.min(W*.34,H*.28));PX={cx,cy,Rr};
  let a=-Math.PI/2;const angs=[];
  f.forEach((v,i)=>{const da=N?v/N*TAU:0;angs.push([a,a+da]);if(da>0){g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,Rr+(st.sel===i?8:0),a,a+da);g.closePath();g.fillStyle=alpha(P[i],st.sel<0||st.sel===i?.9:.35);g.fill();g.strokeStyle=C.cv;g.lineWidth=2;g.stroke();
   if(da>.32){const m=a+da/2;T(g,fmtA(v/N*100,0)+'%',cx+Math.cos(m)*Rr*.64,cy+Math.sin(m)*Rr*.64,{c:'#04101f',w:800,s:14})}}a+=da});
  PX.angs=angs;if(!N)disc(g,cx,cy,Rr,null,C.line2,2);
  // keterangan
  const lx=wide?W*.66:16;let ly=wide?cy-k*15:cy+Rr+26;const colW=wide?W*.32:(W-32)/2;
  cs.forEach((c,i)=>{const x=wide?lx:lx+(i%2)*colW,y=wide?ly+i*30:ly+Math.floor(i/2)*24;disc(g,x+6,y,6,P[i]);T(g,`${c}: ${f[i]}`,x+18,y,{a:'left',c:st.sel===i?C.ink:C.mute,w:st.sel===i?800:600})});
  const i=st.sel>=0?st.sel:f.indexOf(Math.max(...f));if(N){const s1=`${cs[i]}: ${f[i]}/${N} × 360° = ${fmtA(f[i]/N*360,1)}°`;T(g,s1,16,22,{a:'left',c:C.ink,w:800,s:14.5});T(g,st.sel>=0?'juring terpilih':'juring terbesar · ketuk juring lain',16,42,{a:'left',s:12.5})}}
 else{const rh=Math.min(64,(H-70)/k),lw=Math.min(120,W*.27),x0=lw+16,y0=24;PX={};
  const unit=st.view==='picto'?st.unit:1;const maxI=Math.max(5,...f.map(v=>Math.ceil(v/unit)));
  cs.forEach((c,i)=>{const yc=y0+rh*i+rh/2;line(g,10,yc+rh/2,W-10,yc+rh/2,C.cvgrid,1);wrapLabel(g,c,lw/2+6,yc,lw-6);
   if(st.view==='picto'){const s=Math.min(rh*.78,(W-x0-50)/maxI);const full=Math.floor(f[i]/unit),half=f[i]%unit;for(let j=0;j<full+half;j++)person(g,x0+s*j+s/2,yc,s*.95,P[i],j>=full);T(g,fmt(f[i]),W-14,yc,{a:'right',c:C.ink,w:800,s:15})}
   else{const sp=Math.min(7,(W-x0-60)/(f[i]*1.25+1)),h=rh*.56;let x=x0;g.strokeStyle=P[i];g.lineWidth=2.4;g.lineCap='round';for(let j=0;j<f[i];j++){if(j%5===4){g.beginPath();g.moveTo(x-sp*4.6,yc+h/2-2);g.lineTo(x+sp*.2,yc-h/2+2);g.stroke();x+=sp*1.6}else{g.beginPath();g.moveTo(x,yc-h/2);g.lineTo(x,yc+h/2);g.stroke();x+=sp}}g.lineCap='butt';T(g,'= '+f[i],W-14,yc,{a:'right',c:C.ink,w:800,s:15})}});
  if(st.view==='picto'){const yk=Math.min(H-20,y0+rh*k+22);person(g,26,yk,20,C.mute);T(g,`= ${st.unit} murid`+(st.unit>1?' · ikon setengah = 1 murid':''),42,yk,{a:'left',c:C.ink})}
  else T(g,'Satu ikatan turus = 5',16,Math.min(H-16,y0+rh*k+20),{a:'left'})}};
const slot=(x,y)=>{if(st.view!=='bar'||!PX.sw)return-1;const i=Math.floor((x-PX.x0)/PX.sw);return i>=0&&i<st.f.length&&y>PX.y0-30&&y<PX.y1+8?i:-1};
let di=-1;
L.down=(x,y)=>{if(st.view==='pie'&&PX.angs){const dx=x-PX.cx,dy=y-PX.cy;if(Math.hypot(dx,dy)<=PX.Rr+10){let a=Math.atan2(dy,dx);if(a<-Math.PI/2)a+=TAU;const i=PX.angs.findIndex(([s,e])=>a>=s&&a<e);st.sel=st.sel===i?-1:i}else st.sel=-1;return false}
 di=slot(x,y);if(di<0)return false;L.move(x,y);return true};
L.move=(x,y)=>{if(di<0)return;const v=Math.round((PX.y1-y)/(PX.y1-PX.y0)*PX.ym);const nv=clamp(v,0,40);if(nv!==st.f[di])st.dragged=true;st.f[di]=nv;st.hov=di};
L.up=()=>{di=-1};
L.hover=(x,y)=>{const i=slot(x,y);st.hov=i;return st.view==='pie'?'pointer':i>=0?'ns-resize':'default'};
L.pv=(g,w,h)=>{const P=PAL(),f=[6,4,10,5,3];f.forEach((v,i)=>{rr(g,20+i*26,h-18-v*10,18,v*10,4);g.fillStyle=alpha(P[i],.85);g.fill()});let a=-Math.PI/2;const cx=w-70,cy=h/2+8;f.forEach((v,i)=>{g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,48,a,a+v/28*TAU);g.closePath();g.fillStyle=P[i];g.fill();a+=v/28*TAU})};
return L})());

// ===== 2. Mean, median, modus =====
LABS.push((()=>{
const PRE={awal:[3,4,4,5,6,6,6,7,8,9],sim:[2,3,4,4,5,5,5,6,6,7,8],miring:[1,1,2,2,2,3,3,4,5,7,10,14]};
const def=()=>({d:[...PRE.awal],sm:true,sme:true,smo:true,saw:false,fulc:4,ang:0,del:false,hadOut:false});
const st=def(),LO=0,HI=20;
const L={id:'pusat',name:'Mean, median, modus',short:'Pemusatan',sub:'Rata-rata adalah titik seimbang data',col:'amber',lvl:'Fase D · SMP',
 card:'Seret titik data di garis bilangan dan cari titik tumpu jungkat-jungkit yang membuat data seimbang.',
 an:['Salah paham: rata-rata dianggap "nilai yang di tengah"; pencilan dianggap tidak berpengaruh.','Titik data di atas jungkat-jungkit. Murid mencari titik tumpu yang seimbang, lalu menambah pencilan.','Jungkat-jungkit hanya datar di x̄. Pencilan menggeser x̄ jauh, median hampir tidak bergerak.'],
 hint:'Seret titik · ketuk garis untuk menambah data',st};
let P={};
L.panel=()=>sec('Tampilkan','<div class="chips">'+chipT('sm','Mean x̄')+chipT('sme','Median')+chipT('smo','Modus')+'</div>')+
 sec('Jungkat-jungkit','<div class="ctl"><div class="chips">'+chipT('saw','Pasang titik tumpu')+'</div></div><div id="fulcC">'+ctlRange('fulc','Titik tumpu',0,20,.1)+'</div>');
L.out={fulc:v=>fmt(v,1)};
L.sync=()=>{$('#fulcC').hidden=!st.saw;$('#hint span').textContent=st.saw?'Seret segitiga titik tumpu sampai papan datar':'Seret titik · ketuk garis untuk menambah data'};
L.bar=()=>'<small>Data:</small>'+chipA('awal','Contoh awal')+chipA('sim','Simetris')+chipA('miring','Miring')+chipA('out','+ Pencilan 20')+chipA('acak','Acak');
const setD=a=>{st.d=[...a];st.del=false};
L.act={awal:()=>setD(PRE.awal),sim:()=>setD(PRE.sim),miring:()=>setD(PRE.miring),out:()=>{if(st.d.length<40)st.d.push(20);st.hadOut=true},
 acak:()=>{const k=9+Math.floor(R()*6);setD(Array.from({length:k},()=>clamp(Math.round(8+gauss()*3.2),0,20)))},reset:()=>Object.assign(st,def())};
L.set=k=>{if(k==='saw'&&st.saw)st.fulc=clamp(Math.round(St.mean(st.d))-3,0,20)};
const stats=()=>{const d=st.d,n=d.length;return{n,s:St.sum(d),m:St.mean(d),me:St.median(d),mo:St.modes(d)}};
L.rows=()=>{const s=stats();return[['Banyak data n',fmt(s.n)],['Jumlah Σx',fmt(s.s)],['Mean x̄ = Σx / n',`${s.s}/${s.n} = ${fmtA(s.m,2)}`,1],['Median',fmtA(s.me,1)],['Modus',s.mo.vals.length?s.mo.vals.join('; ')+` (${s.mo.count}×)`:'tidak ada']]};
L.missions=[
 {t:'Pasang titik tumpu, lalu geser sampai jungkat-jungkit datar.',ok:()=>st.saw&&Math.abs(st.fulc-St.mean(st.d))<.15},
 {t:'Buat mean = median = modus (satu modus saja), minimal 5 data.',ok:()=>{const s=stats();return s.n>=5&&s.mo.vals.length===1&&Math.abs(s.m-s.me)<1e-9&&s.me===s.mo.vals[0]}},
 {t:'Tambah pencilan 20. Mana yang lebih bergeser: mean atau median?',ok:()=>st.d.includes(20)&&st.d.length>=6},
 {t:'Buat mean lebih besar dari median minimal 2.',ok:()=>{const s=stats();return s.m-s.me>=2}}];
L.note=()=>{const s=stats();return`<b>Mean adalah titik seimbang:</b> jumlah jarak data di kiri x̄ sama dengan jumlah jarak di kanan. Median hanya melihat urutan, jadi pencilan menarik mean jauh lebih kuat daripada median. Sekarang selisih mean − median = <b>${fmtA(s.m-s.me,2)}</b>.`};
L.tick=dt=>{if(!st.saw){if(st.ang){st.ang=0;return true}return false}const m=St.mean(st.d);const tgt=Math.abs(m-st.fulc)<.15?0:clamp(St.sum(st.d.map(x=>x-st.fulc))*.006,-.2,.2);const d=tgt-st.ang;if(Math.abs(d)<.0005){if(st.ang!==tgt){st.ang=tgt;return true}return false}st.ang+=d*Math.min(1,dt*(RM.matches?30:5));return true};
L.draw=(g,W,H)=>{const d=st.d,n=d.length,s=stats();const x0=30,x1=W-30,X=v=>x0+(v-LO)/(HI-LO)*(x1-x0),u=(x1-x0)/(HI-LO);
 const yL=H-112;const cnt={};d.forEach(v=>cnt[v]=(cnt[v]||0)+1);const mc=Math.max(1,...Object.values(cnt));
 const r=Math.max(4,Math.min(13,u*.42,(yL-96)/(2*mc+.5)/1.05));Object.assign(P,{X,x0,x1,yL,r,pos:[]});
 // data terurut
 const so=St.sorted(d),b=Math.min(30,(W-24)/Math.max(n,1)-3);const sx=W/2-(n*(b+3)-3)/2;
 T(g,'Data terurut',sx,13,{a:'left',s:12.5});
 so.forEach((v,i)=>{const mid=n%2?i===(n-1)/2:(i===n/2-1||i===n/2);const x=sx+i*(b+3);rr(g,x,24,b,b,5);g.fillStyle=mid&&st.sme?alpha(C.green,.25):C.card2;g.fill();if(mid&&st.sme){g.strokeStyle=C.green;g.lineWidth=2;g.stroke()}T(g,v,x+b/2,24+b/2,{c:C.ink,w:700,s:Math.max(9,Math.min(14,b*.5))})});
 if(st.sme&&n)T(g,n%2?`median = data ke-${(n+1)/2}`:`median = (data ke-${n/2} + ke-${n/2+1}) : 2`,W/2,24+b+14,{s:12.5,c:C.green,w:700});
 // papan (bisa miring)
 const px=X(st.fulc);g.save();if(st.saw){g.translate(px,yL);g.rotate(st.ang);g.translate(-px,-yL)}
 if(st.saw){rr(g,x0-12,yL-3,x1-x0+24,8,4);g.fillStyle=alpha(C.amber,.35);g.fill()}
 axis(g,X,LO,HI,yL,1,{lab:st.saw?5:2});
 const k={};const iso=st.saw?Math.cos(st.ang):1;
 d.forEach((v,i)=>{k[v]=(k[v]||0)+1;const x=X(v),y=yL-r-3-(k[v]-1)*(2*r+2);P.pos[i]=[x,y];const isMo=st.smo&&!st.saw&&s.mo.vals.includes(v);disc(g,x,y,r,drag&&P.di===i?C.ink:alpha(C.sky,.9),isMo?C.violet:null,2.5)});
 g.restore();
 if(st.saw){const ok=Math.abs(s.m-st.fulc)<.15;tri(g,px,yL+4,14,ok?C.green:C.amber);line(g,px-40,yL+24,px+40,yL+24,C.cvaxis,2);
  badge(g,`titik tumpu ${fmt(st.fulc,1)}`,px,yL+48,ok?C.green:C.amber,{W});
  T(g,ok?'Seimbang! Titik tumpu = mean':st.ang>0?'Miring ke kanan: geser titik tumpu ke kanan':'Miring ke kiri: geser titik tumpu ke kiri',W/2,yL+82,{c:ok?C.green:C.ink,w:800,s:15})}
 else{if(st.sme&&n){const xm=X(s.me);line(g,xm,yL,xm,74,C.green,2,[5,5]);badge(g,'Me = '+fmtA(s.me,1),xm,yL+72,C.green,{W})}
  if(st.smo&&s.mo.vals.length){s.mo.vals.forEach(v=>{const top=yL-r-3-(s.mo.count-1)*(2*r+2)-r-12;T(g,'Mo',X(v),top,{c:C.violet,w:800,s:13})})}
  if(st.sm&&n){const xm=X(s.m);tri(g,xm,yL+3,8,C.amber);badge(g,'x̄ = '+fmtA(s.m,2),xm,yL+44,C.amber,{W})}}
 if(drag&&P.di!=null){rr(g,12,H-38,W-24,30,10);g.strokeStyle=st.del?C.red:C.line2;g.setLineDash([6,5]);g.lineWidth=1.5;g.stroke();g.setLineDash([]);if(st.del){g.fillStyle=alpha(C.red,.15);g.fill()}T(g,'Lepas di sini untuk menghapus',W/2,H-23,{c:st.del?C.red:C.mute,w:700})}};
L.down=(x,y)=>{P.di=null;if(st.saw){if(Math.abs(x-P.X(st.fulc))<30&&y>P.yL-10&&y<P.yL+40){P.di='f';return true}return false}
 const i=P.pos.findIndex(p=>p&&Math.hypot(p[0]-x,p[1]-y)<P.r+12);if(i>=0){P.di=i;return true}
 if(y>70&&y<P.yL+12&&x>P.x0-10&&x<P.x1+10&&st.d.length<40){st.d.push(clamp(Math.round((x-P.x0)/(P.x1-P.x0)*(HI-LO)+LO),LO,HI))}return false};
L.move=(x,y)=>{const v=(x-P.x0)/(P.x1-P.x0)*(HI-LO)+LO;if(P.di==='f'){st.fulc=clamp(Math.round(v*10)/10,LO,HI);return}if(P.di==null)return;st.d[P.di]=clamp(Math.round(v),LO,HI);st.del=y>H-44};
L.up=()=>{if(typeof P.di==='number'&&st.del&&st.d.length>1)st.d.splice(P.di,1);st.del=false;P.di=null};
L.hover=(x,y)=>{if(!P.pos)return;if(st.saw)return Math.abs(x-P.X(st.fulc))<30&&y>P.yL-10&&y<P.yL+40?'ew-resize':'default';return P.pos.some(p=>p&&Math.hypot(p[0]-x,p[1]-y)<P.r+8)?'grab':'copy'};
L.pv=(g,w,h)=>{const d=[3,4,4,5,6,6,6,7,8,9],X=v=>20+v*(w-40)/12,y=h-40,k={};g.save();g.translate(X(5.8),y);g.rotate(-.04);g.translate(-X(5.8),-y);rr(g,14,y-2,w-28,6,3);g.fillStyle=alpha(C.amber,.5);g.fill();d.forEach(v=>{k[v]=(k[v]||0)+1;disc(g,X(v),y-10-(k[v]-1)*16,7,C.sky)});g.restore();tri(g,X(5.8),y+6,11,C.amber)};
return L})());
