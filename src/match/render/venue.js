/* Prostředí podle úrovně domácího klubu:
   - 'village' (8. liga a níž): vesnické hřiště – zábradlí kolem, hrstka diváků, kabiny, lavičky, stromy, domky, louka,
   - 'small' (6.–7. liga): totéž + malá krytá tribunka,
   - 'town' (4.–5. liga): malý stadion s jednou tribunou, zábradlí po ostatních stranách,
   - 'stadium' (1.–3. liga, evropské poháry, neutrální půda): velký stadion (stadium.js).
   Vrací místa pro diváky u zábradlí (crowd.js je vykreslí jako postávající lidi). */
import * as THREE from 'three';

export function venueOf(tier) { return tier >= 8 ? 'village' : tier >= 6 ? 'small' : tier >= 4 ? 'town' : 'stadium'; }

// specifikace tribun pro standBuild (stadium.js)
export function venueStands(level) {
  if (level === 'small') return [{ L: 26, edge: 40, front: 0.7, tiers: [{ rows: 5, tread: 0.8, riser: 0.4 }], back: 1.6, roof: { front: 2, rise: 1.0 }, rot: 0 }];
  if (level === 'town') return [{ L: 66, edge: 40, front: 1.0, tiers: [{ rows: 12, tread: 0.8, riser: 0.42 }], back: 2.4, roof: { front: 4, rise: 1.3 }, rot: 0 }];
  return [];
}

const RAIL_X = 57; const RAIL_Z = 38;
const FIRMS = ['AUTOSERVIS NOVÁK', 'HOSPODA U HŘIŠTĚ', 'STAVEBNINY DVOŘÁK', 'ZEMĚDĚLSKÉ DRUŽSTVO', 'PEKÁRNA KOLÁČEK', 'TRUHLÁŘSTVÍ HORÁK', 'ELEKTRO SVOBODA', 'KADEŘNICTVÍ JANA'];

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/**
 * @param o { level, night, lowQ, homeName, homeColor, seed }
 * @returns { spots: [{x,z,stand,scale,away}], dispose, update(now) }
 */
