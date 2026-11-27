/* Převod dění v simulaci na zvuky (audio.js): kopy z náhlého zrychlení míče, píšťalka u standardek /
   ofsajdu / karet / konce poločasu, reakce davu na šanci, zahozenou šanci a gól. */

export function createAudioDirector(au) {
  let prevSp = 0; let prevOwner = null; let lastKickT = -9;
  let lastOv = null; let lastSp = null; let lastCards = 0; let lastShake = null; let lastCeleb = null;
  let chanceOn = false; let missAt = null; let goalT = -99;
  const hype = { home: 0.12, away: 0.12 };

  /**
   * S = stav (simulace nebo záznamu), dt = reálný krok s,
   * o = { replay, quiet (vysoká rychlost), project(x,y,z) → {nx (−1…1), dist} | null }
   */
  const step = (S, dt, o = {}) => {
    const B = S.ball; const t = S.t;
    // ——— kopy (i v záznamu) ———
    const sp = Math.hypot(B.vx || 0, B.vy || 0, B.vz || 0);
    if (!o.quiet && dt > 0 && sp - prevSp > 4.5 && sp > 6 && t - lastKickT > 0.12) {
      lastKickT = t;
      const pr = o.project ? o.project(B.x, B.y || 0, B.z) : null;
      const pan = pr ? Math.max(-0.8, Math.min(0.8, pr.nx * 0.8)) : 0;
      const vol = pr ? 1 / (1 + Math.max(0, pr.dist - 25) / 35) : 0.7;
      au.kick(Math.min(1, sp / 28), pan, vol);
    }
    prevSp = dt > 0 ? sp : prevSp; prevOwner = B.owner;
    if (o.replay) { au.update(dt, { home: 0.3, away: 0.15 }, { quiet: true }); return; }

    // ——— píšťalka ———
    const ov = S.overlay && t < S.overlay.until ? S.overlay : null;
    if (ov && ov !== lastOv && (!lastOv || ov.text !== lastOv.text || ov.until !== lastOv.until)) {
      const txt = String(ov.text || '').toUpperCase();
      if (/POLOČAS|KONEC|ZÁPAS/.test(txt)) au.whistle(3, true);
      else if (!/G[ÓO]+L/.test(txt)) au.whistle(1);
    }
    lastOv = ov;
    const spc = S.setpiece;
    const spKey = spc ? `${spc.type}:${spc.side}:${Math.round(spc.x)}:${Math.round(spc.z)}` : null;
    if (spKey && spKey !== lastSp && (spc.type === 'free' || spc.type === 'penalty' || spc.type === 'kickoff')) au.whistle(1);
    lastSp = spKey;
    const nCards = (S.cards || []).length;
    if (nCards > lastCards) au.whistle(1);
    lastCards = nCards;

    // ——— dav ———
    const celeb = S.celeb && (S.celeb.until == null || t < S.celeb.until) ? S.celeb : null;
    const chance = !!(S.bigUntil && t < S.bigUntil && S.attack);
    if (S.netShake && S.netShake !== lastShake && t < S.netShake.until) au.net(1);
    lastShake = S.netShake;
    if (celeb && celeb !== lastCeleb) { au.event('goal', { home: celeb.side === 'home' }); missAt = null; goalT = t; }
    lastCeleb = celeb;
    if (chance && !chanceOn) au.event('chance');
    if (!chance && chanceOn && !celeb && t - goalT > 15) missAt = t + 1.3; // šance skončená gólem není „ach“
    chanceOn = chance;
    if (missAt != null && (celeb || t - goalT < 15)) missAt = null;
    if (missAt != null && t > missAt) { au.event('miss'); missAt = null; }
    const ch = chance ? S.attack : null;
    hype.home = celeb ? (celeb.side === 'home' ? 1 : 0.05) : ch === 'home' ? 0.6 : ch === 'away' ? 0.3 : 0.14;
    hype.away = celeb ? (celeb.side === 'away' ? 1 : 0.05) : ch === 'away' ? 0.6 : ch === 'home' ? 0.25 : 0.12;
    au.update(dt, hype, { quiet: !!o.quiet });
  };
  return { step };
}
