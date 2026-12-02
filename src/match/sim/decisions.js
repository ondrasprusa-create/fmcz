// Rozhodování s míčem: komu přihrát (volné linie, prostor, směr k bráně), výpočet přihrávky
// s předstihem na náběh, hledání bodu zachycení přihrávky obráncem.
import { breaking, wasting } from './port.js';
import { HL, HW, G, clamp, hyp, segDist, other } from './pitch.js';
import { DEC, groundKick, airKick, groundAt, airAt } from './ball.js';
import { agentsOf, isOffside } from './shape.js';
import { predictAgent, timeToReach } from './agents.js';

export function laneOpen(W, side, ax, az, bx, bz) {
  let m = 8;
  for (const o of agentsOf(W, other(side))) m = Math.min(m, segDist(ax, az, bx, bz, o.P.x, o.P.z).d);
  return m;
}
export function spaceAt(W, side, x, z) {
  let m = 9;
  for (const o of agentsOf(W, other(side))) m = Math.min(m, hyp(o.P.x - x, o.P.z - z));
  return m;
}

/** Výběr spoluhráče pro přihrávku. opts: { fwd (váha postupu), exclude[], gk (povolit brankáře), maxD } */
export function choosePass(W, ownerId, opts = {}) {
  const o = W.A[ownerId];
  if (!o) return null;
  const ou = o.P.x * o.d;
  const ex = new Set([ownerId, ...(opts.exclude || [])]);
  // pokyny trenéra: délka přihrávek, kudy útočit, protiútok a zdržování
  const tac = W.tacs[o.side]; const len = 9 + tac.passing * 0.19; const push = (opts.fwd ?? 0.5) + (breaking(W, o.side) ? 0.9 : 0) - (wasting(W, o.side) ? 0.9 : 0);
  const lane0 = tac.through === 'kridla' ? 1 : tac.through === 'stred' ? -1 : 0;
  let best = null; let bs = -1e9;
  for (const a of agentsOf(W, o.side)) {
    if (ex.has(a.P.id) || a.down) continue;
    if (a.slot === 'BR' && !(opts.gk || (ou < -20 && ou > -HL + 18 && W.rng() < 0.25))) continue;
    if (a.P.x * a.d < -HL + 6) continue;
    const d = hyp(a.P.x - o.P.x, a.P.z - o.P.z);
    if (d < 6 || d > (opts.maxD || 42)) continue;
    if (!opts.allowOff && isOffside(W, a.P.id, 0.9)) continue;
    const lane = laneOpen(W, o.side, o.P.x, o.P.z, a.P.x, a.P.z) / 8;
    const space = spaceAt(W, o.side, a.P.x, a.P.z) / 9;
    const fwd = ((a.P.x * a.d - ou) / 20) * push;
    const s = 1.2 * lane + 0.8 * space + fwd + lane0 * 1.4 * clamp((Math.abs(a.P.z) - 15) / 8, -1, 1) - Math.abs(d - len) / 13 + W.rng() * 0.45 + (opts.prefer && opts.prefer.includes(a.P.id) ? 0.6 : 0);
    if (s > bs) { bs = s; best = a.P.id; }
  }
  if (!best) {
    // nouzově nejbližší spoluhráč
    const c = agentsOf(W, o.side).filter((a) => !ex.has(a.P.id)).sort((p, q) => hyp(p.P.x - o.P.x, p.P.z - o.P.z) - hyp(q.P.x - o.P.x, q.P.z - o.P.z));
    best = c.length ? c[0].P.id : null;
  }
  return best;
}

const inPitch = (p, mx = 7, mz = 1.5) => ({ x: clamp(p.x, -HL + mx, HL - mx), z: clamp(p.z, -HW + mz, HW - mz) });

/**
 * Spočítá přihrávku od míče na hráče `rid` s předstihem. style: ground|through|lofted|cross|throw|long|chip.
 * aim = {x,z} kam hráč nabíhá (jinak jeho aktuální cíl). Vrací { v (rychlost), T, P (bod převzetí), yT }.
 */