export function buildVenue(scene, o) {
  const { level, night, lowQ } = o;
  const group = new THREE.Group(); scene.add(group);
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  let seed = o.seed || 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const lam = (c) => keep(new THREE.MeshLambertMaterial({ color: c }));
  const pick = (a) => a[Math.floor(R() * a.length)];
  // každé hřiště trochu jinak (podle klubu): okolí, barvy, stromy, doplňky
  const VAR = {
    rail: pick([0x4f7d5a, 0x2f5d8a, 0xe5e7eb, 0x7a4a2a, 0x9a3412, 0x374151, 0x15803d]),
    side: R() < 0.5 ? -1 : 1,
    wall: pick([0xd8cdb8, 0xe9e1cf, 0xc9b79c, 0xf1ead8, 0xb9c2c9, 0xd7c49e]),
    roof: pick([0x7c2d12, 0x5b3a1e, 0x374151, 0x6b2a1a, 0x1f3a5f]),
    forest: pick(['listnaty', 'smrky', 'smiseny', 'smiseny', 'topoly', 'sad', 'brizy']),
    dense: 0.7 + R() * 0.7,
    church: R() < 0.45, scoreboard: R() < 0.65, nets: R() < 0.7, field: R() < 0.55, flag: R() < 0.55, shelter: R() < 0.4,
    houses: 3 + Math.floor(R() * 8),
  };

  // ——— zábradlí (sloupky instancované, madla jako dlouhé tenké hranoly) ———
  const railCol = level === 'village' ? VAR.rail : 0x8d97a3;
  const railMat = lam(railCol);
  const postGeo = keep(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6)); postGeo.translate(0, 0.55, 0);
  const posts = [];
  const sides = [ // [x0, z0, x1, z1]
    [-RAIL_X, -RAIL_Z, RAIL_X, -RAIL_Z], [-RAIL_X, RAIL_Z, RAIL_X, RAIL_Z], [-RAIL_X, -RAIL_Z, -RAIL_X, RAIL_Z], [RAIL_X, -RAIL_Z, RAIL_X, RAIL_Z],
  ];
  const CX = level === 'town' ? -46 : VAR.side < 0 ? -24 - Math.floor(R() * 10) : 14 + Math.floor(R() * 12); // poloha kabin podle hřiště
  const gapFar = level === 'town' ? [-24, -20] : [CX, CX + 4]; // průchod ke kabinám
  const railOn = level !== 'town'; // menší stadion má reklamní mantinely
  (railOn ? sides : []).forEach(([x0, z0, x1, z1], si) => {
    const len = Math.hypot(x1 - x0, z1 - z0); const n = Math.round(len / 2.5);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n; const z = z0 + ((z1 - z0) * i) / n;
      if (si === 0 && x > gapFar[0] && x < gapFar[1]) continue;
      posts.push([x, z]);
    }
    [0.55, 1.08].forEach((h) => {
      const segs = si === 0 ? [[x0, gapFar[0]], [gapFar[1], x1]] : [[0, 1]];
      segs.forEach(([a, b]) => {
        let ax; let az; let bx; let bz;
        if (si === 0) { ax = a; az = z0; bx = b; bz = z1; } else { ax = x0 + (x1 - x0) * a; az = z0 + (z1 - z0) * a; bx = x0 + (x1 - x0) * b; bz = z0 + (z1 - z0) * b; }
        const L = Math.hypot(bx - ax, bz - az);
        const m = new THREE.Mesh(keep(new THREE.BoxGeometry(L, 0.05, 0.05)), railMat);
        m.position.set((ax + bx) / 2, h, (az + bz) / 2); m.rotation.y = -Math.atan2(bz - az, bx - ax);
        group.add(m);
      });
    });
  });
  const postMesh = new THREE.InstancedMesh(postGeo, railMat, Math.max(1, posts.length));
  const M4 = new THREE.Matrix4();
  posts.forEach(([x, z], i) => postMesh.setMatrixAt(i, M4.makeTranslation(x, 0, z)));
  if (posts.length) group.add(postMesh);

  // ——— malované reklamy místních firem na zábradlí ———
  const nBoards = !railOn ? 0 : level === 'village' ? 2 : 3;
  for (let i = 0; i < nBoards; i++) {
    const firm = FIRMS[Math.floor(R() * FIRMS.length)];
    const bg = ['#f8fafc', '#fde68a', '#bfdbfe', '#fecaca', '#d9f99d'][Math.floor(R() * 5)];
    const tex = keep(canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1f2937'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = '#111827'; g.font = 'bold 44px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(firm, w / 2, h / 2 + 2, w - 30);
    }));
    const b = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.2, 0.8)), keep(new THREE.MeshLambertMaterial({ map: tex })));
    const x = -45 + i * (90 / Math.max(1, nBoards - 1)) + (R() - 0.5) * 6;
    b.position.set(Math.max(-RAIL_X + 3, Math.min(RAIL_X - 3, x)), 0.6, -RAIL_Z + 0.05);
    if (b.position.x > gapFar[0] - 2.5 && b.position.x < gapFar[1] + 2.5) b.position.x += 8;
    group.add(b);
  }

  // ——— kabiny (klubovna) se jménem klubu ———
  const house = (w, h, d, wall, roof, x, z, ry = 0) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), lam(wall)); body.position.y = h / 2; g.add(body);
    const rg = keep(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.6, 3, 1)); rg.rotateZ(Math.PI / 2); rg.rotateX(Math.PI / 6);
    const r = new THREE.Mesh(rg, lam(roof)); r.position.y = h + d * 0.3; r.scale.y = 0.7; g.add(r);
    g.position.set(x, 0, z); g.rotation.y = ry; group.add(g); return g;
  };
  const club = house(16, 3.4, 7, VAR.wall, VAR.roof, CX, level === 'town' ? -47 : -45.5); // u menšího stadionu vedle tribuny
  const frontTex = keep(canvasTex(1024, 220, (g, w, h) => {
    g.fillStyle = `#${VAR.wall.toString(16).padStart(6, '0')}`; g.fillRect(0, 0, w, h);
    g.fillStyle = '#334155';
    [70, 260, 690, 880].forEach((x) => { g.fillRect(x, 70, 110, 80); g.fillStyle = '#9ca3af'; g.fillRect(x + 52, 70, 6, 80); g.fillStyle = '#334155'; });
    g.fillStyle = '#5b3a1e'; g.fillRect(470, 60, 84, 160);
    g.fillStyle = o.homeColor || '#1d4ed8'; g.fillRect(330, 8, 364, 44);
    g.fillStyle = '#fff'; g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(o.homeName || 'TJ Sokol').toUpperCase(), 512, 31, 350);
  }));
  const front = new THREE.Mesh(keep(new THREE.PlaneGeometry(16, 3.4)), keep(new THREE.MeshLambertMaterial({ map: frontTex })));
  front.position.set(0, 1.7, 3.52); club.add(front);

  // ——— střídačky (malé kryté lavičky mezi čárou a zábradlím) ———
  const dugMat = lam(0x334155); const seatMat = lam(o.homeColor || 0x1d4ed8);
  [-6.5, 6.5].forEach((x) => {
    const g = new THREE.Group();
    const back = new THREE.Mesh(keep(new THREE.BoxGeometry(4, 1.9, 0.08)), dugMat); back.position.set(0, 0.95, -0.6); g.add(back);
    const roof = new THREE.Mesh(keep(new THREE.BoxGeometry(4.1, 0.06, 1.3)), dugMat); roof.position.set(0, 1.9, 0); g.add(roof);
    [-2, 2].forEach((sx) => { const s = new THREE.Mesh(keep(new THREE.BoxGeometry(0.06, 1.9, 1.2)), dugMat); s.position.set(sx, 0.95, 0); g.add(s); });
    const bench = new THREE.Mesh(keep(new THREE.BoxGeometry(3.6, 0.1, 0.4)), seatMat); bench.position.set(0, 0.45, -0.35); g.add(bench);
    g.position.set(x, 0, -36.3); group.add(g);
  });
  // lavičky pro diváky za zábradlím
  const woodMat = lam(0x8a5a2b);
  for (let i = 0; i < (level === 'village' ? 4 : 6); i++) {
    const b = new THREE.Mesh(keep(new THREE.BoxGeometry(3, 0.08, 0.35)), woodMat);
    b.position.set(-40 + i * 16 + R() * 4, 0.45, -RAIL_Z - 2.2); group.add(b);
    [-1.3, 1.3].forEach((dx) => { const l = new THREE.Mesh(keep(new THREE.BoxGeometry(0.08, 0.45, 0.3)), woodMat); l.position.set(b.position.x + dx, 0.22, b.position.z); group.add(l); });
  }

  // ——— stromy: listnaté (shluk nepravidelných korun), smrky (patra kuželů), topoly, břízy, ovocný sad ———
  const lowCount = lowQ ? 0.5 : 1;
  const nTrees = Math.round((level === 'town' ? 90 : 150) * VAR.dense * lowCount);
  const noiseGeo = (base, amt) => { const pos = base.attributes.position; const v = new THREE.Vector3(); for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k); const n = 1 + (Math.sin(v.x * 5.1 + v.y * 3.7) * 0.5 + Math.sin(v.z * 4.3 - v.y * 6.1) * 0.5) * amt; pos.setXYZ(k, v.x * n, v.y * n, v.z * n); } base.computeVertexNormals(); return base; };
  const trunkGeo = keep(new THREE.CylinderGeometry(0.14, 0.3, 1, 6)); trunkGeo.translate(0, 0.5, 0);
  const lumpGeo = keep(noiseGeo(new THREE.IcosahedronGeometry(1, 1), 0.22));
  const coneGeo = keep(new THREE.ConeGeometry(1, 1.6, 7)); coneGeo.translate(0, 0.8, 0);
  const T = []; const L = []; const C = []; // trup, koruna (shluk), kužel smrku
  const green = (h, s, l) => col.setHSL(h, s, (night ? l * 0.55 : l)).clone();
  const col = new THREE.Color();
  const addDecid = (x, z, s, kind) => {
    const birch = kind === 'briza'; const poplar = kind === 'topol'; const fruit = kind === 'sad';
    const th = (poplar ? 4.2 : birch ? 3.4 : fruit ? 1.2 : 2.4) * s;
    T.push({ x, z, sx: (birch ? 0.55 : fruit ? 0.8 : 1) * s, sy: th, c: birch ? green(0.1, 0.05, 0.85) : green(0.07, 0.35, 0.22) });
    const n = poplar ? 5 : fruit ? 4 : 6 + Math.floor(R() * 4);
    const baseH = th * (poplar ? 0.55 : 0.95);
    const hue = birch ? 0.21 + R() * 0.04 : fruit ? 0.24 + R() * 0.04 : 0.24 + R() * 0.07;
    for (let k = 0; k < n; k++) {
      const a = R() * Math.PI * 2; const rr = (poplar ? 0.4 : fruit ? 0.9 : birch ? 1.2 : 2.0) * s * Math.sqrt(R());
      const yy = poplar ? baseH + k * 1.45 * s : baseH + (fruit ? 0.6 + R() * 0.8 : 1.2 + R() * 2.6) * s;
      const r0 = (poplar ? 1.15 : fruit ? 1.3 : birch ? 1.4 + R() * 0.5 : 1.9 + R() * 0.9) * s;
      L.push({ x: x + Math.cos(a) * rr, y: yy, z: z + Math.sin(a) * rr, sx: r0 * (0.85 + R() * 0.3), sy: r0 * (poplar ? 1.5 : 0.8 + R() * 0.3), sz: r0 * (0.85 + R() * 0.3), ry: R() * 6, c: green(hue, 0.4 + R() * 0.25, 0.14 + R() * 0.1) });
    }
  };
  const addSpruce = (x, z, s) => {
    const H = (6 + R() * 4) * s;
    T.push({ x, z, sx: 0.6 * s, sy: H * 0.3, c: green(0.07, 0.3, 0.18) });
    const tiers = 4;
    for (let k = 0; k < tiers; k++) {
      const f = 1 - k / tiers; const r0 = (1.9 * f + 0.4) * s;
      C.push({ x, y: H * 0.18 + k * H * 0.2, z, sx: r0, sy: H * 0.2 / 1.6 * 1.6 + 0.5 * s, sz: r0, ry: R() * 6, c: green(0.33 + R() * 0.04, 0.35 + R() * 0.15, 0.12 + R() * 0.06) });
    }
  };
  const kindFor = () => {
    const f = VAR.forest;
    if (f === 'smrky') return R() < 0.8 ? 'smrk' : 'list';
    if (f === 'topoly') return R() < 0.55 ? 'topol' : 'list';
    if (f === 'brizy') return R() < 0.55 ? 'briza' : 'list';
    if (f === 'smiseny') return R() < 0.4 ? 'smrk' : R() < 0.15 ? 'briza' : 'list';
    return R() < 0.15 ? 'smrk' : 'list';
  };
  const place = (x, z, kind) => { const s = 0.75 + R() * 0.65; if (kind === 'smrk') addSpruce(x, z, s); else addDecid(x, z, s, kind); };
  for (let i = 0; i < nTrees; i++) {
    let x; let z;
    const side = R();
    if (side < 0.35) { const a = Math.PI * (1.02 + R() * 0.96); const rr = 150 + R() * 110; x = Math.cos(a) * rr; z = Math.sin(a) * rr * 0.8 - 20; } // vzdálený les
    else if (side < 0.6) { x = -130 + R() * 260; z = -56 - R() * 70; } else if (side < 0.8) { x = -80 - R() * 50; z = -60 + R() * 100; } else { x = 80 + R() * 50; z = -60 + R() * 100; }
    if (Math.abs(x - CX) < 14 && z > -60 && z < -38) continue; // u kabin ne
    place(x, z, kindFor());
  }
  // stromořadí podél cesty za hřištěm (každé hřiště jinak natočené)
  const rowZ = -62 - R() * 18; const rowKind = pick(['list', 'topol', 'briza', 'list']);
  for (let x = -100; x <= 100; x += 7 + R() * 3) place(x + (R() - 0.5) * 2, rowZ + (R() - 0.5) * 2, rowKind);
  if (VAR.forest === 'sad') for (let gx = 0; gx < 6; gx++) for (let gz = 0; gz < 4; gz++) place(VAR.side * (78 + gx * 7), -40 + gz * 8, 'sad');
  const inst = (geo, mat, arr, fn) => { if (!arr.length) return; const m = new THREE.InstancedMesh(geo, mat, arr.length); arr.forEach((t, k) => { fn(t, k, m); m.setColorAt(k, t.c); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; group.add(m); };
  const q = new THREE.Quaternion(); const sc = new THREE.Vector3(); const p = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
  inst(trunkGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff })), T, (t, k, m) => m.setMatrixAt(k, M4.compose(p.set(t.x, 0, t.z), q.identity(), sc.set(t.sx, t.sy, t.sx))));
  inst(lumpGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff })), L, (t, k, m) => m.setMatrixAt(k, M4.compose(p.set(t.x, t.y, t.z), q.setFromAxisAngle(UP, t.ry), sc.set(t.sx, t.sy, t.sz))));
  inst(coneGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff })), C, (t, k, m) => m.setMatrixAt(k, M4.compose(p.set(t.x, t.y, t.z), q.setFromAxisAngle(UP, t.ry), sc.set(t.sx, t.sy, t.sz))));

  // ——— doplňky podle hřiště ———
  if (level !== 'town') {
    if (VAR.field) { // pole za hřištěm (obilí / řepka)
      const fm = new THREE.Mesh(keep(new THREE.PlaneGeometry(160, 60)), lam(night ? 0x3a3518 : pick([0xc9a94a, 0xd9c24a, 0x8aa040, 0xe0d050])));
      fm.rotation.x = -Math.PI / 2; fm.position.set(VAR.side * 40, 0.03, -150); group.add(fm);
    }
    if (VAR.church) { // kostelní věž v obci
      const cx = -VAR.side * (60 + R() * 60); const cz = -120 - R() * 30;
      const nave = new THREE.Mesh(keep(new THREE.BoxGeometry(9, 7, 16)), lam(0xefe8d8)); nave.position.set(cx, 3.5, cz); group.add(nave);
      const tower = new THREE.Mesh(keep(new THREE.BoxGeometry(4.5, 16, 4.5)), lam(0xefe8d8)); tower.position.set(cx, 8, cz + 9); group.add(tower);
      const spire = new THREE.Mesh(keep(new THREE.ConeGeometry(3.4, 8, 4)), lam(pick([0x2f6f4f, 0x7c2d12, 0x374151]))); spire.position.set(cx, 20, cz + 9); spire.rotation.y = Math.PI / 4; group.add(spire);
    }
    if (VAR.scoreboard) { // ručně otáčená tabule skóre
      const sbTex = keep(canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#14532d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f8fafc'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('DOMÁCÍ', 64, 30); g.fillText('HOSTÉ', 192, 30); g.fillStyle = '#111827'; g.fillRect(34, 46, 60, 64); g.fillRect(162, 46, 60, 64); g.fillStyle = '#f8fafc'; g.font = 'bold 52px Arial'; g.fillText('0', 64, 96); g.fillText('0', 192, 96); }));
      const sb = new THREE.Mesh(keep(new THREE.PlaneGeometry(4, 2)), keep(new THREE.MeshLambertMaterial({ map: sbTex })));
      sb.position.set(CX < 0 ? 16 : -14, 3.2, -RAIL_Z - 3.5); group.add(sb);
      [-1.6, 1.6].forEach((dx) => { const l = new THREE.Mesh(keep(new THREE.BoxGeometry(0.15, 2.2, 0.15)), lam(0x5b4030)); l.position.set(sb.position.x + dx, 1.1, sb.position.z - 0.05); group.add(l); });
    }
    if (VAR.nets) { // sítě za brankami proti zakopnutým míčům
      const netMat = keep(new THREE.MeshBasicMaterial({ color: 0x1f2937, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
      [-1, 1].forEach((sx) => { const n = new THREE.Mesh(keep(new THREE.PlaneGeometry(40, 7)), netMat); n.position.set(sx * (RAIL_X + 3), 3.5, 0); n.rotation.y = Math.PI / 2; group.add(n); });
    }
    if (VAR.flag) { // stožár s vlajkou v barvách klubu
      const pole = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.06, 0.08, 9, 6)), lam(0xd1d5db)); pole.position.set(CX - VAR.side * 11, 4.5, -44); group.add(pole);
      const fl = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.4, 1.4)), keep(new THREE.MeshLambertMaterial({ color: o.homeColor || 0x1d4ed8, side: THREE.DoubleSide }))); fl.position.set(pole.position.x + 1.2, 8.2, -44); group.add(fl);
    }
    if (VAR.shelter) { // dřevěná krytá tribunka na lavičky
      const sx = CX < 0 ? 38 : -38; const sz = -RAIL_Z - 4.5;
      const wood = lam(0x7a4a2a);
      const roof = new THREE.Mesh(keep(new THREE.BoxGeometry(12, 0.15, 3.4)), lam(VAR.roof)); roof.position.set(sx, 2.8, sz); roof.rotation.x = -0.12; group.add(roof);
      [-5.8, 5.8].forEach((dx) => [-1.5, 1.5].forEach((dz) => { const c = new THREE.Mesh(keep(new THREE.BoxGeometry(0.15, 2.8, 0.15)), wood); c.position.set(sx + dx, 1.4, sz + dz); group.add(c); }));
      for (let r = 0; r < 2; r++) { const b = new THREE.Mesh(keep(new THREE.BoxGeometry(11, 0.1, 0.4)), wood); b.position.set(sx, 0.45 + r * 0.45, sz - 0.6 + r * 0.9); group.add(b); }
    }
  }
  // mírné kopce na obzoru (zjemní přechod louka / obloha)
  const hillMat = lam(night ? 0x1a2c1a : 0x557a3e);
  [[-260, -340, 260, 34], [40, -380, 300, 46], [300, -320, 220, 30], [-420, -60, 200, 28], [430, 40, 220, 32]].forEach(([x, z, w, h]) => {
    const hm = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)), hillMat);
    hm.scale.set(w, h, w * 0.45); hm.position.set(x, -2, z); group.add(hm);
  });
  if (level !== 'town') {
    for (let i = 0; i < (lowQ ? Math.min(4, VAR.houses) : VAR.houses); i++) {
      house(7 + R() * 4, 4.5 + R() * 2, 6 + R() * 2, [0xf1ead8, 0xe8d9b5, 0xd6d3c9, 0xf3e3c3][Math.floor(R() * 4)], [0x8b2e1a, 0x6b2a1a, 0x4b3b36][Math.floor(R() * 3)], -110 + i * 30 + R() * 10, -95 - R() * 40, R() * 0.6 - 0.3);
    }
  }

  // ——— osvětlení: jednoduché sloupy (jen u menšího stadionu vždy, na vesnici večer) ———
  const lampGlow = [];
  if (level === 'town' || night) {
    const poleMat = lam(0x6b7280); const headMat = keep(new THREE.MeshBasicMaterial({ color: night ? 0xfff6d8 : 0x9ca3af }));
    const H = level === 'town' ? 26 : 15;
    const xs = level === 'town' ? [-40, 40] : [-35, 0, 35];
    xs.forEach((x) => [-1, 1].forEach((sz) => {
      const pole = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.26, H, 6)), poleMat); pole.position.set(x, H / 2, sz * (RAIL_Z + 3)); group.add(pole);
      const head = new THREE.Mesh(keep(new THREE.BoxGeometry(2.4, 1.1, 0.4)), headMat); head.position.set(x, H, sz * (RAIL_Z + 2.8)); head.lookAt(0, 0, 0); group.add(head);
      if (night) lampGlow.push(head);
    }));
  }

  // ——— diváci u zábradlí ve skupinkách ———
  const spots = [];
  const total = level === 'village' ? Math.round(20 + (o.fill || 0.5) * 60) : level === 'small' ? Math.round(90 + (o.fill || 0.5) * 140) : Math.round(160 + (o.fill || 0.5) * 220);
  while (spots.length < total) {
    const r = R(); let x; let z; let ax = 'x';
    if (r < 0.58) { x = -50 + R() * 100; z = -RAIL_Z - 0.55; } else if (r < 0.82) { x = (R() < 0.5 ? -1 : 1) * (RAIL_X + 0.55); z = -30 + R() * 60; ax = 'z'; } else { x = -48 + R() * 96; z = RAIL_Z + 0.55; }
    if (z < 0 && Math.abs(z) < 40 && x > gapFar[0] - 1 && x < gapFar[1] + 1) continue;
    const n = 1 + Math.floor(R() * R() * 6);
    const away = R() < 0.12;
    for (let k = 0; k < n && spots.length < total; k++) {
      const off = (k - (n - 1) / 2) * 0.62 + (R() - 0.5) * 0.15;
      const kid = R() < 0.12;
      spots.push({ x: ax === 'x' ? x + off : x + (R() - 0.5) * 0.4, z: ax === 'x' ? z - R() * 0.5 * Math.sign(z) : z + off, stand: 1, scale: kid ? 0.68 : 0.92 + R() * 0.16, away });
    }
  }
  const dispose = () => { scene.remove(group); disposables.forEach((d) => d.dispose && d.dispose()); };
  return { spots, dispose, lampGlow };
}
