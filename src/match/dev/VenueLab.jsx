/* Vývojová stránka (?venue=1): náhled vesnických a menších hřišť pro různé kluby (seed) bez zápasu. */
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildVenue } from '../render/venue.js';

const CLUBS = ['hejnice-1945-b', 'hodkovice-nad-mohe', 'tatobity', 'sokol-hvozdany', 'slavoj-suchdol', 'jiskra-mseno', 'union-brevnov', 'frydlant-b'];
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 2147483646) + 1; };

export default function VenueLab() {
  const mountRef = useRef(null);
  const [club, setClub] = useState(0);
  const [level, setLevel] = useState('village');
  const [view, setView] = useState('tv');
  const st = useRef({});
  useEffect(() => {
    const mount = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9cc6ea); scene.fog = new THREE.Fog(0x9cc6ea, 220, 620);
    const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 1500);
    scene.add(new THREE.HemisphereLight(0xdfefff, 0x3a5a2a, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(60, 90, 40); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ color: 0x5f8a45 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), new THREE.MeshLambertMaterial({ color: 0x3f8a3a })); pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.02; scene.add(pitch);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(100, 64)), new THREE.LineBasicMaterial({ color: 0xffffff })); lines.rotation.x = -Math.PI / 2; lines.position.y = 0.05; scene.add(lines);
    const resize = () => { const w = mount.clientWidth; const h = mount.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    resize(); window.addEventListener('resize', resize);
    st.current = { scene, cam, renderer, venue: null };
    let raf = 0;
    const loop = () => { raf = requestAnimationFrame(loop); renderer.render(scene, cam); };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); renderer.dispose(); mount.removeChild(renderer.domElement); };
  }, []);
  useEffect(() => {
    const S = st.current; if (!S.scene) return;
    if (S.venue) S.venue.dispose();
    S.venue = buildVenue(S.scene, { level, night: false, lowQ: false, homeName: CLUBS[club], homeColor: '#1d4ed8', fill: 0.5, seed: hash(CLUBS[club]) });
    const P = { tv: [0, 32, 78, 0, 0, -10], behind: [-95, 18, 0, 20, 2, 0], far: [0, 60, 150, 0, 0, -60] }[view];
    S.cam.position.set(P[0], P[1], P[2]); S.cam.lookAt(P[3], P[4], P[5]);
  }, [club, level, view]);
  const btn = 'px-3 py-1.5 text-sm font-semibold bg-slate-800 text-white hover:bg-slate-700';
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', left: 12, top: 12, display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: '90vw' }}>
        {CLUBS.map((c, i) => <button key={c} type="button" className={btn} style={i === club ? { background: '#dc2626' } : undefined} onClick={() => setClub(i)}>{c}</button>)}
        {['village', 'small'].map((l) => <button key={l} type="button" className={btn} style={l === level ? { background: '#2563eb' } : undefined} onClick={() => setLevel(l)}>{l}</button>)}
        {['tv', 'behind', 'far'].map((v) => <button key={v} type="button" className={btn} style={v === view ? { background: '#16a34a' } : undefined} onClick={() => setView(v)}>{v}</button>)}
      </div>
    </div>
  );
}