export function planPass(W, rid, style, aim, extra = {}) {
  const B = W.S.ball; const r = W.A[rid];
  const Q = aim || { x: r.tx, z: r.tz };
  const urg = style === 'cross' ? 0.95 : style === 'through' ? 0.75 : 0.45;
  const pred = (T) => predictAgent(r, Q.x, Q.z, urg, T);
  const y0 = B.y;
  let T = 1; let P = pred(T); let v = null; let yT = 0;
  for (let it = 0; it < 4; it++) {
    P = inPitch(pred(T));
    if (extra.fixed) P = inPitch(extra.fixed);
    const d = hyp(P.x - B.x, P.z - B.z);
    if (style === 'ground' || style === 'through' || (style === 'long' && d < 26)) {
      const vArr = extra.vArr || (style === 'through' ? 8 + d * 0.08 : clamp(8.5 + d * 0.26, 9.5, 15));
      v = groundKick(B.x, B.z, P.x, P.z, vArr);
    } else if (style === 'throw') {
      const TT = clamp(d / 11, 0.6, 1.6); yT = 0.5;
      v = airKick(B.x, y0, B.z, P.x, yT, P.z, TT);
    } else if (style === 'cross') {
      const TT = clamp(d / (extra.fast ? 21 : 17), 0.85, 2.1); yT = extra.yT ?? 1.95;
      v = airKick(B.x, y0, B.z, P.x, yT, P.z, TT);
    } else {
      // lofted / long: dopad do bodu převzetí
      const TT = clamp(0.9 + d / 20, 1.3, 3.2); yT = 0.25;
      v = airKick(B.x, y0, B.z, P.x, yT, P.z, TT);
    }
    T = v.T;
  }
  // dosažitelnost pro přijímajícího (předpověď ořízla hřiště nebo míří jinam)
  if (!extra.fixed && timeToReach(r, P.x, P.z, 0.5, T + 0.6) > T + 0.15) {
    const P2 = inPitch(predictAgent(r, Q.x, Q.z, urg, Math.max(0.3, T * 0.6)));
    return planPass(W, rid, style, null, { ...extra, fixed: P2 });
  }
  return { v, T, P, yT };
}

/** Míč za obranu: nejdál k bodu `aim`, kam ho útočník v běhu stihne převzít. */
export function planBehind(W, rid, style, aim) {
  const P = W.A[rid].P; const D = hyp(aim.x - P.x, aim.z - P.z) || 1;
  for (let m = Math.min(18, D); m > 5; m -= 1.5) {
    const fixed = { x: P.x + ((aim.x - P.x) / D) * m, z: P.z + ((aim.z - P.z) / D) * m };
    const pl = planPass(W, rid, style, null, { fixed, vArr: 5 });
    if (timeToReach(W.A[rid], fixed.x, fixed.z, 0.6, pl.T + 0.4) <= pl.T + 0.3) return pl;
  }
  return planPass(W, rid, style, aim);
}

/** Poloha míče v čase t po výkopu podle plánu (pro hledání zachycení). */
export function ballPathAt(b0, pl, t) {
  if (pl.v.vy === 0) return groundAt(b0, pl.v, t);
  return airAt(b0, pl.v, t);
}

/** Najde obránce strany `side`, který stihne přihrávku zachytit; vrací { id, t, pt } nebo null. */
export function findIntercept(W, side, pl, prefer) {
  const B = W.S.ball; const b0 = { x: B.x, y: B.y, z: B.z };
  const cands = agentsOf(W, side).filter((a) => a.slot !== 'BR' && !a.down);
  let best = null;
  for (let t = 0.35; t < pl.T - 0.1; t += 0.08) {
    const p = ballPathAt(b0, pl, t);
    if (p.y > 1.4) continue;
    for (const a of cands) {
      const need = timeToReach(a, p.x, p.z, 0.6, t) + 0.25;
      if (need <= t && (!best || t < best.t - (prefer && a.P.id === prefer ? 0.4 : 0))) best = { id: a.P.id, t, pt: { x: p.x, z: p.z } };
    }
    if (best) break;
  }
  return best;
}
export { DEC, G };

/** Nejbližší bod budoucí dráhy volného míče, kam hráč stihne doběhnout (pro převzetí / dobíhání). */
export function chasePoint(W, a) {
  const B = W.S.ball;
  const sp = hyp(B.vx, B.vz);
  if (sp < 0.4 && B.y < 0.3) return { x: B.x, z: B.z };
  const b0 = { x: B.x, y: B.y, z: B.z };
  const v = { vx: B.vx, vy: B.vy, vz: B.vz };
  const air = B.y > 0.05 || B.vy > 0.05;
  let land = null;
  let last = b0;
  for (let t = 0; t <= 4; t += 0.1) {
    let p;
    if (air && !land) { p = airAt(b0, v, t); if (p.y <= 0) { land = p; } }
    else if (air) p = land;
    else p = groundAt(b0, v, t);
    if (p.y > 1.6) { last = p; continue; }
    const need = Math.max(0, hyp(a.P.x - p.x, a.P.z - p.z) - 0.6) / (a.vmax * 0.9) + 0.12;
    if (need <= t) return { x: p.x, z: p.z };
    last = p;
  }
  return { x: last.x, z: last.z };
}
