// adegan penutup kecak, polisi, layang, dan mengemudi mendekat
await p.evaluate('go()');const ev=(s)=>p.evaluate('(()=>{const G=__G,pl=G.player,S=G.story,L=__L;'+s+'})()');
if((process.env.I||'a')==='a'){await ev(`G.skipTo(17.95);const kp=__P.kecak;pl.place(kp.x,kp.z+12.3,Math.PI);G.warp();run(2);S.i=5;let q=0;G.cine=(dt,c)=>{c.position.set(kp.x+4,kp.y+2.2,kp.z+7);c.lookAt(kp.x,kp.y+1,kp.z)};run(1)`);await shot('f1');
await ev(`G.cine=null;tp(__P.glide.x,__P.glide.z+3,0);run(.5);G.skipTo(16.8);K('KeyE',1);K('KeyE',0);run(5)`);await shot('f2');}
else{await ev(`G.skipTo(10);const n=L.nearestEdge(-300,60),e=L.edgeAt(n.e,30,{});const v=new __V(G,'angkot',e.x+e.dz*2.5,e.z-e.dx*2.5,Math.atan2(e.dx,e.dz));v.keep=true;tp(e.x+4,e.z);pl.enter(v);K('KeyW',1);run(2.2);K('KeyW',0)`);await shot('f3');
await ev(`pl.exit(true);pl.wear('pangsi');G.skipTo(17.2);const a=__L;const w=S.startPos();S.i=1;const q=S.startPos();pl.place(q[0]+1,q[1]+3,Math.PI-.4);run(2)`);await shot('f4');}
