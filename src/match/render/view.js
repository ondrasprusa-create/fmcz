/* Nový 3D přenos – renderer. Kreslí obecný stav hřiště (metry, x ∈ ±52,5 domácí útočí do +x, z ∈ ±34):
     state = { players: { id: { id, side, num, slot, x, z, h, nat, sd, look } }, ball: { x, y, z, vx, vz, owner },
               celeb: {side, id}|null, netShake: {side, until}|null, chance: {side}|null, attack }
   Postavy: glTF (character.js); dokud se assety nenačtou, záložní procedurální figury z legacyScene. state = sim.state (src/match/sim). */
import * as THREE from 'three';
import { buildStadium } from './stadium.js';
import { createBroadcastCamera } from './camera.js';
import { makeFigure, animateFigure, lookOf, numberTexture, ballTexture, BALL_R, clamp, srgb } from './legacyScene.js';
import { loadPlayerAssets } from './assets.js';
import { createCharacter } from './character.js';
import { matchConditions } from './conditions.js';
import { venueOf, venueOfStands } from './venue.js';
import { buildWeather } from './weather.js';
import { buildTrophy, buildStand, buildPartyFx } from './trophy.js';

export function createMatchView(mount, { match, kitsAll, clubs = {}, crestImage = null, date = null, tier = 1, ground = null }) {
  let venue = ground ? venueOfStands(ground.stands) : venueOf(tier);
  try { const v = new URLSearchParams(window.location.search).get('venue'); if (v) { venue = v; ground = null; } } catch (e) { /* nic */ }
  const cond = matchConditions(match, date, venue);
  if (ground && ground.lights < 2) cond.night = false; // bez zápasového osvětlení se hraje odpoledne
  // ladění: ?wx=rain|snow|fog|cloudy|clear&night=0|1
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('wx')) cond.weather = q.get('wx');
    if (q.has('night')) cond.night = q.get('night') === '1';
  } catch (e) { /* nic */ }
  const W0 = mount.clientWidth || 800; const H0 = mount.clientHeight || 450;
  const lowQ = W0 < 700 || /Mobi|Android|iPhone|iPad/i.test((typeof navigator !== 'undefined' && navigator.userAgent) || '');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowQ ? 1.5 : 2));
  renderer.setSize(W0, H0, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' });
  renderer.domElement.setAttribute('aria-label', '3D přenos zápasu');
  mount.appendChild(renderer.domElement);

  // mlha a barva pozadí podle denní doby a počasí
  const grey = cond.weather !== 'clear';
  const FOG = cond.night ? (cond.weather === 'fog' ? 0x1a2230 : 0x0b1324) : grey ? 0x9aa3ad : 0x9fc3e3;
  const fogD = cond.weather === 'fog' ? 0.0125 : cond.weather === 'snow' ? 0.0075 : cond.weather === 'rain' ? 0.006 : cond.night ? 0.0036 : 0.0016;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.FogExp2(FOG, fogD);
  if (!cond.night) renderer.toneMappingExposure = grey ? 1.0 : 0.95;
  const camera = new THREE.PerspectiveCamera(30, W0 / H0, 0.3, 1600);
  camera.position.set(0, 19, 53);
  const stadium = buildStadium(scene, renderer, { match, kitsAll, clubs, crestImage, lowQ, cond, venue, ground });
  const weather = buildWeather(scene, cond.weather, lowQ);
  // prostředí pro odlesky (PBR materiály): obloha + svítící stožáry, předpočítané jednou
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(cond.night ? 0x101a2c : grey ? 0xb9c1ca : 0x9cc6ee);
  envScene.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, -5, 0), new THREE.MeshBasicMaterial({ color: cond.night ? 0x123018 : 0x2f6b34 })));
  if (cond.night) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); m.material.color.multiplyScalar(6); m.position.set(sx * 72, 53, sz * 60); m.lookAt(0, 0, 0); envScene.add(m); });
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture; scene.environmentIntensity = cond.night ? (cond.weather === "rain" ? 0.3 : 0.12) : 0.35;
  envScene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  const cam = createBroadcastCamera(camera);
  const textures = [];

  // dočasné procedurální postavy (záloha, než budou glTF postavy)
  const figMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const numGeo = new THREE.PlaneGeometry(0.24, 0.24);
  const numMats = {};
  const kitFor = (side, gk) => {
    const [c1, c2] = kitsAll[side];
    if (gk) { const g = kitsAll.gk[side]; return { shirt: g, shorts: '#111827', socks: g, trim: '#0f172a', longSleeves: true, gloves: '#e2e8f0' }; }
    return { shirt: c1, shorts: c2, socks: c1, trim: c2 };
  };
  const numMat = (side, gk, num) => {
    const k = `${side}${gk ? 'G' : ''}${num}`;
    if (!numMats[k]) { const t = numberTexture(num, gk ? kitsAll.gk[side] : kitsAll[side][0]); textures.push(t); numMats[k] = new THREE.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); }
    return numMats[k];
  };
  const figs = {};
  // glTF postavy (načítají se na pozadí; do té doby záložní procedurální figury)
  let assets = null; const chars = {};
  loadPlayerAssets().then((a) => {
    assets = a;
    Object.keys(figs).forEach((id) => { scene.remove(figs[id].root); delete figs[id]; });
  }).catch(() => { /* zůstanou procedurální figury */ });
  const charFor = (p) => {
    const gk = p.slot === 'BR';
    const lk = lookOf(p); const k = kitFor(p.side, gk);
    const look = { ...lk, shirt: k.shirt, shorts: k.shorts, socks: k.socks, boot: lk.boot, gloves: k.gloves, longSleeves: !!k.longSleeves, trim: gk ? '#0f172a' : kitsAll[p.side][1], band: !gk };
    const tex = numberTexture(p.num, gk ? kitsAll.gk[p.side] : kitsAll[p.side][0]); srgb(tex); textures.push(tex);
    const C = createCharacter(assets, look, { numTex: tex, h: p.h || 182, gk, seed: (lk.bw * 1e4) | 0, lowQ });
    scene.add(C.root);
    return C;
  };
  let lastT = null;
  const makeFor = (p) => {
    const gk = p.slot === 'BR';
    const look = lookOf(p);
    const F = makeFigure(figMat, look, { ...kitFor(p.side, gk), boot: look.boot }, numMat(p.side, gk, p.num), { numGeo, scale: clamp((p.h || 182) / 180, 0.92, 1.12) });
    F.gk = gk; F.x = p.x; F.z = p.z; F.heading = p.side === 'home' ? Math.PI / 2 : -Math.PI / 2; F.mdir = F.heading;
    scene.add(F.root);
    return F;
  };

  // míč
  const ballTex = ballTexture(); srgb(ballTex); textures.push(ballTex);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 32, 20), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42, metalness: 0 }));
  ball.castShadow = true; scene.add(ball);
  const bshadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  bshadow.rotation.x = -Math.PI / 2; bshadow.position.y = 0.012; scene.add(bshadow);
  const bprev = new THREE.Vector3(); const spinAxis = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  let lastCut; let lastMode; let party = null;
  const frame = (state, now, dt, o = {}) => {
    const alive = new Set();
    const st = state.t ?? now / 1000;
    const sdt = lastT == null ? 0 : clamp(st - lastT, 0, 0.5); lastT = st;
    const bx = state.ball.x; const bz = state.ball.z;
    Object.values(state.players).forEach((p) => {
      alive.add(p.id);
      const own = state.ball.owner === p.id;
      const gk = p.slot === 'BR';
      if (assets) {
        const C = chars[p.id] || (chars[p.id] = charFor(p));
        // brankář v pozoru podle vzdálenosti míče od vlastní branky
        let ready = 0;
        if (gk) { const gx = p.side === 'home' ? -52.5 : 52.5; const gd = Math.hypot(bx - gx, bz); ready = gd < 22 ? 1 : gd < 32 ? 0.7 : gd < 45 ? 0.35 : 0; }
        C.update(p, st, sdt, { ready, hold: gk && own && state.ball.kind === 'held' });
        return;
      }
      const F = figs[p.id] || (figs[p.id] = makeFor(p));
      animateFigure(F, p.x, p.z, dt, now, { bx, bz, faceBall: gk && !own, hold: gk && own, celeb: state.celeb && state.celeb.side === p.side ? (state.celeb.id === p.id ? 'scorer' : 'mate') : null });
    });
    Object.keys(figs).forEach((id) => { if (!alive.has(id)) { scene.remove(figs[id].root); delete figs[id]; } });
    Object.keys(chars).forEach((id) => { if (!alive.has(id)) { scene.remove(chars[id].root); chars[id].dispose(); delete chars[id]; } });
    // míč + rotace podle pohybu + stín
    bprev.copy(ball.position);
    ball.position.set(state.ball.x, (state.ball.y || 0) + BALL_R, state.ball.z);
    if (dt > 0) {
      const vx = (ball.position.x - bprev.x) / dt; const vz = (ball.position.z - bprev.z) / dt; const sp = Math.hypot(vx, vz);
      if (sp > 0.05 && sp < 80) { spinAxis.set(vz / sp, 0, -vx / sp); ball.rotateOnWorldAxis(spinAxis, Math.min(sp / BALL_R, 32) * dt); }
    }
    const hgt = Math.max(0, ball.position.y - BALL_R);
    bshadow.position.set(ball.position.x, 0.012, ball.position.z);
    const sc = 1 + hgt * 0.35; bshadow.scale.set(sc, sc, sc); bshadow.material.opacity = 0.5 / (1 + hgt * 0.8);
    // oslava s trofejí: stolek, trofej (na stolku, pak v rukou kapitána), konfety, plameny, ohňostroj
    const PS = state.party;
    if (PS && !party) {
      const kc = kitsAll[PS.side] || ['#ffffff', '#1e293b'];
      party = { fx: buildPartyFx(scene, { fx: PS.fx || 0, colors: [kc[0], kc[1]], at: PS.stand || { x: PS.x, z: PS.z } }) };
      if (PS.trophy && PS.stand) {
        const T = buildTrophy(PS.trophy, kc[0], kc[1]); const Sd = buildStand(PS.trophy, kc[0]);
        Sd.group.position.set(PS.stand.x, 0, PS.stand.z); scene.add(Sd.group);
        T.group.position.set(PS.stand.x, Sd.top, PS.stand.z); scene.add(T.group);
        Object.assign(party, { T, Sd, hold: 0 });
      }
    }
    if (party) {
      const lifting = PS && PS.lift != null && st >= PS.lift;
      if (party.T) {
        const C = PS && chars[PS.lifter];
        party.hold = clamp(party.hold + (lifting ? sdt / 0.6 : 0), 0, 1);
        if (C && party.hold > 0 && C.handsMid(tmp)) {
          // spodek trofeje kousek pod dlaněmi, trochu před obličejem
          const f = party.hold * party.hold * (3 - 2 * party.hold);
          const hx = tmp.x; const hy = tmp.y - party.T.h * 0.28 + 0.04; const hz = tmp.z + 0.06;
          party.T.group.position.set(PS.stand.x + (hx - PS.stand.x) * f, party.Sd.top + (hy - party.Sd.top) * f, PS.stand.z + (hz - PS.stand.z) * f);
          party.T.group.rotation.y = (C.root.rotation.y) * f;
        }
      }
      party.fx.update(st, sdt, lifting || (PS && !PS.trophy && st - (PS.t0 || 0) > 1.5));
    }
    const smsNow = st * 1000;
    const celeb = state.celeb && (state.celeb.until == null || st < state.celeb.until) ? state.celeb : null;
    const shake = state.netShake && st < state.netShake.until ? { side: state.netShake.side, until: state.netShake.until * 1000 } : null;
    stadium.update(smsNow, dt, o.match, { netShake: shake, celeb, chance: state.bigUntil && st < state.bigUntil && state.attack ? { side: state.attack } : null }, ball.position);
    const sp = celeb && state.players[celeb.id];
    const scorer = sp ? { x: sp.x, z: sp.z } : null;
    const chance = state.bigUntil && st < state.bigUntil && state.attack ? { side: state.attack } : null;
    if (state.cut !== undefined && state.cut !== lastCut) { if (lastCut !== undefined) cam.cut(); lastCut = state.cut; }
    if (o.mode !== lastMode) { if (lastMode !== undefined) cam.cut(); lastMode = o.mode; }
    cam.update({ x: ball.position.x, y: ball.position.y, z: ball.position.z, vx: state.ball.vx, vz: state.ball.vz }, { dt, mode: o.mode || 'tv', speed: o.speed || 1, scorer, chance, party: state.party || null, attack: state.attack, angle: o.angle, goalSide: o.goalSide });
    weather.update(st, camera);
    renderer.render(scene, camera);
  };

  const project = (x, y, z, w, h) => {
    tmp.set(x, y, z).project(camera);
    if (tmp.z > 1 || tmp.z < -1) return null;
    return { left: (tmp.x * 0.5 + 0.5) * w, top: (-tmp.y * 0.5 + 0.5) * h };
  };
  const anchor = (id) => { const C = chars[id]; if (C) return { x: C.root.position.x, y: C.anchorY(), z: C.root.position.z }; const F = figs[id]; return F ? { x: F.root.position.x, y: F.root.position.y + 2.02 * F.s, z: F.root.position.z } : null; };
  const resize = () => {
    const w = mount.clientWidth || W0; const h = mount.clientHeight || H0;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const dispose = () => {
    if (party) party.fx.dispose();
    weather.dispose(); envRT.dispose(); pmrem.dispose();
    Object.values(chars).forEach((C) => C.dispose());
    scene.traverse((ob) => {
      if (ob.geometry) ob.geometry.dispose();
      if (ob.material) (Array.isArray(ob.material) ? ob.material : [ob.material]).forEach((mt) => mt.dispose());
    });
    textures.forEach((t) => t.dispose());
    stadium.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
  };
  return { frame, project, anchor, resize, dispose, camera, scene, renderer, cond, venue };
}
