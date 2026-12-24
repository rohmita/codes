import * as THREE from 'three';
import * as T from './textures.js';

export function createMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...o });
  const facade = (f, o) => std({ map: f.map, emissiveMap: f.emissive, emissive: 0xffffff, emissiveIntensity: 0, ...o });
  const tex = (t, rx, ry = rx) => {
    t.repeat.set(rx, ry);
    return t;
  };

  const M = {
    plain: std({ roughness: 0.8 }),
    metal: std({ roughness: 0.32, metalness: 0.85 }),
    gold: std({ roughness: 0.22, metalness: 1, emissive: 0x6b4a00, emissiveIntensity: 0.45 }),
    glossy: std({ roughness: 0.2, metalness: 0.1 }),
    asphalt: std({ map: tex(T.asphalt(), 1), roughness: 0.92 }),
    mark: std({ roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    paving: std({ map: tex(T.paving(), 1), roughness: 0.9 }),
    grass: std({ map: T.ground('#4f7d33', ['#3f6a29', '#6a9a3f', '#5d8d37', '#7aa548']), roughness: 1 }),
    dirt: std({ map: T.ground('#8d8173', ['#7b6f62', '#a09385', '#6d6257']), roughness: 1 }),
    plaster: std({ map: T.plaster() }),
    // Floodlit monuments: glows softly after dark.
    flood: std({ map: T.plaster(), emissive: 0xffd9a0, emissiveIntensity: 0 }),
    tile: std({ map: T.roofTile(), roughness: 0.75 }),
    zinc: std({ map: T.corrugated(), roughness: 0.45, metalness: 0.55 }),
    glassBlue: facade(T.glassFacade('#9cc6e6', '#2a5276', '#aebfc9'), { roughness: 0.12, metalness: 0.65 }),
    glassGreen: facade(T.glassFacade('#a5dccb', '#21584f', '#b7c4bd'), { roughness: 0.14, metalness: 0.6 }),
    glassBronze: facade(T.glassFacade('#d8bf98', '#5a4129', '#8d8175'), { roughness: 0.16, metalness: 0.65 }),
    office: facade(T.officeFacade(), { roughness: 0.75 }),
    ruko: facade(T.rukoFacade()),
    house: facade(T.houseFacade()),
    old: facade(T.oldFacade()),
    sign: std({ map: T.signAtlas(), roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0 }),
    leaf: std({ map: T.leaves('leaf'), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }),
    frond: std({ map: T.leaves('frond'), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 }),
    glow: std({ emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.5 }),
    pool: new THREE.MeshBasicMaterial({
      map: T.radial('rgba(255,190,100,0.55)'), transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: true, vertexColors: true,
    }),
    wire: new THREE.LineBasicMaterial({ color: 0x15151a, transparent: true, opacity: 0.75 }),
  };
  M.signMap = M.sign.map;
  M.sign.emissiveMap = M.sign.map;
  // Coloured lamps glow in their own colour.
  M.glow.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'
    );
  };
  M.facades = [M.glassBlue, M.glassGreen, M.glassBronze, M.office, M.ruko, M.house, M.old];
  return M;
}
