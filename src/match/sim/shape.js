// Rozestavení týmů: formace + fáze hry (v držení / bez míče), výška a šíře bloku z taktiky,
// ofsajdová linie, presink 1–2 nejbližších, krytí, nabídky k přihrávce, náběhy, brankář, standardní situace.
import { HL, HW, BOX_D, CIRCLE, PEN_D, clamp, hyp, lerp, other, dirOf } from './pitch.js';

export const agentsOf = (W, side) => Object.values(W.A).filter((a) => a.side === side && !a.leaving);
export const gkOf = (W, side) => agentsOf(W, side).find((a) => a.slot === 'BR') || null;
const uL = (a) => ({ u: a.P.x * a.d, l: a.P.z * a.d });

/** Ofsajdová linie pro útočící tým `side` v jeho souřadnicích u: předposlední hráč soupeře (nejméně půlka). */
export function offLine(W, side) {
  const d = dirOf(side);
  const us = agentsOf(W, other(side)).map((a) => a.P.x * d).sort((p, q) => q - p);
  const second = us.length >= 2 ? us[1] : us.length ? us[0] : 0;
  return Math.max(0, second);
}
/** Je hráč v ofsajdové pozici (v okamžiku přihrávky)? */
export function isOffside(W, id, margin = 0) {
  const a = W.A[id];
  if (!a) return false;
  const u = a.P.x * a.d;
  if (u <= -margin) return false;
  const bu = W.S.ball.x * a.d;
  return u > Math.max(offLine(W, a.side), bu) + 0.05 - margin;
}

function kickoffUL(a, tac) {
  const u = (5 + a.depth * 50 - 50) * 1.05;
  const l = a.latM * (0.82 + tac.width / 280);
  return { u: Math.min(u, -0.8), l };
}

/** Výchozí cíl hráče podle tvaru týmu (týmové souřadnice). */
function shapeUL(W, a, inPoss, bu, bl) {
  const tac = W.tacs[a.side];
  const rel = clamp((a.depth - 0.3) / 0.55, -0.15, 1.15);
  let u; let l;
  if (inPoss) {
    const back = clamp(bu - 24 + (tac.line - 50) * 0.12, -36, 10);
    const len = 39 + (tac.tempo - 50) * 0.06;
    u = back + rel * len;
    const wf = 0.94 + (tac.width - 50) / 170;
    l = a.latM * wf * 1.08 + bl * 0.2;
  } else {
    const lineMax = -4 + (tac.line - 50) * 0.3;
    const back = clamp(bu - 13, -39, lineMax);
    u = back + rel * 32;
    l = a.latM * 0.74 + bl * 0.45;
  }
  // jemný pohyb, aby nikdo nestál jako socha
  const t = W.S.t;
  u += Math.sin(t / 2.1 + a.phase) * 1.1;
  l += Math.cos(t / 2.7 + a.phase * 1.3) * 1.0;
  return { u: clamp(u, -HL + 3, HL - 2), l: clamp(l, -HW + 1.5, HW - 1.5) };
}

function gkUL(W, a, inPoss, bu, bl) {
  const vx = bu + HL; const vz = bl;
  const L = Math.max(0.5, hyp(vx, vz));
  const depth = clamp(1.4 + (L - 9) * 0.3, 1.4, inPoss ? 17 : 14);
  const lat = clamp((vz / L) * depth, -(3 + depth * 0.3), 3 + depth * 0.3);
  return { u: -HL + Math.max(0.8, (Math.abs(vx) / L) * depth), l: lat };
}

function setTarget(a, x, z, urg) { a.tx = x; a.tz = z; a.urg = urg; }
function setUL(a, u, l, urg) { setTarget(a, u * a.d, l * a.d, urg); }

