/* Prostředí podle úrovně domácího klubu:
   - 'village' (8. liga a níž): vesnické hřiště – zábradlí kolem, hrstka diváků, kabiny, lavičky, stromy, domky, louka,
   - 'small' (6.–7. liga): totéž + malá krytá tribunka,
   - 'town' (4.–5. liga): malý stadion s jednou tribunou, zábradlí po ostatních stranách,
   - 'stadium' (1.–3. liga, evropské poháry, neutrální půda): velký stadion (stadium.js).
   Vrací místa pro diváky u zábradlí (crowd.js je vykreslí jako postávající lidi). */
import * as THREE from 'three';

export function venueOf(tier) { return tier >= 8 ? 'village' : tier >= 6 ? 'small' : tier >= 4 ? 'town' : 'stadium'; }

/* Stadion klubu: `ground` = { stands 0–10, cabins, pitch, lights, food, fill, build } (stupně jako STAD_PARTS ve hře).
   Chybějící části = soupeř, u kterého známe jen velikost tribun. */
export const venueOfStands = (n) => (n >= 6 ? 'stadium' : n >= 2 ? 'town' : n === 1 ? 'small' : 'village');
export const groundWorn = (ground) => [0.75, 0.3, 0.08, 0][ground.pitch];
const tier = (rows, riser = 0.4, more = {}) => ({ rows, tread: 0.8, riser, ...more });
// hlavní tribuna (daleko od kamery), protější, za brankami: kapacita roste se stupněm
const GROUND_STANDS = [
  [],
  [{ L: 26, edge: 40, front: 0.7, tiers: [tier(5)], back: 1.6, roof: { front: 2, rise: 1 }, rot: 0 }],
  [{ L: 44, edge: 40, front: 0.8, tiers: [tier(8)], back: 2, roof: { front: 3, rise: 1.1 }, rot: 0 }],
  [{ L: 66, edge: 40, front: 1, tiers: [tier(12, 0.42)], back: 2.4, roof: { front: 4, rise: 1.3 }, rot: 0 }],
  [{ L: 78, edge: 40, front: 1, tiers: [tier(14, 0.42)], back: 2.4, roof: { front: 4, rise: 1.3 }, rot: 0 }, { L: 56, edge: 42, front: 0.8, tiers: [tier(5)], back: 1, rot: Math.PI, away: [-28, -14] }],
  [{ L: 92, edge: 40, front: 1.1, tiers: [tier(17, 0.42)], back: 2.6, roof: { front: 5, rise: 1.4 }, rot: 0 }, { L: 92, edge: 42, front: 1, tiers: [tier(9, 0.38)], back: 1.6, rot: Math.PI, away: [-46, -30] }],
  [{ L: 106, edge: 44, front: 1.3, tiers: [tier(18, 0.4)], back: 3, roof: { front: 6, rise: 1.5 }, rot: 0 }, { L: 106, edge: 44, front: 1.2, tiers: [tier(12, 0.38)], back: 2, roof: { front: 2, rise: 0.8 }, rot: Math.PI }, { L: 56, edge: 61, front: 1.2, tiers: [tier(8)], back: 1.6, rot: -Math.PI / 2, away: [-28, 0] }],
  [{ L: 124, edge: 44, front: 1.3, tiers: [tier(22, 0.4)], back: 3, roof: { front: 6, rise: 1.5 }, rot: 0 }, { L: 124, edge: 44, front: 1.3, tiers: [tier(14, 0.38)], back: 2.2, roof: { front: 3, rise: 1 }, rot: Math.PI }, { L: 80, edge: 61, front: 1.3, tiers: [tier(13)], back: 2, rot: Math.PI / 2 }, { L: 80, edge: 61, front: 1.3, tiers: [tier(13)], back: 2, rot: -Math.PI / 2, away: [-40, -14] }],
];
const END = (rows, up) => [1, -1].map((s) => ({ L: up ? 98 : 88, edge: 61, front: 1.3, tiers: [tier(rows, 0.43), ...(up ? [{ gapU: 1.2, gapY: 3.2, rows: up, tread: 0.85, riser: 0.56 }] : [])], back: 3, roof: { front: 5, rise: 1.4 }, rot: s * Math.PI / 2, ...(s < 0 ? { away: [-44, -14] } : {}) }));
const BIG = (low, up, mid) => [{ L: 124, edge: 44, front: 1.3, tiers: [tier(low, 0.38), { gapU: 1.2, gapY: 3.4, rows: up, tread: 0.85, riser: 0.56 }], back: 3, roof: { front: 7, rise: 1.6 }, rot: 0 }, { L: 124, edge: 44, front: 1.3, tiers: [tier(mid, 0.38)], back: 2.5, roof: { front: 3, rise: 1 }, rot: Math.PI }];
GROUND_STANDS.push([...BIG(18, 14, 15), ...END(24)], [...BIG(20, 22, 15), ...END(24, 12)], [...BIG(24, 32, 15), ...END(26, 24)]);
/* Stadion podle skutečnosti: kapacita `cap` a tvar `form`
   A = uzavřená aréna (4 tribuny), U = tři strany, D = dvě dlouhé tribuny, T = s atletickou dráhou (tribuny dál od hřiště),
   M = jedna hlavní tribuna a nízké sezení naproti. Řady se dopočítají z kapacity (asi 2 sedačky na metr řady). */
