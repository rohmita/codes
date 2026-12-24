import * as THREE from 'three';
import {U,noiseTex} from './util.js';
const C=h=>new THREE.Color(h);
const dir=(az,el)=>new THREE.Vector3(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));
export const TIMES={
  senja:{name:'Senja',dir:dir(.42,.15),top:C(0x27508f),mid:C(0xd98a63),low:C(0xffb06a),ground:C(0x3a2c28),sun:C(0xffb46e),sunI:5.2,hemi:1.5,env:1.25,disk:22,fog:C(0xd99a74),fogD:.00082,cloud:C(0xffa574),cloudD:C(0x6f5a7c),cov:.50,exp:1.42,night:.25,sea:C(0x0a3547),star:0},
  siang:{name:'Siang',dir:dir(.9,.82),top:C(0x1a5fb8),mid:C(0x6fb0e2),low:C(0xc4e0ee),ground:C(0x4a4c44),sun:C(0xfff1da),sunI:5,hemi:1.7,env:1.15,disk:28,fog:C(0xa9cbdd),fogD:.00052,cloud:C(0xffffff),cloudD:C(0x9fb2c4),cov:.52,exp:1.12,night:0,sea:C(0x04566a),star:0},
  malam:{name:'Malam',dir:dir(.55,.5),top:C(0x040a1c),mid:C(0x0c1f3c),low:C(0x274060),ground:C(0x07090d),sun:C(0x9db9ea),sunI:1.5,hemi:1.9,env:1.7,disk:5,fog:C(0x14243a),fogD:.0010,cloud:C(0x2a3f5e),cloudD:C(0x0a1424),cov:.52,exp:2.0,night:1,sea:C(0x03121d),star:1}};
const u={uSun:{value:new THREE.Vector3()},uTop:{value:C(0)},uMid:{value:C(0)},uLow:{value:C(0)},uGround:{value:C(0)},uSunC:{value:C(0)},uCl:{value:C(0)},uClD:{value:C(0)},uDisk:{value:1},uCov:{value:.5},uStar:{value:0},uGrey:{value:0},uTime:U.uTime,tN:U.tNoise};
const vs=`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
const fs=`uniform vec3 uSun,uTop,uMid,uLow,uGround,uSunC,uCl,uClD;uniform float uDisk,uCov,uStar,uGrey,uTime;uniform sampler2D tN;varying vec3 vD;
void main(){vec3 d=normalize(vD);float h=max(d.y,0.);float s=max(dot(d,uSun),0.);
 vec3 c=mix(uLow,uMid,smoothstep(0.,.16,h));c=mix(c,uTop,smoothstep(.08,.62,h));
 float side=pow(s,3.);c=mix(c,uLow*1.25,side*.5*(1.-smoothstep(0.,.5,h)));
 if(uStar>.5&&h>0.){vec2 q=d.xz/(d.y+.25)*3.;float st=texture2D(tN,q*.9).a;st=pow(smoothstep(.93,1.,st),3.);c+=st*1.4*smoothstep(.05,.3,h);}
 float cl=0.;
 if(d.y>.015){vec2 q=d.xz/(d.y+.10);float n=texture2D(tN,q*.045+uTime*.0004).r*.68+texture2D(tN,q*.17-uTime*.0006).r*.32;
  float m=texture2D(tN,(q+uSun.xz*.5)*.045+uTime*.0004).r*.68+texture2D(tN,(q+uSun.xz*.5)*.17-uTime*.0006).r*.32;
  cl=smoothstep(uCov-uGrey*.18,uCov+.16,n)*smoothstep(.015,.14,d.y);float lit=clamp(.55+(n-m)*5.,0.,1.);
  vec3 cc=mix(uClD,uCl,lit)+uSunC*pow(s,10.)*.9*lit*(1.-uGrey);c=mix(c,cc,cl*.88);}
 float grey=dot(c,vec3(.33));c=mix(c,vec3(grey)*vec3(.80,.86,.92)*.72,uGrey*.8);
 float vis=(1.-cl*.8)*(1.-uGrey*.93);
 c+=uSunC*(pow(s,8.)*.16+pow(s,90.)*.7)*vis;c+=uSunC*smoothstep(.99955,.99975,s)*uDisk*vis;
 c=mix(c,uGround,smoothstep(0.,-.05,d.y));gl_FragColor=vec4(c,1.);}`;
export function makeSky(renderer,scene){
  U.tNoise.value=noiseTex();
  const mat=new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,side:THREE.BackSide,depthWrite:false});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(10,48,32),mat);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const es=new THREE.Scene(),em=new THREE.Mesh(sky.geometry,mat);es.add(em);const pm=new THREE.PMREMGenerator(renderer);let rt;
  const sun=new THREE.DirectionalLight(0xffffff,1),hemi=new THREE.HemisphereLight(0xffffff,0x444444,1);sun.castShadow=true;scene.add(sun,sun.target,hemi);
  scene.fog=new THREE.FogExp2(0,.001);
  const S={sky,sun,hemi,u,cur:null,envI:1,set(id,rain){const t=TIMES[id];S.cur=t;const g=rain?1:0;
    u.uSun.value.copy(t.dir);u.uTop.value.copy(t.top);u.uMid.value.copy(t.mid);u.uLow.value.copy(t.low);u.uGround.value.copy(t.ground);u.uSunC.value.copy(t.sun);u.uCl.value.copy(t.cloud);u.uClD.value.copy(t.cloudD);u.uCov.value=t.cov;u.uStar.value=rain?0:t.star;u.uGrey.value=g;
    const grey=c=>{const o=c.clone(),l=(o.r+o.g+o.b)/3;return o.lerp(new THREE.Color(l*.6,l*.65,l*.7),g*.75)};
    scene.fog.color.copy(grey(t.fog));scene.fog.density=t.fogD*(1+g*1.6);
    sun.color.copy(grey(t.sun));sun.intensity=t.sunI*(1-g*.72);hemi.color.copy(grey(t.mid)).lerp(C(0xffffff),.2);hemi.groundColor.copy(t.ground);hemi.intensity=t.hemi*(1+g*.7);
    u.uDisk.value=0;const o=rt;rt=pm.fromScene(es,.0);u.uDisk.value=t.disk;scene.environment=rt.texture;o&&o.dispose();S.envI=t.env;scene.environmentIntensity=t.env;U.uNight.value=Math.max(t.night,g*.45)}};
  return S}