/** Hlavní výpočet cílů všech hráčů pro tento krok. */
export function computeTargets(W) {
  const S = W.S; const B = S.ball;
  const sp = W.setpiece;
  for (const side of ['home', 'away']) {
    const list = agentsOf(W, side);
    const d = dirOf(side);
    const bu = B.x * d; const bl = B.z * d;
    const inPoss = W.poss === side;
    if (sp) { setpieceTargets(W, side, list, sp); continue; }
    // presink
    const owner = B.owner && W.A[B.owner];
    const opp = owner && owner.side !== side ? owner : null;
    let pressers = [];
    if (!inPoss && W.poss) {
      const tac = W.tacs[side];
      const n = tac.press >= 65 ? 2 : tac.press <= 35 ? 1 : (bu > -5 ? 2 : 1);
      const ref = opp ? opp.P : (W.bi.dest || B);
      const cand = list.filter((a) => a.slot !== 'BR' && !a.down).map((a) => ({ a, dd: hyp(a.P.x - ref.x, a.P.z - ref.z) - (W.press[side].includes(a.P.id) ? 3 : 0) }));
      cand.sort((p, q) => p.dd - q.dd);
      // poslední dva obránci k míči nevystupují, dokud ho nemají na dosah
      const last = bu > -36 ? cand.filter((c) => c.a.slot === 'OBR').sort((p, q) => p.a.P.x * d - q.a.P.x * d).slice(0, 2) : [];
      pressers = cand.filter((c) => !last.includes(c) || c.dd < 4).slice(0, n).map((c) => c.a.P.id);
      W.press[side] = pressers;
    } else W.press[side] = [];
    W.support[side] = owner && owner.side === side
      ? list.filter((a) => a !== owner && a.slot !== 'BR').map((a) => ({ id: a.P.id, dd: hyp(a.P.x - owner.P.x, a.P.z - owner.P.z) })).filter((c) => c.dd < 30).sort((p, q) => p.dd - q.dd).slice(0, 2).map((c) => c.id)
      : [];
    const offL = inPoss ? offLine(W, side) : 0;
    const oppList = agentsOf(W, other(side));
    const lineU = clamp(bu - 13, -40, -4 + (W.tacs[side].line - 50) * 0.3); // společná linie obránců
    for (const a of list) {
      if (a.leaving) continue;
      const me = uL(a);
      let tgt; let urg;
      if (a.slot === 'BR') {
        tgt = gkUL(W, a, inPoss, bu, bl); urg = 0.55;
      } else {
        tgt = shapeUL(W, a, inPoss, bu, bl);
        urg = 0.3 + 0.45 * clamp(hyp(tgt.u - me.u, tgt.l - me.l) / 14, 0, 1);
        if (inPoss) {
          // náběhy útočníků na hranu ofsajdu, občas zpětný pohyb k míči
          if (a.slot === 'ÚTO' && bu > -20) {
            const check = Math.sin(S.t / 2.4 + a.phase) > 0.55 ? 6 : 0;
            tgt.u = Math.max(tgt.u, offL - 1 - check);
          }
          const run = W.runs[a.P.id];
          if (run) { tgt = { u: run.uLine !== undefined ? Math.min(HL - 3, offL + run.uLine) : run.u, l: run.l }; urg = run.urg ?? 0.75; }
          // nabídka k přihrávce – dva nejbližší spoluhráči hledají volné místo
          if (owner && owner.side === side && owner !== a && !run && W.support[side].includes(a.P.id)) {
            if (!a.spt || S.t > a.sptT) { a.spt = supportPoint(W, a, owner, tgt, oppList); a.sptT = S.t + 0.8 + W.rng() * 0.4; }
            tgt = { u: lerp(tgt.u, a.spt.u, 0.65), l: lerp(tgt.l, a.spt.l, 0.65) };
          }
          if (!(run && run.off)) tgt.u = Math.min(tgt.u, Math.max(offL - 1.3, bu - 0.3));
        } else {
          const pi = pressers.indexOf(a.P.id);
          if (pi >= 0) {
            const ref = opp ? uL(opp) : W.bi.dest ? { u: W.bi.dest.x * d, l: W.bi.dest.z * d } : { u: bu, l: bl };
            const tac = W.tacs[side];
            if (pi === 0) { tgt = { u: ref.u - 1.7, l: ref.l * 0.97 }; urg = 0.5 + tac.press / 220; } else { tgt = { u: ref.u - 7, l: ref.l * 0.8 }; urg = 0.55; }
          } else {
            // krytí: posun k nejbližšímu soupeři v zóně, vždy na straně vlastní branky
            let best = null; let bd = 11;
            for (const o of oppList) {
              const ou = o.P.x * d; const ol = o.P.z * d;
              const dd = hyp(ou - tgt.u, ol - tgt.l);
              if (dd < bd) { bd = dd; best = { u: ou - 1.6, l: ol }; }
            }
            if (best) tgt = { u: lerp(tgt.u, best.u, 0.32), l: lerp(tgt.l, best.l, 0.32) };
            if (a.slot === 'OBR') tgt = { u: lineU, l: bu < 0 ? lerp(tgt.l, bl, 0.25) : tgt.l };
            // míč za zády: návrat mezi míč a branku (rychlosti laděné na 10–15 % střel bez obránce, viz tools/sim_check.mjs)
            const obr = a.slot === 'OBR';
            if (me.u > bu - 1 && bu < 8 && (obr || a.slot === 'ZÁL')) {
              tgt = { u: Math.max(lerp(bu, -HL, obr ? 0.45 : 0.25), -HL + 6), l: lerp(bl, 0, obr ? 0.45 : 0.25) + a.latM * (obr ? 0.22 : 0.4) };
              urg = obr ? 0.9 : 0.75;
            }
          }
        }
      }
      setUL(a, clamp(tgt.u, -HL + 0.6, HL - 0.8), clamp(tgt.l, -HW + 0.8, HW - 0.8), urg);
      // nositel míče bez pokynu: veze míč do volného prostoru, jinak si ho kryje
      if (owner === a) ownerDefault(W, a, oppList);
    }
  }
  // pokyny plánovače mají přednost
  for (const id in W.ovr) {
    const a = W.A[id]; const o = W.ovr[id];
    if (a) { a.tx = o.x; a.tz = o.z; a.urg = o.urg ?? 1; if (o.face !== undefined) a.face = o.face; }
  }
  // nositel míče v otevřené hře nevyveze míč za čáru
  const own = B.owner && W.A[B.owner];
  if (own && !W.setpiece && !W.bi.held) { own.tx = clamp(own.tx, -HL + 1.2, HL - 1.2); own.tz = clamp(own.tz, -HW + 1.2, HW - 1.2); }
  for (const a of Object.values(W.A)) {
    if (a.leaving) { setTarget(a, a.P.x, Math.sign(a.P.z || -1) * (HW + 1.6), 0.45); }
    if (a.down && S.t < a.down) { setTarget(a, a.P.x, a.P.z, 0); }
  }
}

