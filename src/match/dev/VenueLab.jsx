/* Vývojová stránka (?venue=1): náhled stadionu pro každý stupeň částí bez zápasu. Stupně jdou zadat i v adrese: &stands=3&cabins=2… Skutečný stadion: &cap=19370&form=A (A, U, D, T, M). */
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildStadium } from '../render/stadium.js';
import { venueOfStands } from '../render/venue.js';

const CLUBS = ['hejnice-1945-b', 'hodkovice-nad-mohe', 'tatobity', 'sokol-hvozdany'];
const PARTS = { stands: 10, cabins: 4, pitch: 3, lights: 3, food: 3 };
const VIEWS = { tv: [0, 19, 53, 0, 0.6, -1.5, 46], vyska: [0, 60, 130, 0, 0, -10, 42], roh: [-80, 24, 40, 10, 4, -30, 50], za: [-10, 12, -10, -40, 3, -48, 60] };

export default function VenueLab() {
  const mountRef = useRef(null);
  const url = new URLSearchParams(window.location.search);
  const [club, setClub] = useState(0);
  const [view, setView] = useState(url.get('view') || 'vyska');
  const [night, setNight] = useState(url.get('night') === '1');
  const [build, setBuild] = useState(url.get('build') === '1');
  const [lv, setLv] = useState(() => Object.fromEntries(Object.keys(PARTS).map((k) => [k, +(url.get(k) ?? 0)])));
  useEffect(() => {
    const mount = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(night ? 0x0b1324 : 0x9fc3e3); scene.fog = new THREE.FogExp2(night ? 0x0b1324 : 0x9fc3e3, 0.0016);
    const P = VIEWS[view] || VIEWS.vyska;
    const cam = new THREE.PerspectiveCamera(P[6], 1, 0.5, 1600); cam.position.set(P[0], P[1], P[2]); cam.lookAt(P[3], P[4], P[5]);
    const id = CLUBS[club];
    const S = buildStadium(scene, renderer, { match: { homeId: id, awayId: 'b' }, kitsAll: { home: ['#1d4ed8', '#ffffff'], away: ['#dc2626', '#ffffff'], gk: {} }, clubs: { [id]: { name: 'TJ Sokol', color: '#1d4ed8', base: 50 }, b: { name: 'Hosté', color: '#dc2626', base: 50 } }, cond: { night, weather: 'clear' }, venue: venueOfStands(lv.stands), ground: { ...lv, ...(url.get('cap') ? { cap: +url.get('cap'), form: url.get('form') || 'A' } : {}), fill: 0.6, build: build ? ['stands'] : [] } });
    const resize = () => { const w = mount.clientWidth; const h = mount.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    resize(); window.addEventListener('resize', resize);
    let raf = 0; const ball = new THREE.Vector3();
    const loop = (t) => { raf = requestAnimationFrame(loop); S.update(t || 0, 0.016, null, {}, ball); renderer.render(scene, cam); };
    loop(0);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); S.dispose(); renderer.dispose(); mount.removeChild(renderer.domElement); };
  }, [club, view, night, build, lv]);
  const B = ({ on, children, ...x }) => <button type="button" className="px-2 py-1 text-xs font-semibold text-white" style={{ background: on ? '#2563eb' : '#1e293b' }} {...x}>{children}</button>;
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', left: 8, top: 8, display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: '95vw' }}>
        {Object.entries(PARTS).map(([k, n]) => <B key={k} on={lv[k] > 0} onClick={() => setLv((x) => ({ ...x, [k]: (x[k] + 1) % (n + 1) }))}>{k} {lv[k]}</B>)}
        <B on={build} onClick={() => setBuild(!build)}>stavba</B><B on={night} onClick={() => setNight(!night)}>noc</B>
        {Object.keys(VIEWS).map((v) => <B key={v} on={v === view} onClick={() => setView(v)}>{v}</B>)}
        {CLUBS.map((c, i) => <B key={c} on={i === club} onClick={() => setClub(i)}>{c}</B>)}
      </div>
    </div>
  );
}
