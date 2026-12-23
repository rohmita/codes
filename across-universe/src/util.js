// ---------- Matematika & alat gambar ----------
const TAU=Math.PI*2,{sin,cos,abs,min,max,floor,PI,hypot,atan2,exp,sqrt}=Math;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,u)=>a+(b-a)*u,fr=v=>v-floor(v);
const ss=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const eOut=u=>1-(1-u)**3,eIn=u=>u*u*u,eBack=u=>1+2.7*(u-1)**3+1.7*(u-1)**2;
const eElastic=u=>u<=0?0:u>=1?1:2**(-10*u)*sin((u*10-.75)*TAU/3)+1;
const eBounce=u=>{const n=7.5625,d=2.75;return u<1/d?n*u*u:u<2/d?n*(u-=1.5/d)*u+.75:u<2.5/d?n*(u-=2.25/d)*u+.9375:n*(u-=2.625/d)*u+.984375};
const R=n=>fr(sin(n*127.1+311.7)*43758.5453); // acak deterministik
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`};
const mix=(p,q,u)=>{const a=parseInt(p.slice(1),16),b=parseInt(q.slice(1),16),f=s=>Math.round(lerp(a>>s&255,b>>s&255,u));return'#'+(f(16)<<16|f(8)<<8|f(0)|1<<24).toString(16).slice(1)};
const rad=(c,x,y,r,st,x2=x,y2=y)=>{const g=c.createRadialGradient(x2,y2,0,x,y,max(r,.01));st.forEach((s,i)=>g.addColorStop(i/(st.length-1),s));return g};
const lin=(c,x,y,x2,y2,st)=>{const g=c.createLinearGradient(x,y,x2,y2);st.forEach((s,i)=>g.addColorStop(i/(st.length-1),s));return g};
const at=(c,x,y,r,s,f,sy=s)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,sy);f(c);c.restore()};
const INK='#07040c';
function glow(c,x,y,r,col,a=1){c.save();c.globalCompositeOperation='lighter';c.fillStyle=rad(c,x,y,r,[rgba(col,.75*a),rgba(col,.22*a),rgba(col,.06*a),rgba(col,0)]);c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
// arsiran ukiran kayu: garis melengkung di dalam bentuk
function hatch(c,p,b,o={}){const{ang=.6,gap=9,col=INK,a=.5,lw=2.2,bow=40}=o,[x,y,w,h]=b,cx=x+w/2,cy=y+h/2,d=hypot(w,h)/2;
 c.save();c.clip(p);c.translate(cx,cy);c.rotate(ang);c.strokeStyle=rgba(col,a);c.beginPath();c.lineWidth=lw;
 for(let i=-d;i<d;i+=gap){c.moveTo(-d,i);c.quadraticCurveTo(0,i+bow,d,i)}c.stroke();c.restore()}
function eye(c,x,y,w,op,lx,ly,ir,o={}){op=max(op,.02);c.save();c.translate(x,y);c.rotate(o.r||0);
 const u=w*.78*op,d=w*.56*op,p=new Path2D(`M${-w} 0Q${-w*.35} ${-u*1.25} ${w*.15} ${-u*.72}Q${w*.6} ${-u*.4} ${w} ${w*.06}Q${w*.3} ${d*1.25} ${-w*.25} ${d*.85}Q${-w*.7} ${d*.5} ${-w} 0Z`);
 // kelopak berlapis
 c.lineCap='round';for(let i=4;i>0;i--){c.strokeStyle=rgba(o.lid||ir[1],.75-.15*i);c.lineWidth=w*.022;c.beginPath();c.moveTo(-w*(1+i*.03),-w*.05*i);c.quadraticCurveTo(-w*.3,-u*1.2-w*.13*i,w*.2,-u*.72-w*.1*i);c.quadraticCurveTo(w*.7,-u*.4-w*.07*i,w*(1.02+i*.03),0);c.stroke()}
 c.fillStyle=rad(c,0,0,w,['#f7ecd6','#d9c4a8','#7a4a4a','#1c0d18'],0,w*.1);c.fill(p);c.save();c.clip(p);
 const ix=lx*w*.36,iy=ly*w*.2,r=w*.4;c.fillStyle=rad(c,ix,iy,r,[ir[2],ir[0],ir[1],INK]);c.beginPath();c.arc(ix,iy,r,0,TAU);c.fill();
 if(w>26){c.strokeStyle=rgba(ir[2],.55);c.lineWidth=w*.012;c.beginPath();for(let i=0;i<30;i++){const a=i/30*TAU,q=.5+.4*R(i);c.moveTo(ix+cos(a)*r*.42,iy+sin(a)*r*.42);c.lineTo(ix+cos(a)*r*q*1.05,iy+sin(a)*r*q*1.05)}c.stroke()}
 c.fillStyle=INK;c.beginPath();c.arc(ix,iy,r*(o.pup||.42),0,TAU);c.fill();
 c.fillStyle='rgba(255,250,235,.92)';c.beginPath();c.arc(ix-r*.3,iy-r*.34,r*.15,0,TAU);c.arc(ix+r*.25,iy+r*.3,r*.06,0,TAU);c.fill();
 c.fillStyle=lin(c,0,-u,0,u*.4,['rgba(7,4,12,.85)','rgba(7,4,12,0)']);c.fillRect(-w,-w,2*w,w*1.4);c.restore();
 c.strokeStyle=INK;c.lineWidth=w*.05;c.stroke(p);
 if(w>26){c.lineWidth=w*.028;c.beginPath();for(let i=0;i<11;i++){const q=i/10,X=lerp(-w*.85,w*.95,q),Y=-u*.93*sin(PI*(q*.86+.08));c.moveTo(X,Y);c.quadraticCurveTo(X+(q-.4)*w*.2,Y-w*.14,X+(q-.42)*w*.55,Y-w*(.24-.1*abs(q-.5))*(op*1.3-.3))}c.stroke()}c.restore()}
function lips(c,x,y,w,o,col,r=0){const h=w*.4,j=o*w*.75;c.save();c.translate(x,y);c.rotate(r);
 const out=new Path2D(`M${-w} 0C${-w*.55} ${-h*.7-j*.25} ${-w*.28} ${-h*1.25-j*.3} 0 ${-h*.72-j*.25}C${w*.28} ${-h*1.25-j*.3} ${w*.55} ${-h*.7-j*.25} ${w} 0C${w*.6} ${h*1.15+j*.95} ${-w*.6} ${h*1.15+j*.95} ${-w} 0Z`),
 inn=new Path2D(`M${-w*.84} 0Q${-w*.3} ${-h*.2-j*.4} 0 ${-h*.06-j*.32}Q${w*.3} ${-h*.2-j*.4} ${w*.84} 0Q0 ${h*.12+j*1.25} ${-w*.84} 0Z`);
 c.fillStyle=lin(c,0,-h-j*.3,0,h+j*.7,[mix(col,INK,.35),col,mix(col,'#ffffff',.28),mix(col,INK,.45)]);c.fill(out);
 c.save();c.clip(out);c.strokeStyle=rgba(INK,.4);c.lineWidth=w*.012;c.beginPath();for(let i=-9;i<=9;i++){const X=i*w*.105;c.moveTo(X*.9,-h*1.2-j*.3);c.quadraticCurveTo(X,-h*.3,X*.92,0);c.moveTo(X*.92,j*.3);c.quadraticCurveTo(X*1.05,h*.4+j*.5,X*.75,h+j)}c.stroke();
 c.fillStyle='rgba(255,235,225,.35)';c.beginPath();c.ellipse(-w*.22,h*.5+j*.55,w*.24,h*.1,.05,0,TAU);c.fill();c.restore();
 c.fillStyle=INK;c.fill(inn);c.save();c.clip(inn);if(o>.04){const T=w*.2;for(let i=-4;i<4;i++){c.fillStyle=i%2?'#e9dcc2':'#f8eed9';c.beginPath();c.roundRect(i*T+1,-h*.3-j*.42,T-3,h*.25+j*.36,T*.25);c.fill()}
 c.fillStyle=rad(c,0,j*.62,w*.5,['#d9586a','#8a1f3d','#3a0a20']);c.beginPath();c.ellipse(0,j*.72,w*.42,j*.34,0,0,TAU);c.fill()}c.restore();
 c.strokeStyle=INK;c.lineWidth=w*.025;c.stroke(out);c.restore()}
function tentacle(c,x,y,a,len,w,curl,ph,cols){const N=54,L=[],Q=[],S=[];let ds=len/N;for(let i=0;i<=N;i++){const s=i/N,W=w*(1-s)**.85+1.5;L.push([x+cos(a-PI/2)*W,y+sin(a-PI/2)*W]);Q.push([x+cos(a+PI/2)*W,y+sin(a+PI/2)*W]);S.push([x,y,a,W]);
 a+=curl*(s*s*2.6)*3/N*2+sin(s*7-ph)*.05;const q=ds*(1-.45*s);x+=cos(a)*q;y+=sin(a)*q}
 const p=new Path2D();L.forEach((v,i)=>i?p.lineTo(...v):p.moveTo(...v));Q.reverse().forEach(v=>p.lineTo(...v));p.closePath();
 c.fillStyle=lin(c,S[0][0],S[0][1],S[N>>1][0],S[N>>1][1],cols);c.fill(p);c.strokeStyle=INK;c.lineWidth=4;c.stroke(p);
 c.strokeStyle=rgba(INK,.5);c.lineWidth=2;c.beginPath();for(let i=1;i<N;i++){const[X,Y,A,W]=S[i];c.moveTo(X+cos(A-PI/2)*W,Y+sin(A-PI/2)*W);c.quadraticCurveTo(X+cos(A)*W*.4,Y+sin(A)*W*.4,X,Y)}c.stroke();
 const sd=curl>0?1:-1;for(let i=1;i<N-3;i+=i<20?3:2){const[X,Y,A,W]=S[i],k=W*.55*sd,ox=X+cos(A+PI/2)*k,oy=Y+sin(A+PI/2)*k;c.fillStyle='#f2d9c4';c.beginPath();c.ellipse(ox,oy,W*.3,W*.24,A,0,TAU);c.fill();c.fillStyle='#6d2440';c.beginPath();c.ellipse(ox,oy,W*.15,W*.11,A,0,TAU);c.fill()}}
function moon(c,x,y,r,cols,face=0,t=0){glow(c,x,y,r*2.3,cols[0],.6);const p=new Path2D();p.arc(x,y,r,0,TAU);c.fillStyle=rad(c,x,y,r*1.05,[mix(cols[0],'#ffffff',.5),cols[0],cols[1],INK],x-r*.35,y-r*.35);c.fill(p);
 c.save();c.clip(p);for(let i=0;i<13;i++){const X=x+(R(i+3)-.5)*1.7*r,Y=y+(R(i+9)-.5)*1.7*r,q=r*(.05+.13*R(i));c.fillStyle=rgba(INK,.16);c.beginPath();c.arc(X,Y,q,0,TAU);c.fill();c.strokeStyle=rgba('#ffffff',.14);c.lineWidth=2;c.beginPath();c.arc(X+2,Y+2,q,0,PI*.9);c.stroke()}c.restore();
 hatch(c,p,[x,y-r,r,2*r],{ang:1.2,gap:r*.055,bow:r*.4,a:.35,lw:r*.012});
 if(face){c.strokeStyle=INK;c.lineCap='round';c.lineWidth=r*.035;const b=sin(t*.7)*.02;c.beginPath();for(const s of[-1,1]){c.moveTo(x+s*r*.5,y-r*.12);c.quadraticCurveTo(x+s*r*.32,y+r*(.04+b),x+s*r*.14,y-r*.1);c.moveTo(x+s*r*.56,y-r*.3);c.quadraticCurveTo(x+s*r*.34,y-r*.44,x+s*r*.1,y-r*.28);for(let i=0;i<4;i++){c.moveTo(x+s*r*(.2+i*.09),y-r*.03);c.lineTo(x+s*r*(.2+i*.1),y+r*.05)}}
 c.moveTo(x+r*.05,y-r*.24);c.quadraticCurveTo(x-r*.02,y+r*.1,x-r*.1,y+r*.2);c.quadraticCurveTo(x,y+r*.27,x+r*.09,y+r*.2);c.stroke();lips(c,x,y+r*.46,r*.24,.02,'#a8323f')}}
function cloud(c,x,y,s,col,seed=1){const p=new Path2D(),B=[];for(let i=0;i<9;i++){const q=i/8,X=(q-.5)*420,Y=-sin(q*PI)*70*(.7+.6*R(i+seed)),r=48+52*sin(q*PI)*(.6+.6*R(i*3+seed));B.push([X,Y,r]);const z=new Path2D();z.arc(X,Y,r,0,TAU);p.addPath(z)}
 at(c,x,y,0,s,()=>{c.fillStyle=lin(c,0,-170,0,100,[mix(col,'#ffffff',.35),col,mix(col,INK,.75)]);for(const[X,Y,r]of B){c.beginPath();c.arc(X,Y,r,0,TAU);c.fill()}c.lineCap='round';for(const[X,Y,r]of B){c.strokeStyle=rgba(INK,.55);for(let k=0;k<5;k++){c.lineWidth=3-k*.4;c.beginPath();c.arc(X,Y,r*(1-k*.15),PI*(.98+k*.05),PI*(1.75-k*.09));c.stroke()}}})}
function envelope(c,x,y,r,s,flap,col='#efe0c4'){at(c,x,y,r,s,()=>{for(const d of[-1,1]){c.save();c.scale(d,1);c.translate(44,-14);c.rotate(-.5-flap*.9);for(let k=3;k>=0;k--){c.fillStyle=mix('#f6ead2','#7a5a6a',k*.2);c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(40+k*14,-46+k*12,96-k*4,-34+k*22);c.quadraticCurveTo(50,4+k*7,0,12);c.closePath();c.fill();c.stroke()}c.restore()}
 c.fillStyle=lin(c,-50,-35,50,35,[mix(col,'#ffffff',.3),col,mix(col,INK,.35)]);c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.rect(-54,-36,108,72);c.fill();c.stroke();c.beginPath();c.moveTo(-54,-36);c.lineTo(0,10);c.lineTo(54,-36);c.moveTo(-54,36);c.lineTo(-14,0);c.moveTo(54,36);c.lineTo(14,0);c.stroke();c.fillStyle='#b32436';c.beginPath();c.arc(0,8,11,0,TAU);c.fill();c.stroke()})}
function ground(c,E,y,cols,amp=26){const p=new Path2D(),X=E.hw+60;p.moveTo(-X,E.hh+60);for(let x=-X;x<=X;x+=30)p.lineTo(x,y+sin(x*.004+1)*amp+sin(x*.011)*amp*.4);p.lineTo(X,E.hh+60);p.closePath();c.fillStyle=lin(c,0,y-amp,0,E.hh,cols);c.fill(p);hatch(c,p,[-X,y-60,2*X,E.hh-y+120],{ang:.03,gap:16,bow:-60,a:.45,lw:3});c.strokeStyle=rgba(cols[0],.8);c.lineWidth=3;c.stroke(p)}
function man(c,x,y,s,col=INK){at(c,x,y,0,s,()=>{c.fillStyle=col;c.beginPath();c.moveTo(-15,0);c.lineTo(-9,-52);c.quadraticCurveTo(-16,-82,0,-84);c.quadraticCurveTo(16,-82,9,-52);c.lineTo(15,0);c.lineTo(3,0);c.lineTo(0,-34);c.lineTo(-3,0);c.fill();c.beginPath();c.arc(0,-94,9,0,TAU);c.rect(-15,-103,30,4);c.roundRect(-9,-117,18,16,7);c.fill();c.strokeStyle='rgba(255,225,190,.55)';c.lineWidth=1.6;c.beginPath();c.moveTo(10,-52);c.quadraticCurveTo(17,-80,3,-84);c.moveTo(15,0);c.lineTo(9,-52);c.moveTo(9,-99);c.lineTo(9,-112);c.stroke()})}
function house(c,x,y,s,t){at(c,x,y,0,s,()=>{c.strokeStyle=INK;c.lineWidth=3;c.fillStyle=lin(c,-40,0,40,0,['#e8d3b0','#b58a72','#5a3448']);c.beginPath();c.rect(-36,-52,72,52);c.fill();c.stroke();c.fillStyle='#8f2338';c.beginPath();c.moveTo(-50,-50);c.lineTo(0,-98);c.lineTo(50,-50);c.closePath();c.fill();c.stroke();c.fillStyle='#5a3448';c.fillRect(18,-100,12,28);c.fillStyle=INK;c.fillRect(-26,-32,18,32);const f=.85+.15*sin(t*7);c.fillStyle=mix('#a8501c','#ffd98a',f);c.fillRect(4,-38,22,20);c.strokeRect(4,-38,22,20);glow(c,15,-28,90,'#ffb45a',f*.8);for(let i=0;i<5;i++){const u=fr(t*.18+i/5);c.fillStyle=rgba('#e8dcd0',.4*(1-u));c.beginPath();c.arc(24+sin(u*6+i)*12*u,-104-u*110,5+u*17,0,TAU);c.fill()}})}
function tree(c,x,y,a,len,d,t,leaf){const X=x+cos(a)*len,Y=y+sin(a)*len;c.strokeStyle=INK;c.lineCap='round';c.lineWidth=d*2.6+1;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+cos(a+.3)*len*.5,y+sin(a+.3)*len*.5,X,Y);c.stroke();if(d>0){tree(c,X,Y,a-.5-sin(t+d)*.03,len*.74,d-1,t,leaf);tree(c,X,Y,a+.42+sin(t*1.2+d)*.03,len*.7,d-1,t,leaf)}else if(leaf){c.fillStyle=leaf[floor(abs(X*7+Y*3))%leaf.length];c.beginPath();c.ellipse(X,Y,9,6,a,0,TAU);c.fill()}}
function clock(c,x,y,s,t,melt=0){at(c,x,y,0,s,()=>{const p=new Path2D(`M-60 0C-60 -80 60 -80 60 0C60 ${50+melt*70} ${40} ${60+melt*130} 26 ${58+melt*120}C10 ${56+melt*60} 0 ${62+melt*20} -22 ${56+melt*30}C-52 ${50+melt*10} -60 40 -60 0Z`);c.fillStyle=lin(c,-60,-60,60,90,['#fff1d2','#d9b98a','#7a4a4a']);c.fill(p);c.strokeStyle='#8a5a2c';c.lineWidth=9;c.stroke(p);c.strokeStyle=INK;c.lineWidth=2.5;c.stroke(p);c.lineWidth=4;c.beginPath();for(let i=0;i<12;i++){const a=i/12*TAU,m=1+melt*.5*max(0,sin(a));c.moveTo(cos(a)*46,sin(a)*46*m);c.lineTo(cos(a)*38,sin(a)*38*m)}c.moveTo(0,0);c.lineTo(cos(t*1.5)*34,sin(t*1.5)*34);c.moveTo(0,0);c.lineTo(cos(t*.2-1)*22,sin(t*.2-1)*22);c.stroke()})}
