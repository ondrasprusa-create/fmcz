/* Jeden hráč na hřišti: klon CC0 postavy, dres obarvený shaderem podle oblastí těla (aKit z assets.js),
   číslo na zádech, lokomoce (locomotion.js) a fotbalové akce ze simulace (footballClips.js).
   Vstup každý snímek = stav hráče ze simulace: P = { x, z, vx, vz, speed, heading, action:{type,t0,dur,dir,foot,side,high} }. */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createLocomotion } from './locomotion.js';
import { buildPoseClips, applyPoseClip, clipTime } from './footballClips.js';

const PIVOT_Y = 0.95; // otočný bod procedurálních pádů (pánev)
const D = Math.PI / 180;
const KICKS = new Set(['pass', 'shot', 'cross', 'throw', 'heel']);

// sdílená příprava pro šablonu: základní póza (Idle, snímek 0) a zkompilované klipy
const prepared = new WeakMap();
function prepare(assets) {
  let p = prepared.get(assets);
  if (p) return p;
  const tpl = assets.template;
  const mixer = new THREE.AnimationMixer(tpl);
  const a = assets.clips ? mixer.clipAction(assets.clips.Idle_Loop) : null; if (a) { a.play(); mixer.update(0); }
  tpl.updateMatrixWorld(true);
  const kit = buildPoseClips(assets.skeleton.bones, tpl);
  if (a) a.stop(); mixer.uncacheRoot(tpl);
  p = { kit };
  prepared.set(assets, p);
  return p;
}

