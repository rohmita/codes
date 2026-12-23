await shot('t0'); await p.evaluate('go()'); await p.evaluate('run(3)'); await shot('t1');
log(await p.evaluate(`JSON.stringify({pos:__G.player.pos,peds:__G.peds.list.length,cars:__G.traffic.a.length,veh:__G.vehicles.length,act:__G.promptText})`));
log(await p.evaluate(`(()=>{const s=__G.story.startPos();__G.player.place(s[0],s[1],-1.57);run(.5);K('KeyE',1);K('KeyE',0);run(24);return __G.promptText+' | '+__G.story.cur?.n+' | '+document.getElementById('objt').textContent})()`)); await shot('t2');
log(await p.evaluate(`(()=>{const v=__G.story.tv[0];__G.player.place(v.x+1,v.z,0);run(.3);K('KeyF',1);K('KeyF',0);run(5);K('KeyW',1);run(3);return JSON.stringify({kind:__G.player.veh?.kind,v:__G.player.speed(),y:__G.player.pos.y})})()`)); await shot('t3');
