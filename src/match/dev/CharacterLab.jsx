/* Vývojová stránka (?lab=1): ladění postav, dresů, lokomoce a fotbalových pohybů bez zápasu. */
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { loadPlayerAssets } from '../render/assets.js';
import { createCharacter } from '../render/character.js';
import { numberTexture, SKIN_TONES, HAIR_TONES, srgb } from '../render/legacyScene.js';

const ACTIONS = [
  ['pass', { type: 'pass', dur: 0.53 }], ['shot', { type: 'shot', dur: 0.5 }], ['cross', { type: 'cross', dur: 0.6 }],
  ['trap', { type: 'trap', dur: 0.4 }], ['chest', { type: 'trap', dur: 0.5, high: true }], ['header', { type: 'header', dur: 0.75, high: true }], ['patička', { type: 'heel', dur: 0.54 }], ['nůžky', { type: 'bicycle', dur: 1.6, high: true }], ['rybička', { type: 'diveHeader', dur: 1.7, high: true }],
  ['tackle', { type: 'tackle', dur: 0.55 }], ['slide', { type: 'slide', dur: 0.9 }], ['dive R', { type: 'dive', dur: 1.1, side: 'R' }],
  ['dive L', { type: 'dive', dur: 1.1, side: 'L' }], ['catch', { type: 'catch', dur: 0.7 }], ['catch high', { type: 'catch', dur: 0.7, high: true }],
  ['throw', { type: 'throw', dur: 0.76 }], ['fall', { type: 'fall', dur: 2.6 }], ['celebrate', { type: 'celebrate', dur: 4 }],
];
const KITS = [
  { shirt: '#c8102e', shorts: '#ffffff', socks: '#c8102e' },
  { shirt: '#1d4ed8', shorts: '#1d4ed8', socks: '#ffffff' },
  { shirt: '#f8fafc', shorts: '#0f172a', socks: '#f8fafc' },
  { shirt: '#16a34a', shorts: '#ffffff', socks: '#16a34a' },
];
const STYLES = ['buzz', 'short', 'quiff', 'long', 'bald', 'afro'];