// materiál těla: textura kůže + barvy dresu podle oblasti; dres a trenýrky lehce „nafouknuté“ (volnější střih)
function kitMaterial(src, look, lowQ) {
  // mobil: Lambert (levnější osvětlení), jinak PBR
  const m = lowQ ? new THREE.MeshLambertMaterial({ map: src.map }) : new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.78, metalness: 0 });
  const u = {
    uSkin: { value: new THREE.Color(look.skin) },
    uShirt: { value: new THREE.Color(look.shirt) },
    uShorts: { value: new THREE.Color(look.shorts) },
    uSocks: { value: new THREE.Color(look.socks) },
    uBoots: { value: new THREE.Color(look.boot || '#111827') },
    uGloves: { value: new THREE.Color(look.gloves || look.skin) },
    uHandsKit: { value: look.gloves ? 1 : 0 },
    uArmKit: { value: look.longSleeves ? 1 : 0 },
    uTrim: { value: new THREE.Color(look.trim || look.shorts) },
    uBand: { value: look.band ? 1 : 0 },
  };
  m.userData.uniforms = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aBind; attribute float aArm; attribute float aNeck;\nvarying vec3 vBind; varying vec3 vBN; varying float vArm; varying float vNeck;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBind = aBind; vArm = aArm; vNeck = aNeck; vBN = normal;
        float cloth = (1.0 - smoothstep(0.4, 0.6, aNeck)) * (1.0 - smoothstep(0.74, 0.8, aArm)) * smoothstep(0.33, 0.345, aBind.y);
        float infl = 0.012 * cloth + 0.012 * cloth * smoothstep(0.35, 0.7, aArm) + 0.006 * (1.0 - cloth) * (1.0 - smoothstep(0.275, 0.29, aBind.y));
        transformed += normalize(objectNormal) * infl;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBind; varying vec3 vBN; varying float vArm; varying float vNeck;
        uniform vec3 uSkin; uniform vec3 uShirt; uniform vec3 uShorts; uniform vec3 uSocks; uniform vec3 uBoots; uniform vec3 uGloves; uniform vec3 uTrim;
        uniform float uHandsKit; uniform float uArmKit; uniform float uBand;`)
      .replace('#include <map_fragment>', `
        vec4 tx = texture2D(map, vMapUv);
        float lum = dot(tx.rgb, vec3(0.299, 0.587, 0.114));
        vec3 skin = uSkin * clamp(tx.rgb / vec3(0.62, 0.36, 0.25), 0.0, 1.7);
        float shade = mix(1.0, clamp(lum / 0.4, 0.55, 1.25), 0.08);
        float y = vBind.y; vec3 col;
        // záhyby látky
        float fold = sin(vBind.x * 46.0 + y * 90.0 + sin(y * 37.0) * 2.0) * sin(vBind.z * 30.0 - y * 60.0);
        float cloth = shade * (1.0 + 0.035 * fold);
        if (vNeck > 0.5) col = skin;
        else if (vArm > 2.08) col = mix(skin, uGloves * shade, uHandsKit);
        else if (vArm > 0.78) col = mix(skin, uShirt * cloth, uArmKit);
        else if (vArm > 0.72) col = mix(uTrim, uShirt, uArmKit) * cloth;
        else if (y > 0.5) {
          col = uShirt * cloth;
          if (uBand > 0.5 && vBind.z > 0.02 && abs(vBind.x) < 0.042) col = uTrim * cloth; // pruh jako na dresu v sestavě
          if (vNeck > 0.3) col = uTrim * cloth; // límec
          if (vBind.z > 0.03 && length(vec2(vBind.x - 0.085, (y - 0.745) * 1.8)) < 0.018) col = uTrim * 0.9; // znak na prsou
        } else if (y > 0.345) { col = uShorts * cloth; if (abs(vBN.x) > 0.93) col = mix(uShorts, uShirt, 0.9) * cloth; }
        else if (y > 0.28) col = skin;
        else if (y > 0.065) { col = uSocks * cloth; if (y > 0.258 && y < 0.272) col = uTrim * cloth; }
        else col = uBoots * shade;
        diffuseColor.rgb *= col;`);
  };
  m.customProgramCacheKey = () => (lowQ ? 'fm-kit-v2-lo' : 'fm-kit-v2');
  return m;
}

const HAIR_FOR = { buzz: 'Hair_Buzzed', afro: 'Hair_Buzzed', short: 'Hair_SimpleParted', quiff: 'Hair_SimpleParted', long: 'Hair_Long', bun: 'Hair_Long', bald: null };

/**
 * look = { skin, hair, style, beard, shirt, shorts, socks, boot, gloves?, longSleeves? }, opts = { num, numTex, h (cm), gk }
 */
export function createCharacter(assets, look, opts = {}) {
  const { kit } = opts.still ? { kit: null } : prepare(assets); // portrét stojí v klidové poloze, animace nepotřebuje
  const root = new THREE.Group(); // poloha a natočení na hřišti
  const pivot = new THREE.Group(); pivot.position.y = PIVOT_Y; root.add(pivot);
  const model = cloneSkinned(assets.template); model.position.y = -PIVOT_Y; pivot.add(model);
  const Hm = assets.info.maxY - assets.info.minY;
  const s = ((opts.h || 182) / 100) / Hm; const bw = look.bw ? 1 + (look.bw - 1) * 1.5 : 1; root.scale.set(s * bw, s, s * bw);

  const bones = {}; let body = null; const mats = [];
  const hairName = HAIR_FOR[look.style] === undefined ? 'Hair_SimpleParted' : HAIR_FOR[look.style];
  const remove = [];
  model.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (!o.isSkinnedMesh) return;
    o.frustumCulled = false; o.castShadow = o.userData.part === 'body'; o.receiveShadow = false;
    const part = o.userData.part;
    if (part === 'body') { body = o; o.material = kitMaterial(o.material, look, !!opts.lowQ); mats.push(o.material); }
    else if (part === 'hair') { if (o.userData.style !== hairName && !(hairName === 'Hair_Long' && o.userData.style === 'Hair_Buzzed')) remove.push(o); else { o.material = o.material.clone(); o.material.color.set(look.hair); o.material.roughness = 0.9; mats.push(o.material); } }
    else if (part === 'beard') { if (!look.beard) remove.push(o); else { o.material = o.material.clone(); o.material.color.set(look.beardC || look.hair); mats.push(o.material); } }
    else if (part === 'brows') { o.material = o.material.clone(); o.material.color.set(look.hair); mats.push(o.material); }
    else if (part === 'brows2') remove.push(o);
    else if (part === 'eyes') o.castShadow = false;
  });
  remove.forEach((o) => o.parent && o.parent.remove(o));

  // každý má trochu jiný tvar hlavy
  if (bones.Head) { const hs = mulberry((opts.seed || 1) + 77); bones.Head.scale.set(0.95 + hs() * 0.1, 0.96 + hs() * 0.08, 0.95 + hs() * 0.1); }

  // základní póza → přichycení čísla na záda (kost spine_03)
  if (kit) Object.entries(kit.base).forEach(([n, q]) => { if (bones[n]) bones[n].quaternion.copy(q); });
  if (kit && bones.pelvis) bones.pelvis.position.copy(kit.pelvisBase);
  let numMesh = null;
  if (opts.numTex && bones.spine_03) {
    const inf = assets.info;
    const nm = new THREE.MeshStandardMaterial({ map: opts.numTex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
    mats.push(nm);
    numMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), nm);
    numMesh.position.set(0, inf.chestY - 0.02, inf.backZ - 0.022);
    numMesh.rotation.y = Math.PI;
    model.add(numMesh); model.updateMatrixWorld(true);
    bones.spine_03.attach(numMesh);
  }

  if (opts.still) return { root, bones, dispose: () => mats.forEach((m) => m.dispose()) };
  const animBones = Object.values(bones).filter((b) => !/(index|middle|ring|pinky|thumb|leaf)/.test(b.name));
  const saved = animBones.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone() }));
  const mixer = new THREE.AnimationMixer(model);
  const rng = mulberry(opts.seed || 1);
  const loco = createLocomotion(mixer, assets.clips, rng);
  const st = { act: null, actW: 0, last: null, lastT: 0, celebW: 0, readyW: 0, holdW: 0, x: 0, z: 0, h: 0, init: false };

  const pickClip = (A) => {
    const L = A.foot === 'L' ? '_L' : '';
    switch (A.type) {
      case 'pass': return kit.clips[`pass${L}`];
      case 'shot': return kit.clips[`shot${L}`];
      case 'cross': return kit.clips[`cross${L}`];
      case 'throw': return opts.gk ? kit.clips.gkThrow : kit.clips.throwIn;
      case 'header': return kit.clips.header;
      case 'heel': return kit.clips[`heel${L}`];
      case 'bicycle': return kit.clips[`bicycle${L}`];
      case 'diveHeader': return kit.clips.diveHeader;
      case 'trap': return A.high ? kit.clips.chest : kit.clips[`trap${L}`];
      case 'tackle': return kit.clips[`tackle${L}`];
      case 'slide': return kit.clips[`slide${L}`];
      case 'fall': return kit.clips.fall;
      case 'dive': return A.side === 'L' ? kit.clips.dive_L : kit.clips.dive;
      case 'catch': return A.high ? kit.clips.catchHigh : kit.clips.catch;
      default: return null;
    }
  };

  /**
   * P = stav hráče ze simulace, t = čas simulace (s), dt = krok (s), ctx = { ready: 0–1 (brankář v pozoru), hold: bool }
   */
  const update = (P, t, dt, ctx = {}) => {
    if (!st.init || dt === 0) { st.x = P.x; st.z = P.z; st.h = P.heading || 0; st.init = true; }
    st.x = P.x; st.z = P.z;
    // natočení: plynulé, ale bez zpoždění za simulací (ta už otáčí s omezenou rychlostí)
    let dh = (P.heading || 0) - st.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    st.h += dh * Math.min(1, dt * 18);
    root.position.set(st.x, 0, st.z);
    root.rotation.y = Math.PI / 2 - st.h;
    const sp = P.speed ?? Math.hypot(P.vx || 0, P.vz || 0);
    const back = sp > 0.5 ? -((P.vx * Math.cos(st.h) + P.vz * Math.sin(st.h)) / sp) : 0;

    const A = P.action && P.action.type !== 'celebrate' && P.action.type !== 'lift' ? P.action : null;
    const clip = A ? pickClip(A) : null;
    // během akce zpomalit lokomoci (kopy na místě), u skluzu/robinzonády úplně
    loco.update(dt, clip ? sp * 0.6 : sp, back);
    // PropertyMixer zapisuje do kosti jen při změně hodnoty → nejdřív vrátit čistou pózu z minula,
    // jinak by se naše úpravy (pánev, aditivní vrstvy) sčítaly
    for (let i = 0; i < animBones.length; i++) { const b = animBones[i]; b.quaternion.copy(saved[i].q); b.position.copy(saved[i].p); }
    mixer.update(dt);
    for (let i = 0; i < animBones.length; i++) { const b = animBones[i]; saved[i].q.copy(b.quaternion); saved[i].p.copy(b.position); }

    if (clip) {
      const el = t - A.t0;
      const wind = KICKS.has(A.type) ? Math.max(0.05, A.dur - 0.38) : null;
      st.act = clip; st.lastT = clipTime(clip, el, wind, A.dur);
      st.actW = ctx.instant ? 1 : Math.min(1, st.actW + dt / 0.07);
    } else st.actW = ctx.instant ? 0 : Math.max(0, st.actW - dt / 0.14);
    let rootFx = null;
    if (st.act && st.actW > 0) rootFx = applyPoseClip(kit, st.act, st.lastT, st.actW, bones);
    else st.act = null;
    const roll = rootFx ? rootFx.roll : 0; const pitch = rootFx ? rootFx.pitch : 0;
    const lift = rootFx ? rootFx.lift : 0; const drop = rootFx ? rootFx.drop : 0;
    const fwd = rootFx ? rootFx.fwd : 0; const side = rootFx ? rootFx.side : 0;

    // aditivní vrstvy: oslava (ruce nahoru), brankář v pozoru, míč v rukou
    const celeb = P.action && P.action.type === 'celebrate';
    st.celebW += ((celeb ? 1 : 0) - st.celebW) * Math.min(1, dt * 5);
    if (st.celebW > 0.01) applyPoseClip(kit, kit.clips.celebrate, t, st.celebW, bones);
    const lifting = P.action && P.action.type === 'lift';
    st.liftW = (st.liftW || 0) + ((lifting ? 1 : 0) - (st.liftW || 0)) * Math.min(1, dt * 4);
    if (st.liftW > 0.01) applyPoseClip(kit, kit.clips.lift, t - (lifting ? P.action.t0 : 0), st.liftW, bones);
    st.readyW += (((ctx.ready || 0) * (1 - st.actW)) * (sp < 3 ? 1 : 0.3) - st.readyW) * Math.min(1, dt * 4);
    if (st.readyW > 0.01) applyPoseClip(kit, kit.clips.gkReady, t, st.readyW, bones);
    st.holdW += ((ctx.hold && !clip ? 1 : 0) - st.holdW) * Math.min(1, dt * 6);
    if (st.holdW > 0.01) applyPoseClip(kit, kit.clips.hold, t, st.holdW, bones);

    pivot.position.set(-side, PIVOT_Y + lift - drop, fwd);
    pivot.rotation.set(pitch * D, 0, roll * D); // pitch < 0 = záklon
  };

  const anchorY = () => (2.0 * (opts.h || 182)) / 182;
  const dispose = () => {
    mats.forEach((m) => m.dispose());
    if (numMesh) numMesh.geometry.dispose();
    mixer.stopAllAction(); mixer.uncacheRoot(model);
  };
  const setLook = (l) => {
    if (!body) return; const u = body.material.userData.uniforms;
    ['shirt', 'shorts', 'socks'].forEach((k) => { if (l[k]) u[`u${k[0].toUpperCase()}${k.slice(1)}`].value.set(l[k]); });
    if (l.skin) u.uSkin.value.set(l.skin);
  };
  // střed mezi dlaněmi (pro trofej v rukou)
  const hv = new THREE.Vector3(); const hv2 = new THREE.Vector3();
  const handsMid = (out) => { const l = bones.hand_l; const r = bones.hand_r; if (!l || !r) return null; l.getWorldPosition(hv); r.getWorldPosition(hv2); return out.copy(hv).add(hv2).multiplyScalar(0.5); };
  return { root, update, anchorY, dispose, setLook, bones, model, handsMid, get acting() { return st.actW > 0; } };
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
