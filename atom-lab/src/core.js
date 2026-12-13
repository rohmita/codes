// ===== Inti: utilitas, statistik, gambar, kerangka lab =====
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const fmt=(x,d=0)=>Number.isFinite(x)?Number(x).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const fmtA=(x,d=2)=>Number.isFinite(x)?Number(x).toLocaleString('id-ID',{maximumFractionDigits:d}).replace(/^-/,'−'):'–';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TAU=Math.PI*2;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)');

// angka acak dengan benih (data contoh selalu sama saat dibuka)
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let R=Math.random;
const gauss=(r=R)=>{let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v)};

// --- statistik ---
const St={
  sum:a=>a.reduce((s,x)=>s+x,0),
  mean:a=>a.length?St.sum(a)/a.length:NaN,
  sorted:a=>[...a].sort((x,y)=>x-y),
  medS:s=>{const n=s.length;if(!n)return NaN;const m=n>>1;return n%2?s[m]:(s[m-1]+s[m])/2},
  median:a=>St.medS(St.sorted(a)),
  modes(a){const c=new Map;a.forEach(x=>c.set(x,(c.get(x)||0)+1));let mx=0;c.forEach(v=>mx=Math.max(mx,v));if(mx<2)return{vals:[],count:mx};const vals=[...c].filter(([,v])=>v===mx).map(([k])=>k).sort((x,y)=>x-y);return{vals,count:mx}},
  // kuartil data tunggal: median separuh data (median tidak ikut bila n ganjil)
  quart(a){const s=St.sorted(a),n=s.length,h=n>>1;return{s,min:s[0],max:s[n-1],q1:St.medS(s.slice(0,h)),q2:St.medS(s),q3:St.medS(s.slice(n-h)),
    p1:(h-1)/2,p2:(n-1)/2,p3:n-h+(h-1)/2}},
  sd(a,samp){const n=a.length,m=St.mean(a);const ss=a.reduce((s,x)=>s+(x-m)**2,0);return Math.sqrt(ss/(samp?n-1:n))}
};
const binom=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
const npdf=(x,m,s)=>Math.exp(-(((x-m)/s)**2)/2)/(s*Math.sqrt(TAU));

// --- warna dari CSS (satu sumber untuk kedua tema) ---
const C={};
function readColors(){const cs=getComputedStyle(document.documentElement);['ink','mute','line','line2','sky','amber','green','violet','pink','red','cv','cvgrid','cvaxis','card2','panel','onacc'].forEach(k=>C[k]=cs.getPropertyValue('--'+k).trim())}
const rgb=c=>{if(c[0]==='#'){let h=c.slice(1);if(h.length===3)h=[...h].map(x=>x+x).join('');const n=parseInt(h,16);return[n>>16,n>>8&255,n&255,1]}const m=c.match(/[\d.]+/g)||[0,0,0];return[+m[0],+m[1],+m[2],m[3]==null?1:+m[3]]};
const alpha=(c,a)=>{const[r,g_,b,a0]=rgb(c);return`rgba(${r},${g_},${b},${a0*a})`};
const mix=(c1,c2,t)=>{const A=rgb(c1),B=rgb(c2);return`rgb(${A.slice(0,3).map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`};

