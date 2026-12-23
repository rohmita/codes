// Pabrik material: PBR + kabut atmosfer, permukaan basah, lampu malam, angin.
import * as THREE from 'three';
import * as T from './tex.js';

export const U = {
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uGlow: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
  uDen: { value: .0016 }, uWet: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 },
};
const HEAD = `
uniform vec3 uSun,uGlow,uFog;uniform float uDen,uWet,uNight,uTime;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
/** opt: wet (lantai), macro (variasi noda), lit:'win'|'map'|'col', wind */
export function patch(m, opt = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wDir=(vec4(-vViewPosition,0.)*viewMatrix).xyz; vec3 wPos=cameraPosition+wDir; float wDist=length(wDir);
        ${opt.macro ? `{float q=vn(wPos.xz*.09+wPos.y*.07)*.6+vn(wPos.xz*.43-wPos.y*.31)*.4;diffuseColor.rgb*=.78+.36*q;}` : ''}
        ${opt.grime ? `diffuseColor.rgb*=mix(vec3(.62,.57,.5),vec3(1.),smoothstep(0.,1.5,wPos.y+vn(wPos.xz*1.7)*.7-.1));` : ''}
        ${opt.lit === 'win' ? 'diffuseColor.rgb=vec3(.022,.03,.036);' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${opt.wet ? `float pud=smoothstep(.42,.66,vn(wPos.xz*.23)*.65+vn(wPos.xz*.9)*.35);float wt=uWet*(.45+.55*pud);diffuseColor.rgb*=1.-.45*wt;roughnessFactor=mix(roughnessFactor,mix(.32,.035,pud),wt);` : ''}`)
      .replace('#include <normal_fragment_maps>', `${opt.wet ? 'vec3 nFlat=normal;' : ''}\n#include <normal_fragment_maps>
        ${opt.wet ? `normal=normalize(mix(normal,nFlat,wt*.9));` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${opt.lit === 'win' ? 'totalEmissiveRadiance+=vColor.rgb*uNight*.62*(.7+.5*vn(wPos.xy*2.3+wPos.z*2.3));' : ''}
        ${opt.lit === 'map' ? 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.7;' : ''}
        ${opt.lit === 'col' ? `totalEmissiveRadiance+=vColor.rgb*(uNight*${(opt.gain || 4).toFixed(1)}+${(opt.base || 0).toFixed(1)});` : ''}`)
      .replace('#include <fog_fragment>', `{float hf=exp(-max(wPos.y,0.)*.012);float f=1.-exp(-pow(wDist*uDen,1.25)*hf);
        float sg=pow(max(dot(wDir/max(wDist,.01),uSun),0.),7.);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFog,uGlow,sg*.65),f*.96);}`);
    if (opt.wind) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec2 wo=instanceMatrix[3].xz;
        #else
        vec2 wo=vec2(0.);
        #endif
        float sw=sin(uTime*1.3+wo.x*.4+position.y*.5)*.5+sin(uTime*2.7+wo.y*.7+position.x*1.3)*.3;transformed.xz+=vec2(sw,sw*.6)*${opt.wind.toFixed(3)}*max(position.y,0.);`);
  };
  m.customProgramCacheKey = () => JSON.stringify(opt);
  return m;
}
const std = (p, o) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, ...p }), o);
export const M = {};
export function initMaterials() {
  const S = T.surfaces, g = { macro: 1, grime: 1 }, n = v => new THREE.Vector2(v, v);
  M.asphalt = std({ ...S.asphalt(), normalScale: n(.28) }, { wet: 1, macro: 1 });
  M.pave = std({ ...S.pave(), normalScale: n(.5) }, { wet: 1, macro: 1 });
  M.malio = std({ ...S.malio() }, { wet: 1, macro: 1 });
  M.plaster = std({ ...S.plaster(), normalScale: n(.35) }, g);
  M.concrete = std({ ...S.concrete() }, g);
  M.lot = std({ ...S.concrete(), color: 0xe4d8c4, normalScale: n(.4) }, { wet: 1, macro: 1 });
  M.roof = std({ ...S.roof() }, { macro: 1 });
  M.brick = std({ ...S.brick() }, g);
  M.stone = std({ ...S.stone() }, { macro: 1 });
  M.wood = std({ ...S.wood() }, { macro: 1 });
  M.roller = std({ ...S.roller(), metalness: .35 }, g);
  M.grass = std({ ...S.grass(), normalScale: n(.45) }, { macro: 1 });
  M.sawah = std({ ...S.sawah() }, { macro: 1 });
  M.sand = std({ ...S.sand(), normalScale: n(.3) }, { macro: 1 });
  M.plain = std({ roughness: .72 }, {});
  M.metal = std({ roughness: .38, metalness: .75 }, {});
  M.gold = std({ roughness: .28, metalness: 1 }, {});
  M.cloth = std({ roughness: .9, side: THREE.DoubleSide }, {});
  M.win = std({ roughness: .07, metalness: .1 }, { lit: 'win' });
  M.lamp = std({ roughness: .4 }, { lit: 'col', gain: 6 });
  M.neon = std({ roughness: .4 }, { lit: 'col', gain: 3.4, base: .3 });
  M.sign = std({ map: T.signs(), roughness: .5 }, { lit: 'map' });
  M.board = std({ map: T.boards(), roughness: .5 }, { lit: 'map' });
  M.kerb = std({ map: T.kerb(), roughness: .85 }, { wet: 1 });
  M.line = std({ roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { wet: 1, macro: 1 });
  M.water = std({ color: 0x39483a, normalMap: T.waterNormal(), normalScale: n(.5), roughness: .06, metalness: .1, transparent: true, opacity: .93 }, {});
  M.pool = std({ color: 0x2f8f8a, normalMap: M.water.normalMap, normalScale: n(.25), roughness: .04, transparent: true, opacity: .8 }, {});
  M.leaf = std({ map: T.leaves(['#4d6b28', '#3e5a22', '#5f7d32', '#34501e', '#6f8a3a']), alphaTest: .4, side: THREE.DoubleSide, roughness: .75 }, { wind: .012 });
  M.leaf2 = std({ map: T.leaves(['#37502a', '#2b4320', '#486331', '#243a1b'], 260, 9), alphaTest: .4, side: THREE.DoubleSide, roughness: .75 }, { wind: .006 });
  M.frond = std({ map: T.frond(), alphaTest: .35, side: THREE.DoubleSide, roughness: .7 }, { wind: .014 });
  M.bark = std({ ...S.wood(), color: 0x9a8a78, roughness: 1 }, {});
  M.rice = std({ map: T.frond(), alphaTest: .3, side: THREE.DoubleSide, roughness: .85 }, { wind: .12 });
  M.people = std({ map: T.people(), roughness: .72 }, {});
  M.trim = std({ roughness: .45, metalness: .25 }, {});
  M.chrome = std({ roughness: .16, metalness: 1 }, {});
  M.glass = std({ roughness: .04, metalness: .35, color: 0xffffff }, {});
  M.lampF = std({ roughness: .15 }, { lit: 'col', gain: 5, base: .15 });
  M.lampR = std({ roughness: .2 }, { lit: 'col', gain: 1.4, base: .1 });
  M.lampB = std({ roughness: .2 }, { lit: 'col', gain: 4, base: 5 });
  M.paints = [0xe9e9e6, 0x15161a, 0x9b9fa5, 0x8e1a1c, 0x1c2f55, 0x5a5f66, 0xb9b3a4, 0x3a4a3c, 0xc7a13a, 0x274f6e].map(paint);
}
export const paint = c => patch(new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: .42, metalness: .35, clearcoat: 1, clearcoatRoughness: .06 }), {});
