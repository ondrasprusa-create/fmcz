/* Stadion, trávník, brány, osvětlení, diváci, LED mantinely, stožáry a velkoplošná obrazovka.
   Přeneseno ze starého create3DView; osvětlení přepočtené na fyzikální jednotky aktuálního three.js. */
import * as THREE from 'three';
import {
  clamp, rnd, mixHex, skyTexture, pitchTexture, pitchRoughTexture, grassDetailTexture, netTexture, flagTexture,
  crowdTexture, vipTexture, boardTexture, glowTexture, lampTexture, drawScreen, standBuild, buildGoal3D,
} from './legacyScene.js';
import { buildCrowd } from './crowd.js';
import { patchGrass } from './grass.js';
import { buildVenue, buildGroundExtras, groundStands, groundWorn, venueStands } from './venue.js';

function daySkyTexture(grey) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  if (grey) { gr.addColorStop(0, '#7d8794'); gr.addColorStop(0.45, '#a9b2bd'); gr.addColorStop(0.5, '#b7bec7'); gr.addColorStop(1, '#5d6670'); }
  else { gr.addColorStop(0, '#2f6fc2'); gr.addColorStop(0.42, '#7fb2e6'); gr.addColorStop(0.5, '#c9e0f2'); gr.addColorStop(1, '#55708a'); }
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < (grey ? 40 : 14); i++) { // mraky
    const x = Math.random() * 512; const y = 40 + Math.random() * 80; const w = 40 + Math.random() * 110;
    const cg = g.createRadialGradient(x, y, 0, x, y, w); cg.addColorStop(0, grey ? 'rgba(220,224,230,0.5)' : 'rgba(255,255,255,0.55)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cg; g.fillRect(x - w, y - w * 0.4, w * 2, w * 0.8);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/**
 * @param scene    THREE.Scene
 * @param renderer THREE.WebGLRenderer (kvůli anizotropii)
 * @param opts     { match, kitsAll: {home:[c1,c2], away:[c1,c2], gk:{home,away}}, clubs: CLUB_BY_ID, crestImage?, lowQ }
 * @returns        { goals, update(now, dt, m, fx, ball), dispose() }
 *                 fx = { netShake: {side, until} | null, celeb: {side} | null }, ball = Vector3 (kvůli místu vyboulení sítě)
 */
export function buildStadium(scene, renderer, { match, kitsAll, clubs = {}, crestImage = null, lowQ = false, cond = { night: true, weather: 'clear' }, venue = 'stadium', ground = null }) {
  const big = venue === 'stadium';
  const night = cond.night !== false; const wet = cond.weather === 'rain'; const grey = cond.weather === 'rain' || cond.weather === 'cloudy' || cond.weather === 'snow' || cond.weather === 'fog';
  const textures = [];
  const keepTex = (t) => { textures.push(t); return t; };
  const aniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
  // světla: hlavní reflektory z rohových stožárů s měkkými stíny
  // den: slunce (nebo rozptýlené světlo při zataženo), večer: reflektory
  scene.add(new THREE.HemisphereLight(night ? 0xc9d6ff : grey ? 0xdfe6f0 : 0xbfd8ff, 0x1d3a1f, (night ? 0.42 : grey ? 1.05 : 0.5) * Math.PI));
  scene.add(new THREE.AmbientLight(0xffffff, 0.05 * Math.PI));
  const mkKey = (x, y, z, inten, shadow) => {
    const L = new THREE.DirectionalLight(0xfff6e6, inten * Math.PI);
    L.position.set(x, y, z);
    if (shadow) {
      L.castShadow = true;
      const ms = lowQ ? 1024 : 2048;
      L.shadow.mapSize.set(ms, ms);
      L.shadow.camera.left = -78; L.shadow.camera.right = 78; L.shadow.camera.top = 62; L.shadow.camera.bottom = -62;
      L.shadow.camera.near = 20; L.shadow.camera.far = 260;
      L.shadow.bias = -0.0005;
      L.shadow.normalBias = 0.02;
      L.shadow.camera.updateProjectionMatrix();
    }
    scene.add(L); scene.add(L.target);
    return L;
  };
  if (night) {
    mkKey(-62, 82, 58, 0.55, true);
    mkKey(62, 72, -58, 0.3, !lowQ);
    mkKey(62, 70, 58, 0.22, false);
    mkKey(-62, 70, -58, 0.14, false);
  } else {
    const sun = mkKey(-95, grey ? 120 : 58, 70, grey ? 0.35 : 2.0, true);
    sun.color.set(grey ? 0xf1f4f8 : 0xfff1d6);
    mkKey(80, 60, -60, grey ? 0.12 : 0.1, false);
  }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({ map: keepTex(night ? skyTexture() : daySkyTexture(grey)), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -4;
  scene.add(sky);
  // mezi tribunami je vidět okolí (uzavřená aréna podle skutečnosti ho zakryje)
  const open = !!ground && (ground.form ? !(ground.form === 'A' && ground.cap >= 9000) : ground.stands < 8);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: big && !open ? 0x0a120e : cond.night ? 0x1d3318 : 0x4a7432 }));
  base.rotation.x = -Math.PI / 2; base.position.y = -0.04; base.renderOrder = -3;
  scene.add(base);
  const ptex = keepTex(pitchTexture()); ptex.anisotropy = aniso;
  const rtex = keepTex(pitchRoughTexture());
  const pitchMat = new THREE.MeshStandardMaterial({ map: ptex, roughnessMap: rtex, roughness: wet ? 0.42 : 1, metalness: 0 });
  const grassFx = patchGrass(pitchMat, { checker: ground ? (ground.pitch >= 2 || (ground.pitch === undefined && ground.stands >= 8) ? 1 : 0) : 1, wet, snow: cond.weather === 'snow', worn: ground && ground.pitch !== undefined ? groundWorn(ground) : big ? 0 : venue === 'town' ? 0.35 : venue === 'small' ? 0.65 : 1 });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(121, 83, 1, 1), pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  pitch.renderOrder = -2;
  scene.add(pitch);
  // atletická dráha kolem hřiště (stadiony tvaru T)
  if (ground && ground.form === 'T') {
    const rr = (sh, hx, hz, r, hole) => { const f = hole ? sh : sh; f.moveTo(-hx + r, -hz); f.lineTo(hx - r, -hz); f.quadraticCurveTo(hx, -hz, hx, -hz + r); f.lineTo(hx, hz - r); f.quadraticCurveTo(hx, hz, hx - r, hz); f.lineTo(-hx + r, hz); f.quadraticCurveTo(-hx, hz, -hx, hz - r); f.lineTo(-hx, -hz + r); f.quadraticCurveTo(-hx, -hz, -hx + r, -hz); return f; };
    const outer = rr(new THREE.Shape(), 75, 49, 22);
    outer.holes.push(rr(new THREE.Path(), 63, 43.5, 12, true));
    const tg = new THREE.ShapeGeometry(outer, 24);
    const tr = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: cond.night ? 0x7a3328 : 0xa5493a }));
    tr.rotation.x = -Math.PI / 2; tr.position.y = -0.02; tr.renderOrder = -2; tr.receiveShadow = true;
    scene.add(tr);
  }
  const gtex = keepTex(grassDetailTexture());
  gtex.wrapS = THREE.RepeatWrapping; gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(121 / 2.2, 83 / 2.2); gtex.anisotropy = aniso;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(121, 83, 1, 1), new THREE.MeshLambertMaterial({ map: gtex, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = 0.004; grass.receiveShadow = true; grass.renderOrder = -1;
  scene.add(grass);

  const netTex = keepTex(netTexture()); netTex.wrapS = THREE.RepeatWrapping; netTex.wrapT = THREE.RepeatWrapping;
  const goals = [buildGoal3D(-1, netTex), buildGoal3D(1, netTex)];
  goals.forEach((gl) => scene.add(gl.group));

  const fTex = keepTex(flagTexture());
  const flagGeo = new THREE.PlaneGeometry(0.42, 0.32); flagGeo.translate(0.21, 0, 0);
  const flagMat = new THREE.MeshLambertMaterial({ map: fTex, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const flags = [];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 8), poleMat);
    pole.position.set(sx * 52.5, 0.75, sz * 34); pole.castShadow = true; scene.add(pole);
    const fl = new THREE.Mesh(flagGeo, flagMat);
    fl.position.set(sx * 52.5, 1.33, sz * 34); fl.castShadow = true; scene.add(fl);
    flags.push({ m: fl, base: sx > 0 ? Math.PI : 0, ph: i * 1.7 });
  });

  const hc = clubs[match.homeId] || { name: 'Domácí', color: '#38bdf8' }; const ac = clubs[match.awayId] || { name: 'Hosté', color: '#f87171' };
  
  // na velkém stadionu fanoušci v dresech, na vesnici hlavně bundy a civilní oblečení
  const civil = ['#334155', '#475569', '#1f2937', '#7c2d12', '#14532d', '#1e3a8a', '#78716c', '#a16207', '#e5e7eb', '#9f1239'];
  const homePal = big ? [kitsAll.home[0], kitsAll.home[0], kitsAll.home[0], kitsAll.home[1], '#e2e8f0', '#64748b', '#334155', '#1e293b', '#94a3b8'] : [...civil, kitsAll.home[0], kitsAll.home[0]];
  const awayPal = [kitsAll.away[0], kitsAll.away[0], kitsAll.away[1], '#1e293b', '#334155'];
  const baseStr = (clubs[match.homeId] && clubs[match.homeId].base) || 60;
  const fill = clamp(0.55 + (baseStr - 50) * 0.016, 0.55, 0.97);
  const seatHex = mixHex(kitsAll.home[0], '#0f172a', 0.45);
  // sedačky (diváky kreslí crowd.js)
  const crowdTexH = keepTex(crowdTexture(homePal, seatHex, 0)); crowdTexH.wrapS = THREE.RepeatWrapping;
  const crowdTexA = keepTex(crowdTexture(awayPal, mixHex(kitsAll.away[0], '#0f172a', 0.5), 0)); crowdTexA.wrapS = THREE.RepeatWrapping;
  const vipTex = keepTex(vipTexture()); vipTex.wrapS = THREE.RepeatWrapping;
  const boardTex = keepTex(boardTexture([hc.name.toUpperCase(), 'PRO POSTUP!', ac.name.toUpperCase(), 'FAIR PLAY'], hc.color === '#f8fafc' ? '#38bdf8' : hc.color));
  boardTex.wrapS = THREE.RepeatWrapping;
  const ribbonTex = boardTex.clone(); ribbonTex.needsUpdate = true; ribbonTex.wrapS = THREE.RepeatWrapping; textures.push(ribbonTex);
  const SM = {
    concrete: new THREE.MeshLambertMaterial({ color: 0x3a4252 }),
    stairs: new THREE.MeshLambertMaterial({ color: 0x5d6678 }),
    rail: new THREE.MeshLambertMaterial({ color: 0x9aa6b8 }),
    roof: new THREE.MeshLambertMaterial({ color: 0x151c2a }),
    steel: new THREE.MeshLambertMaterial({ color: 0x2b3446 }),
    lightStrip: new THREE.MeshBasicMaterial({ color: 0xfff7dc }),
    crowdHome: new THREE.MeshBasicMaterial({ map: crowdTexH, alphaTest: 0.45, color: 0xd9d9d9 }),
    crowdAway: new THREE.MeshBasicMaterial({ map: crowdTexA, alphaTest: 0.45, color: 0xd9d9d9 }),
    vip: new THREE.MeshBasicMaterial({ map: vipTex }),
    ribbon: new THREE.MeshBasicMaterial({ map: ribbonTex }),
  };
  const stands = [];
  (ground ? groundStands(ground) : big ? [
    { L: 124, edge: 44, front: 1.3, tiers: [{ rows: 18, tread: 0.8, riser: 0.38 }, { gapU: 1.2, gapY: 3.4, rows: 14, tread: 0.85, riser: 0.56 }], back: 3, roof: { front: 7, rise: 1.6 }, rot: 0 },
    { L: 124, edge: 44, front: 1.3, tiers: [{ rows: 15, tread: 0.8, riser: 0.38 }], back: 2.5, roof: { front: 3, rise: 1.0 }, rot: Math.PI },
    { L: 88, edge: 61, front: 1.3, tiers: [{ rows: 24, tread: 0.8, riser: 0.43 }], back: 3, roof: { front: 5, rise: 1.4 }, rot: Math.PI / 2 },
    { L: 88, edge: 61, front: 1.3, tiers: [{ rows: 24, tread: 0.8, riser: 0.43 }], back: 3, roof: { front: 5, rise: 1.4 }, rot: -Math.PI / 2, away: [-44, -14] },
  ] : venueStands(venue)).forEach((spec) => {
    const S = standBuild(spec, SM);
    scene.add(S.group);
    stands.push({ ...S, spec });
  });
  // menší hřiště: okolí (zábradlí, kabiny, stromy…) a diváci u zábradlí
  const V = big ? null : buildVenue(scene, { ground, level: venue, night, lowQ, homeName: hc.name, homeColor: hc.color, fill: clamp((baseStr - 30) / 60, 0, 1), seed: (() => { let h = 2166136261; for (const ch of String(match.homeId || 'x')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 2147483646) + 1; })() });
  const X = ground ? buildGroundExtras(scene, ground, { color: hc.color, night, town: big && open, at: V ? { x: V.foodX, z: -43.5 } : { x: -70, z: -52, ry: 0.75 } }) : null;
  const standFill = ground ? ground.fill : big ? fill : venue === 'town' ? clamp(0.22 + (baseStr - 40) * 0.006, 0.15, 0.5) : 0.3;
  const crowd = buildCrowd(scene, stands, { home: homePal, away: awayPal }, standFill, { lowQ, night, spots: [...(V ? V.spots : []), ...(X ? X.spots : [])] });
  // LED mantinely (přední strana svítí, zadní je tmavá)
  const boardBack = new THREE.MeshLambertMaterial({ color: 0x0b1220 });
  const boards = [ribbonTex];
  (big || venue === 'town' ? [[0, -38.5, 0, 112], [-37.5, 38.5, Math.PI, 37], [37.5, 38.5, Math.PI, 37], [-57.5, 0, Math.PI / 2, 66], [57.5, 0, -Math.PI / 2, 66]] : []).forEach(([x, z, ry, len]) => {
    const t = boardTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 30, 1); textures.push(t); boards.push(t);
    const face = new THREE.MeshBasicMaterial({ map: t });
    const bd = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 0.12), [boardBack, boardBack, boardBack, boardBack, face, boardBack]);
    bd.position.set(x, 0.45, z); bd.rotation.y = ry; scene.add(bd);
  });
  // stožáry osvětlení v rozích
  const glow = keepTex(glowTexture());
  const lampTex = keepTex(lampTexture());
  const mastMat = new THREE.MeshLambertMaterial({ color: 0x4b5568 });
  const lampMat = new THREE.MeshBasicMaterial({ map: lampTex });
  const mastK = ground && ground.lights !== undefined ? [0, 0, 1, 1.35][ground.lights] : 1;
  (big && mastK ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : []).forEach(([sx, sz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 52, 10), mastMat);
    mast.position.set(sx * 72, 26, sz * 60); scene.add(mast);
    const head = new THREE.Group();
    head.position.set(sx * 72, 53, sz * 60);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 0.7), new THREE.MeshLambertMaterial({ color: 0x1b2230 }));
    head.add(panel);
    const lamps = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5), lampMat);
    lamps.position.z = 0.37; head.add(lamps);
    if (night) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xfff7d6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.set(36, 36, 1); sp.position.z = 1.6; head.add(sp);
    }
    head.lookAt(0, 0, 0); head.scale.setScalar(mastK);
    scene.add(head);
  });
  // velkoplošná obrazovka v rohu
  const scrCanvas = document.createElement('canvas'); scrCanvas.width = 512; scrCanvas.height = 160;
  const scrCtx = scrCanvas.getContext('2d');
  const scrTex = keepTex(new THREE.CanvasTexture(scrCanvas));
  const screen = new THREE.Group();
  screen.position.set(66, 17, -50);
  const frameM = new THREE.Mesh(new THREE.BoxGeometry(13.4, 4.6, 0.6), new THREE.MeshLambertMaterial({ color: 0x111827 }));
  screen.add(frameM);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 4.0), new THREE.MeshBasicMaterial({ map: scrTex }));
  disp.position.z = 0.31; screen.add(disp);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 15, 0.8), mastMat); leg.position.set(0, -9.8, -0.6); screen.add(leg);
  screen.lookAt(0, 9, 0);
  if (big) scene.add(screen);
  let scrKey = '';

  const update = (now, dt, m, fx, bpos) => {
    const celeb = fx.celeb || null;
    // síť se vyboulí po gólu
  goals.forEach((gl, i) => {
    const on = fx.netShake && fx.netShake.side === i && now < fx.netShake.until;
    if (!on && !gl.bulged) return;
    const arr = gl.back.geometry.attributes.position.array;
    if (!on) { arr.set(gl.base); gl.bulged = false; } else {
    const left = (fx.netShake.until - now) / 1100;
    const amp = 0.45 * left * (0.75 + 0.25 * Math.sin(now / 45));
    const zb = gl.sign > 0 ? bpos.z : -bpos.z; const yb = clamp(bpos.y, 0.3, gl.Hb - 0.3);
    for (let k2 = 0; k2 < arr.length; k2 += 3) {
      const zz = gl.base[k2 + 2]; const yy = gl.base[k2 + 1];
      const edge = Math.sin(Math.PI * clamp((zz + gl.W / 2) / gl.W, 0, 1)) * Math.sin(Math.PI * clamp(yy / gl.Hb, 0, 1));
      arr[k2] = gl.base[k2] + amp * edge * Math.exp(-((zz - zb) ** 2) / 4 - ((yy - yb) ** 2) / 1.6);
    }
    gl.bulged = true;
    }
    gl.back.geometry.attributes.position.needsUpdate = true;
  });
  flags.forEach((f) => { f.m.rotation.y = f.base + Math.sin(now * 0.0042 + f.ph) * 0.38; });
  boards.forEach((t, i) => { t.offset.x = ((now * 0.000035) * (i % 2 ? 1 : 1.3)) % 1; });
  // nadšení sektorů: gól svých = skáčou, šance svých = stojí, jinak sedí
  const ch = fx.chance ? fx.chance.side : null;
  crowd.update(now / 1000, dt, {
    home: celeb ? (celeb.side === 'home' ? 1 : 0.02) : ch === 'home' ? 0.6 : ch === 'away' ? 0.22 : 0.12,
    away: celeb ? (celeb.side === 'away' ? 1 : 0.02) : ch === 'away' ? 0.6 : ch === 'home' ? 0.22 : 0.12,
  });
  grassFx.update(now / 1000);
  if (big && m && m.teams) {
    const crH = (crestImage ? crestImage(clubs[m.teams.home.clubId]) : null);
    const crA = (crestImage ? crestImage(clubs[m.teams.away.clubId]) : null);
    const crOk = !!(crH && crH.ok && crA && crA.ok);
    const key = `${m.score.home}:${m.score.away}:${m.minute}:${crOk ? 1 : 0}`;
    if (key !== scrKey) { scrKey = key; drawScreen(scrCtx, 512, 160, m, kitsAll, crOk ? { home: crH.img, away: crA.img } : null); scrTex.needsUpdate = true; }
  }
  };
  const dispose = () => { textures.forEach((t) => t.dispose()); crowd.dispose(); if (V) V.dispose(); if (X) X.dispose(); };
  return { goals, update, dispose };
}
