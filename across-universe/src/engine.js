// ---------- Mesin gambar: setiap bingkai fungsi murni dari waktu t ----------
const mk=(w=2,h=2)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const Sky=(()=>{const cv=mk(64,64),g=cv.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});if(!g)return null;
 const fs=`precision highp float;uniform vec2 R,P;uniform float T;uniform vec4 W;uniform vec3 A,B,C,D;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float F(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
 void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);vec2 p=uv+P*.04;float r=length(p),k=W.y*.9/(r+.35)+T*.02*W.y;p=mat2(cos(k),-sin(k),sin(k),cos(k))*p;
 vec2 q=vec2(F(p*1.5+T*.05),F(p*1.5+5.2-T*.04));vec2 s=vec2(F(p*1.7+q*W.x*1.6+T*.06),F(p*1.4+q*W.x*1.6+8.3));float f=F(p*1.3+s*W.x*1.5);
 vec3 c=mix(A,B,smoothstep(.22,.62,f));c=mix(c,C,smoothstep(.45,.95,f+q.x*.35-.1)*.85);c=mix(c,D,pow(smoothstep(.55,1.,s.x*.7+f*.55),2.)*.8);
 float z=(f*1.6+s.y*.6)*26.*W.z,L=abs(fract(z)-.5)*2.;c*=mix(1.,.55+.45*smoothstep(.08,.5,L),.75);c+=D*.1*smoothstep(.75,1.,L)*f;
 c*=.88+.24*n(vec2(z*3.,dot(uv,vec2(40.,14.))));
 vec2 g=uv*24.,i=floor(g);float o=h(i);vec2 e=fract(g)-.5-(vec2(h(i+3.),h(i+9.))-.5)*.7;float st=step(.86,o)*smoothstep(.11*o,.0,length(e))*(.55+.45*sin(T*2.+o*90.));c+=st*W.w*vec3(1.,.93,.8)*(1.-smoothstep(.45,.8,f));
 gl_FragColor=vec4(c*.92,1.);}`;
 const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o},pr=g.createProgram();
 g.attachShader(pr,sh(g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));g.attachShader(pr,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(pr);g.useProgram(pr);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 const U=k=>g.getUniformLocation(pr,k),u={R:U('R'),P:U('P'),T:U('T'),W:U('W'),c:['A','B','C','D'].map(U)};
 return(w,h,t,s,px,py)=>{if(g.isContextLost())return null;w=max(2,w|0);h=max(2,h|0);if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}g.viewport(0,0,w,h);g.uniform2f(u.R,w,h);g.uniform2f(u.P,px,-py);g.uniform1f(u.T,t);g.uniform4f(u.W,...s.w);s.bg.forEach((c,i)=>{const n=parseInt(c.slice(1),16);g.uniform3f(u.c[i],(n>>16)/255,(n>>8&255)/255,(n&255)/255)});g.drawArrays(g.TRIANGLES,0,3);return cv}})();

