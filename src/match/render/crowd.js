/* Živí diváci: tisíce billboardů (jedna instancovaná síť) s atlasem póz nakresleným při startu.
   Póza se volí v shaderu podle „nadšení“ sektoru: sedí (občas tleskají) → stojí → skáčou s rukama nahoře.
   Barva oblečení je per-instance (klubové barvy domácích / hostů, neutrální oblečení). */
import * as THREE from 'three';

const COLS = 8; // varianty vzhledu (pleť × vlasy)
const POSES = 5; // 0 sedí, 1 sedí a tleská, 2 stojí, 3 ruce nahoře, 4 ruce nahoře (střídavě)
const CW = 48; const CH = 96;
const SKIN = ['#f1d0b5', '#e2b592', '#c99068', '#8d5a3b', '#f1d0b5', '#d8a982', '#6f4428', '#ecc8a6'];
const HAIR = ['#1c140e', '#4a3220', '#1c140e', '#0e0b09', '#a5793f', '#7a7a7a', '#0e0b09', '#d8b673'];

// atlas: barvy (oblečení světle šedé = přebarví shader) + maska oblečení
function drawAtlas() {
  const mk = () => { const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * POSES; return c; };
  const col = mk(); const msk = mk();
  const C = col.getContext('2d'); const M = msk.getContext('2d');
  M.fillStyle = '#000'; M.fillRect(0, 0, msk.width, msk.height);
  const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
  for (let v = 0; v < COLS; v++) {
    for (let p = 0; p < POSES; p++) {
      const ox = v * CW; const oy = p * CH; const cx = ox + CW / 2;
      const sit = p <= 1; const base = oy + CH; // spodek buňky = úroveň stupně
      const hip = sit ? base - 40 : base - 46; const sh = sit ? base - 70 : base - 80;
      const both = (fn) => { fn(C, '#d9d9d9'); fn(M, '#fff'); };
      // nohy (tmavé kalhoty) – u sedících schované za předchozí řadou
      C.fillStyle = '#1e2433';
      if (sit) rr(C, cx - 9, hip - 2, 18, 12, 4); else { rr(C, cx - 9, hip - 2, 8, base - hip, 3); rr(C, cx + 1, hip - 2, 8, base - hip, 3); }
      // trup
      both((g, f) => { g.fillStyle = f; rr(g, cx - 11, sh, 22, hip - sh + 2, 7); });
      // ruce
      const arm = (g, f, x0, y0, x1, y1) => { g.strokeStyle = f; g.lineWidth = 6.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      const skin = SKIN[v];
      const arms = (g, f) => {
        if (p === 0) { arm(g, f, cx - 10, sh + 5, cx - 12, hip - 4); arm(g, f, cx + 10, sh + 5, cx + 12, hip - 4); }
        else if (p === 1) { arm(g, f, cx - 10, sh + 5, cx - 2, sh + 16); arm(g, f, cx + 10, sh + 5, cx + 2, sh + 16); }
        else if (p === 2) { arm(g, f, cx - 10, sh + 5, cx - 13, hip); arm(g, f, cx + 10, sh + 5, cx + 13, hip); }
        else if (p === 3) { arm(g, f, cx - 9, sh + 4, cx - 18, sh - 22); arm(g, f, cx + 9, sh + 4, cx + 18, sh - 22); }
        else { arm(g, f, cx - 9, sh + 4, cx - 13, sh - 25); arm(g, f, cx + 9, sh + 4, cx + 20, sh - 14); }
      };
      arms(C, '#d9d9d9'); arms(M, '#fff');
      // dlaně
      C.fillStyle = skin;
      const hands = p === 0 ? [[cx - 12, hip - 4], [cx + 12, hip - 4]] : p === 1 ? [[cx - 1, sh + 16], [cx + 1, sh + 16]] : p === 2 ? [[cx - 13, hip], [cx + 13, hip]] : p === 3 ? [[cx - 18, sh - 22], [cx + 18, sh - 22]] : [[cx - 13, sh - 25], [cx + 20, sh - 14]];
      hands.forEach(([x, y]) => { C.beginPath(); C.arc(x, y, 3.6, 0, Math.PI * 2); C.fill(); M.fillStyle = '#000'; M.beginPath(); M.arc(x, y, 3.6, 0, Math.PI * 2); M.fill(); });
      // hlava + vlasy
      const hy = sh - 9;
      C.fillStyle = skin; C.beginPath(); C.arc(cx, hy, 8.5, 0, Math.PI * 2); C.fill();
      C.fillStyle = HAIR[v]; C.beginPath(); C.arc(cx, hy - 2, 8.8, Math.PI * 1.02, Math.PI * 1.98); C.fill();
      M.fillStyle = '#000'; M.beginPath(); M.arc(cx, hy, 8.5, 0, Math.PI * 2); M.fill();
    }
  }
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; return t; };
  const tm = tex(msk); tm.colorSpace = THREE.NoColorSpace;
  return { color: tex(col), mask: tm };
}

