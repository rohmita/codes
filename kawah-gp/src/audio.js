// Semua suara disintesis langsung lewat WebAudio.
export function makeAudio(){
  const A={on:false,vol:.8,mus:true};let c,m,e,mg,no;
  A.start=()=>{if(c){c.resume?.();return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{c=new AC()}catch{return}
    const cp=c.createDynamicsCompressor();cp.connect(c.destination);m=c.createGain();m.gain.value=A.vol;m.connect(cp);
    const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;no=nb;
    const loop=(f,q,t)=>{const s=c.createBufferSource();s.buffer=nb;s.loop=true;const b=c.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b).connect(g).connect(m);s.start();return{b,g}};
    // Mesin: harmonik penyalaan → distorsi → filter
    const ws=c.createWaveShaper(),cu=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;cu[i]=Math.tanh(x*2.6)}ws.curve=cu;const lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=1.4;const eg=c.createGain();eg.gain.value=0;
    const os=[[.5,'sawtooth',.34],[1,'sawtooth',.40],[1.505,'square',.13],[2,'sawtooth',.18],[.25,'triangle',.32]].map(([r,t,g])=>{const o=c.createOscillator();o.type=t;const q=c.createGain();q.gain.value=g;o.connect(q).connect(ws);o.start();return{o,r}});ws.connect(lp).connect(eg).connect(m);
    const ro=c.createOscillator();ro.type='sawtooth';const rl=c.createBiquadFilter();rl.type='lowpass';rl.frequency.value=700;const rgn=c.createGain();rgn.gain.value=0;ro.connect(rl).connect(rgn).connect(m);ro.start();
    e={os,lp,eg,ro,rgn,wind:loop(500,.6,'bandpass'),sk:loop(1500,5,'bandpass'),sk2:loop(880,7,'bandpass'),road:loop(170,.7,'lowpass'),nos:loop(2600,.8,'highpass'),rain:loop(3200,.4,'bandpass')};
    mg=c.createGain();mg.gain.value=0;mg.connect(m);A.on=true;let step=0,next=c.currentTime+.1;
    const note=(f,t,l,g,ty,cut)=>{const o=c.createOscillator(),q=c.createGain(),b=c.createBiquadFilter();o.type=ty;o.frequency.value=f;b.type='lowpass';b.frequency.setValueAtTime(cut,t);b.frequency.exponentialRampToValueAtTime(cut*.3,t+l);q.gain.setValueAtTime(g,t);q.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(b).connect(q).connect(mg);o.start(t);o.stop(t+l)};
    const hit=(t,l,g,f,ty)=>{const s=c.createBufferSource();s.buffer=nb;const b=c.createBiquadFilter();b.type=ty;b.frequency.value=f;const q=c.createGain();q.gain.setValueAtTime(g,t);q.gain.exponentialRampToValueAtTime(.001,t+l);s.connect(b).connect(q).connect(mg);s.start(t,Math.random());s.stop(t+l)};
    // Tangga nada pelog di atas ketukan drum-and-bass
    const pel=[0,1,3,7,8,12,13,15],root=[33,33,29,31],arp=[0,3,5,4,2,5,3,6,0,5,3,2,4,3,7,5];
    setInterval(()=>{if(c.state!=='running')return;if(next<c.currentTime)next=c.currentTime+.05;while(next<c.currentTime+.25){const b=60/168/4,s=step%16,bar=(step>>4)%8,r=root[(step>>5)%4],h=n=>440*2**((n-69)/12);
       if(s===0||s===10){const o=c.createOscillator(),q=c.createGain();o.frequency.setValueAtTime(150,next);o.frequency.exponentialRampToValueAtTime(42,next+.12);q.gain.setValueAtTime(.8,next);q.gain.exponentialRampToValueAtTime(.001,next+.22);o.connect(q).connect(mg);o.start(next);o.stop(next+.25)}
       if(s===4||s===12)hit(next,.16,.34,1700,'bandpass');if(s%2===0)hit(next,.04,.10,8000,'highpass');
       if([0,3,6,8,11,14].includes(s))note(h(r),next,.2,.34,'sawtooth',500);if(bar>1&&s%2===0)note(h(r+36+pel[arp[(step>>1)%16]]),next,.26,.085,'triangle',4200);if(s===0&&bar%2===0)for(const q of[0,7,15])note(h(r+24+q),next,b*30,.035,'sawtooth',1300);
       next+=b;step++}},60)};
  const set=(p,v,t=.05)=>p.setTargetAtTime(v,c.currentTime,t);
  A.update=s=>{if(!A.on)return;set(m.gain,s.pause?0:A.vol,.08);set(mg.gain,A.mus?(s.menu?.34:.22):0,.3);const f=42+s.rpm*185;for(const o of e.os)set(o.o.frequency,f*o.r,.02);set(e.lp.frequency,450+s.rpm*2400+s.thr*2300);set(e.eg.gain,s.menu?0:.10+s.thr*.13+s.rpm*.05);
    const v=s.speed/90;set(e.wind.g.gain,s.menu?0:v*v*.28);set(e.wind.b.frequency,350+v*900);set(e.road.g.gain,s.menu?0:(s.off?.5:.16)*Math.min(1,v*2));const k=Math.min(1,s.slip);set(e.sk.g.gain,k*(s.wet?.05:.16));set(e.sk2.g.gain,k*(s.wet?.02:.14));set(e.sk.b.frequency,1250+v*600);set(e.nos.g.gain,s.nos?.10:0);set(e.rain.g.gain,s.rain?.055:0,.4);
    set(e.rgn.gain,s.menu?0:s.near*.11);set(e.ro.frequency,70+s.nearRpm*150)};
  A.beep=(f,l=.18,g=.22)=>{if(!A.on)return;const o=c.createOscillator(),q=c.createGain(),t=c.currentTime;o.type='square';o.frequency.value=f;q.gain.setValueAtTime(g*.5,t);q.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(q).connect(m);o.start();o.stop(t+l)};
  A.thud=(g=.6)=>{if(!A.on)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),q=c.createGain(),t=c.currentTime;s.buffer=no;b.type='lowpass';b.frequency.value=420;q.gain.setValueAtTime(Math.min(1.4,g*1.6),t);q.gain.exponentialRampToValueAtTime(.001,t+.35);s.connect(b).connect(q).connect(m);s.start(t,Math.random());s.stop(t+.4)};
  return A}
