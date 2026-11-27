/* Déšť a sníh: částice v kvádru kolem kamery, pohyb počítá shader (CPU nic nestojí). */
import * as THREE from 'three';

const BOX = new THREE.Vector3(70, 34, 70);

export function buildWeather(scene, kind, lowQ) {
  if (kind !== 'rain' && kind !== 'snow') return { update() {}, dispose() {} };
  const rain = kind === 'rain';
  const n = rain ? (lowQ ? 2500 : 7000) : (lowQ ? 1800 : 5000);
  const seeds = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) seeds[i] = Math.random();
  const geo = new THREE.BufferGeometry();
  let mat;
  const uniforms = { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uBox: { value: BOX }, uSize: { value: lowQ ? 2.2 : 3.2 } };
  const place = /* glsl */`
    uniform float uTime; uniform vec3 uCenter; uniform vec3 uBox;
    attribute vec3 aSeed;
    vec3 flake(float fall, float drift) {
      vec3 p = (aSeed - 0.5) * uBox;
      p.y = uBox.y * 0.5 - mod(aSeed.y * uBox.y + uTime * fall, uBox.y);
      p.x += sin(uTime * 0.7 + aSeed.z * 30.0) * drift + uTime * drift * 0.4;
      p.z += cos(uTime * 0.5 + aSeed.x * 30.0) * drift;
      // kvádr se posouvá s kamerou, částice se „zabalí“ dovnitř
      vec3 rel = p - mod(uCenter, uBox); rel = mod(rel + uBox * 0.5, uBox) - uBox * 0.5;
      return uCenter + rel;
    }`;
  if (rain) {
    // čárky: každá kapka 2 vrcholy (horní a spodní konec)
    const pos = new Float32Array(n * 6); const sd = new Float32Array(n * 6); const end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 2; k++) { sd.set(seeds.subarray(i * 3, i * 3 + 3), (i * 2 + k) * 3); end[i * 2 + k] = k; } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 3));
    geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    mat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `${place}
        attribute float aEnd; varying float vA;
        void main() { vec3 p = flake(22.0, 0.15); p += vec3(0.25, 0.95, 0.1) * aEnd; vA = 0.18 + 0.22 * aSeed.z;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(0.78, 0.84, 0.95, vA); }',
    });
    const mesh = new THREE.LineSegments(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
  } else {
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    mat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `${place}
        uniform float uSize; varying float vA;
        void main() { vec3 p = flake(1.6, 0.9); vec4 mv = viewMatrix * vec4(p, 1.0); vA = 0.55 + 0.4 * aSeed.z;
          gl_PointSize = uSize * (0.6 + aSeed.x) * 95.0 / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vA; void main() { vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(d)) * vA; if (a < 0.02) discard; gl_FragColor = vec4(0.95, 0.97, 1.0, a); }',
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  }
  const mid = new THREE.Vector3(0, 8, 0);
  const update = (t, camera) => { uniforms.uTime.value = t; uniforms.uCenter.value.copy(camera.position).lerp(mid, 0.4); };
  const dispose = () => { geo.dispose(); mat.dispose(); };
  return { update, dispose };
}