const FORM_SIDES = { A: ['M', 'O', 'E', 'E'], U: ['M', 'O', 'E'], D: ['M', 'O'], T: ['M', 'O', 'E', 'E'], M: ['M', 'O'] };
const SIDE_W = { M: 1.35, O: 1, E: 0.7 };
export function formStands(cap, form, opts = {}) {
  const sides = FORM_SIDES[form] || FORM_SIDES.A;
  const track = form === 'T';
  const w = sides.map((k, i) => (form === 'M' && k === 'O' ? 0.25 : track && k === 'E' ? 0.45 : SIDE_W[k]) * (k === 'E' && i === 3 ? 1 : 1));
  const sum = w.reduce((a, b) => a + b, 0);
  const longL = cap >= 9000 ? 124 : cap >= 4000 ? 106 : cap >= 1500 ? 92 : 70;
  const endL = cap >= 9000 ? 88 : cap >= 4000 ? 76 : 60;
  const out = [];
  let endN = 0;
  sides.forEach((k, i) => {
    const L = k === 'E' ? endL : form === 'M' && k === 'O' ? Math.min(longL, 80) : longL;
    const seats = (cap * w[i]) / sum;
    const rows = clampN(Math.round(seats / (L * 2)), 3, 64);
    const two = rows > 26;
    const low = two ? Math.round(rows * 0.55) : rows;
    const tiers = [tier(low, rows > 14 ? 0.4 : 0.38), ...(two ? [{ gapU: 1.2, gapY: 3.4, rows: rows - low, tread: 0.85, riser: 0.56 }] : [])];
    const roofed = k === 'M' || form === 'A' || (cap >= 8000 && !(form === 'M' && k === 'O'));
    const big = rows >= 14;
    const edge = (k === 'E' ? 61 : k === 'M' ? 40 + (cap >= 9000 ? 4 : 0) : 42) + (track ? (k === 'E' ? 16 : 9) : 0);
    const rot = k === 'M' ? 0 : k === 'O' ? Math.PI : (endN++ === 0 ? Math.PI / 2 : -Math.PI / 2);
    const s = { L, edge, front: big ? 1.3 : 1, tiers, back: big ? 3 : rows >= 8 ? 2.2 : 1.4, rot };
    if (roofed) s.roof = { front: two ? 7 : big ? 5 : 3, rise: big ? 1.5 : 1.1 };
    out.push(s);
  });
  // hosté: na konci, nebo na protější tribuně, když konce nejsou
  const awayS = out.find((x) => x.rot === -Math.PI / 2) || out.find((x) => x.rot === Math.PI / 2) || out.find((x) => x.rot === Math.PI);
  if (awayS) awayS.away = [-Math.round(awayS.L / 2) + 2, -Math.round(awayS.L / 6)];
  if (opts.build && out[0]) out[0].closed = [out[0].L / 4, out[0].L / 2];
  return out;
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
export function groundStands(ground) {
  if (ground.cap && ground.form && ground.cap >= 1500) return formStands(ground.cap, ground.form, { build: (ground.build || []).includes('stands') });
  const L = GROUND_STANDS[ground.stands].map((s) => ({ ...s }));
  if (L[0] && ground.build.includes('stands')) L[0].closed = [L[0].L / 4, L[0].L / 2]; // rozestavěná čtvrtina bez diváků
  return L;
}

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
  const G = o.ground || null; const cab = G ? G.cabins ?? 1 : 1;
  const half = G && G.stands ? GROUND_STANDS[G.stands][0].L / 2 : level === 'town' ? 33 : level === 'small' ? 13 : 0;
  const cabW = [6, 16, 20, 24, 28][cab];
  const CX = level === 'town' ? -(half + cabW / 2 + 3) : level === 'small' ? VAR.side * (half + cabW / 2 + 3 + Math.floor(R() * 5)) : VAR.side < 0 ? -24 - Math.floor(R() * 10) : 14 + Math.floor(R() * 12); // poloha kabin podle hřiště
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
  const flat = cab === 0 || cab === 4; // unimobuňka a moderní budova mají rovnou střechu
  const cabH = [2.6, 3.4, 3.6, 6.4, 7.4][cab]; const cabD = flat ? (cab ? 9 : 2.6) : 7;
  const wallCol = cab === 0 ? 0x7f93a8 : cab === 4 ? 0xe5e9ee : VAR.wall;
  const cz = level === 'town' ? -47 : -45.5;
  const club = flat ? new THREE.Group() : house(cabW, cabH, cabD, wallCol, VAR.roof, CX, cz); // u menšího stadionu vedle tribuny
  if (flat) {
    const body = new THREE.Mesh(keep(new THREE.BoxGeometry(cabW, cabH, cabD)), lam(wallCol)); body.position.y = cabH / 2; club.add(body);
    const top = new THREE.Mesh(keep(new THREE.BoxGeometry(cabW + 0.6, 0.35, cabD + 0.8)), lam(cab ? 0x1f2937 : 0x52616f)); top.position.y = cabH + 0.17; club.add(top);
    club.position.set(CX, 0, cz); group.add(club);
  }
  const frontTex = keep(canvasTex(1024, 220, (g, w, h) => {
    g.fillStyle = `#${wallCol.toString(16).padStart(6, '0')}`; g.fillRect(0, 0, w, h);
    g.fillStyle = '#334155';
    [70, 260, 690, 880].forEach((x) => { g.fillRect(x, 70, 110, 80); g.fillStyle = '#9ca3af'; g.fillRect(x + 52, 70, 6, 80); g.fillStyle = '#334155'; });
    g.fillStyle = '#5b3a1e'; g.fillRect(470, 60, 84, 160);
    g.fillStyle = o.homeColor || '#1d4ed8'; g.fillRect(330, 8, 364, 44);
    g.fillStyle = '#fff'; g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(o.homeName || 'TJ Sokol').toUpperCase(), 512, 31, 350);
  }));
  const gfH = Math.min(cabH, 3.5);
  const front = new THREE.Mesh(keep(new THREE.PlaneGeometry(cabW, gfH)), keep(new THREE.MeshLambertMaterial({ map: frontTex })));
  front.position.set(0, gfH / 2, cabD / 2 + 0.02); club.add(front);
  if (cab >= 3) { // patro: okna, u moderní budovy prosklená stěna
    const glass = lam(cab === 4 ? 0x3b6f94 : 0x334155); const n = cab === 4 ? 1 : 6;
    for (let i = 0; i < n; i++) { const w = cab === 4 ? cabW - 1.5 : 2; const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, cab === 4 ? 2.6 : 1.4)), glass); m.position.set(n === 1 ? 0 : (i - 2.5) * 3.7, cab === 4 ? 5.4 : 5, cabD / 2 + 0.03); club.add(m); }
  }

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
    if (VAR.shelter && !(G && G.food)) { // dřevěná krytá tribunka na lavičky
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
  const lamps = G && G.lights !== undefined ? G.lights : null; // null = neznáme, jako dřív
  if (lamps === null ? level === 'town' || night : lamps > 0) {
    const poleMat = lam(0x6b7280); const headMat = keep(new THREE.MeshBasicMaterial({ color: night ? 0xfff6d8 : 0x9ca3af }));
    const tall = lamps === null ? level === 'town' : lamps > 1;
    const H = tall ? 26 : 13; const hs = lamps > 2 ? 2 : lamps === 2 ? 1.5 : 1;
    const xs = tall ? [-Math.max(40, half + 4), Math.max(40, half + 4)] : [-35, 0, 35];
    xs.forEach((x) => [-1, 1].forEach((sz) => {
      if (!tall && sz > 0) { if (!x) return; x = Math.sign(x) * 52; } // u kamery jen v rozích, ať sloup nestojí v záběru
      const pole = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.26, H, 6)), poleMat); pole.position.set(x, H / 2, sz * (RAIL_Z + 3)); group.add(pole);
      const head = new THREE.Mesh(keep(new THREE.BoxGeometry(2.4 * hs, 1.1 * hs, 0.4)), headMat); head.position.set(x, H, sz * (RAIL_Z + 2.8)); head.lookAt(0, 0, 0); group.add(head);
      if (night) lampGlow.push(head);
    }));
  }

  // ——— diváci u zábradlí ve skupinkách ———
  const spots = [];
  const total = G ? Math.round([20, 40, 60, 80][Math.min(3, G.stands)] + G.fill * [100, 110, 140, 160][Math.min(3, G.stands)]) : level === 'village' ? Math.round(20 + (o.fill || 0.5) * 60) : level === 'small' ? Math.round(90 + (o.fill || 0.5) * 140) : Math.round(160 + (o.fill || 0.5) * 220);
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
  return { spots, dispose, lampGlow, foodX: level === 'town' ? half + 9 : -Math.sign(CX) * 30 };
}