export default function CharacterLab() {
  const mountRef = useRef(null);
  const ctl = useRef({ speed: 0, foot: 'R', gk: false, circle: false, slow: 1, act: null, kit: 0, ready: 0 });
  const [, force] = useState(0);
  const [status, setStatus] = useState('Načítám assety…');
  const c = ctl.current;
  const set = (k, v) => { c[k] = v; force((x) => x + 1); };

  useEffect(() => {
    const mount = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1324);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a3a1a, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 3.2); sun.position.set(6, 12, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x2f7a35, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.GridHelper(60, 60, 0x4a9a50, 0x3c8a42); grid.position.y = 0.002; scene.add(grid);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff })); ball.castShadow = true; scene.add(ball);

    let raf = 0; let disposed = false; let chars = []; let t = 0; let last = performance.now();
    const orbit = { az: 0.6, el: 0.18, dist: 7, tx: 0, ty: 1, tz: 0 };
    const resize = () => { const w = mount.clientWidth; const h = mount.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    resize(); window.addEventListener('resize', resize);
    let drag = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; });
    window.addEventListener('pointerup', () => { drag = null; });
    renderer.domElement.addEventListener('pointermove', (e) => { if (!drag) return; orbit.az -= (e.clientX - drag.x) * 0.01; orbit.el = Math.max(-0.1, Math.min(1.4, orbit.el + (e.clientY - drag.y) * 0.01)); drag = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('wheel', (e) => { orbit.dist = Math.max(2, Math.min(40, orbit.dist * (1 + e.deltaY * 0.001))); e.preventDefault(); }, { passive: false });

    loadPlayerAssets().then((assets) => {
      if (disposed) return;
      setStatus(`OK · kosti ${assets.skeleton.bones.length} · výška ${(assets.info.maxY - assets.info.minY).toFixed(2)} m · klipy ${Object.keys(assets.clips).length}`);
      const mk = (i, x, z, kitI, gk) => {
        const k = KITS[kitI % KITS.length];
        const look = { skin: SKIN_TONES[i % SKIN_TONES.length], hair: HAIR_TONES[i % HAIR_TONES.length], style: STYLES[i % STYLES.length], beard: i % 3 === 1, boot: '#111827',
          ...(gk ? { shirt: '#facc15', shorts: '#111827', socks: '#facc15', gloves: '#e2e8f0', longSleeves: true } : k) };
        const tex = srgb(numberTexture(gk ? 1 : i + 2, look.shirt));
        const ch = createCharacter(assets, look, { num: i + 2, numTex: tex, h: 172 + (i * 7) % 22, gk, seed: i + 1 });
        ch.P = { x, z, vx: 0, vz: 0, speed: 0, heading: 0, action: null };
        ch.home = { x, z }; ch.gk = gk;
        scene.add(ch.root); return ch;
      };
      chars = [mk(0, 0, 0, 0, false)];
      for (let i = 1; i < 8; i++) chars.push(mk(i, -4 + (i % 4) * 2.6 - 2, -6 - Math.floor(i / 4) * 3, i, i === 7));
      window.__lab = { assets, chars, ctl: c, scene, cam, orbit };
    }).catch((e) => setStatus(`Chyba: ${e.message}`));

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const rdt = Math.min(0.05, (now - last) / 1000); last = now;
      const dt = rdt * c.slow; t += dt;
      chars.forEach((ch, idx) => {
        const P = ch.P; const main = idx === 0;
        const gk = main ? c.gk : ch.gk;
        let sp = main ? c.speed : 0;
        if (main && c.circle && sp > 0) {
          const R = 6; ch.ang = (ch.ang || 0) + (sp / R) * dt;
          P.x = Math.cos(ch.ang) * R; P.z = Math.sin(ch.ang) * R;
          P.vx = -Math.sin(ch.ang) * sp; P.vz = Math.cos(ch.ang) * sp; P.heading = Math.atan2(P.vz, P.vx);
        } else if (main) { P.vx = sp * Math.cos(P.heading); P.vz = sp * Math.sin(P.heading); P.x = 0; P.z = 0; }
        P.speed = sp;
        if (main && c.act) { P.action = { ...c.act.a, t0: c.act.t0, foot: c.foot, dir: P.heading }; if (t > c.act.t0 + c.act.a.dur) { c.act = null; P.action = null; } }
        if (!main && ch.act && t > ch.act.t0 + ch.act.a.dur) { ch.act = null; P.action = null; }
        if (main) ch.gkFlag = gk;
        ch.update(P, t, dt, { ready: gk ? c.ready : 0, hold: false, instant: !!c.frozen });
      });
      const m = chars[0];
      if (m) {
        const fx = Math.cos(m.P.heading); const fz = Math.sin(m.P.heading);
        ball.position.set(m.P.x + fx * 0.45, 0.11, m.P.z + fz * 0.45);
        if (!c.circle) { orbit.tx = m.P.x; orbit.tz = m.P.z; }
      }
      cam.position.set(orbit.tx + Math.sin(orbit.az) * Math.cos(orbit.el) * orbit.dist, orbit.ty + Math.sin(orbit.el) * orbit.dist, orbit.tz + Math.cos(orbit.az) * Math.cos(orbit.el) * orbit.dist);
      cam.lookAt(orbit.tx, orbit.ty, orbit.tz);
      renderer.render(scene, cam);
    };
    raf = requestAnimationFrame(loop);
    c.trigger = (a) => { c.act = { a, t0: t }; };
    c.triggerAll = (a) => { chars.forEach((ch, i) => { if (i === 0) c.act = { a, t0: t }; else { ch.act = { a, t0: t }; ch.P.action = { ...a, t0: t, foot: 'R', dir: ch.P.heading }; } }); };
    c.time = () => t;
    // zmrazit akci v okamžiku `el` s od začátku (ladění póz)
    c.freeze = (a, el) => { c.frozen = true; c.slow = 0; c.act = { a, t0: t - el }; force((x) => x + 1); };
    c.unfreeze = () => { c.frozen = false; c.slow = 1; force((x) => x + 1); };
    return () => { disposed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', resize); chars.forEach((ch) => ch.dispose()); renderer.dispose(); mount.removeChild(renderer.domElement); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const btn = 'rounded bg-slate-800 px-2 py-1 text-xs text-slate-100 hover:bg-slate-700';
  return (
    <div className="flex h-screen w-full flex-col bg-slate-950 text-slate-100 md:flex-row">
      <div ref={mountRef} className="relative min-h-[50vh] flex-1" />
      <div className="w-full space-y-3 overflow-y-auto p-3 text-sm md:w-72">
        <div className="font-bold">Character Lab</div>
        <div className="text-xs text-slate-400" data-status>{status}</div>
        <label className="block">Rychlost {c.speed.toFixed(1)} m/s
          <input type="range" min="0" max="9" step="0.1" value={c.speed} onChange={(e) => set('speed', +e.target.value)} className="w-full" />
        </label>
        <label className="block">Zpomalení ×{c.slow}
          <input type="range" min="0.05" max="1" step="0.05" value={c.slow} onChange={(e) => set('slow', +e.target.value)} className="w-full" />
        </label>
        <div className="flex flex-wrap gap-2">
          <label><input type="checkbox" checked={c.circle} onChange={(e) => set('circle', e.target.checked)} /> běh v kruhu</label>
          <label><input type="checkbox" checked={c.gk} onChange={(e) => set('gk', e.target.checked)} /> brankář</label>
          <label><input type="checkbox" checked={c.foot === 'L'} onChange={(e) => set('foot', e.target.checked ? 'L' : 'R')} /> levá noha</label>
        </div>
        <label className="block">Pozor brankáře {c.ready}
          <input type="range" min="0" max="1" step="0.1" value={c.ready} onChange={(e) => set('ready', +e.target.value)} className="w-full" />
        </label>
        <div className="flex flex-wrap gap-1">
          {ACTIONS.map(([n, a]) => <button key={n} type="button" className={btn} data-act={n} onClick={() => c.trigger && c.trigger(a)}>{n}</button>)}
        </div>
        <div className="flex flex-wrap gap-1">
          {ACTIONS.map(([n, a]) => <button key={n} type="button" className={`${btn} bg-slate-900`} onClick={() => c.triggerAll && c.triggerAll(a)}>všichni: {n}</button>)}
        </div>
      </div>
    </div>
  );
}
