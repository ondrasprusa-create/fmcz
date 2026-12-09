/* Oslava s trofejí v 3D přenosu: vlastní (smyšlené) tvary trofejí podle soutěže, stolek / podstavec a efekty
   (konfety, plameny, ohňostroj) podle úrovně. Žádné kopie skutečných trofejí.
   style: okres | turnaj | kraj | liga | liga1 | pohar | kl | el | lm,  fx: 0 (okres) … 3 (Evropa) */
import * as THREE from 'three';

const lathe = (pts, mat, seg = 32) => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
};
// ucho: půlkruh v rovině xy, vypouklý ven od osy (s = -1 vlevo, 1 vpravo)
const handle = (mat, r, tube, s, x, y) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 24, Math.PI), mat);
  m.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; m.position.set(s * x, y, 0); m.castShadow = true; return m;
};
// hladina uvnitř misky (tmavý kotouč), aby nebyl vidět vnitřek
const inner = (r, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.9, roughness: 0.35 })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };

/** Trofej, spodek v y = 0. Vrací { group, h } */
export function buildTrophy(style, c1 = '#ffffff', c2 = '#1e293b') {
  const gold = ['pohar', 'turnaj'].includes(style);
  const metal = new THREE.MeshStandardMaterial({ color: gold ? 0xf0c050 : 0xf6f8fb, metalness: 0.72, roughness: gold ? 0.26 : 0.22, envMapIntensity: 1.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.2, roughness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.6 });
  const G = new THREE.Group(); let h;
  const ribbons = (y, r, len) => {
    [c1, c2].forEach((c, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.032, len), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide }));
      m.position.set((i ? 1 : -1) * r, y - len / 2, 0.02); m.rotation.z = (i ? -1 : 1) * 0.12; G.add(m);
    });
  };
  if (style === 'okres' || style === 'turnaj') {
    // malý pohárek na dřevěném / černém podstavci
    G.add(lathe([[0.07, 0], [0.07, 0.06], [0.05, 0.06]], style === 'okres' ? wood : dark, 4).rotateY(Math.PI / 4));
    G.add(lathe([[0, 0.06], [0.04, 0.06], [0.04, 0.075], [0.012, 0.09], [0.012, 0.17], [0.03, 0.19], [0.075, 0.27], [0.085, 0.31], [0.08, 0.31]], metal));
    G.add(inner(0.08, 0.3));
    h = 0.31;
  } else if (style === 'kraj') {
    G.add(lathe([[0.08, 0], [0.08, 0.08], [0.06, 0.08]], dark, 6));
    G.add(lathe([[0, 0.08], [0.05, 0.08], [0.05, 0.1], [0.015, 0.13], [0.015, 0.22], [0.04, 0.25], [0.095, 0.36], [0.105, 0.41], [0.1, 0.41]], metal));
    G.add(inner(0.1, 0.4));
    [-1, 1].forEach((k) => G.add(handle(metal, 0.04, 0.008, k, 0.09, 0.33)));
    h = 0.41;
  } else if (style === 'liga' || style === 'pohar') {
    G.add(lathe([[0.1, 0], [0.1, 0.1], [0.075, 0.1]], dark, 8));
    G.add(lathe([[0, 0.1], [0.06, 0.1], [0.06, 0.12], [0.02, 0.16], [0.02, 0.27], [0.05, 0.3], [0.12, 0.44], [0.13, 0.52], [0.125, 0.52]], metal));
    G.add(inner(0.125, 0.51));
    const r = style === 'pohar' ? 0.075 : 0.055;
    [-1, 1].forEach((k) => G.add(handle(metal, r, 0.011, k, 0.115, 0.43)));
    if (style === 'pohar') G.add(lathe([[0, 0.52], [0.11, 0.52], [0.07, 0.57], [0.02, 0.6], [0.025, 0.63], [0, 0.64]], metal));
    ribbons(0.5, 0.12, 0.3);
    h = style === 'pohar' ? 0.64 : 0.52;
  } else if (style === 'liga1') {
    // velká ligová trofej: vysoký štíhlý pohár s víkem a míčem nahoře
    G.add(lathe([[0.12, 0], [0.12, 0.12], [0.09, 0.12]], dark, 6));
    G.add(lathe([[0, 0.12], [0.07, 0.12], [0.07, 0.15], [0.025, 0.2], [0.025, 0.32], [0.06, 0.36], [0.1, 0.5], [0.11, 0.6], [0.09, 0.62], [0, 0.62]], metal));
    G.add(lathe([[0, 0.62], [0.06, 0.62], [0.02, 0.68], [0.02, 0.7], [0, 0.7]], metal));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 12), metal); ball.position.y = 0.745; ball.castShadow = true; G.add(ball);
    [-1, 1].forEach((k) => G.add(handle(metal, 0.055, 0.012, k, 0.095, 0.5)));
    ribbons(0.6, 0.11, 0.34);
    h = 0.79;
  } else {
    // evropské poháry: velký stříbrný pohár, Pohár mistrů s velkými uchy
    const big = style === 'lm'; const el = style === 'el';
    G.add(lathe([[0.13, 0], [0.13, 0.04], [0.1, 0.06], [0.05, 0.1]], metal));
    G.add(lathe([[0, 0.1], [0.05, 0.1], [0.03, 0.2], [0.03, 0.3], [0.07, 0.36], [el ? 0.16 : 0.13, el ? 0.52 : 0.5], [el ? 0.17 : 0.15, 0.62], [el ? 0.165 : 0.145, 0.62]], metal));
    G.add(inner(el ? 0.165 : 0.145, 0.61));
    if (!el) { const r = big ? 0.17 : 0.07; [-1, 1].forEach((k) => G.add(handle(metal, r, big ? 0.022 : 0.014, k, big ? 0.1 : 0.12, big ? 0.43 : 0.47))); }
    ribbons(0.6, 0.15, 0.36);
    h = 0.62;
  }
  return { group: G, h };
}

