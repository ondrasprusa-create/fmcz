/* Načtení a příprava CC0 assetů (Quaternius Universal Base Characters + Universal Animation Library).
   public/assets/match/player.glb – tělo + účesy (všechny se stejnou kostrou, UE mannequin názvy kostí)
   public/assets/match/anims.glb  – klipy bez sítě (jen kosti)
   Výsledek je šablona, ze které character.js klonuje hráče (SkeletonUtils.clone). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/';
export const ASSET_URL = `${BASE}assets/match/`;
export const HAIR_STYLES = ['Hair_Buzzed', 'Hair_SimpleParted', 'Hair_Long'];

let cache = null; let bodyCache = null;
/** Tělo s klipy pro zápas. */
export function loadPlayerAssets() {
  if (!cache) cache = Promise.all([loadBody(), new GLTFLoader().loadAsync(`${ASSET_URL}anims.glb`)]).then(([b, ag]) => ({ ...b, clips: Object.fromEntries(ag.animations.map((c) => [c.name, c])) })).catch((e) => { cache = null; throw e; });
  return cache;
}
/** Jen tělo (portréty hráčů nepotřebují animace). */
export function loadBody() {
  if (!bodyCache) bodyCache = load().catch((e) => { bodyCache = null; throw e; });
  return bodyCache;
}

async function load() {
  const pg = await new GLTFLoader().loadAsync(`${ASSET_URL}player.glb`);
  const scene = pg.scene;
  scene.updateMatrixWorld(true);
  const skinned = [];
  scene.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  const body = skinned.find((m) => /SuperHero/i.test(m.name) || /Superhero/i.test(m.material.name));
  if (!body) throw new Error('player.glb: chybí tělo');
  const skeleton = body.skeleton;
  // účesy a obočí: přepojit na kostru těla (stejné pořadí kostí), zbytek jejich koster zahodit
  const hairs = {};
  skinned.forEach((m) => {
    if (m === body) return;
    m.bind(skeleton, m.bindMatrix);
    if (m.parent !== body.parent) body.parent.add(m);
    const nm = HAIR_STYLES.find((h) => m.name.includes(h)) || (/Beard/.test(m.name) ? 'Hair_Beard' : /Eyebrows_Regular/.test(m.name) ? 'Eyebrows_Regular' : null);
    if (nm) hairs[nm] = m.name;
    m.userData.style = nm;
    m.userData.part = nm ? (nm === 'Hair_Beard' ? 'beard' : nm.startsWith('Hair') ? 'hair' : 'brows2') : /Eyes/i.test(m.material.name) ? 'eyes' : /Hair/i.test(m.material.name) ? 'brows' : 'other';
  });
  body.userData.part = 'body';
  // dlouhé vlasy jsou modelované na nižší hlavu: posunout a lehce rozšířit
  skinned.filter((m) => m.userData.style === 'Hair_Long').forEach((m) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.04, p.getY(i) + 0.062, (p.getZ(i) + 0.02) * 1.05 - 0.03); p.needsUpdate = true; });
  // odstranit osiřelé kostry účesů (všechno mimo kostru těla, co nejsou sítě)
  const keepBones = new Set(skeleton.bones);
  const rootBone = skeleton.bones[0];
  scene.traverse((o) => { o.userData.keep = false; });
  let p = rootBone; while (p) { p.userData.keep = true; p = p.parent; }
  rootBone.traverse((o) => { o.userData.keep = true; });
  skinned.forEach((m) => { let q = m; while (q) { q.userData.keep = true; q = q.parent; } });
  const drop = [];
  scene.traverse((o) => { if (!o.userData.keep && !keepBones.has(o)) drop.push(o); });
  drop.forEach((o) => { if (o.parent) o.parent.remove(o); });

  footballBody(body);
  const bindH = bindHeights(body);
  // rozměry v klidu: výška postavy, záda v úrovni hrudníku (číslo na dres)
  const info = { minY: bindH.min, maxY: bindH.max, ...backOf(body, bindH) };
  return { template: scene, body, skeleton, hairs, info };
}

function bindHeights(mesh) {
  const pos = mesh.geometry.attributes.position; const v = new THREE.Vector3();
  const ys = new Float32Array(pos.count); let min = Infinity; let max = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    ys[i] = v.y; if (v.y < min) min = v.y; if (v.y > max) max = v.y;
  }
  return { ys, min, max };
}

// nejzadnější a nejpřednější bod trupu ve výšce ~74 % postavy (kolem osy těla)
function backOf(mesh, bh) {
  const pos = mesh.geometry.attributes.position; const v = new THREE.Vector3();
  const H = bh.max - bh.min; const y0 = bh.min + H * 0.74;
  let zmin = Infinity; let zmax = -Infinity; let xmin = Infinity; let xmax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (Math.abs(v.y - y0) > 0.03) continue;
    if (Math.abs(v.x) < 0.06) { zmin = Math.min(zmin, v.z); zmax = Math.max(zmax, v.z); }
    xmin = Math.min(xmin, v.x); xmax = Math.max(xmax, v.x);
  }
  return { chestY: y0, backZ: zmin, frontZ: zmax, chestXMin: xmin, chestXMax: xmax };
}

