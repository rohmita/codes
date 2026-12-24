import * as THREE from 'three';

// jam, warna puncak, warna cakrawala, matahari, intensitas matahari, hemisfer
const KEYS = [
  [0, 0x0a0f2e, 0x232a5c, 0x8fa6ff, 0.45, 0.75],
  [5, 0x141a45, 0x4b3f78, 0x8fa6ff, 0.45, 0.8],
  [6.5, 0x4b6cc4, 0xffa98a, 0xffc08a, 1.6, 1.1],
  [9, 0x4f97e8, 0xbfe3ff, 0xfff1d8, 2.6, 1.5],
  [15, 0x4a8ade, 0xc9e2f8, 0xfff0d0, 2.5, 1.5],
  [17.6, 0x45569e, 0xffa86b, 0xffa45c, 2.0, 1.15],
  [19, 0x1c2154, 0x6d4a86, 0x9aa8ff, 0.6, 0.85],
  [24, 0x0a0f2e, 0x232a5c, 0x8fa6ff, 0.45, 0.75],
];

export function createSky(scene) {
  const uniforms = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, horizon, sunDir, sunColor; varying vec3 d;
        void main(){ vec3 c = mix(horizon, top, pow(clamp(d.y,0.0,1.0),0.55));
          float s = max(dot(normalize(d), sunDir), 0.0);
          c += sunColor * (pow(s, 600.0) * 1.4 + pow(s, 8.0) * 0.18);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  scene.add(dome);

  const starPos = [];
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2, y = 0.08 + Math.random() * 0.92, r = Math.sqrt(1 - y * y);
    starPos.push(Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850);
  }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, transparent: true, fog: false }));
  scene.add(stars);

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 10; sc.far = 400;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.5;
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x5a4a5e, 1.2);
  scene.add(sun, sun.target, hemi);
  scene.fog = new THREE.Fog(0xffffff, 160, 620);

  const a = new THREE.Color(), b = new THREE.Color();
  return {
    sun,
    update(hour, focus, camPos) {
      let k = 0;
      while (k < KEYS.length - 2 && hour >= KEYS[k + 1][0]) k++;
      const p = KEYS[k], q = KEYS[k + 1], t = (hour - p[0]) / (q[0] - p[0]);
      const mix = (i, out) => out.setHex(p[i]).lerp(b.setHex(q[i]), t);
      mix(1, uniforms.top.value);
      mix(2, uniforms.horizon.value);
      scene.fog.color.copy(uniforms.horizon.value);
      mix(3, sun.color);
      uniforms.sunColor.value.copy(sun.color);
      sun.intensity = p[4] + (q[4] - p[4]) * t;
      hemi.intensity = p[5] + (q[5] - p[5]) * t;
      hemi.color.copy(a.copy(uniforms.top.value).lerp(b.setHex(0xffffff), 0.55));
      const day = hour > 5.5 && hour < 18.5;
      const ang = day ? ((hour - 5.5) / 13) * Math.PI : ((((hour - 18.5) + 24) % 24) / 11) * Math.PI;
      const dir = uniforms.sunDir.value.set(Math.cos(ang), Math.sin(ang) * 0.85 + 0.12, 0.35).normalize();
      sun.position.copy(focus).addScaledVector(dir, 180);
      sun.target.position.copy(focus);
      dome.position.copy(camPos);
      stars.position.copy(camPos);
      const night = hour < 5 || hour > 19.5 ? 1 : hour < 7 ? (7 - hour) / 2 : hour > 17 ? (hour - 17) / 2.5 : 0;
      stars.material.opacity = night;
      return night;
    },
  };
}
