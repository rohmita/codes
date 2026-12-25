import * as THREE from 'three';

// Uniforms shared by every patched material, so one biome change re-lights the whole scene.
export const U = {
  uTime: { value: 0 }, uGrid: { value: 0 }, uCaustic: { value: 0 }, uCloud: { value: 0 }, uDapple: { value: 0 },
  uAccent: { value: new THREE.Color() },
};

const NOISE = /* glsl */`
uniform float uTime,uGrid,uCaustic,uCloud,uDapple; uniform vec3 uAccent;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float caustic(vec2 p,float t){float m=0.;
  for(int i=0;i<2;i++){p=mat2(.8,.6,-.6,.8)*p*1.25;
    p+=.55*sin(p.yx*1.4+t*(.7+float(i)*.4))+.25*sin(p.yx*2.9-t*.8);
    float e=min(abs(sin(p.x)),abs(sin(p.y)));m+=pow(1.-e,9.);}
  return m*.6;}
`;

/** Adds caustics and leaf dapple to any lit material; optional wave displacement for water. */
export function patch(mat, { wave = 0, sway = 0, puff = 0 } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; varying vec3 vWP;
        float waveH(vec2 p){return .11*sin(p.x*1.5+uTime*1.1)+.08*sin(p.y*2.1-uTime*1.4+p.x*.7)+.04*sin((p.x+p.y)*3.6+uTime*2.);}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${wave ? `transformed.y+=waveH(position.xz)*smoothstep(${(wave - .05).toFixed(2)},${wave.toFixed(2)},position.y);` : ''}
        ${sway ? `transformed.x+=${sway.toFixed(3)}*sin(uTime*1.2+position.x*1.3+position.z)*position.y;` : ''}
        ${puff ? `transformed+=normalize(position)*${puff.toFixed(3)}*sin(uTime*.7+position.x*4.+position.z*3.);` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w=instanceMatrix*w;
        #endif
        vWP=(modelMatrix*w).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;' + NOISE)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 wn=inverseTransformDirection(normal,viewMatrix); float up=smoothstep(-.1,.8,wn.y)*.8+.2;
          if(uCaustic>.01) reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.75,1.,.95)*caustic(vWP.xz*1.5+vWP.y*.35,uTime)*uCaustic*up;
          if(uDapple>.01) reflectedLight.directDiffuse*=mix(1.,.45+1.15*smoothstep(.36,.6,fbm(vWP.xz*.8+vWP.y*.3+uTime*.05)),uDapple);
          ${puff ? 'reflectedLight.indirectDiffuse+=vec3(.16,.19,.24)*(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.))+.10*fbm(vWP.xy*3.+uTime*.15);' : ''}
          ${wave ? 'float crest=smoothstep(.10,.2,vWP.y-uCrest+.02*sin(vWP.x*9.));' : ''}
        }`);
    if (wave) {
      s.uniforms.uCrest = mat.userData.crest;
      s.fragmentShader = s.fragmentShader
        .replace('varying vec3 vWP;', 'varying vec3 vWP; uniform float uCrest;')
        .replace(/float crest=[^;]+;/, `
          float facing=1.-abs(dot(normal,normalize(vViewPosition)));
          float top=smoothstep(.6,.9,wn.y);
          float foam=top*smoothstep(.55,.72,fbm(vWP.xz*2.2+uTime*.18)+.6*(vWP.y-uCrest));
          reflectedLight.directDiffuse+=foam*.75*vec3(.9,1.,1.);
          diffuseColor.a=clamp(diffuseColor.a+foam*.35+pow(facing,3.)*.3,0.,.96);`);
    }
  };
  mat.customProgramCacheKey = () => `arcade${wave}_${sway}_${puff}`;
  return mat;
}

/** Studio backdrop: a seamless floor-to-wall sweep whose surface pattern belongs to the active biome. */
export function backdrop() {
  const W = 130, L = 90, geo = new THREE.PlaneGeometry(W, L, 1, 120), p = geo.attributes.position, uv = geo.attributes.uv;
  const R = 5, zc = -5.5, s0 = 45; // floor runs from z=+39.5 back to zc, then curves up
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), s = p.getY(i) + L / 2;
    let y, z;
    if (s < s0) { y = 0; z = zc + (s0 - s); }
    else if (s < s0 + R * Math.PI / 2) { const a = (s - s0) / R; y = R - R * Math.cos(a); z = zc - R * Math.sin(a); }
    else { y = R + (s - s0 - R * Math.PI / 2); z = zc - R; }
    p.setXYZ(i, x, y, z); uv.setXY(i, x, s - s0);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vS;' + NOISE)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float fade=exp(-dot(vS*vec2(.06,.055),vS*vec2(.06,.055)));
          if(uGrid>.01){
            vec2 g=vS/1.5, d=abs(fract(g-.5)-.5)/fwidth(g); float l=1.-min(min(d.x,d.y)/1.1,1.);
            vec2 id=floor(g+.5);
            float run=pow(.5+.5*sin(g.y*.9-uTime*1.3+h21(vec2(id.x,1.))*6.28),14.)*step(d.x,d.y)
                     +pow(.5+.5*sin(g.x*.9+uTime*1.1+h21(vec2(id.y,7.))*6.28),14.)*step(d.y,d.x);
            reflectedLight.directDiffuse+=uAccent*l*(.26+1.5*run)*uGrid*fade;
          }
          if(uCaustic>.01) reflectedLight.directDiffuse+=vec3(.16,.62,.58)*caustic(vS*.62,uTime*.8)*uCaustic*fade*.55;
          if(uCloud>.01){
            vec2 c=vS*vec2(.11,.2)+vec2(uTime*.012,0.); float n=fbm(c+fbm(c*2.)*.6);
            reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,vec3(.98),smoothstep(.52,.78,n)*uCloud*.75*smoothstep(-2.,7.,vS.y));
          }
          if(uDapple>.01) reflectedLight.directDiffuse*=mix(1.,.62+.75*smoothstep(.35,.66,fbm(vS*.42+uTime*.03)),uDapple);
        }`);
  };
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
  return m;
}

