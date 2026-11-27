/* Načtení a příprava CC0 assetů (Quaternius Universal Base Characters + Universal Animation Library).
   public/assets/match/player.glb – tělo + účesy (všechny se stejnou kostrou, UE mannequin názvy kostí)
   public/assets/match/anims.glb  – klipy bez sítě (jen kosti)
   Výsledek je šablona, ze které character.js klonuje hráče (SkeletonUtils.clone). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/';
export const ASSET_URL = `${BASE}assets/match/`;
export const HAIR_STYLES = ['Hair_Buzzed', 'Hair_SimpleParted', 'Hair_Long'];

// oblasti těla pro dres (atribut aKit): 0 kůže/hlava, 1 dres, 2 trenýrky, 3 štulpny, 4 kopačky, 5 ruce (rukavice brankáře), 6 předloktí
export const REGION = { SKIN: 0, SHIRT: 1, SHORTS: 2, SOCKS: 3, BOOTS: 4, HANDS: 5, FOREARM: 6 };

let cache = null;
export function loadPlayerAssets() {
  if (!cache) cache = load().catch((e) => { cache = null; throw e; });
  return cache;
}

async function load() {
  const loader = new GLTFLoader();
  const [pg, ag] = await Promise.all([loader.loadAsync(`${ASSET_URL}player.glb`), loader.loadAsync(`${ASSET_URL}anims.glb`)]);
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

  // oblasti dresu podle dominantní kosti + výšky v klidové poloze
  const bodyGeo = body.geometry;
  const bindH = bindHeights(body);
  bodyGeo.setAttribute('aKit', new THREE.BufferAttribute(regionsFor(body, bindH), 1));

  const clips = {};
  ag.animations.forEach((c) => { clips[c.name] = c; });
  // rozměry v klidu: výška postavy, záda v úrovni hrudníku (číslo na dres)
  const info = { minY: bindH.min, maxY: bindH.max, ...backOf(body, bindH) };
  return { template: scene, body, skeleton, hairs, clips, info };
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

function regionsFor(mesh, bh) {
  const g = mesh.geometry; const si = g.attributes.skinIndex; const sw = g.attributes.skinWeight;
  const bones = mesh.skeleton.bones.map((b) => b.name);
  const H = bh.max - bh.min; const n = si.count; const out = new Float32Array(n);
  // výšky jako podíl postavy (0 chodidla, 1 temeno)
  const WAIST = 0.545; const SHORTS_END = 0.37; const SOCK_TOP = 0.285; const BOOT_TOP = 0.065;
  for (let i = 0; i < n; i++) {
    let best = 0; let bw = -1;
    for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
    const b = bones[best] || ''; const y = (bh.ys[i] - bh.min) / H;
    let r = REGION.SKIN;
    if (/^(Head|neck)/.test(b)) r = REGION.SKIN;
    else if (/^(hand|index|middle|ring|pinky|thumb)/.test(b)) r = REGION.HANDS;
    else if (/^lowerarm/.test(b)) r = REGION.FOREARM;
    else if (/^(spine|clavicle|upperarm)/.test(b)) r = y < WAIST ? REGION.SHORTS : REGION.SHIRT;
    else if (/^(pelvis|thigh)/.test(b)) r = y >= WAIST ? REGION.SHIRT : y >= SHORTS_END ? REGION.SHORTS : y >= SOCK_TOP ? REGION.SKIN : REGION.SOCKS;
    else if (/^calf/.test(b)) r = y >= SOCK_TOP ? (y >= SHORTS_END ? REGION.SHORTS : REGION.SKIN) : y < BOOT_TOP ? REGION.BOOTS : REGION.SOCKS;
    else if (/^(foot|ball)/.test(b)) r = y < BOOT_TOP ? REGION.BOOTS : REGION.SOCKS;
    out[i] = r;
  }
  return out;
}
