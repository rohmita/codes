await p.evaluate('go()');log(await p.evaluate(`JSON.stringify(__L.nodes.filter(n=>n.round).map(n=>[n.x,n.z,n.round,n.y]))`));
await p.evaluate(`(()=>{const G=__G;G.skipTo(12);const n=__L.nodes.find(n=>n.round);G.player.place(n.x,n.z+30,0);G.warp();G.cine=(dt,c)=>{c.position.set(n.x,n.y+85,n.z+1);c.lookAt(n.x,n.y,n.z)};run(5)})()`);await shot('atas');
