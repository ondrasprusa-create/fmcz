// Ladicí pohled shora na src/match/sim (canvas). Stejné props jako MatchPitch2D, takže jde dočasně
// vyměnit za přenos: <SimView match={match} running={running} speed={speed} vmode={vmode} onPhaseDone={phaseDone} onHud={setHud} frozen={frozen} slow={slowCtl} />
import React, { useEffect, useRef } from 'react';
import { createPitchSim } from '../sim/sim.js';

const W = 1050; const H = 680; const M = 30; const S = (W - 2 * M) / 105;
const px = (x) => W / 2 + x * S;
const pz = (z) => H / 2 + z * S;

function draw(ctx, st, opts) {
  ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
  ctx.strokeRect(px(-52.5), pz(-34), 105 * S, 68 * S);
  ctx.beginPath(); ctx.moveTo(px(0), pz(-34)); ctx.lineTo(px(0), pz(34)); ctx.stroke();
  ctx.beginPath(); ctx.arc(px(0), pz(0), 9.15 * S, 0, Math.PI * 2); ctx.stroke();
  [-1, 1].forEach((s) => {
    ctx.strokeRect(px(s > 0 ? 52.5 - 16.5 : -52.5), pz(-20.16), 16.5 * S, 40.32 * S);
    ctx.strokeRect(px(s > 0 ? 52.5 - 5.5 : -52.5), pz(-9.16), 5.5 * S, 18.32 * S);
    ctx.strokeRect(px(s > 0 ? 52.5 : -54.4), pz(-3.66), 1.9 * S, 7.32 * S);
  });
  const ps = Object.values(st.players);
  // ofsajdové linie (předposlední hráč)
  if (opts.lines) {
    ['home', 'away'].forEach((side) => {
      const d = side === 'home' ? 1 : -1;
      const us = ps.filter((p) => p.side !== side && !p.leaving).map((p) => p.x * d).sort((a, b) => b - a);
      if (us.length < 2) return;
      const x = Math.max(0, us[1]) * d;
      ctx.strokeStyle = side === 'home' ? 'rgba(96,165,250,0.5)' : 'rgba(248,113,113,0.5)';
      ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(px(x), pz(-34)); ctx.lineTo(px(x), pz(34)); ctx.stroke(); ctx.setLineDash([]);
    });
  }
  ps.forEach((p) => {
    const col = p.slot === 'BR' ? (p.side === 'home' ? '#facc15' : '#a3e635') : p.side === 'home' ? '#2563eb' : '#dc2626';
    ctx.globalAlpha = p.leaving ? 0.45 : 1;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px(p.x), pz(p.z), 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px(p.x), pz(p.z)); ctx.lineTo(px(p.x + Math.cos(p.heading) * 1.6), pz(p.z + Math.sin(p.heading) * 1.6)); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num || ''), px(p.x), pz(p.z));
    if (p.action) { ctx.fillStyle = '#fde68a'; ctx.font = '10px system-ui'; ctx.fillText(p.action.type, px(p.x), pz(p.z) - 15); }
    ctx.globalAlpha = 1;
  });
  const b = st.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(px(b.x), pz(b.z), 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px(b.x), pz(b.z) - b.y * S * 0.6, 4 + Math.min(4, b.y), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, 22);
  ctx.fillStyle = '#e2e8f0'; ctx.font = '12px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${st.minute}′ · ${st.shown.home}:${st.shown.away} · ×${st.scale.toFixed(2)} · ${st.possession || '–'} · ${st.setpiece ? st.setpiece.type : 'hra'}${st.caption ? ` · ${st.caption.text}` : ''}`.slice(0, 170), 8, 11);
  if (st.overlay) {
    ctx.fillStyle = st.overlay.tone || '#fff'; ctx.font = 'bold 42px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(st.overlay.text, W / 2, 80);
    if (st.overlay.sub) { ctx.font = '16px system-ui'; ctx.fillText(st.overlay.sub, W / 2, 112); }
  }
}

export default function SimView({ match, running = true, speed = 1, vmode = 'full', onPhaseDone, onHud, frozen = false, slow = null, lines = true }) {
  const ref = useRef(null);
  const matchRef = useRef(match);
  const ctlRef = useRef(null);
  matchRef.current = match;
  ctlRef.current = { running, speed, vmode, done: onPhaseDone, onHud, frozen, slow };
  useEffect(() => {
    const sim = createPitchSim(match, {});
    const ctx = ref.current.getContext('2d');
    let raf = 0; let last = null;
    const loop = (now) => {
      const dt = last === null ? 0 : (now - last) / 1000;
      last = now;
      sim.sync(matchRef.current);
      sim.step(dt, ctlRef.current);
      draw(ctx, sim.state, { lines });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.homeId, match.awayId, match.fixtureId]);
  return <canvas ref={ref} width={W} height={H} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', background: '#14532d' }} aria-label="Ladicí pohled simulace" />;
}
