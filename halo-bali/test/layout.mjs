import * as L from '../src/layout.js';
let t=Date.now(); for(const _ of L.buildLayout()); console.log('ms',Date.now()-t);
const ch=' .:-=+*#%@'; for(let z=-780;z<800;z+=40){let s='';for(let x=-780;x<800;x+=20){const h=L.heightAt(x,z);s+=L.roadDist(x,z)<4?'R':h<0?'~':ch[Math.min(9,Math.floor(h/8))]}console.log(s)}
let ms=0;for(const e of L.edges){for(let i=1;i<e.pts.length;i++){const a=e.pts[i-1],b=e.pts[i];ms=Math.max(ms,Math.abs(a[1]-b[1])/Math.hypot(a[0]-b[0],a[2]-b[2]))}}console.log('max slope',ms, 'edges',L.edges.length, 'route',L.route(-380,300,500,-400).length, L.heightAt(-300,520), L.heightAt(L.LOT.x,L.LOT.z));
