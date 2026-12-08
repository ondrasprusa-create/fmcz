/* 3D přenos zápasu. Stejné props jako starý MatchPitch3D ve fotbalovy-manazer.jsx.
   Dění na hřišti odehrává src/match/sim (PitchSim), kreslí src/match/render (three r186, glTF postavy,
   přenesený stadion, klidná TV kamera). Z jsx přichází jen `deps` (kluby, erby, barvy dresů). */
import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { createMatchView } from './render/view.js';
import { setClubDb } from './render/legacyScene.js';
import { createPitchSim } from './sim/sim.js';
import { runWhileHidden } from './sim/background.js';
import { createReplay } from './render/replay.js';
import { createMatchAudio, soundPref } from './audio.js';
import { createAudioDirector } from './audioDirector.js';

// úhel kamery = pohled zvolený ve hře (tv | close | tactical | goal)
const CAM_MODES = new Set(['tv', 'close', 'tactical', 'goal']);


export default function MatchPitch3D({ match, running, speed, vmode, onPhaseDone, onAsk, cam, onError, onHud, onAnn, frozen, slow, party, deps }) {
  const mountRef = useRef(null);
  const labelRef = useRef(null);
  const cardRef = useRef(null);
  const replayRef = useRef(null);
  const audioRef = useRef(null);
  const [muted, setMuted] = useState(() => !soundPref.get());
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  // vypínač v Nastavení hry
  useEffect(() => {
    const on = (e) => { const m = !e.detail; setMuted(m); const au = audioRef.current; if (au) { au.setMuted(m); if (!m) au.ctx.resume().catch(() => {}); } };
    window.addEventListener('fm-sound', on); return () => window.removeEventListener('fm-sound', on);
  }, []);
  const toggleSound = () => {
    const m = !muted; setMuted(m); soundPref.set(!m);
    const au = audioRef.current; if (au) { au.setMuted(m); if (!m) au.ctx.resume().catch(() => {}); }
  };
  const rpRef = useRef(null);
  const matchRef = useRef(match);
  const ctlRef = useRef(null);
  const camRef = useRef(cam);
  const errRef = useRef(onError);
  matchRef.current = match;
  // stejný objekt ctl pro celou dobu (simulace si do něj smí zapsat např. speed při autozpomalení)
  if (!ctlRef.current) ctlRef.current = {};
  Object.assign(ctlRef.current, { running, speed, vmode, done: onPhaseDone, onAsk, onHud, onAnn, frozen, slow, party });
  camRef.current = cam;
  errRef.current = onError;

  useEffect(() => {
    let raf = 0; let view = null; let ro = null; let stopped = false; let cleanupAudio = null; let bg = null;
    const fail = (e) => {
      if (stopped) return;
      stopped = true; cancelAnimationFrame(raf);
      try { if (errRef.current) errRef.current(e); } catch (x) { /* nic */ }
    };
    try {
      const { CLUB_BY_ID, crestImage, kitColors } = deps;
      setClubDb(CLUB_BY_ID);
      const mount = mountRef.current;
      const sim = createPitchSim(match);
      const rp = createReplay(); rpRef.current = rp;
      let inReplay = false;
      const kits = kitColors(match.homeId, match.awayId);
      view = createMatchView(mount, { match, kitsAll: kits, clubs: CLUB_BY_ID, crestImage, date: deps.date, tier: deps.tier || 1, ground: deps.ground || null });
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => view && view.resize()); ro.observe(mount); }
      let last = null; let lastOv = null; let lastM = null; let partyOn = false;
      // zvuk: AudioContext smí začít hrát až po interakci uživatele
      const au = createMatchAudio({ size: { village: 0.12, small: 0.25, town: 0.5 }[view.venue] || 1 }); audioRef.current = au;
      if (au) au.setMuted(mutedRef.current);
      const ad = au ? createAudioDirector(au) : null;
      if (au && import.meta.env && import.meta.env.DEV) { // ladění: počty zvukových událostí
        const log = { kick: 0, whistle: 0, net: 0, event: [] }; window.__fmAudio = { au, log };
        ['kick', 'whistle', 'net'].forEach((k) => { const f = au[k]; au[k] = (...a) => { log[k]++; return f(...a); }; });
        const fe = au.event; au.event = (e, o2) => { log.event.push(e); return fe(e, o2); };
      }
      const wake = () => { if (au && !mutedRef.current && au.ctx.state === 'suspended' && ctlRef.current.running) au.ctx.resume().catch(() => {}); };
      window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake);
      cleanupAudio = () => { window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); if (au) au.dispose(); audioRef.current = null; };
      const tmpV = { x: 0, y: 0, z: 0 };
      const project = (x, y, z) => {
        const W = mount.clientWidth || 1; const H = mount.clientHeight || 1;
        const pp = view.project(x, y, z, W, H); if (!pp) return null;
        const c = view.camera.position; tmpV.x = x - c.x; tmpV.y = y - c.y; tmpV.z = z - c.z;
        return { nx: (pp.left / W) * 2 - 1, dist: Math.hypot(tmpV.x, tmpV.y, tmpV.z) };
      };
      const loop = (rnow) => {
        if (stopped) return;
        if (bg) bg.frame();
        const dt = last == null ? 0 : Math.min(0.1, (rnow - last) / 1000); last = rnow;
        try {
          const m = matchRef.current; const ctl = ctlRef.current;
          if (au) au.setPaused(!(ctl.running || partyOn) || ctl.frozen || mutedRef.current || (typeof document !== 'undefined' && document.hidden));
          if (m !== lastM) { sim.sync(m); lastM = m; }
          // záznam gólu: simulace mezitím stojí
          if (!rp.active && rp.maybeStart(sim.state, ctl)) inReplay = true;
          const R = rp.active ? rp.frame(ctl.running && !ctl.frozen ? dt : 0) : null;
          const rb = replayRef.current;
          if (R) {
            view.frame(R.state, rnow, dt, { mode: 'replay', angle: R.angle, goalSide: R.side, speed: 1, match: m });
            if (ad) ad.step(R.state, dt, { replay: true, project });
            if (rb && rb.style.display !== 'flex') rb.style.display = 'flex';
            if (labelRef.current) labelRef.current.style.display = 'none';
            if (cardRef.current) cardRef.current.style.display = 'none';
            raf = requestAnimationFrame(loop);
            return;
          }
          if (inReplay) { inReplay = false; if (rb) rb.style.display = 'none'; }
          sim.step(dt, ctl);
          const S = sim.state;
          // oslava titulu/postupu: až po závěrečném hvizdu a odehrání posledního záběru
          if (ctl.party && !partyOn && S.done && m.status === 'finished' && !(S.overlay && S.t < S.overlay.until)) { partyOn = true; sim.party(ctl.party); }
          rp.record(S);
          view.frame(S, rnow, dt, { mode: CAM_MODES.has(camRef.current) ? camRef.current : 'tv', speed: ctl.speed, match: m });
          if (ad) ad.step(S, dt, { quiet: (ctl.speed || 1) > 2, project });
          const W = mount.clientWidth; const H = mount.clientHeight;
          // jmenovka hráče s míčem
          const el = labelRef.current;
          if (el) {
            const id = S.ball.owner; const p = id && S.players[id];
            const a = p ? view.anchor(id) : null;
            const pos = a ? view.project(a.x, a.y, a.z, W, H) : null;
            if (pos) {
              if (el.dataset.pid !== id) { el.dataset.pid = id; el.textContent = `${p.num}  ${String(p.name || '').split(' ').slice(-1)[0]}`; }
              el.style.display = 'block'; el.style.transform = `translate(${Math.round(pos.left)}px, ${Math.round(pos.top)}px) translate(-50%, -100%)`;
            } else el.style.display = 'none';
          }
          // karta nad hráčem
          const ce = cardRef.current;
          if (ce) {
            const c = (S.cards || []).find((x) => S.t < x.until && S.players[x.id]);
            const a = c ? view.anchor(c.id) : null;
            const pos = a ? view.project(a.x, a.y + 0.55, a.z, W, H) : null;
            if (pos) { ce.style.display = 'block'; ce.style.background = c.color || '#facc15'; ce.style.transform = `translate(${Math.round(pos.left)}px, ${Math.round(pos.top)}px) translate(-50%, -100%) rotate(8deg)`; } else ce.style.display = 'none';
          }
          // oznámení (GÓL, FAUL, PENALTA…) kreslí jsx v panelech přes hřiště
          const o = S.overlay && S.t < S.overlay.until ? S.overlay : null;
          if (o !== lastOv) { lastOv = o; if (ctl.onAnn) ctl.onAnn(o); }
        } catch (e) { fail(e); return; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      // skrytá nebo zakrytá karta: requestAnimationFrame stojí, zápas posouvá časovač bez kreslení
      bg = runWhileHidden({
        step: (dt) => {
          if (stopped) return;
          try {
            const m = matchRef.current;
            if (m !== lastM) { sim.sync(m); lastM = m; }
            if (rp.active) rp.reset(); // záznam gólu na pozadí nemá smysl
            sim.step(dt, ctlRef.current);
            const S = sim.state; const o = S.overlay && S.t < S.overlay.until ? S.overlay : null;
            if (o !== lastOv) { lastOv = o; if (ctlRef.current.onAnn) ctlRef.current.onAnn(o); }
          } catch (e) { fail(e); }
        },
        waiting: () => !!sim.state.done,
        version: () => matchRef.current,
        active: () => { const c = ctlRef.current; const m = matchRef.current; return !stopped && !!c.running && !c.frozen && !!m && m.status === 'live'; },
      });
    } catch (e) { fail(e); }
    return () => {
      stopped = true; cancelAnimationFrame(raf); if (bg) bg.stop();
      if (ctlRef.current.onAnn) ctlRef.current.onAnn(null);
      if (ro) ro.disconnect();
      if (cleanupAudio) cleanupAudio();
      if (view) { try { view.dispose(); } catch (e) { /* nic */ } }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.homeId, match.awayId, match.fixtureId]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <div ref={mountRef} className="absolute inset-0" />
      {/* jemná vinětace jako u TV obrazu */}
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.28) 100%)' }} />
      <div className="pointer-events-none absolute inset-0">
        <div ref={labelRef} className="absolute left-0 top-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-bold text-white" style={{ display: 'none', background: 'rgba(9,13,24,0.85)' }} />
        <div ref={cardRef} className="absolute left-0 top-0 h-5 w-3.5 rounded-sm shadow-lg ring-1 ring-black/30" style={{ display: 'none' }} />
      </div>
      <button type="button" onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? 'Zapnout zvuk stadionu' : 'Ztlumit zvuk stadionu'} title={muted ? 'Zapnout zvuk' : 'Ztlumit zvuk'}
        className="absolute left-3 top-[7.5rem] flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 text-slate-100 ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-slate-900">
        {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
      </button>
      <div className="pointer-events-auto absolute left-1/2 top-16 flex -translate-x-1/2 flex-col items-center sm:top-3">
        <div ref={replayRef} data-replay className="items-center gap-2  bg-slate-950/80 py-1 pl-3 pr-1 text-xs font-bold text-white backdrop-blur" style={{ display: 'none' }}>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />Záznam gólu</span>
          <button type="button" onClick={() => rpRef.current && rpRef.current.skip()} className=" bg-white/15 px-2 py-0.5 font-semibold hover:bg-white/25">Přeskočit</button>
        </div>
      </div>
    </div>
  );
}