/** Stolek nebo podstavec, na kterém trofej čeká. Vrací { group, top } */
export function buildStand(style, c1 = '#ffffff') {
  const G = new THREE.Group();
  if (style === 'okres' || style === 'turnaj' || style === 'kraj') {
    // obyčejný skládací stolek
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.55), new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.8 }));
    top.position.y = 0.74; top.castShadow = true; G.add(top);
    const leg = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.4 });
    [[-0.4, -0.23], [0.4, -0.23], [-0.4, 0.23], [0.4, 0.23]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 8), leg); l.position.set(x, 0.36, z); G.add(l); });
    return { group: G, top: 0.76 };
  }
  // podstavec potažený látkou v barvě klubu (liga, pohár, Evropa)
  const euro = ['lm', 'el', 'kl'].includes(style);
  const cloth = new THREE.MeshStandardMaterial({ color: euro ? 0x0f1b3d : c1, roughness: 0.85 });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 1.05, 28), cloth); col.position.y = 0.525; col.castShadow = true; G.add(col);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 28), new THREE.MeshStandardMaterial({ color: euro ? 0xd8b25a : 0xe5e7eb, metalness: 0.8, roughness: 0.3 }));
  rim.position.y = 1.07; G.add(rim);
  return { group: G, top: 1.095 };
}

/* ---------------- efekty ---------------- */
const rnd = (a, b) => a + Math.random() * (b - a);

