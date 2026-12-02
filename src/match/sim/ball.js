// Fyzika míče: přízemní míč (konstantní valivé tření), vzduch (gravitace, bez odporu → přesně řešitelné),
// odraz od trávníku, síť, čáry, mantinely. Výpočty kopů jsou analytické, takže míč dopadne přesně tam,
// kam ho plánovač pošle (gól musí skončit v bráně, zákrok u brankáře).
import { HL, HW, GOAL_HW, GOAL_H, NET_D, BALL_R, G, hyp, clamp } from './pitch.js';

export const DEC = 2.2; // zpomalení valícího se míče na trávě (m/s²)
const DEC_OUT = 7; // mimo hřiště (tartan / reklamy)
const BOARD_X = HL + 3.6; const BOARD_Z = HW + 3.6;

/** Přízemní přihrávka z bodu do bodu tak, aby do cíle dorazila rychlostí vArr. */
export function groundKick(fx, fz, tx, tz, vArr) {
  const d = Math.max(0.01, hyp(tx - fx, tz - fz));
  const v0 = Math.sqrt(vArr * vArr + 2 * DEC * d);
  const T = (v0 - vArr) / DEC;
  return { vx: ((tx - fx) / d) * v0, vy: 0, vz: ((tz - fz) / d) * v0, T, speed: v0 };
}
/** Vzduchem: z (fx, y0, fz) do (tx, yT, tz) přesně za čas T. */
export function airKick(fx, y0, fz, tx, yT, tz, T) {
  const vx = (tx - fx) / T; const vz = (tz - fz) / T;
  const vy = (yT - y0 + 0.5 * G * T * T) / T;
  return { vx, vy, vz, T, speed: Math.sqrt(vx * vx + vy * vy + vz * vz) };
}
/** Poloha míče v čase t po výkopu (jen let vzduchem, před dopadem). */
export const airAt = (b0, v, t) => ({ x: b0.x + v.vx * t, y: b0.y + v.vy * t - 0.5 * G * t * t, z: b0.z + v.vz * t });
/** Poloha přízemního míče v čase t. */
export function groundAt(b0, v, t) {
  const s = hyp(v.vx, v.vz);
  if (s < 1e-6) return { x: b0.x, y: 0, z: b0.z };
  const tt = Math.min(t, s / DEC);
  const dist = s * tt - 0.5 * DEC * tt * tt;
  return { x: b0.x + (v.vx / s) * dist, y: 0, z: b0.z + (v.vz / s) * dist };
}

/**
 * Jeden krok volného míče. W.bi drží vnitřní stav: inNet (±1), out, plane (háček na průlet rovinou x),
 * noGoal (průlet brankovou čárou se nepočítá jako gól – mimo/tyč/zákrok).
 */
export function stepFreeBall(W, h) {
  const B = W.S.ball; const bi = W.bi;
  const px = B.x; const py = B.y; const pz = B.z;
  if (bi.inNet) {
    const k = Math.exp(-6 * h);
    B.vx *= k; B.vz *= k;
    B.x += B.vx * h; B.z += B.vz * h;
    B.y += B.vy * h - 0.5 * G * h * h; B.vy -= G * h;
    if (B.y <= 0) { B.y = 0; B.vy = B.vy < -1.2 ? -B.vy * 0.35 : 0; }
    const s = bi.inNet; const back = s * (HL + NET_D - 0.15);
    if (s * B.x > s * back) { B.x = back; B.vx = -B.vx * 0.15; }
    if (Math.abs(B.z) > GOAL_HW - 0.15) { B.z = Math.sign(B.z) * (GOAL_HW - 0.15); B.vz = -B.vz * 0.2; }
    if (B.y > GOAL_H - 0.15) { B.y = GOAL_H - 0.15; B.vy = Math.min(0, B.vy); }
    return;
  }
  if (bi.curl) { if (W.S.t > bi.curl.until || B.owner) bi.curl = null; else B.vz += bi.curl.az * h; }
  if (B.y > 1e-4 || B.vy > 1e-3) {
    B.x += B.vx * h; B.z += B.vz * h;
    B.y += B.vy * h - 0.5 * G * h * h; B.vy -= G * h;
    if (B.y <= 0) {
      B.y = 0;
      if (B.vy < -1.6) { B.vy = -B.vy * 0.48; B.vx *= 0.78; B.vz *= 0.78; } else B.vy = 0;
    }
  } else {
    B.y = 0; B.vy = 0;
    const s = hyp(B.vx, B.vz);
    if (s < 1e-3) { B.vx = 0; B.vz = 0; } else {
      const out = Math.abs(B.x) > HL || Math.abs(B.z) > HW;
      const dec = out ? DEC_OUT : DEC;
      let dist; let s2;
      if (s <= dec * h) { dist = (s * s) / (2 * dec); s2 = 0; } else { dist = s * h - 0.5 * dec * h * h; s2 = s - dec * h; }
      const ux = B.vx / s; const uz = B.vz / s;
      B.x += ux * dist; B.z += uz * dist;
      B.vx = ux * s2; B.vz = uz * s2;
    }
  }
  // háček: průlet svislou rovinou x = plane.x (zákrok brankáře, tyč)
  if (bi.plane) {
    const xp = bi.plane.x;
    if ((px - xp) * (B.x - xp) <= 0 && px !== B.x) {
      const t = (xp - px) / (B.x - px);
      const hit = { x: xp, y: py + (B.y - py) * t, z: pz + (B.z - pz) * t };
      const fn = bi.plane.fn; bi.plane = null;
      fn(W, hit);
      return;
    }
  }
  // branková čára
  if (!bi.out && Math.abs(px) <= HL && Math.abs(B.x) > HL) {
    const s = Math.sign(B.x);
    const t = (s * HL - px) / (B.x - px);
    const zc = pz + (B.z - pz) * t; const yc = py + (B.y - py) * t;
    if (!bi.noGoal && Math.abs(zc) < GOAL_HW - BALL_R && yc < GOAL_H - BALL_R) {
      bi.inNet = s;
      W.onGoalLine && W.onGoalLine(W, { x: s * HL, y: yc, z: zc, inNet: true });
    } else {
      bi.out = { type: 'goalline', end: s, x: s * HL, z: clamp(zc, -HW, HW), t: W.S.t };
      W.onOut && W.onOut(W, bi.out);
    }
  } else if (!bi.out && Math.abs(pz) <= HW && Math.abs(B.z) > HW) {
    const s = Math.sign(B.z);
    const t = (s * HW - pz) / (B.z - pz);
    bi.out = { type: 'touch', x: clamp(px + (B.x - px) * t, -HL + 1, HL - 1), z: s * HW, t: W.S.t };
    W.onOut && W.onOut(W, bi.out);
  }
  // reklamní panely
  if (Math.abs(B.x) > BOARD_X) { B.x = Math.sign(B.x) * BOARD_X; B.vx = -B.vx * 0.2; B.vz *= 0.5; }
  if (Math.abs(B.z) > BOARD_Z) { B.z = Math.sign(B.z) * BOARD_Z; B.vz = -B.vz * 0.2; B.vx *= 0.5; }
}