/** One particle field that morphs between grid sparks, bubbles, wisps and pollen. */
export function particles(n = 420) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), r = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a.set([Math.random(), Math.random(), Math.random()], i * 3); r.set([Math.random(), Math.random()], i * 2); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 2));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uOff: { value: new THREE.Vector3() }, uT: U.uTime, uCol: { value: new THREE.Color() }, uSize: { value: 1 },
      uWob: { value: 0 }, uRing: { value: 0 }, uWisp: { value: 0 }, uPx: { value: 1 }, uA: { value: 1 } },
    vertexShader: `attribute vec2 r; uniform vec3 uOff; uniform float uT,uSize,uWob,uPx; varying float vA; 
      void main(){ vec3 b=vec3(22.,13.,15.);
        vec3 q=fract(position+uOff*(.5+r.x)/b)*b-vec3(11.,0.,7.5);
        q+=uWob*vec3(sin(uT*.6+r.x*40.),sin(uT*.5+r.y*50.),cos(uT*.4+r.x*30.));
        vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m;
        vec3 e=fract(position+uOff*(.5+r.x)/b); vA=smoothstep(0.,.12,e.y)*smoothstep(1.,.85,e.y)*smoothstep(0.,.1,e.x)*smoothstep(1.,.9,e.x)*(.4+.6*r.y);
        gl_PointSize=uPx*uSize*(.35+r.y*r.y*1.4)*24./-m.z; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uRing,uWisp,uA; varying float vA;
      void main(){ vec2 p=gl_PointCoord*2.-1.; p.y*=mix(1.,7.,uWisp); float d=length(p);
        float disc=smoothstep(1.,.25,d), ring=smoothstep(1.,.88,d)*smoothstep(.62,.86,d)+.12*step(d,.9)+smoothstep(.22,.1,length(p-vec2(-.35,-.35)));
        float a=mix(disc,ring,uRing)*vA*uA; if(a<.01)discard; gl_FragColor=vec4(uCol,a);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5;
  return pts;
}

/** Tail that fades along its own length (contrails, sonar beams). */
export function fadeMat(color, op = 1, axis = 'x', pow = 1.4, end = 0) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(color) }, o: { value: op }, uTime: U.uTime },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 c;uniform float o,uTime;varying vec2 v;void main(){float k=pow(v.${axis},${pow.toFixed(2)})${end ? `*smoothstep(1.,${(1 - end).toFixed(2)},v.${axis})` : ''};gl_FragColor=vec4(c,k*o);
      #include <colorspace_fragment>
    }`,
  });
}