// --- bantuan menggambar ---
const FONT='"Plus Jakarta Sans",system-ui,sans-serif';
function T(g,s,x,y,o={}){g.font=`${o.w||600} ${o.s||13}px ${FONT}`;g.fillStyle=o.c||C.mute;g.textAlign=o.a||'center';g.textBaseline=o.b||'middle';g.fillText(s,x,y)}
function rr(g,x,y,w,h,r){r=Math.min(r,Math.abs(w)/2,Math.abs(h)/2);g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)}
function line(g,x1,y1,x2,y2,c,w=1.5,dash){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([])}
function disc(g,x,y,r,fill,stroke,sw=2){g.beginPath();g.arc(x,y,r,0,TAU);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke()}}
function tri(g,x,y,s,c){g.beginPath();g.moveTo(x,y);g.lineTo(x-s,y+s*1.4);g.lineTo(x+s,y+s*1.4);g.closePath();g.fillStyle=c;g.fill()}
// garis bilangan: X(v) memetakan nilai ke piksel
function axis(g,X,lo,hi,y,step,o={}){line(g,X(lo),y,X(hi),y,C.cvaxis,1.5);const lab=o.lab||step;for(let v=Math.ceil(lo/step)*step;v<=hi+1e-9;v+=step){const big=Math.abs(v/lab-Math.round(v/lab))<1e-6;line(g,X(v),y,X(v),y+(big?7:4),C.cvaxis,1);if(big)T(g,fmtA(v,2),X(v),y+17,{s:12.5})}if(o.title)T(g,o.title,X(hi),y+34,{a:'right',s:12.5})}
function grid(g,x0,y0,x1,y1,X,Y,xs,ys,xlo,xhi,ylo,yhi){g.strokeStyle=C.cvgrid;g.lineWidth=1;g.beginPath();for(let v=xlo;v<=xhi+1e-9;v+=xs){g.moveTo(X(v),y0);g.lineTo(X(v),y1)}for(let v=ylo;v<=yhi+1e-9;v+=ys){g.moveTo(x0,Y(v));g.lineTo(x1,Y(v))}g.stroke()}
function badge(g,s,x,y,c,o={}){g.font=`800 ${o.s||13}px ${FONT}`;const w=g.measureText(s).width+16,h=(o.s||13)+11;let bx=o.a==='left'?x:o.a==='right'?x-w:x-w/2;bx=clamp(bx,4,(o.W||1e5)-w-4);rr(g,bx,y-h/2,w,h,h/2);g.fillStyle=C.cv;g.fill();g.strokeStyle=c;g.lineWidth=1.5;g.stroke();T(g,s,bx+w/2,y+.5,{c,w:800,s:o.s||13})}
const PAL=()=>[C.sky,C.amber,C.green,C.violet,C.pink,C.red];

// --- kerangka lab ---
const LABS=[];const done={};
let cur=null,W=0,H=0,dirty=true,drag=null;
const cv=$('#cv'),g=cv.getContext('2d');
function inval(){dirty=true}

function ctlRange(k,label,min,max,step){return`<div class="ctl"><div class="lab-l">${label} <b data-o="${k}"></b></div><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" aria-label="${esc(label)}"></div>`}
function ctlSeg(k,opts,label){return`<div class="ctl"><div class="seg" data-k="${k}" role="group" aria-label="${esc(label||k)}">${opts.map(([v,t])=>`<button data-v="${v}">${t}</button>`).join('')}</div></div>`}
const chipT=(k,t)=>`<button class="chip" data-t="${k}" aria-pressed="false">${t}</button>`;
const chipA=(a,t,cls='')=>`<button class="chip ${cls}" data-a="${a}">${t}</button>`;
const sec=(h,body,sub='')=>`<div class="sec"><h4>${h}${sub?`<span>${sub}</span>`:''}</h4>${body}</div>`;

