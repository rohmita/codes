await p.evaluate('go()');
const V={a:[['p1',-300,60,9,1.2,1],['p2',-196,-86,16.2,0.6,1],['p3',225,110,20,1,1],['p4',20,-262,17,3.1,1]],b:[['p5',-440,34,12.5,-1.57],['p6',-283,579,17.9,3.14],['p7',34,-290,9,3.1],['p8',-381,12,15.5,-2.6]]}[process.env.I||'a'];
for(const [n,x,z,h,y,r] of V){await p.evaluate(`(()=>{const L=__L;let X=${x},Z=${z};if(${r||0}){const n=L.nearestEdge(X,Z),e=L.edgeAt(n.e,n.s,{});X=e.x+e.dz*(n.e.w/2+1.2);Z=e.z-e.dx*(n.e.w/2+1.2)}__G.skipTo(${h});tp(X,Z,${y});run(2)})()`);await shot(n)}