/* Z kulturisty fotbalista: štíhlejší paže, stehna a hrudník, volný dres a trenýrky. Vše v klidové poloze, animace zůstávají.
   Přidá atributy pro obarvení dresu v shaderu (character.js), hranice jsou tak rovné a ostré:
     aBind = x, y (0 chodidla – 1 temeno), z v klidové poloze; aArm = 0 rameno, 1 loket, 2 zápěstí; aNeck = váha krku a hlavy. */
function footballBody(mesh) {
  const g = mesh.geometry; const pos = g.attributes.position; const nor = g.attributes.normal; const si = g.attributes.skinIndex; const sw = g.attributes.skinWeight;
  const bones = mesh.skeleton.bones; const M = mesh.matrixWorld; const inv = M.clone().invert();
  const at = {}; bones.forEach((b, i) => { at[b.name] = new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(mesh.bindMatrixInverse).applyMatrix4(M); });
  const AXIS = {}; ['l', 'r'].forEach((s) => { Object.assign(AXIS, { [`upperarm_${s}`]: [`upperarm_${s}`, `lowerarm_${s}`, 0.26], [`lowerarm_${s}`]: [`lowerarm_${s}`, `hand_${s}`, 0.14], [`thigh_${s}`]: [`thigh_${s}`, `calf_${s}`, 0.1], [`calf_${s}`]: [`calf_${s}`, `foot_${s}`, 0.06] }); });
  const bh = bindHeights(mesh); const H = bh.max - bh.min; const n = pos.count;
  const bind = new Float32Array(n * 3); const arm = new Float32Array(n); const neck = new Float32Array(n);
  const v = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); const q = new THREE.Vector3(); const nn = new THREE.Vector3(); const nm = new THREE.Matrix3().getNormalMatrix(M); const nmi = new THREE.Matrix3().getNormalMatrix(inv);
  const onAxis = (name) => { const [b0, b1] = AXIS[name]; a.copy(at[b0]); d.copy(at[b1]).sub(a); const len = d.length(); d.divideScalar(len); return { t: q.copy(v).sub(a).dot(d) / len, len }; };
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(M); nn.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
    const y = (v.y - bh.min) / H; let best = ''; let bw = -1; let torso = 0; let nk = 0; let armW = 0;
    for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); const b = (bones[si.getComponent(i, k)] || {}).name || ''; if (w > bw) { bw = w; best = b; } if (/^(spine|clavicle)/.test(b)) torso += w; if (/^(Head|neck)/.test(b)) nk += w; if (/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(b)) armW += w; }
    neck[i] = nk;
    const side = /_r$/.test(best) || (!/_l$/.test(best) && Math.sign(v.x) === Math.sign(at.upperarm_r.x)) ? 'r' : 'l';
    // ztenčení kolem os kostí podle vah (bez švů)
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k); const b = (bones[si.getComponent(i, k)] || {}).name || ''; if (!w || !AXIS[b]) continue;
      const { t, len } = onAxis(b); q.copy(a).addScaledVector(d, Math.max(0, Math.min(1, t)) * len); v.lerp(q, AXIS[b][2] * w);
    }
    if (torso > 0) { v.x *= 1 - 0.07 * torso; v.z = at.spine_02.z + (v.z - at.spine_02.z) * (1 - 0.1 * torso); }
    if (armW > 0.02) {
      if (/^(hand|index|middle|ring|pinky|thumb)/.test(best)) arm[i] = 2.2; else { const lo = onAxis(`lowerarm_${side}`).t; const up = onAxis(`upperarm_${side}`).t; arm[i] = up < 1 && lo < 0.02 ? Math.max(0, up) : 1 + Math.max(0, Math.min(1.1, lo)); }
    }
    // volný dres: pod hrudníkem visí rovně, svaly nejsou vidět
    const cloth = nk < 0.5 && arm[i] < 0.78 && y > 0.5 && y < 0.83 ? 1 : 0;
    if (cloth && arm[i] < 0.02) {
      const cx = 0; const cz = at.spine_02.z; const dx = v.x - cx; const dz = v.z - cz; const rx = 0.172; const rz = 0.118; const e = Math.hypot(dx / rx, dz / rz);
      if (y < 0.72 && e < 1 && e > 0.3) { const k = 1 + (1 / e - 1) * Math.min(1, (0.72 - y) / 0.05) * 0.9; v.x = cx + dx * k; v.z = cz + dz * k; }
      q.set(dx / rx, 0, dz / rz).normalize(); nn.lerp(q, 0.55).normalize();
    }
    // trenýrky se dolů rozšiřují
    if (y < 0.5 && y > 0.335 && arm[i] < 0.02) { const s = v.x >= 0 ? (at.thigh_l.x >= 0 ? 'l' : 'r') : (at.thigh_l.x >= 0 ? 'r' : 'l'); const { t, len } = onAxis(`thigh_${s}`); q.copy(a).addScaledVector(d, Math.max(0, Math.min(1, t)) * len); const f = 0.1 + 0.16 * (0.5 - y) / 0.165; v.x += (v.x - q.x) * f; v.z += (v.z - q.z) * f; }
    bind.set([v.x, y, v.z - at.spine_02.z], i * 3);
    v.applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); nn.applyMatrix3(nmi).normalize(); nor.setXYZ(i, nn.x, nn.y, nn.z);
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  g.setAttribute('aBind', new THREE.BufferAttribute(bind, 3)); g.setAttribute('aArm', new THREE.BufferAttribute(arm, 1)); g.setAttribute('aNeck', new THREE.BufferAttribute(neck, 1));
}
