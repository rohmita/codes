// Mainkan satu misi sampai selesai. Perjalanan panjang dipindahkan cepat ke tujuan, syarat misi tetap diperiksa game.
const I=+(process.env.I||0);await p.evaluate('go()');
log(I,await p.evaluate(`(()=>{const G=__G,pl=G.player,S=G.story,log=[];S.i=${I};let t=0,last='',ok=false;const n0=${I};const e=()=>{K('KeyE',1);K('KeyE',0)};const s=S.startPos();pl.place(s[0],s[1],0);G.step(1/30);G.step(1/30);log.push(G.promptText.replace(/<[^>]+>/g,''));e();if(!S.gen)return 'TIDAK MULAI '+log;
let idle=0;const m0=G.money;for(let i=0;i<30*200&&S.gen;i++){t+=1/30;G.step(1/30);const o=document.getElementById('objt').textContent;if(o!==last){last=o;log.push(o);idle=0}idle++;if(S.q.length&&i%8==0){e();continue}
if(/skuter \\(tekan|jetski di tepi|mobil safari/.test(o)&&!pl.veh){const v=S.trackV;if(v){pl.place(v.x+1.4,v.z+.5,0);G.step(1/30);K('KeyF',1);K('KeyF',0)}}
else if(/Baju/.test(o))pl.wear('adat');
else if(/^Haturkan canang$/.test(o)){e()}
else if(/Kejar/.test(o)){const k=G.monkeys.a.find(q=>q.quest);if(k&&i%40==0){pl.place(k.x+.8,k.z,0)}}
else if(S.wp&&idle>12&&i%15==0){const w=S.wp,v=pl.veh;if(v&&/Temui|Bergabung|Kembalikan|Haturkan canang di/.test(o)){v.vx=v.vz=0;v.vf=0;pl.exit(true)}if(pl.veh){const u=pl.veh;u.x=w[0];u.z=w[1];u.y=G.grid.floor(w[0],w[1],99,0);u.vx=u.vz=0;u.vf=0}else if(!v||1){pl.place(w[0],w[1],0)}}
if(idle>30*45){log.push('MACET pos '+[pl.pos.x|0,pl.pos.z|0]+' wp '+S.wp);break}}
return JSON.stringify({selesai:S.i===n0+1,dtk:t|0,uang:G.money-m0,log})})()`))