function ownerDefault(W, a, oppList) {
  const d = a.d; const u = a.P.x * d; const l = a.P.z * d;
  let near = 99;
  for (const o of oppList) {
    const du = o.P.x * d - u; const dl = o.P.z * d - l;
    if (du > -1 && du < 9 && Math.abs(dl) < 6) near = Math.min(near, hyp(du, dl));
  }
  if (W.S.done) setUL(a, u, l, 0); // fáze doběhla (pauza / čekání na další minutu): jen si drží míč
  else if (near > 7 && u < HL - 18) setUL(a, u + 5, l + (a.tz * d - l) * 0.15, 0.42);
  else setUL(a, u + 0.6, l, 0.12);
}

function supportPoint(W, a, owner, base, oppList) {
  const ou = owner.P.x * owner.d; const ol = owner.P.z * owner.d;
  let best = base; let bs = -1e9;
  const offL = offLine(W, a.side);
  for (const R of [10, 15]) {
    for (let ang = -100; ang <= 100; ang += 25) {
      const r = (ang * Math.PI) / 180;
      const u = clamp(ou + Math.cos(r) * R, -HL + 4, Math.min(HL - 4, Math.max(offL - 1, ou)));
      const l = clamp(ol + Math.sin(r) * R, -HW + 2, HW - 2);
      let open = 8;
      for (const o of oppList) open = Math.min(open, hyp(o.P.x * a.d - u, o.P.z * a.d - l));
      const s = open / 8 + 0.25 * Math.cos(r) - hyp(u - base.u, l - base.l) / 22;
      if (s > bs) { bs = s; best = { u, l }; }
    }
  }
  return best;
}

