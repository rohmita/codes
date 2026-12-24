import * as THREE from 'three';
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const wrapPi=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a};
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
// Value noise; `per` membuatnya berulang mulus untuk tekstur.
export function noise(x,y,per=0){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const w=per?(a=>((a%per)+per)%per):(a=>a);
  return lerp(lerp(h2(w(i),w(j)),h2(w(i+1),w(j)),u),lerp(h2(w(i),w(j+1)),h2(w(i+1),w(j+1)),u),v)}
export function fbm(x,y,o=4,per=0){let s=0,a=.5,n=0;for(let k=0;k<o;k++){s+=a*noise(x,y,per);n+=a;a*=.5;x*=2;y*=2;per*=2}return s/n}
// Interpolasi mulus antar pasangan [x,y]
export function keys(k){const a=k.slice().sort((p,q)=>p[0]-q[0]);const n=a.length,m=[];
  for(let i=0;i<n;i++){const p=a[Math.max(0,i-1)],q=a[Math.min(n-1,i+1)];m.push((q[1]-p[1])/(q[0]-p[0]))}
  return x=>{if(x<=a[0][0])return a[0][1];if(x>=a[n-1][0])return a[n-1][1];let i=0;while(x>a[i+1][0])i++;
    const h=a[i+1][0]-a[i][0],t=(x-a[i][0])/h,t2=t*t,t3=t2*t;
    return(2*t3-3*t2+1)*a[i][1]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*a[i+1][1]+(t3-t2)*h*m[i+1]}}
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
let nt;export function noiseTex(){if(nt)return nt;const S=256,d=new Uint8Array(S*S*4);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4,u=x/S,v=y/S;
    d[i]=255*fbm(u*8,v*8,5,8);d[i+1]=255*fbm(u*16+40,v*16,4,16);d[i+2]=255*fbm(u*32,v*32+80,3,32);d[i+3]=255*noise(u*128,v*128,128)}
  nt=new THREE.DataTexture(d,S,S);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.magFilter=THREE.LinearFilter;nt.minFilter=THREE.LinearMipmapLinearFilter;nt.generateMipmaps=true;nt.anisotropy=8;nt.needsUpdate=true;return nt}
// Uniform yang dipakai bersama semua shader dunia
export const U={uTime:{value:0},uWet:{value:0},uNight:{value:0},uReflOn:{value:0},uReflMat:{value:new THREE.Matrix4()},tRefl:{value:null},tNoise:{value:null}};
