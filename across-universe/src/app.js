// ---------- Aplikasi ----------
const $=i=>document.getElementById(i),KEY='semesta.v1',fmt=t=>`${floor(max(t,0)/60)}:${String(floor(max(t,0)%60)).padStart(2,'0')}`,esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const SAMPLE=`Midnight pours its ink into a leaking cup
A striped snake winds between the melting clocks
An ocean learns to breathe inside my mind
Eight soft tentacles rock the moon to sleep
Om, the quiet circle hums
My little world keeps its lamp on
Storms may pass but nothing here will move
A thousand eyes bloom in the cracked mirror
A door within a door knows my name
A hat without a head runs after the wind
The red mailbox sings out a flock of doves
Envelopes roll down an endless stair
A whale sails slowly through galaxy dust
Om, the circle closes again
Painted mouths burst into laughter
Brass flowers pour music in my ears
Suns are born from other suns
A small boat follows the starlight home`;
const durOf=s=>clamp(2.8+.42*s.split(/\s+/).length,4.2,7.5);
function spread(texts,start=5){let t=start;const lines=texts.map(x=>{const l={text:x,t:+t.toFixed(2),scene:null};t+=durOf(x);return l});return{lines,end:+t.toFixed(2)}}
const fresh=()=>({title:'Across The Universe',...spread(SAMPLE.split('\n')),seed:1,ratio:innerHeight>innerWidth?'9:16':'16:9',vs:.8,vm:.9,sample:true,exact:true});
function clean(p){if(!p||!Array.isArray(p.lines))throw Error('Berkas ini bukan proyek animasi.');const d=fresh(),num=(v,x)=>Number.isFinite(+v)?+v:x;return{title:String(p.title??d.title).slice(0,120),lines:p.lines.slice(0,400).map((l,i)=>({text:String(l.text??'').slice(0,300),t:max(0,num(l.t,i*5)),scene:SC[l.scene]&&l.scene!='title'?l.scene:null})).sort((a,b)=>a.t-b.t),end:num(p.end,60),seed:num(p.seed,1),ratio:RATIOS[p.ratio]?p.ratio:d.ratio,vs:clamp(num(p.vs,.8)),vm:clamp(num(p.vm,.9)),sample:!!p.sample,exact:p.exact!==false}}
const RATIOS={'16:9':[16,9],'9:16':[9,16],'1:1':[1,1],'4:5':[4,5]};
let P;try{P=clean(JSON.parse(localStorage.getItem(KEY)))}catch{P=fresh()}
if(P.sample){const n=fresh();P.lines=n.lines;P.end=n.end}// puisi contoh selalu versi terbaru
EXACT=P.exact;let tl=timeline(P),t=0,playing=false,base=0,AC=null,G={},src=[],sfx=null,music=null,musicFile=null,sfxJob=0,tap=null,exporting=null,q=1,sparks=[],mp={x:0,y:0,tx:0,ty:0,in:0};
const cv=$('stage'),cx=cv.getContext('2d');
// ----- suara -----
function ac(){if(!AC){AC=new AudioContext();G.s=AC.createGain();G.m=AC.createGain();G.l=chain(AC);G.k=kit(AC,G.l);G.s.connect(AC.destination);G.m.connect(AC.destination);vol()}if(AC.state=='suspended')AC.resume();return AC}
function vol(){if(!AC)return;G.s.gain.value=tap?0:P.vs;G.m.gain.value=P.vm}
let sfxT;function dirtySfx(d=600){clearTimeout(sfxT);sfxT=setTimeout(async()=>{const j=++sfxJob;$('sfxst').textContent='Menyusun efek suara…';const b=await renderSfx(tl,()=>j==sfxJob);if(!b||j!=sfxJob)return;sfx=b;$('sfxst').textContent='';if(playing)start()},d)}
function stopSrc(){src.forEach(s=>{try{s.stop()}catch{}});src=[]}
function start(){stopSrc();const a=ac(),w=a.currentTime+.06;for(const[b,g]of[[sfx,G.s],[music,G.m]])if(b&&t<b.duration){const s=a.createBufferSource();s.buffer=b;s.connect(g);s.start(w,t);src.push(s)}base=w-t;playing=true;ui()}
function play(){if(exporting)return;if(t>=tl.dur-.05)t=0;start();wake()}
function pause(){if(playing)t=now();playing=false;stopSrc();ui();wake()}
const now=()=>playing?clamp(AC.currentTime-base,0,tl.dur):t;
function seek(v){t=clamp(v,0,tl.dur-.001);if(playing)start();draw()}
// ----- simpan -----
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(P));$('saved').textContent='Tersimpan di browser ini '+new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}catch{$('saved').textContent='Browser ini menolak penyimpanan. Unduh berkas proyek supaya tidak hilang.'}},250)}
function changed(o={}){tl=timeline(P);if(t>tl.dur)t=0;save();if(!o.quiet)dirtySfx();if(!o.nolist)list();marks();ui();draw()}
const idb=(m,f)=>new Promise((ok,no)=>{const r=indexedDB.open(KEY,1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onerror=()=>no(r.error);r.onsuccess=()=>{const x=r.result.transaction('a',m),q=f(x.objectStore('a'));x.oncomplete=()=>ok(q.result);x.onerror=()=>no(x.error)}});
function dl(b,n){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
const fname=()=>(P.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'animasi');
let toT;function toast(m){$('toast').textContent=m;$('toast').classList.add('on');clearTimeout(toT);toT=setTimeout(()=>$('toast').classList.remove('on'),4200)}
// ----- gambar -----
function size(){const[a,b]=RATIOS[P.ratio],W=innerWidth,H=innerHeight,s=min(W/a,H/b);cv.style.width=a*s+'px';cv.style.height=b*s+'px';const d=min(devicePixelRatio||1,2)*q,m=min(1,1280/(max(a,b)*s*d));cv.width=max(2,Math.round(a*s*d*m));cv.height=max(2,Math.round(b*s*d*m))}
function draw(){if(exporting)return;const v0=now(),v=!playing&&v0<.05?3.2:v0;drawFrame(cx,cv.width,cv.height,v,tl,{px:mp.x,py:mp.y,push:mp.in,seed:P.seed,sparks,still:!playing,q:q<.8?.6:.8})}
let last=0,slow=0,shown=-1;function loop(ts){requestAnimationFrame(loop);const d=min((ts-last)/1000,.1);last=ts;if(exporting)return;const k=1-exp(-d*6);mp.x+=(mp.tx-mp.x)*k;mp.y+=(mp.ty-mp.y)*k;mp.in+=((mp.on?1:0)-mp.in)*k;sparks.forEach(p=>p.age+=d);sparks=sparks.filter(p=>p.age<1.6);
 if(playing){t=now();if(t>=tl.dur-.03){pause();t=0}slow=d>.045?slow+1:max(0,slow-.5);if(slow>40&&q>.5){q=max(.5,q*.8);slow=0;size()}}
 if(playing||sparks.length||abs(mp.tx-mp.x)+abs(mp.ty-mp.y)>.003||abs((mp.on?1:0)-mp.in)>.01||shown!=t){shown=t;draw();clockUi()}}
const ptr=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1]};
cv.addEventListener('pointermove',e=>{[mp.tx,mp.ty]=ptr(e);mp.on=1;wake()});cv.addEventListener('pointerleave',()=>{mp.tx=mp.ty=0;mp.on=0});
cv.addEventListener('pointerup',e=>{if(e.pointerType!='mouse'){mp.on=0}});
cv.addEventListener('pointerdown',e=>{const[x,y]=ptr(e);[mp.tx,mp.ty]=[x,y];const s=tl.findLast(s=>s.t0<=t)||tl[0];sparks.push({x,y,age:0,c:SC[s.k].col,id:floor(ts0()%97)});ac();const n=ROOT[s.k]+SCALE[clamp(floor((1-(y+1)/2)*10),0,10)]+12,T=AC.currentTime+.01;[0,7,12].forEach((k,i)=>G.k.tone(T+i*.07,hz(n+k),.13*P.vs,{r:1.4,ty:'triangle',p:x}));G.k.noise(T,.08*P.vs,{a:.05,r:.5,f:900,to:6000,q:2,p:x})});
const ts0=()=>performance.now();
// ----- antarmuka -----
let idle;function wake(){document.body.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{if(playing&&!tap&&!$('panel').classList.contains('open')&&!document.querySelector('.dock :focus-visible'))document.body.classList.add('idle')},2600)}
addEventListener('pointermove',wake);addEventListener('pointerdown',wake);addEventListener('keydown',wake);
function ui(){$('play').innerHTML=`<svg viewBox="0 0 24 24"><path d="${playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 3l15 9-15 9z'}"/></svg>`;$('play').setAttribute('aria-label',playing?'Jeda':'Putar');$('hint').hidden=!P.sample||playing||!!tap||t>.05;clockUi()}
function clockUi(){const v=now();$('time').textContent=fmt(v)+' / '+fmt(tl.dur);$('seek').value=v/tl.dur*1000;$('head').style.left=v/tl.dur*100+'%';const i=tl.findLastIndex(s=>s.t0<=v);if(i!=clockUi.i){clockUi.i=i;document.querySelectorAll('#list li').forEach((e,k)=>e.classList.toggle('on',k==i-1));if(playing&&tab=='sync')document.querySelector('#list li.on')?.scrollIntoView({block:'nearest'})}if(tap){const l=P.lines[tap.i];$('taptx').textContent=l?l.text:'Ketuk saat baris terakhir selesai'}}
function marks(){$('marks').innerHTML=tl.map(s=>`<i style="flex:${max(.01,s.t1-s.t0)};background:${SC[s.k].bg[2]}"></i>`).join('')}
const opts=Object.entries(SC).filter(([k])=>k!='title').map(([k,s])=>`<option value="${k}">${s.n}</option>`).join('');
function list(){$('list').innerHTML=P.lines.map((l,i)=>`<li><button class="go" data-i="${i}" aria-label="Lompat ke baris ${i+1}">${esc(l.text)}</button><div><button data-n="${i}" data-d="-.1" aria-label="Majukan 0,1 detik">−</button><input type="number" step="0.1" min="0" value="${l.t.toFixed(2)}" data-t="${i}" aria-label="Detik mulai baris ${i+1}"><button data-n="${i}" data-d=".1" aria-label="Mundurkan 0,1 detik">+</button><select data-s="${i}" aria-label="Adegan baris ${i+1}"><option value="">Otomatis: ${SC[tl[i+1].k].n}</option>${opts}</select></div></li>`).join('');P.lines.forEach((l,i)=>{if(l.scene)document.querySelector(`[data-s="${i}"]`).value=l.scene});clockUi.i=-9}
function setT(i,v){const lo=i?P.lines[i-1].t+.3:.3,hi=(P.lines[i+1]?.t??P.end+60)-.3;P.lines[i].t=+clamp(v,lo,max(lo,hi)).toFixed(2);if(i==P.lines.length-1)P.end=max(P.end,P.lines[i].t+3)}
$('list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.i)seek(P.lines[b.dataset.i].t+(playing?0:1.8));if(b.dataset.n){setT(+b.dataset.n,P.lines[b.dataset.n].t+ +b.dataset.d);document.querySelector(`[data-t="${b.dataset.n}"]`).value=P.lines[b.dataset.n].t.toFixed(2);changed({nolist:1})}});
$('list').addEventListener('change',e=>{const d=e.target.dataset;if(d.t){setT(+d.t,+e.target.value);changed()}if(d.s){P.lines[d.s].scene=e.target.value||null;changed();seek(P.lines[d.s].t+(playing?0:1.8))}});
let tab='';function open(k){const p=$('panel'),same=tab==k&&p.classList.contains('open');p.classList.toggle('open',!same);p.inert=same;tab=same?'':k;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.tab==tab));document.querySelectorAll('#panel section').forEach(s=>s.hidden=s.id!='p-'+k);if(!same){if(k=='lyric'){$('lyric').value=P.sample?'':P.lines.map(l=>l.text).join('\n');$('title').value=P.title}p.scrollTop=0}wake()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>open(b.dataset.tab));$('close').onclick=()=>open(tab);$('hintb').onclick=()=>{if(tab!='lyric')open('lyric');$('lyric').focus()};
$('play').onclick=()=>playing?pause():play();$('seek').oninput=e=>seek(e.target.value/1000*tl.dur);
$('full').onclick=()=>{const d=document;(d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen?.()??Promise.reject()).catch(()=>toast('Layar penuh tidak tersedia di browser ini.'))};
// ----- lirik & LRC -----
function parse(s){s=s.replace(/^\uFEFF/,'').replace(/\r/g,'');
 // baris pertama yang diikuti baris kosong dianggap judul
 const h=s.match(/^\s*([^\n]{1,60})\n[ \t]*\n([\s\S]*)$/);if(h&&!/\[\d+:|^(judul|title)\s*:/im.test(s)&&h[2].split(/\n\s*-{2,}\s*(\n|$)/)[0].split('\n').filter(x=>x.trim()).length>2)s='Judul: '+h[1]+'\n'+h[2];
 const L=[],T=/\[(\d+):(\d+(?:\.\d+)?)\]/g;let timed=false,title='';for(let r of s.replace(/\r/g,'').split('\n')){r=r.trim();if(r=='--'||r=='---')break;let m;if((m=r.match(/^(?:judul|title)\s*:\s*(.+)$/i))||(m=r.match(/^\[ti:(.+)\]$/i))){title=m[1].trim();continue}if(/^\[[a-z]+:.*\]$/i.test(r))continue;const ts=[...r.matchAll(T)].map(m=>+m[1]*60+ +m[2]),x=r.replace(T,'').trim();if(ts.length)timed=true;if(!x){if(ts.length)L.push({end:ts[0]});continue}if(ts.length)ts.forEach(t=>L.push({text:x,t}));else L.push({text:x})}return{L,timed,title}}
function applyLyric(s,title){const r=parse(s);let L=r.L.filter(l=>l.text);if(!L.length)return toast('Belum ada baris lirik. Tempel liriknya dulu, satu baris per kalimat.');P.title=r.title||title||P.title;const old=P.lines;if(r.timed){const e=max(0,...r.L.map(l=>l.end??0));L=L.filter(l=>l.t!=null).sort((a,b)=>a.t-b.t);P.lines=L.map(l=>({text:l.text,t:l.t,scene:null}));P.end=e>L.at(-1).t?e:L.at(-1).t+5}
 else if(!P.sample&&old.length==L.length)P.lines=old.map((o,i)=>({...o,text:L[i].text}));else{const n=spread(L.map(l=>l.text));P.lines=n.lines;P.end=n.end}P.sample=false;$('title').value=P.title;t=0;changed();if(playing)start();toast(`${P.lines.length} baris dipasangkan dengan adegannya.`)}
$('apply').onclick=()=>applyLyric($('lyric').value,$('title').value.trim());$('shuffle').onclick=()=>{P.seed=P.seed%9999+1;changed({quiet:1});if(!playing&&t<P.lines[0]?.t)seek(P.lines[0].t+2)};$('sample').onclick=()=>{pause();const o=P;P={...fresh(),ratio:o.ratio,vs:o.vs,vm:o.vm};t=0;$('lyric').value='';changed()};
$('lrcout').onclick=()=>{const f=v=>`[${String(floor(v/60)).padStart(2,'0')}:${(v%60).toFixed(2).padStart(5,'0')}]`;dl(new Blob([`[ti:${P.title}]\n`+P.lines.map(l=>f(l.t)+l.text).join('\n')+`\n${f(P.end)}\n`],{type:'text/plain'}),fname()+'.lrc')};
async function lyricFile(f){if(!f)return;if(f.size>500000||/\.(docx?|pdf|rtf|odt)$/i.test(f.name))return toast('Berkas itu bukan teks polos. Simpan liriknya sebagai .txt atau .lrc, atau salin lalu tempel.');const s=await f.text();applyLyric(s);if(!P.sample)$('lyric').value=P.lines.map(l=>l.text).join('\n')}
for(const k of['lrcin','lyrfile'])$(k).onchange=e=>{const f=e.target.files[0];e.target.value='';lyricFile(f)};
function pasted(s){if(!s.trim())return toast('Papan klip kosong. Salin liriknya dulu.');applyLyric(s);if(!P.sample)$('lyric').value=P.lines.map(l=>l.text).join('\n')}
$('clip').onclick=async()=>{try{pasted(await navigator.clipboard.readText())}catch{$('lyric').focus();toast('Browser tidak memberi akses papan klip. Tekan Ctrl+V di kotak lirik, lalu Pasang lirik.')}};
// Ctrl+V di mana saja, atau jatuhkan berkas ke halaman
addEventListener('paste',e=>{if(tap||exporting||/INPUT|TEXTAREA/.test(e.target.tagName))return;const f=e.clipboardData.files[0],s=e.clipboardData.getData('text');if(f)lyricFile(f);else if(s)pasted(s)});
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{const f=e.dataTransfer.files[0],s=e.dataTransfer.getData('text');if(!f&&/INPUT|TEXTAREA/.test(e.target.tagName))return;e.preventDefault();if(tap||exporting)return;if(f)/^audio\//.test(f.type)?setMusic(f):lyricFile(f);else if(s)pasted(s)});
// ----- musik -----
async function setMusic(f,store=true){try{const b=await ac().decodeAudioData(await f.arrayBuffer());music=b;musicFile=f;$('mname').textContent=`${f.name||'Lagu'} (${fmt(b.duration)})`;$('mdel').hidden=false;$('fit').hidden=false;if(store){P.vs=min(P.vs,.35);$('vs').value=P.vs;vol();save();idb('readwrite',s=>s.put(f,'music')).catch(()=>toast('Lagu dipakai, tetapi terlalu besar untuk disimpan di browser. Pilih lagi saat membuka halaman ini nanti.'))}if(playing)start()}catch{toast('Berkas audio itu tidak bisa dibaca. Coba MP3, WAV, atau M4A.')}}
$('mfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)setMusic(f)};$('mdel').onclick=()=>{music=musicFile=null;$('mname').textContent='Belum ada lagu';$('mdel').hidden=$('fit').hidden=true;idb('readwrite',s=>s.delete('music')).catch(()=>{});if(playing)start()};
$('fit').onclick=()=>{if(!music||!P.lines.length)return;const a=P.lines[0].t,k=(music.duration-5-a)/(P.end-a);if(!(k>.1))return toast('Lagunya terlalu pendek untuk jumlah baris ini.');P.lines.forEach(l=>l.t=+(a+(l.t-a)*k).toFixed(2));P.end=+(music.duration-5).toFixed(2);changed();toast('Baris disebar rata sepanjang lagu. Lanjutkan dengan ketuk-sinkron supaya pas.')};
for(const k of['vs','vm'])$(k).oninput=e=>{P[k]=+e.target.value;vol();save()};$('wav').onclick=async()=>{if(!sfx)return toast('Efek suara masih disusun, coba sebentar lagi.');dl(wav(await mixdown(tl,sfx,null,1,0)),fname()+'-efek.wav')};
// ----- geser & ketuk-sinkron -----
document.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>{const d=max(+b.dataset.shift,.3-P.lines[0].t);P.lines.forEach(l=>l.t=+(l.t+d).toFixed(2));P.end+=d;changed()});
$('tap').onclick=()=>{if(!P.lines.length)return;open(tab);pause();tap={i:0,bak:JSON.stringify([P.lines,P.end])};document.body.classList.add('tapping');vol();t=0;play()};
function doTap(){if(!tap)return;const v=+max(.3,now()).toFixed(2),i=tap.i;if(i>=P.lines.length){P.end=max(v,P.lines.at(-1).t+1);return endTap(true)}const lo=i?P.lines[i-1].t+.3:.3,n=max(lo,v),d=n-P.lines[i].t;for(let k=i;k<P.lines.length;k++)P.lines[k].t=+(P.lines[k].t+d).toFixed(2);P.end+=d;tap.i++;tl=timeline(P);$('tapb').classList.remove('hit');void $('tapb').offsetWidth;$('tapb').classList.add('hit');clockUi()}
function endTap(ok){if(!tap)return;if(!ok)[P.lines,P.end]=JSON.parse(tap.bak);tap=null;document.body.classList.remove('tapping');vol();pause();t=0;changed();toast(ok?'Sinkronisasi tersimpan.':'Ketukan dibatalkan, waktu lama dipakai lagi.')}
$('tapb').addEventListener('pointerdown',e=>{e.preventDefault();doTap()});$('tapb').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();doTap()}});$('tapback').onclick=()=>{if(tap&&tap.i>0){tap.i--;seek(max(0,P.lines[tap.i].t-2.5));$('tapb').focus()}};$('tapok').onclick=()=>endTap(true);$('tapno').onclick=()=>endTap(false);
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&e.target.id!='seek')return;const k=e.key;if(k==' '){if(tap){e.preventDefault();if(!e.repeat)doTap()}else if(e.target.tagName!='BUTTON'){e.preventDefault();playing?pause():play()}}else if(k=='Escape'){if(tap)endTap(false);else if(tab)open(tab)}else if(tap||e.ctrlKey||e.metaKey||e.altKey)return;else if(k=='ArrowRight'&&e.target.id!='seek')seek(now()+3);else if(k=='ArrowLeft'&&e.target.id!='seek')seek(now()-3);else if(k=='f')$('full').click();else if(k=='s')$('psave').click()});
// tombol Spasi di dalam tombol memicu klik; cegah klik ganda saat mode ketuk
addEventListener('keyup',e=>{if(tap&&e.key==' ')e.preventDefault()},true);
// ----- proyek -----
$('psave').onclick=()=>{dl(new Blob([JSON.stringify({app:KEY,...P},null,1)],{type:'application/json'}),fname()+'.proyek.json');toast('Berkas proyek diunduh.')};$('pload').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const n=clean(JSON.parse(await f.text()));pause();P=n;t=0;sync();changed();toast('Proyek dibuka.')}catch(x){toast(x instanceof SyntaxError?'Berkas ini bukan proyek animasi.':x.message)}};
$('exact').onchange=e=>{P.exact=EXACT=e.target.checked;save();draw()};
function sync(){$('exact').checked=EXACT=P.exact;$('ratio').value=P.ratio;$('vs').value=P.vs;$('vm').value=P.vm;$('title').value=P.title;vol();size()}
$('ratio').onchange=e=>{P.ratio=e.target.value;save();size();draw()};
// ----- ekspor -----
const expSize=()=>{const[a,b]=RATIOS[P.ratio],k=+$('res').value/min(a,b);return[Math.round(a*k/2)*2,Math.round(b*k/2)*2]};
async function vcodec(w,h,fps,br){if(!self.VideoEncoder)return null;for(const[c,m]of[['avc1.640032','avc'],['avc1.640028','avc'],['avc1.4d0028','avc'],['avc1.42003e','avc'],['avc1.42E01F','avc'],['vp09.00.40.08','vp9'],['av01.0.08M.08','av1']])for(const hardwareAcceleration of['no-preference','prefer-software']){const g={codec:c,width:w,height:h,framerate:fps,bitrate:br,hardwareAcceleration};if(m=='avc')g.avc={format:'avc'};try{if((await VideoEncoder.isConfigSupported(g)).supported)return[g,m]}catch{}}return null}
async function acodec(){if(!self.AudioEncoder)return null;for(const[c,m]of[['mp4a.40.2','aac'],['opus','opus']]){const g={codec:c,sampleRate:48000,numberOfChannels:2,bitrate:192000};try{if((await AudioEncoder.isConfigSupported(g)).supported)return[g,m]}catch{}}return null}
const idlePtr=v=>({px:sin(v*.53)*.55,py:sin(v*.37+1)*.4});
async function exportVideo(){if(exporting)return;pause();const X=exporting={stop:false},[w,h]=expSize(),fps=+$('fps').value,cur=tl.findLast(s=>s.t0<=t)||tl[0],part=$('range').value=='scene',from=part?cur.t0:0,to=part?cur.t1:tl.dur,mute=$('aud').value;let res=null;
 document.body.classList.add('exporting');$('xgo').disabled=true;$('xmsg').textContent='Menyiapkan suara…';$('xbar').value=0;$('xbox').hidden=$('xstop').hidden=false;
 try{const S=await renderSfx(tl),au=mute=='none'?null:await mixdown(tl,S,music,mute=='music'?0:P.vs,mute=='sfx'?0:P.vm,from,to),br=w*h*fps*.16,V=await vcodec(w,h,fps,br);
  const c=mk(w,h),x=c.getContext('2d',{alpha:false});cv.width=w;cv.height=h;
  const show=(k,n,s0)=>{cx.drawImage(c,0,0);$('xbar').value=k/n;const el=(ts0()-s0)/1000;$('xmsg').textContent=`Merekam ${Math.round(k/n*100)}%${el>4?`, sisa sekitar ${fmt(el/k*(n-k))}`:''}`};
  if(V&&self.Mp4Muxer){const A=au&&await acodec(),mx=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:V[1],width:w,height:h,frameRate:fps},...(A?{audio:{codec:A[1],numberOfChannels:2,sampleRate:48000}}:{}),fastStart:'in-memory',firstTimestampBehavior:'offset'});let err;
   const ve=new VideoEncoder({output:(a,m)=>mx.addVideoChunk(a,m),error:e=>err=e});ve.configure(V[0]);const n=max(1,Math.round((to-from)*fps)),s0=ts0();
   for(let k=0;k<n;k++){if(X.stop)throw Error('stop');if(err)throw err;const v=from+k/fps;drawFrame(x,w,h,v,tl,{...idlePtr(v),seed:P.seed,q:1,still:part});const f=new VideoFrame(c,{timestamp:Math.round(k*1e6/fps),duration:Math.round(1e6/fps)});ve.encode(f,{keyFrame:k%(fps*2)==0});f.close();if(k%3==0){show(k+1,n,s0);await new Promise(r=>setTimeout(r))}while(ve.encodeQueueSize>6&&!err)await new Promise(r=>setTimeout(r,4))}
   await ve.flush();ve.close();if(err)throw err;
   if(A){$('xmsg').textContent='Memasang suara…';const ae=new AudioEncoder({output:(a,m)=>mx.addAudioChunk(a,m),error:e=>err=e});ae.configure(A[0]);const L=au.getChannelData(0),Q=au.getChannelData(1),B=4800;for(let i=0;i<L.length;i+=B){if(err)throw err;const m=min(B,L.length-i),d=new Float32Array(m*2);d.set(L.subarray(i,i+m));d.set(Q.subarray(i,i+m),m);const f=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:m,numberOfChannels:2,timestamp:Math.round(i/48000*1e6),data:d});ae.encode(f);f.close();if(ae.encodeQueueSize>30)await new Promise(r=>setTimeout(r,2))}await ae.flush();ae.close();if(err)throw err}
   mx.finalize();res={b:new Blob([mx.target.buffer],{type:'video/mp4'}),x:'mp4',n:(V[1]!='avc'?` Browser ini tidak punya penyandi H.264, jadi isinya ${V[1].toUpperCase()}; untuk pemutar lama, ekspor dari Chrome atau Edge.`:'')+(au&&!A?' Browser ini tidak bisa menyandi audio, jadi videonya tanpa suara.':A&&A[1]=='opus'?' Audionya Opus karena browser ini tidak punya penyandi AAC; sebagian pemutar dan media sosial butuh AAC, jadi ekspor dari Chrome atau Edge di Windows/Mac bila suaranya tidak terdengar.':'')}}
  else if(c.captureStream&&self.MediaRecorder){// cadangan: rekam waktu nyata
   const a=ac(),ds=a.createMediaStreamDestination(),st=c.captureStream(fps);if(au)ds.stream.getAudioTracks().forEach(k=>st.addTrack(k));const mt=['video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m)),r=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:br}),ch=[];r.ondataavailable=e=>ch.push(e.data);const done=new Promise(k=>r.onstop=k);let s;if(au){s=a.createBufferSource();s.buffer=au;s.connect(ds)}r.start(500);const b0=a.currentTime;s?.start();const s0=ts0();
   for(;;){const v=a.currentTime-b0;if(v>=to-from||X.stop)break;drawFrame(x,w,h,from+v,tl,{...idlePtr(v),seed:P.seed,q:.7,still:part});show(v+.01,to-from,s0);await new Promise(requestAnimationFrame)}
   r.stop();try{s?.stop()}catch{}await done;if(X.stop)throw Error('stop');const e=mt.includes('mp4')?'mp4':'webm';res={b:new Blob(ch,{type:mt}),x:e,n:e=='webm'?' Browser ini hanya bisa merekam WebM; untuk MP4 pakai Chrome atau Edge.':''}}
  else throw Error('Browser ini belum mendukung perekaman video. Buka halaman ini di Chrome atau Edge terbaru.');
  dl(res.b,fname()+(part?'-adegan':'')+'.'+res.x);$('xmsg').textContent=`${res.x.toUpperCase()} selesai, ${(res.b.size/1048576).toFixed(1)} MB, diunduh.${res.n||''}`;self.__last=res.b}
 catch(e){$('xmsg').textContent=e.message=='stop'?'Ekspor dibatalkan.':'Ekspor gagal: '+e.message}
 exporting=null;$('xstop').hidden=true;document.body.classList.remove('exporting');$('xgo').disabled=false;size();draw()}
$('xgo').onclick=exportVideo;$('xstop').onclick=()=>{if(exporting)exporting.stop=true};
$('png').onclick=()=>{const[w,h]=expSize(),c=mk(w,h),v=now();drawFrame(c.getContext('2d'),w,h,v,tl,{px:mp.x,py:mp.y,seed:P.seed,still:true});c.toBlob(b=>dl(b,`${fname()}-${fmt(v).replace(':','m')}.png`))};
// ----- mulai -----
addEventListener('resize',()=>{if(!exporting){size();draw()}});
(async()=>{await Promise.all([...document.fonts].map(f=>f.load().catch(()=>{})));LC.clear();sync();list();marks();ui();t=0;document.body.classList.remove('boot');// bingkai pembuka diam yang sudah terbuka
 draw();dirtySfx(50);requestAnimationFrame(loop);idb('readonly',s=>s.get('music')).then(f=>{if(f)setMusic(f,false)}).catch(()=>{})})();