const CAPS=new Set(['anton','limelight','monoton','codystar','megrim','bungee']),LOWER=new Set(['unifraktur','pinyon']);
const SMALL=new Set('a an the and or of in on to me my i it is are was be they them their there as at by for from with out into like that this which while through dan di ke dari yang itu ini se aku ku nya oleh pada dengan tanpa'.split(' '));
// mode persis: huruf besar-kecil tidak diubah; font yang hanya punya kapital diganti
let EXACT=true;const ALT={monoton:'limelight',bungee:'anton',codystar:'abril',megrim:'cormorant'};
const mc=mk().getContext('2d'),LC=new Map();
// susun kata menjadi blok tipografi: tiap kata punya font, ukuran, warna sendiri
function layout(text,k,W,H,seed){const id=[text,k,W|0,H|0,seed,EXACT].join('|');if(LC.has(id))return LC.get(id);const s=SC[k],ws=text.split(/\s+/).filter(Boolean),h0=hash(text+seed);let bi=h0%s.f.length;
 const w=ws.map((t,i)=>{const cl=t.toLowerCase().replace(/[^\p{L}']/gu,''),sm=SMALL.has(cl)&&ws.length>2,f0=sm?s.m:s.f[bi++%s.f.length],f=EXACT&&ALT[f0]||f0;let x=EXACT?t:CAPS.has(f)?t.toUpperCase():LOWER.has(f)?t.toLowerCase():t;const z=sm?.62:clamp(.8+cl.length*.045+.35*R(h0%997+i*7),.8,1.5)*(f=='codystar'||f=='megrim'?1.1:1);mc.font=`100px ${f}`;const m=mc.measureText(x);return{x,f,z,sm,w:m.width/100,up:m.actualBoundingBoxAscent/100,dn:m.actualBoundingBoxDescent/100,col:s.col[sm?2:(i+h0)%2?1:0]}});
 let best=null;for(let n=1;n<=min(ws.length,6);n++){const tot=w.reduce((a,b)=>a+(b.w+.28)*b.z,0),rows=[[]];let acc=0;w.forEach((o,i)=>{const c=(o.w+.28)*o.z;if(rows.length<n&&rows.at(-1).length&&acc+c*.5>tot*rows.length/n)rows.push([]);rows.at(-1).push(o);acc+=c});
  let th=0;const rs=rows.map(r=>{const rw=r.reduce((a,b)=>a+(b.w+.24)*b.z,-.24*r.at(-1).z);let sz=min(W/rw,H*.62/max(...r.map(o=>o.z)));const up=max(...r.map(o=>o.up*o.z))*sz,dn=max(...r.map(o=>o.dn*o.z))*sz;th+=up+dn+22;return{r,rw,sz,up,dn}});const q=min(1,H/th);const area=rs.reduce((a,b)=>a+(b.rw*b.sz*q)*(b.up+b.dn)*q,0)*(1-.06*max(0,rs.length-4));if(!best||area>best.area)best={area,rs,q,th:th*q}}
 const G=[];let y=-best.th/2,wi=0;if(ws.length)best.rs.forEach(({r,rw,sz,up,dn})=>{sz*=best.q;y+=up*best.q+11*best.q;let x=-rw*sz/2;for(const o of r){const S=sz*o.z;mc.font=`100px ${o.f}`;const cs=[...o.x];let pre='';for(const ch of cs){const a=mc.measureText(pre).width,b=mc.measureText(ch).width;pre+=ch;const g={ch,f:o.f,S,x:x+(a+b/2)*S/100,y,cy:y-S*.33,wi,i:G.length,col:o.col,sm:o.sm};G.push(g)}x+=(o.w+.24)*S;wi++}y+=dn*best.q+11*best.q});
 const out={G,n:wi};if(LC.size>400)LC.clear();LC.set(id,out);return out}
const wordTimes=(t0,dur,n)=>{const st=min(.42,dur*.55/max(n,1));return Array.from({length:n},(_,i)=>t0+.28+i*st)};
// gerak huruf: a=masuk 0..1, z=keluar 0..1
const MO={
rain(g,o,a,z,t,E){const e=eBounce(a);o.y-=(1-e)*(E.hh*1.6+g.y);o.sy=1+.5*(1-a);if(z){const[X,Y]=SC.rain.cup(E),q=eIn(z);o.x=lerp(o.x,X-E.tx+(R(g.i)-.5)*160,ss(0,1,z));o.y=lerp(o.y-sin(z*PI)*120,Y-E.ty-60,q);o.s=1-.85*q;o.r=q*6*(R(g.i+2)-.5);o.a=1-ss(.85,1,z)}},
river(g,o,a,z,t,E){const e=eOut(a),q=(1-e)*-1900+eIn(z)*2100;o.x+=q;const k=clamp(abs(q)/500);o.y+=sin(o.x*.006-t*1.6)*(12+130*k);o.r=cos(o.x*.006-t*1.6)*(.05+.4*k)},
pools(g,o,a,z,t){o.y+=sin(g.x*.006+t*1.7)*15+(1-eOut(a))*260+eIn(z)*300;o.r=cos(g.x*.006+t*1.7)*.06;o.a=ss(0,.5,a)*(1-ss(.4,1,z))},
caress(g,o,a,z,t){const w=sin(t*2.2-g.i*.38);o.s=(.2+.8*eBack(a))*(1+.09*w)*(1-.5*z);o.r=.07*w+(1-a)*1.2;o.y+=w*7;o.a=a*(1-z)},
spin(g,o,a,z){const q=(1-eOut(a))-eIn(z)*1,c=cos(q*2.6),s=sin(q*2.6),m=1+abs(q)*1.7;const x=o.x,y=o.y;o.x=(x*c-y*s)*m;o.y=(x*s+y*c)*m;o.r=q*2.6;o.a=ss(0,.6,a)*(1-z)},
stone(g,o,a,z){const e=eOut(a);o.s=1+(1-e)*2.4;o.y-=(1-e)*70;o.a=ss(0,.5,a)*(1-z)},
blink(g,o,a,z,t){o.sy=max(.03,eBack(a)*(1-z)*(1-.95*exp(-(((fr(t*.13+R(g.i+7))-.5)*46)**2))));o.a=a>0?1-ss(.8,1,z):0},
zoom(g,o,a,z){const e=eOut(a),m=(.03+.97*e)*(1+eIn(z)*6);o.x*=m;o.y*=m;o.s=m;o.r=(1-e)*.8;o.a=ss(0,.3,a)*(1-ss(.2,.9,z))},
blow(g,o,a,z,t){const q=(1-eOut(a)),k=eIn(z);o.x+=-q*1700*(.6+R(g.i))+k*1900*(.7+.6*R(g.i+1));o.y+=sin(q*8+g.i)*150*q-k*500*R(g.i+3)+sin(t*3+g.x*.01)*5;o.r=-q*5*(R(g.i+4)-.3)+k*7*(R(g.i)-.3)+sin(t*3+g.i)*.05;o.a=ss(0,.2,a)*(1-ss(.7,1,z))},
mail(g,o,a,z,t,E){const[X,Y]=SC.mail.slot(E),e=eOut(a);o.x=lerp(X-E.tx,o.x,e);o.y=lerp(Y-E.ty,o.y,e)-sin(e*PI)*190-eIn(z)*900;o.s=.1+.9*e;o.r=(1-e)*5*(R(g.i)-.5)+sin(t*2+g.wi)*.03+z*2*(R(g.i)-.5);o.a=ss(0,.15,a)*(1-ss(.6,1,z))},
tumble(g,o,a,z,t){const e=eBounce(a);o.x-=(1-a)*700;o.y-=(1-e)*560;o.r=(1-eOut(a))*-7+(R(g.i)-.5)*.22+sin(t*1.4+g.i)*.03;if(z){o.x+=z*620;o.y+=eIn(z)*1000-abs(sin(z*9))*90;o.r+=z*8}o.a=ss(0,.2,a)*(1-ss(.8,1,z))},
galaxy(g,o,a,z,t){const q=(1-eOut(a))+eIn(z),an=R(g.i)*TAU+q*2;o.x+=cos(an)*q*900;o.y+=sin(an)*q*520+sin(t*.9+g.i*.5)*5;o.s=1+q*(R(g.i+3)*2-.8);o.r=q*4*(R(g.i+6)-.5);o.a=ss(0,.6,a)*(1-ss(.3,1,z))},
laugh(g,o,a,z,t){const h=max(0,sin(t*13+g.wi*1.7))*(.35+.65*max(0,sin(t*1.7+g.wi)));o.s=eElastic(a)*(1+h*.09)*(1-eIn(z));o.y-=h*17;o.r=sin(t*13+g.i)*.04*h},
pulse(g,o,a,z,t,E){const[X,Y]=SC.horn.slot(E),e=eOut(a),d=hypot(g.x+E.tx-X,g.y+E.ty-Y);o.x=lerp(X-E.tx,o.x,e);o.y=lerp(Y-E.ty,o.y,e)+sin((1-e)*9+g.i*.4)*160*(1-e);const p=max(0,sin(d*.009-t*4));o.s=(.05+.95*e)*(1+.13*p**3)*(1+z);o.r=(1-e)*2;o.a=ss(0,.2,a)*(1-z)},
sun(g,o,a,z,t){const e=eOut(a);o.s=lerp(2.2,1,e)*(1+.03*sin(t*2+g.wi));const k=eIn(z);o.x*=1+k*.9;o.y*=1+k*.9;o.a=e*(1-z)}};
function drawText(c,E,text,k,t,t0,t1,o){const s=SC[k],B=E.port?s.P:s.L;E.tx=B[0]*E.hw;E.ty=B[1]*E.hh;const{G,n}=layout(text,k,B[2]*E.hw*2*(E.port?1:.93),B[3]*E.hh*2*(E.port?.92:.88),o.seed),wt=wordTimes(t0,t1-t0,n),ou=t1-.62,D=s.bg[0];
 c.save();c.translate(E.tx,E.ty);c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';const mx=E.px*E.hw-E.tx,my=E.py*E.hh-E.ty,L=[];
 for(const g of G){const a=clamp((t-wt[g.wi]-(g.i%9)*.018+.18)/.75),z=o.last?0:clamp((t-ou-g.i/G.length*.16)/.46);if(a<=0||z>=1)continue;const q={x:g.x,y:g.cy,r:0,s:1,sy:1,a:1};MO[s.mo](g,q,a,z,t,E);
 if(o.push){const dx=q.x-mx,dy=q.y-my,d=hypot(dx,dy)+1,f=exp(-((d/150)**2))*70*o.push;q.x+=dx/d*f;q.y+=dy/d*f;q.r+=f*.006*(dx>0?1:-1)}
 if(q.a<=0||q.s<=.01)continue;L.push([g,q,a])}
 const pass=(f)=>{for(const[g,q,a]of L){c.save();c.translate(q.x,q.y);c.rotate(q.r);c.scale(q.s,q.s*q.sy);c.globalAlpha=q.a;c.font=`${g.S}px ${g.f}`;f(g,q,a);c.restore()}};
 pass(g=>{c.strokeStyle=rgba(D,.8);c.lineWidth=max(9,g.S*.13);c.strokeText(g.ch,0,g.S*.33);if(!g.sm){c.fillStyle=mix(s.bg[2],INK,.35);for(let i=3;i>0;i--)c.fillText(g.ch,i*g.S*.014,g.S*.33+i*g.S*.018)}});
 pass((g,q,a)=>{c.fillStyle=a<1?mix('#ffffff',g.col,a):g.col;c.fillText(g.ch,0,g.S*.33);if(g.f=='megrim'||g.f=='codystar'){c.strokeStyle=c.fillStyle;c.lineWidth=g.S*.028;c.strokeText(g.ch,0,g.S*.33)}});c.restore()}

let L1=mk(),L2=mk(),BL=mk();const NOI=(()=>{const c=mk(256,256),x=c.getContext('2d'),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=R(i*.37)*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);return c})();
function drawScene(cv,W,H,seg,t,o){if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}const c=cv.getContext('2d'),s=SC[seg.k],S=min(W,H)/1000,E={t,lt:t-seg.t0,u:clamp((t-seg.t0)/(seg.t1-seg.t0)),hw:W/2/S,hh:H/2/S,port:H>W*.95,px:o.px,py:o.py,v:seg.v,text:seg.text,end:seg.end};
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;const q=o.q||1,sk=Sky&&Sky(W*q,H*q,t*.8+seg.i*13,s,o.px,o.py);if(sk)c.drawImage(sk,0,0,W,H);else{c.fillStyle=lin(c,0,0,0,H,s.bg.slice(0,3));c.fillRect(0,0,W,H)}
 c.translate(W/2,H/2);c.scale(S,S);const zz=1+.035*E.u;c.save();c.scale(zz,zz);c.lineJoin='round';s.s(c,E);c.restore();
 if(!o.noText&&seg.text)drawText(c,E,seg.text,seg.k,t,seg.t0,seg.t1,{seed:o.seed,push:o.push,last:seg.end});return c}
const TR=1;
function drawFrame(c,W,H,t,tl,o){let i=0;while(i<tl.length-1&&t>=tl[i+1].t0)i++;const s=tl[i],u=i?clamp((t-s.t0)/TR):1;
 if(u<1){drawScene(L1,W,H,tl[i-1],t,{...o,noText:true});drawScene(L2,W,H,s,t,o);c.drawImage(L2,0,0);const kind=i%4,e=ss(0,1,u),M=hypot(W,H);c.save();
  if(kind==0){// cat meleleh
   const n=48,w=W/n;for(let k=0;k<n;k++){const d=eIn(clamp(u*1.7-.7*(.5+.5*sin(k*.5+i)*.7+.3*(R(k+i)-.5))))*H*1.15;c.drawImage(L1,k*w,0,w+1,H,k*w,d,w+1,H*(1+d/H*.4))}}
  else if(kind==1){// iris bergelombang
   c.beginPath();c.rect(0,0,W,H);for(let a=TAU;a>=0;a-=.05)c[a==TAU?'moveTo':'lineTo'](W/2+cos(a)*M*.62*e*(1+.13*sin(a*7+u*5)+.05*sin(a*17)),H/2+sin(a)*M*.62*e*(1+.13*sin(a*7+u*5)+.05*sin(a*17)));c.closePath();c.clip('evenodd');c.drawImage(L1,0,0)}
  else if(kind==2){// kelopak mata membuka
   const h=e*H*1.1;c.beginPath();c.rect(0,0,W,H);c.moveTo(-W*.3,H/2);c.quadraticCurveTo(W/2,H/2-h*1.6,W*1.3,H/2);c.quadraticCurveTo(W/2,H/2+h*1.6,-W*.3,H/2);c.clip('evenodd');c.drawImage(L1,0,0)}
  else{// pusaran larut
   c.globalAlpha=1-e;c.translate(W/2,H/2);c.rotate(e*.5);c.scale(1+e*1.4,1+e*1.4);c.drawImage(L1,-W/2,-H/2)}
  c.restore()}else{drawScene(L2,W,H,s,t,o);c.drawImage(L2,0,0)}
 // pantulan cahaya, vinyet, butir film
 if(BL.width!=W>>3||BL.height!=H>>3){BL.width=W>>3;BL.height=H>>3}const b=BL.getContext('2d');b.globalCompositeOperation='source-over';b.imageSmoothingQuality='high';b.drawImage(c.canvas,0,0,BL.width,BL.height);b.globalCompositeOperation='multiply';b.drawImage(BL,0,0);c.save();c.globalCompositeOperation='screen';c.globalAlpha=.42;c.imageSmoothingQuality='high';c.drawImage(BL,0,0,W,H);c.restore();
 c.fillStyle=rad(c,W/2,H/2,hypot(W,H)*.54,['rgba(0,0,0,0)','rgba(0,0,0,0)','rgba(4,2,8,.14)','rgba(4,2,8,.72)']);c.fillRect(0,0,W,H);
 if(o.sparks)for(const p of o.sparks)drawSpark(c,W,H,p,t);
 c.save();c.globalCompositeOperation='overlay';c.globalAlpha=.1;const f=floor(t*18),z=max(1,min(W,H)/900);c.scale(z,z);c.translate(-(R(f)*256|0),-(R(f+3)*256|0));c.fillStyle=c.createPattern(NOI,'repeat');c.fillRect(0,0,W/z+512,H/z+512);c.restore();
 const fd=min(clamp(t/.9),clamp((tl.dur-t)/1.6+.0));if(fd<1&&!o.still){c.fillStyle=`rgba(4,2,8,${1-fd})`;c.fillRect(0,0,W,H)}}
function drawSpark(c,W,H,p,t){const u=p.age/1.6;if(u>=1)return;const S=min(W,H)/1000,X=(p.x+1)/2*W,Y=(p.y+1)/2*H;c.save();c.translate(X,Y);c.scale(S,S);c.globalAlpha=1-u;c.strokeStyle=p.c[0];c.lineWidth=6*(1-u);for(let k=0;k<3;k++){c.beginPath();for(let a=0;a<=TAU+.01;a+=.1)c.lineTo(cos(a)*(60+k*50)*eOut(u)*2.4*(1+.09*sin(a*8+k)),sin(a)*(60+k*50)*eOut(u)*2.4*(1+.09*sin(a*8+k)));c.stroke()}for(let i=0;i<16;i++){const a=i/16*TAU+p.id,d=eOut(u)*(150+190*R(i+p.id)),x=cos(a)*d,y=sin(a)*d+u*u*190;at(c,x,y,a+u*5,(1-u)*(.5+R(i)),()=>{if(i%4==0)eye(c,0,0,26,1-u,0,0,['#3fa0a8','#123a52','#d8fff0']);else{c.fillStyle=p.c[i%3];c.beginPath();for(let k=0;k<10;k++){const z=k/10*TAU,r=k%2?6:20;c.lineTo(cos(z)*r,sin(z)*r)}c.fill()}})}c.restore()}
// lini masa dari proyek
function timeline(P){const sc=autoScenes(P.lines),dur=max(P.end,(P.lines.at(-1)?.t||0)+3)+5,T=[{k:'title',v:0,i:0,t0:0,t1:P.lines[0]?.t??dur,text:P.title}];P.lines.forEach((l,i)=>T.push({...sc[i],i:i+1,t0:l.t,t1:P.lines[i+1]?.t??dur-5,text:l.text}));if(P.lines.length)T.push({k:'title',v:1,i:T.length,t0:dur-5,t1:dur,text:P.title,end:true});T.dur=dur;return T}