const VERT = /* glsl */`
  attribute vec3 iPos; attribute vec3 iShirt; attribute vec3 iVar; // x = sloupec, y = náhoda, z = strana (0 dom., 1 hosté)
  attribute vec2 iMisc; // x = stojí u zábradlí, y = měřítko (děti menší)
  uniform float uTime; uniform vec2 uHype; uniform vec2 uGrid;
  varying vec2 vUv; varying vec3 vShirt; varying float vShade;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    float hype = iVar.z < 0.5 ? uHype.x : uHype.y;
    float e = hype + (iVar.y - 0.5) * 0.36;
    float pose = 0.0; float jump = 0.0;
    if (e < 0.3) { pose = fract(uTime * 0.11 + iVar.y * 17.0) < 0.07 ? 1.0 : 0.0; }
    else if (e < 0.68) { pose = 2.0; }
    else { float ph = uTime * 6.5 + iVar.y * 40.0; pose = sin(ph) > 0.0 ? 3.0 : 4.0; jump = max(0.0, sin(ph)) * 0.2 * smoothstep(0.68, 1.0, e); }
    if (iMisc.x > 0.5 && pose < 1.5) pose = 2.0; // u zábradlí se stojí
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    right = normalize(vec3(right.x, 0.0, right.z) + 1e-5);
    vec3 p = iPos + (right * position.x + vec3(0.0, position.y, 0.0)) * iMisc.y + vec3(0.0, jump, 0.0);
    vUv = vec2((iVar.x + uv.x) / uGrid.x, 1.0 - (pose + 1.0 - uv.y) / uGrid.y);
    vShirt = iShirt; vShade = 0.85 + iVar.y * 0.3;
    vec4 mvPosition = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAG = /* glsl */`
  uniform sampler2D uAtlas; uniform sampler2D uMask; uniform float uLight;
  varying vec2 vUv; varying vec3 vShirt; varying float vShade;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec4 c = texture2D(uAtlas, vUv);
    if (c.a < 0.5) discard;
    float m = texture2D(uMask, vUv).r;
    vec3 col = mix(c.rgb, vShirt * (0.75 + 0.3 * c.r), m) * uLight * vShade;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/**
 * stands = [{ group, rows, segs, spec }] (výstup standBuild), pal = { home: [hex…], away: [hex…] },
 * fill = obsazenost 0–1, opts = { lowQ, night }
 */
export function buildCrowd(scene, stands, pal, fill, opts = {}) {
  const { color, mask } = drawAtlas();
  const seat = opts.lowQ ? 0.62 : 0.52;
  const pos = []; const shirt = []; const vars = []; const misc = [];
  const c = new THREE.Color(); const v = new THREE.Vector3();
  let seed = 12345; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const maxN = opts.lowQ ? 6000 : 22000;
  stands.forEach((S) => {
    S.group.updateMatrixWorld(true);
    S.rows.forEach((r) => {
      S.segs.forEach(([a, b]) => {
        for (let s = a + seat / 2; s < b; s += seat) {
          if (R() > fill || (S.spec.closed && s >= S.spec.closed[0])) continue;
          const away = !!(S.spec.away && s >= S.spec.away[0] && s <= S.spec.away[1]);
          v.set(s + (R() - 0.5) * 0.08, r.y + 0.02, -(S.spec.edge + r.u + 0.32)).applyMatrix4(S.group.matrixWorld);
          pos.push(v.x, v.y, v.z);
          const list = away ? pal.away : pal.home;
          c.set(list[Math.floor(R() * list.length)]);
          shirt.push(c.r, c.g, c.b);
          vars.push(Math.floor(R() * COLS), R(), away ? 1 : 0); misc.push(0, 1);
        }
      });
    });
  });
  (opts.spots || []).forEach((sp) => {
    pos.push(sp.x, sp.y || 0, sp.z);
    const list = sp.away ? pal.away : pal.home;
    c.set(list[Math.floor(R() * list.length)]); shirt.push(c.r, c.g, c.b);
    vars.push(Math.floor(R() * COLS), R(), sp.away ? 1 : 0); misc.push(sp.stand ? 1 : 0, sp.scale || 1);
  });
  let n = pos.length / 3;
  if (n > maxN) { // řídnutí, ať se drží rozpočet
    const keep = maxN / n; const P = []; const S2 = []; const V2 = []; const M2 = [];
    for (let i = 0; i < n; i++) if (R() < keep) { P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); S2.push(shirt[i * 3], shirt[i * 3 + 1], shirt[i * 3 + 2]); V2.push(vars[i * 3], vars[i * 3 + 1], vars[i * 3 + 2]); M2.push(misc[i * 2], misc[i * 2 + 1]); }
    pos.length = 0; pos.push(...P); shirt.length = 0; shirt.push(...S2); vars.length = 0; vars.push(...V2); misc.length = 0; misc.push(...M2); n = pos.length / 3;
  }
  const quad = new THREE.PlaneGeometry(0.6, 1.2); quad.translate(0, 0.6, 0);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('iShirt', new THREE.InstancedBufferAttribute(new Float32Array(shirt), 3));
  geo.setAttribute('iVar', new THREE.InstancedBufferAttribute(new Float32Array(vars), 3));
  geo.setAttribute('iMisc', new THREE.InstancedBufferAttribute(new Float32Array(misc), 2));
  geo.instanceCount = n;
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime: { value: 0 }, uHype: { value: new THREE.Vector2(0.1, 0.1) }, uGrid: { value: new THREE.Vector2(COLS, POSES) },
    uAtlas: { value: color }, uMask: { value: mask }, uLight: { value: opts.night ? 0.62 : 0.95 },
  }]);
  uniforms.uAtlas.value = color; uniforms.uMask.value = mask;
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, fog: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const hype = { home: 0.1, away: 0.1 };
  /** target = { home, away } 0–1 */
  const update = (t, dt, target) => {
    hype.home += (target.home - hype.home) * Math.min(1, dt * (target.home > hype.home ? 2.5 : 0.7));
    hype.away += (target.away - hype.away) * Math.min(1, dt * (target.away > hype.away ? 2.5 : 0.7));
    uniforms.uTime.value = t; uniforms.uHype.value.set(hype.home, hype.away);
  };
  const dispose = () => { geo.dispose(); quad.dispose(); mat.dispose(); color.dispose(); mask.dispose(); };
  return { mesh, update, dispose, count: n };
}
