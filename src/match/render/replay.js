/* Záznam gólu pro nový přenos: nahrává stavy simulace (posledních ~14 s simulačního času), po gólu si uloží
   úsek od rozehrání akce po vstřelení a po skončení oslavy ho přehraje zpomaleně ze dvou úhlů
   (protější strana během akce, od brány na zakončení). Přehrává se stav simulace, takže postavy
   znovu odehrají i kopy, hlavičky a robinzonády. Simulace během záznamu stojí. */

const KEEP = 14; // s simulačního času v paměti
const lerp = (a, b, f) => a + (b - a) * f;
const angLerp = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;

function snap(S) {
  const players = [];
  Object.values(S.players).forEach((p) => {
    players.push({ id: p.id, side: p.side, num: p.num, slot: p.slot, name: p.name, h: p.h, nat: p.nat, ft: p.ft,
      x: p.x, z: p.z, vx: p.vx, vz: p.vz, heading: p.heading, speed: p.speed, action: p.action ? { ...p.action } : null, leaving: p.leaving });
  });
  const B = S.ball;
  return { t: S.t, players, ball: { x: B.x, y: B.y, z: B.z, vx: B.vx, vz: B.vz, owner: B.owner, kind: B.kind }, netShake: S.netShake ? { ...S.netShake } : null };
}

export function createReplay() {
  const buf = [];
  let goal = null; // { t, side, shakeUntil }
  let pending = null; // { clip, side, shotT, endT }
  let rp = null; // přehrávání
  let lastEnd = -1e9; let lastShake = null;

  const record = (S) => {
    if (rp) return;
    const last = buf[buf.length - 1];
    if (last) {
      if (S.t < last.t - 1) buf.length = 0; // nový zápas / střih zpět
      else if (S.t <= last.t) return;
    }
    if (S.cut !== undefined && last && last.cut !== S.cut) buf.length = 0; // střih = nesouvislý úsek
    const f = snap(S); f.cut = S.cut; buf.push(f);
    while (buf.length && buf[0].t < S.t - KEEP) buf.shift();
    // gól = nové vyboulení sítě
    const ns = S.netShake;
    if (ns && ns !== lastShake && S.t < ns.until && (!lastShake || ns.until !== lastShake.until)) goal = { t: S.t, side: ns.side === 1 ? 1 : -1 };
    lastShake = ns;
    // 2 s po gólu uložit klip
    if (goal && S.t >= goal.t + 2) {
      const g = goal; goal = null;
      // začátek zakončení = nejstarší snímek souvislé řady „střela/hlavička“ před gólem
      let shotT = null;
      for (let i = buf.length - 1; i >= 0; i--) {
        const f2 = buf[i]; if (f2.t > g.t) continue;
        if (f2.ball.kind === 'shot' || f2.ball.kind === 'header') shotT = f2.t;
        else if (shotT !== null || f2.t < g.t - 4) break;
      }
      if (shotT === null) shotT = g.t - 1;
      const t0 = Math.max(buf[0].t, g.t - 7, shotT - 5.5);
      const endT = g.t + 1.6;
      const clip = buf.filter((f2) => f2.t >= t0 && f2.t <= endT);
      if (clip.length > 10) pending = { clip, side: g.side, shotT, endT, goalT: g.t };
    }
  };

  /** Spustit, až je po oslavě (a hra běží rozumnou rychlostí). Vrací true, když začal záznam. */
  const maybeStart = (S, ctl) => {
    if (rp || !pending) return false;
    if (S.t > pending.goalT + 30) { pending = null; return false; }
    if (S.celeb && (S.celeb.until == null || S.t < S.celeb.until)) return false;
    if (S.overlay && S.t < S.overlay.until) return false;
    if (!ctl.running || ctl.frozen || (ctl.speed || 1) > 2 || S.t - lastEnd < 20) return false;
    rp = { ...pending, t: pending.clip[0].t, i: 0, skip: false };
    pending = null;
    return true;
  };

  /** Krok přehrávání (rdt = reálný čas s). Vrací { state, angle, side } nebo null po konci. */
  const frame = (rdt) => {
    if (!rp) return null;
    const near = rp.t > rp.shotT - 1.6;
    rp.t += rdt * (near ? 0.45 : 0.8);
    const clip = rp.clip;
    if (rp.skip || rp.t >= clip[clip.length - 1].t) { end(); return null; }
    while (rp.i < clip.length - 2 && clip[rp.i + 1].t <= rp.t) rp.i++;
    const a = clip[rp.i]; const b = clip[rp.i + 1] || a;
    const f = b.t > a.t ? Math.min(1, Math.max(0, (rp.t - a.t) / (b.t - a.t))) : 0;
    const bm = {}; b.players.forEach((p) => { bm[p.id] = p; });
    const players = {};
    a.players.forEach((p) => {
      const q = bm[p.id] || p;
      players[p.id] = { ...p, x: lerp(p.x, q.x, f), z: lerp(p.z, q.z, f), vx: lerp(p.vx, q.vx, f), vz: lerp(p.vz, q.vz, f), heading: angLerp(p.heading, q.heading, f), speed: lerp(p.speed, q.speed, f) };
    });
    const A = a.ball; const B = b.ball;
    const ball = { x: lerp(A.x, B.x, f), y: lerp(A.y, B.y, f), z: lerp(A.z, B.z, f), vx: lerp(A.vx, B.vx, f), vz: lerp(A.vz, B.vz, f), owner: A.owner, kind: A.kind };
    const state = { t: rp.t, players, ball, celeb: null, netShake: a.netShake, cards: [], overlay: null, attack: null, bigUntil: 0 };
    return { state, angle: rp.t < rp.shotT - 0.12 ? 'rev' : 'goal', side: rp.side };
  };
  const end = () => { if (rp) { lastEnd = rp.endT; rp = null; } };
  const skip = () => { if (rp) rp.skip = true; };
  const reset = () => { buf.length = 0; goal = null; pending = null; rp = null; lastShake = null; };
  return { record, maybeStart, frame, skip, reset, get active() { return !!rp; } };
}