/** Konfety, plameny a ohňostroj. update(t, dt, on) – on = trofej je nad hlavou */
export function buildPartyFx(scene, { fx = 0, colors = ['#ffffff', '#1e293b'], at = { x: 0, z: 12 } }) {
  const disp = [];
  // konfety: instanced obdélníčky, padají a třepotají se
  const N = [70, 260, 520, 900][fx] || 70;
  const geo = new THREE.PlaneGeometry(0.07, 0.11); disp.push(geo);
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: false }); disp.push(mat);
  const conf = new THREE.InstancedMesh(geo, mat, N); conf.frustumCulled = false;
  const pal = [...colors, fx >= 3 ? '#f5d77a' : '#ffffff', fx >= 2 ? '#f5d77a' : colors[0]].map((c) => new THREE.Color(c));
  const P = Array.from({ length: N }, (_, i) => ({ x: 0, y: -10, z: 0, vy: 0, sp: rnd(1, 4), ph: rnd(0, 6.3), live: false, c: pal[i % pal.length] }));
  P.forEach((p, i) => conf.setColorAt(i, p.c));
  scene.add(conf);
  const R = fx >= 2 ? 16 : 7; // poloměr, kam konfety padají
  const spawn = (p) => { p.x = at.x + rnd(-R, R); p.z = at.z + rnd(-R * 0.6, R * 0.5); p.y = fx >= 2 ? rnd(9, 22) : rnd(3.5, 7); p.vy = -rnd(0.7, 1.4); p.live = true; };
  // plameny (pyro) za týmem
  const flames = [];
  if (fx >= 2) {
    const fg = new THREE.ConeGeometry(0.35, 1, 12, 1, true); fg.translate(0, 0.5, 0); disp.push(fg);
    const xs = fx >= 3 ? [-12, -7, 7, 12] : [-9, 9];
    xs.forEach((x) => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); disp.push(m);
      const f = new THREE.Mesh(fg, m); f.position.set(at.x + x, 0, at.z - 6); scene.add(f);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 0.6), new THREE.MeshStandardMaterial({ color: 0x1f2937 })); base.position.set(at.x + x, 0.17, at.z - 6); scene.add(base);
      disp.push(base.geometry, base.material);
      flames.push({ f, base, ph: rnd(0, 6) });
    });
  }
  const light = fx >= 2 ? new THREE.PointLight(0xffa040, 0, 40, 1.6) : null;
  if (light) { light.position.set(at.x, 4, at.z - 5); scene.add(light); }
  // ohňostroj nad stadionem (jen Evropa)
  const fw = [];
  if (fx >= 3) {
    const n = 90;
    for (let k = 0; k < 5; k++) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); disp.push(g);
      const m = new THREE.PointsMaterial({ color: new THREE.Color().setHSL(k / 5, 0.85, 0.62), size: 1.4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }); disp.push(m);
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
      fw.push({ pts, n, t0: -1, c: { x: 0, y: 0, z: 0 }, v: Array.from({ length: n }, () => new THREE.Vector3().randomDirection().multiplyScalar(rnd(9, 15))) });
    }
  }
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler(); const S1 = new THREE.Vector3(1, 1, 1); const V = new THREE.Vector3();
  let started = null; let burst = 0;
  const update = (t, dt, on) => {
    if (on && started == null) { started = t; burst = fx >= 2 ? N : Math.round(N * 0.7); }
    // konfety
    let free = 0;
    for (let i = 0; i < N; i++) {
      const p = P[i];
      if (!p.live) {
        if (burst > 0) { spawn(p); burst--; } else if (started != null && fx >= 1 && free++ < 2 && Math.random() < dt * 6) spawn(p);
      }
      if (p.live) {
        p.y += p.vy * dt; p.x += Math.sin(t * p.sp + p.ph) * 0.6 * dt; p.z += Math.cos(t * p.sp * 0.7 + p.ph) * 0.4 * dt;
        if (p.y < 0.02) { p.y = 0.02; if (Math.random() < dt * 0.15) p.live = false; }
      }
      E.set(t * p.sp + p.ph, t * p.sp * 0.6, p.y < 0.05 ? Math.PI / 2 : p.ph);
      if (p.y <= 0.02) E.set(Math.PI / 2, 0, p.ph);
      Q.setFromEuler(E); V.set(p.x, p.y, p.z);
      M.compose(V, Q, p.live || p.y > -5 ? S1 : V.set(0, 0, 0)); conf.setMatrixAt(i, M);
    }
    conf.instanceMatrix.needsUpdate = true;
    // plameny: dávky každé ~2,5 s po zvednutí trofeje
    const el = started == null ? -1 : t - started;
    flames.forEach((F, i) => {
      const ph = el < 0 ? 0 : ((el + i * 0.3) % 2.6);
      const k = el < 0 ? 0 : ph < 0.9 ? Math.sin((ph / 0.9) * Math.PI) : 0;
      F.f.material.opacity = 0.85 * k; F.f.scale.set(1 + 0.15 * Math.sin(t * 30 + F.ph), 0.1 + 4.2 * k, 1);
    });
    if (light) light.intensity = flames.reduce((s, F) => s + F.f.material.opacity, 0) * 60;
    // ohňostroj
    fw.forEach((F, k) => {
      if (el < 0) return;
      const age = F.t0 < 0 ? 99 : t - F.t0;
      if (age > 2.6 && Math.random() < dt * 0.9) { F.t0 = t; F.c = { x: rnd(-45, 45), y: rnd(38, 55), z: rnd(-75, -50) + (k % 2 ? 0 : 0) }; }
      const a = F.t0 < 0 ? 99 : t - F.t0;
      const pos = F.pts.geometry.attributes.position;
      for (let i = 0; i < F.n; i++) { const v = F.v[i]; pos.setXYZ(i, F.c.x + v.x * a, F.c.y + v.y * a - 4.9 * a * a * 0.4, F.c.z + v.z * a); }
      pos.needsUpdate = true;
      F.pts.material.opacity = a < 2.2 ? 1 - a / 2.2 : 0;
    });
  };
  const dispose = () => {
    scene.remove(conf); flames.forEach((F) => { scene.remove(F.f); scene.remove(F.base); }); if (light) scene.remove(light); fw.forEach((F) => scene.remove(F.pts));
    disp.forEach((d) => d.dispose());
  };
  return { update, dispose };
}