/* Občerstvení a rozestavěné části: na vesnici i na velkém stadionu. at = { x, z, ry } místo pro stánky. */
export function buildGroundExtras(scene, ground, { color, at, night = false, town = false }) {
  const group = new THREE.Group(); scene.add(group); const bin = []; const keep = (x) => { bin.push(x); return x; };
  const lam = (c) => keep(new THREE.MeshLambertMaterial({ color: c }));
  const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m); b.position.set(x, y, z); g.add(b); return b; };
  if (town) { // menší ligový stadion stojí ve městě: domy a stromy kolem dokola
    let seed = 4711; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const n = 90; const houses = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), lam(0xffffff), n); const trees = new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 1)), lam(0xffffff), n * 2);
    const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const C = new THREE.Color(); const UP = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2; const d = 125 + R() * 130; const h = 8 + R() * R() * 26; houses.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * d, h / 2, Math.sin(a) * d), Q.setFromAxisAngle(UP, R() * 3), new THREE.Vector3(12 + R() * 16, h, 10 + R() * 8))); houses.setColorAt(i, C.set([0xd8cdb8, 0xc7cbd1, 0xb98f78, 0xe6dfd0, 0x9aa3ad][Math.floor(R() * 5)]).multiplyScalar(night ? 0.35 : 1)); }
    for (let i = 0; i < n * 2; i++) { const a = R() * Math.PI * 2; const d = 96 + R() * 60; const k = 2.5 + R() * 2.5; trees.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * d, k * 1.1, Math.sin(a) * d), Q.setFromAxisAngle(UP, R() * 3), new THREE.Vector3(k, k * 1.25, k))); trees.setColorAt(i, C.setHSL(0.26 + R() * 0.06, 0.4, night ? 0.1 : 0.2 + R() * 0.08)); }
    group.add(houses, trees);
  }
  const spots = []; const food = ground.food;
  if (food !== undefined) {
    const g = new THREE.Group(); g.position.set(at.x, 0, at.z); g.rotation.y = at.ry || 0; group.add(g);
    const wood = lam(0x9a6b3f); const dark = lam(0x1f2937); const acc = lam(color); const white = lam(0xf1ead8);
    const local = (x, z) => { const c = Math.cos(at.ry || 0); const s = Math.sin(at.ry || 0); spots.push({ x: at.x + x * c + z * s, z: at.z - x * s + z * c, stand: 1, scale: 1, away: false }); };
    const kiosk = (x, w) => { box(g, w, 2.4, 2.2, food > 1 ? white : wood, x, 1.2, 0); box(g, w - 0.8, 0.9, 0.06, dark, x, 1.55, 1.12); box(g, w + 0.5, 0.12, 3.4, acc, x, 2.5, 0.5).rotation.x = 0.08; for (let i = 0; i < 3 + food; i++) local(x - 0.5 + (i % 2) * 0.7, 2.4 + i * 0.75); };
    const n = [1, 1, 3, 3][food];
    for (let i = 0; i < n; i++) kiosk((i - (n - 1) / 2) * 5, food ? 3.6 : 2.6);
    if (food === 1) { // klubovna s grilem a slunečníky
      box(g, 7, 3, 4.5, wood, 7, 1.5, -1); box(g, 7.6, 0.2, 5.2, acc, 7, 3.1, -1);
      [-3.5, 4.2].forEach((x) => { box(g, 0.08, 2.2, 0.08, dark, x, 1.1, 2.6); const p = new THREE.Mesh(keep(new THREE.ConeGeometry(1.5, 0.6, 8)), acc); p.position.set(x, 2.4, 2.6); g.add(p); box(g, 1.1, 0.06, 1.1, white, x, 0.95, 2.6); });
    }
    if (food === 3) { box(g, 18, 5, 6, white, 0, 2.5, -6); box(g, 17, 1.2, 0.1, acc, 0, 4.2, -2.94); box(g, 16, 2, 0.08, dark, 0, 2, -2.95); }
  }
  if (ground.build.includes('stands')) {
    const n = ground.stands; const S = GROUND_STANDS[n][0]; const L = S ? S.L : 24; const x0 = S ? L / 4 : -12; const w = S ? L / 4 : 24;
    const steel = lam(0xcbd5e1); const plank = lam(0xb7793f); const yellow = lam(0xf5b301);
    const depth = S ? S.tiers.reduce((t, r) => t + r.rows * r.tread + (r.gapU || 0), 0) : 5; const z = -((S ? S.edge : 40) + depth + 2.2); const h = S ? S.front + S.tiers.reduce((t, r) => t + r.rows * r.riser + (r.gapY || 0), 0) + 6 : 4;
    const bays = Math.max(3, Math.round(w / 2.6)); // lešení za (nebo místo) tribuny
    for (let i = 0; i <= bays; i++) [0, 1.4].forEach((dz) => box(group, 0.09, h, 0.09, steel, x0 + (i * w) / bays, h / 2, z - dz));
    for (let y = 2; y <= h; y += 2) { box(group, w, 0.1, 1.4, plank, x0 + w / 2, y, z - 0.7); box(group, w, 0.06, 0.06, steel, x0 + w / 2, y + 1, z); }
    for (let i = 0; i < 6; i++) box(group, w / 6 - 0.3, 1, 0.1, i % 2 ? yellow : lam(0xf8fafc), x0 + ((i + 0.5) * w) / 6, (S ? S.front + S.tiers[0].riser : 0) + 0.5, -(S ? S.edge - 0.1 : 39.2)); // zábrany
    if (n >= 3) { // věžový jeřáb
      const H = h + 16; const cx = x0 + w + 4; const cz = z - 6;
      box(group, 1.1, H, 1.1, yellow, cx, H / 2, cz); box(group, 34, 0.9, 0.9, yellow, cx - 10, H, cz); box(group, 3, 2, 1.8, lam(0x475569), cx + 6, H - 0.8, cz); box(group, 1.6, 1.8, 1.6, lam(0xe2e8f0), cx - 1.2, H - 1.5, cz); box(group, 0.06, 9, 0.06, steel, cx - 20, H - 4.5, cz); box(group, 2.6, 0.8, 0.8, plank, cx - 20, H - 9.2, cz);
    }
  }
  return { spots, dispose: () => { scene.remove(group); bin.forEach((d) => d.dispose()); } };
}