function syncUI(){if(!cur)return;const st=cur.st,root=$('#lab');
  root.querySelectorAll('input[data-k]').forEach(i=>{if(document.activeElement!==i)i.value=st[i.dataset.k]});
  root.querySelectorAll('.seg[data-k]').forEach(s=>s.querySelectorAll('button').forEach(b=>b.classList.toggle('on',String(st[s.dataset.k])===b.dataset.v)));
  root.querySelectorAll('[data-t]').forEach(b=>{const on=!!st[b.dataset.t];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  root.querySelectorAll('[data-o]').forEach(b=>{const k=b.dataset.o;b.textContent=cur.out?.[k]?cur.out[k](st[k]):fmtA(st[k])});
  cur.sync?.()}

function refresh(){if(!cur)return;syncUI();
  const rows=cur.rows();$('#rows').innerHTML=rows.map(([a,b,hi])=>`<div${hi?' class="hi"':''}><span>${a}</span><b>${b}</b></div>`).join('');
  const d=done[cur.id];let gain=false;
  cur.missions.forEach((m,i)=>{if(!d[i]&&m.ok()){d[i]=true;gain=true;const li=$('#mis').children[i];if(li){li.classList.add('ok','pop')}}});
  $('#mScore').textContent=d.filter(Boolean).length+' / '+cur.missions.length;
  if(gain)chime();
  if(cur.note)$('#note').innerHTML=typeof cur.note==='function'?cur.note():cur.note;
  if(cur.extra){const h=cur.extra();const ex=$('#extra');ex.hidden=!h;if(h){ex.innerHTML=h;ex.querySelectorAll('table.stack').forEach(stackL)}}
  inval()}
function stackL(t){const hs=[...t.querySelectorAll('thead th')].map(th=>th.textContent);t.querySelectorAll('tbody tr,tfoot tr').forEach(tr=>[...tr.children].forEach((td,i)=>td.dataset.l=hs[i]||''))}

// bunyi kecil saat misi tercapai (volume rendah)
let actx;function chime(){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;[523,659,784].forEach((f,i)=>{const o=actx.createOscillator(),v=actx.createGain();o.frequency.value=f;o.type='sine';v.gain.setValueAtTime(0,t+i*.09);v.gain.linearRampToValueAtTime(.08,t+i*.09+.02);v.gain.exponentialRampToValueAtTime(.001,t+i*.09+.3);o.connect(v).connect(actx.destination);o.start(t+i*.09);o.stop(t+i*.09+.32)})}catch(e){}}

function openLab(lab){if(cur&&cur!==lab)cur.leave?.();cur=lab;done[lab.id]=done[lab.id]||lab.missions.map(()=>false);
  const L=$('#lab');L.style.setProperty('--acc',`var(--${lab.col})`);
  $('#labTitle').textContent=lab.name;$('#labSub').textContent=lab.sub;
  $('#hint span').textContent=lab.hint||'';$('#hint').hidden=!lab.hint;
  cv.setAttribute('aria-label',lab.name+': '+lab.sub);
  $$('#tabs a').forEach(a=>{a.classList.toggle('on',a.dataset.k===lab.id);if(a.dataset.k===lab.id)a.scrollIntoView?.({block:'nearest',inline:'center'})});
  $('#bar').innerHTML=lab.bar?lab.bar():'';
  $('#panel').innerHTML=lab.panel()+sec('Statistik','<div class="rows" id="rows"></div>')+sec('Misi','<ol class="mis" id="mis">'+lab.missions.map((m,i)=>`<li data-n="${i+1}" class="${done[lab.id][i]?'ok':''}">${m.t}</li>`).join('')+'</ol>',' ').replace('<span> </span>','<span id="mScore"></span>');
  $('#extra').hidden=true;
  lab.enter?.();resize();refresh()}

// delegasi kontrol: data-k (nilai), data-t (sakelar), data-a (aksi)
function onCtl(e){if(!cur)return;const t=e.target;
  if(t.matches('input[data-k]')){const k=t.dataset.k;cur.st[k]=+t.value;cur.set?.(k);refresh();return}
  const b=t.closest('button');if(!b)return;
  const sg=b.closest('.seg[data-k]');
  if(sg){const k=sg.dataset.k,v=b.dataset.v;cur.st[k]=isNaN(+v)?v:+v;cur.set?.(k);refresh();return}
  if(b.dataset.t){const k=b.dataset.t;cur.st[k]=!cur.st[k];cur.set?.(k);refresh();return}
  if(b.dataset.a){cur.act[b.dataset.a](b);refresh()}}
['#panel','#bar','#extra'].forEach(s=>{$(s).addEventListener('input',onCtl);$(s).addEventListener('click',e=>{if(!e.target.matches('input'))onCtl(e)})});

// kanvas: ukuran & penunjuk
const dpr=()=>Math.min(2,devicePixelRatio||1);
function resize(){const r=$('#stage').getBoundingClientRect();W=r.width;H=r.height;cv.width=Math.round(W*dpr());cv.height=Math.round(H*dpr());cur?.layout?.();inval()}
new ResizeObserver(resize).observe($('#stage'));
const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{if(!cur?.down)return;const[x,y]=pt(e);if(cur.down(x,y,e)){drag=true;cv.setPointerCapture(e.pointerId)}refresh()});
cv.addEventListener('pointermove',e=>{if(!cur)return;const[x,y]=pt(e);if(drag){cur.move?.(x,y);refresh()}else{const c=cur.hover?.(x,y);cv.style.cursor=c||'default';if(c!==undefined)inval()}});
const up=()=>{if(drag){drag=false;cur?.up?.();refresh()}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',()=>{if(!drag&&cur?.hover){cur.hover(-1,-1);inval()}});

// putaran gambar
let last=performance.now(),lastR=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(cur&&!$('#lab').hidden){if(cur.tick?.(dt)){dirty=true;if(cur.live&&now-lastR>120){lastR=now;refresh()}}
    if(dirty){dirty=false;g.setTransform(dpr(),0,0,dpr(),0,0);g.fillStyle=C.cv;g.fillRect(0,0,W,H);cur.draw(g,W,H)}}
  requestAnimationFrame(loop)}