/* ---------- standardní situace ---------- */
function setpieceTargets(W, side, list, sp) {
  const d = dirOf(side);
  const tac = W.tacs[side];
  const att = sp.side === side; // tým, který rozehrává
  const bu = sp.x * d; const bl = sp.z * d;
  const urgFor = (a, u, l) => 0.35 + 0.4 * clamp(hyp(u - a.P.x * d, l - a.P.z * d) / 18, 0, 1);
  const put = (a, u, l, urg) => setUL(a, clamp(u, -HL - 1.5, HL + 1.5), clamp(l, -HW - 1.5, HW + 1.5), urg ?? urgFor(a, u, l));
  const taker = sp.taker && W.A[sp.taker];
  if (sp.type === 'kickoff') {
    list.forEach((a) => {
      let { u, l } = kickoffUL(a, tac);
      if (a.slot === 'BR') u = -HL + 4;
      if (!att || a !== taker) {
        const r = hyp(u, l);
        if (r < CIRCLE + 0.6 && !(att && a.P.id === sp.partner)) { const k = (CIRCLE + 0.6) / Math.max(0.1, r); u = Math.min(-0.8, u * k); l *= k; }
      }
      if (att && a.P.id === sp.partner) { u = -1.6; l = -5 * Math.sign(a.latM || 1); }
      if (att && a === taker) { u = -0.45; l = 0.25; }
      put(a, u, l, sp.walk ? 0.3 : undefined);
    });
    return;
  }
  if (sp.type === 'penalty') {
    // všichni mimo vápno a oblouk, střelec na rozběhu, brankář na čáře
    const atkSide = sp.side;
    const ad = dirOf(atkSide);
    let i = 0;
    const slotsL = [-14, 14, -9, 9, -17.5, 17.5, -11.5, 11.5, -6, 6, -15.5, 15.5, -3, 3, -19, 19, 0, -12.5, 12.5, -8, 8];
    Object.values(W.A).filter((a) => !a.leaving).sort((p, q) => (p.P.id < q.P.id ? -1 : 1)).forEach((a) => {
      if (a === taker) { setTarget(a, ad * (HL - PEN_D - 2.3), 0.4, 0.4); return; }
      if (a.slot === 'BR' && a.side !== atkSide) { setTarget(a, ad * (HL - 0.3), 0, 0.5); return; }
      if (a.slot === 'BR') { setTarget(a, -ad * (HL - 14), 0, 0.4); return; }
      const l = slotsL[i % slotsL.length]; i++;
      const u = Math.abs(l) < 9 ? HL - BOX_D - 4.2 : HL - BOX_D - 1.2;
      setTarget(a, ad * (u - (i % 2) * 1.2), l, 0.45);
    });
    return;
  }
  if (sp.type === 'corner') {
    const corn = att;
    const s = Math.sign(bl) || 1;
    const boxA = [[46.5, 0], [47.5, -3 * s], [45, 4 * s], [42, -2], [38, 6 * s], [35, -7 * s]];
    const boxD = [[-48, -2 * s], [-48, 2.5 * s], [-46.5, 6 * s], [-45, -1], [-44, 4 * s], [-42, -5 * s], [-47, -6 * s], [-40, 1], [-36, 8 * s]];
    const outf = list.filter((a) => a.slot !== 'BR' && a !== taker);
    if (corn) {
      const tall = [...outf].sort((p, q) => (q.P.h || 180) + (q.slot === 'ÚTO' ? 6 : 0) - (p.P.h || 180) - (p.slot === 'ÚTO' ? 6 : 0));
      const back = tall.filter((a) => a.slot === 'OBR').slice(-2);
      let k = 0;
      tall.forEach((a) => {
        if (back.includes(a)) { put(a, 4 + back.indexOf(a) * 6, (back.indexOf(a) ? 1 : -1) * 12); return; }
        const p = boxA[k++] || [33, (k % 2 ? 1 : -1) * 12];
        put(a, p[0], p[1]);
      });
      const gk = list.find((a) => a.slot === 'BR'); if (gk) put(gk, -HL + 14, 0, 0.45);
      if (taker) put(taker, bu - Math.sign(bu) * 1.0, bl - s * 0.8, 0.7);
    } else {
      const order = [...outf].sort((p, q) => p.depth - q.depth);
      order.forEach((a, k) => {
        const p = k < boxD.length ? boxD[k] : [-24 + (k - boxD.length) * 9, 0];
        put(a, p[0], p[1]);
      });
      const gk = list.find((a) => a.slot === 'BR'); if (gk) put(gk, -HL + 0.7, 0.6 * s, 0.5);
    }
    return;
  }
  // výkop od branky, aut, volný kop, držení brankářem
  const isGK = sp.type === 'goalkick';
  list.forEach((a) => {
    if (a === taker) {
      if (sp.type === 'throw') put(a, bu, bl, 0.6);
      else { const fu = isGK ? bu - 1.2 : bu - 1.1; put(a, fu, bl - Math.sign(bl || 1) * 0.3, 0.6); }
      return;
    }
    let t;
    if (a.slot === 'BR') t = gkUL(W, a, att, bu, bl);
    else t = shapeUL(W, a, att, bu, bl);
    if (att && isGK && a.slot === 'OBR' && Math.abs(a.latM) < 16) t = { u: -HL + 15, l: Math.sign(a.latM || 1) * 17 };
    if (!att) {
      if (isGK) t.u = Math.min(t.u, HL - BOX_D - 1.5); // soupeř mimo pokutové území
      // 9,15 m od míče
      const du = t.u - bu; const dl = t.l - bl; const r = hyp(du, dl);
      if (sp.type !== 'throw' && r < CIRCLE + 0.4) { const k = (CIRCLE + 0.4) / Math.max(0.1, r); t.u = bu + du * k; t.l = bl + dl * k; }
    }
    put(a, clamp(t.u, -HL + 0.6, HL - 0.8), clamp(t.l, -HW + 0.8, HW - 0.8));
  });
}

/** Jsou všichni zhruba na svých místech pro standardní situaci? */
export function setpieceReady(W, tol = 2.5) {
  for (const a of Object.values(W.A)) {
    if (a.leaving) continue;
    if (hyp(a.tx - a.P.x, a.tz - a.P.z) > tol) return false;
  }
  return true;
}
export { kickoffUL };
