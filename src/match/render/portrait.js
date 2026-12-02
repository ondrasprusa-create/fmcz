/* Portrét hráče vyfocený z jeho 3D postavy: stejný obličej, vlasy a dres jako v zápase.
   Jeden malý sdílený renderer, fotí se po jednom ve volných chvílích a výsledek zůstává v paměti. */
import * as THREE from 'three';
import { loadBody } from './assets.js';
import { createCharacter } from './character.js';
import { lookOf } from './legacyScene.js';

const SIZE = 192; const cache = new Map(); const queue = []; let busy = false; let studio = null; let off = false;

function makeStudio() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe4ecff, 0x39405c, 2.1));
  const key = new THREE.DirectionalLight(0xfff3e2, 3); key.position.set(1.6, 2.6, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd0ff, 2.2); rim.position.set(-2.5, 2, -2); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
  return { renderer, scene, camera };
}

async function shoot(job) {
  const assets = await loadBody();
  if (!studio) studio = makeStudio();
  const { renderer, scene, camera } = studio;
  const C = createCharacter(assets, job.look, { h: 182, still: true, seed: (job.look.bw * 1e4) | 0 });
  scene.add(C.root); C.root.updateMatrixWorld(true);
  // ruce podél těla (klidová póza je má roztažené)
  ['l', 'r'].forEach((k) => { const u = C.bones[`upperarm_${k}`]; const f = C.bones[`lowerarm_${k}`]; if (!u || !f) return; const A = u.getWorldPosition(new THREE.Vector3()); const B = f.getWorldPosition(new THREE.Vector3()).sub(A); const now = Math.atan2(B.y, B.x); const want = B.x >= 0 ? -1.25 : Math.PI + 1.25; u.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), Math.atan2(Math.sin(want - now), Math.cos(want - now))); });
  C.root.updateMatrixWorld(true);
  const head = new THREE.Vector3(); C.bones.Head.getWorldPosition(head);
  camera.position.set(head.x + 0.34, head.y + 0.1, head.z + 1.28); camera.lookAt(head.x, head.y + 0.02, head.z);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/webp', 0.9);
  scene.remove(C.root);
  if (studio.hold) C.dispose(); else studio.hold = C; // první postavu nechat, ať se shader nepřekládá pokaždé znovu
  return url;
}
function pump() {
  if (busy || !queue.length || off) return;
  busy = true; const job = queue.shift();
  setTimeout(() => shoot(job).then((url) => { cache.set(job.key, url); job.done.forEach((f) => f(url)); }).catch(() => { off = true; queue.length = 0; }).finally(() => { busy = false; pump(); }), 4);
}
const keyOf = (look) => [look.skin, look.hair, look.style, look.beard, look.beardC, look.shirt, look.trim, look.bw.toFixed(3)].join('|');
/** Vzhled hráče p v dresu kit = { shirt, trim, gk }. Vrací { key, look }. */
export function portraitLook(p, kit) {
  const l = lookOf(p); const look = { ...l, shirt: kit.shirt, shorts: kit.trim, socks: kit.shirt, trim: kit.trim, longSleeves: !!kit.gk, band: !kit.gk };
  return { key: keyOf(look), look };
}
export const portraitReady = (key) => cache.get(key) || null;
/** Zavolá cb(url), až je portrét hotový. Vrací funkci na odhlášení. Bez WebGL se nezavolá nikdy a zůstane kreslený portrét. */
export function requestPortrait({ key, look }, cb) {
  if (cache.has(key)) { cb(cache.get(key)); return () => {}; }
  let job = queue.find((j) => j.key === key);
  if (!job) { job = { key, look, done: new Set() }; queue.push(job); }
  job.done.add(cb); pump();
  return () => { job.done.delete(cb); if (!job.done.size) { const i = queue.indexOf(job); if (i >= 0) queue.splice(i, 1); } };
}
