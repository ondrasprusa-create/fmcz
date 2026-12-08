// Rozestavení týmů: formace + fáze hry (v držení / bez míče), výška a šíře bloku z taktiky,
// ofsajdová linie, presink 1–2 nejbližších, krytí, nabídky k přihrávce, náběhy, brankář, standardní situace.
import { breaking } from './port.js';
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
    // obrana: úkoly se rozdělují jen občas a hráč si svůj drží, aby nepobíhal mezi dvěma cíli
    const owner = B.owner && W.A[B.owner];
    const opp = owner && owner.side !== side ? owner : null;
    const oppList = agentsOf(W, other(side));
    const jobs = !inPoss && W.poss ? defJobs(W, side, list, oppList, opp) : (W.jobs[side] = null);
    W.press[side] = jobs ? [jobs.first, jobs.cover].filter(Boolean) : [];
    W.support[side] = owner && owner.side === side
      ? list.filter((a) => a !== owner && a.slot !== 'BR').map((a) => ({ id: a.P.id, dd: hyp(a.P.x - owner.P.x, a.P.z - owner.P.z) })).filter((c) => c.dd < 30).sort((p, q) => p.dd - q.dd).slice(0, 2).map((c) => c.id)
      : [];
    const offL = inPoss ? offLine(W, side) : 0;
    for (const a of list) {
      if (a.leaving) continue;
      const me = uL(a);
      let tgt; let urg;
      if (a.slot === 'BR') {
        tgt = gkUL(W, a, inPoss, bu, bl); const up = (W.gkUp && W.gkUp.id === a.P.id) || W.gkBack === a.P.id;
        if (W.gkBack === a.P.id && me.u < -HL + 18) W.gkBack = null;
        urg = up && me.u > -HL + 18 ? (inPoss && W.gkBack !== a.P.id ? 1 : 0.7) : 0.55; // brankář z vápna soupeře běží zpět (přes celé hřiště už jen klusem)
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
          if (breaking(W, side) && !run && a.slot !== 'OBR') { tgt.u += a.slot === 'ÚTO' ? 14 : 9; urg = 0.92; } // po zisku míče se vyráží
          if (!(run && run.off)) tgt.u = Math.min(tgt.u, Math.max(offL - 1.3, bu - 0.3));
        } else {
          ({ tgt, urg } = defTarget(W, a, jobs, tgt, urg, me));
          // na protiútok se čeká: útočníci se nevracejí a drží se u poslední řady soupeře
          // bez protiútoků se útočníci vracejí pomáhat
          if (a.slot === 'ÚTO' && jobs && jobs.first !== a.P.id) { tgt = W.tacs[side].counter ? { u: Math.max(tgt.u, Math.min(16, offLine(W, side) - 2)), l: tgt.l } : { u: Math.min(tgt.u, bu + 9), l: tgt.l }; urg = 0.5; }
          // plynulý přechod na nový cíl, aby hráč neškubal
          const dt = S.t - (a.defT ?? -9); a.defT = S.t;
          if (dt < 0.3 && !(jobs && jobs.first === a.P.id)) { const k = 1 - Math.exp(-dt / 0.3); tgt = { u: lerp(a.defU, tgt.u, k), l: lerp(a.defL, tgt.l, k) }; }
          a.defU = tgt.u; a.defL = tgt.l;
        }
      }
      setUL(a, clamp(tgt.u, -HL + 0.6, HL - 0.8), clamp(tgt.l, -HW + 0.8, HW - 0.8), urg);
      // nositel míče bez pokynu: veze míč do volného prostoru, jinak si ho kryje
      if (owner === a) ownerDefault(W, a, oppList);
    }
  }
  // bránící spoluhráči nestojí jeden v druhém
  for (const side of ['home', 'away']) {
    if (!W.jobs[side] || sp) continue;
    const L = agentsOf(W, side).filter((x) => x.slot !== 'BR' && x.P.id !== W.jobs[side].first);
    L.forEach((x, i) => L.slice(i + 1).forEach((y) => {
      const dz = y.tz - x.tz;
      if (Math.abs(y.tx - x.tx) < 2.5 && Math.abs(dz) < 2.5) { const k = ((2.5 - Math.abs(dz)) / 2) * (Math.sign(dz) || 1); x.tz -= k; y.tz += k; }
    }));
  }
  // volný míč (odraz od tyče, vyražená střela, dorážka): hra běží dál, nikdo nestojí
  if (!sp && !B.owner && !W.poss && W.shotT != null && S.t - W.shotT < 8 && !W.bi.out && !W.bi.inNet && !(S.celeb && S.t < S.celeb.until)) looseBall(W);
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

/** Volný míč po střele: nejbližší z obou týmů ho dobíhají, útočníci dotahují na dorážku do vápna,
    obránci se stahují mezi míč a branku a ostatní se zvednou z klusu. Kdo míč opravdu získá, určuje plánovač. */
function looseBall(W) {
  const S = W.S; const B = S.ball;
  const sp = Math.min(hyp(B.vx, B.vz), 30);
  const tl = clamp(sp / 12, 0.25, 0.8);
  const pred = { x: clamp(B.x + B.vx * tl, -HL + 0.5, HL - 0.5), z: clamp(B.z + B.vz * tl, -HW + 0.5, HW - 0.5) };
  const att = S.attack || W.bi.lastSide;
  for (const side of ['home', 'away']) {
    const d = dirOf(side);
    const bu = pred.x * d; const bl = pred.z * d;
    const free = agentsOf(W, side).filter((a) => a.slot !== 'BR' && !a.leaving && !(a.down && S.t < a.down));
    const byDist = free.map((a) => ({ a, dd: hyp(a.P.x - pred.x, a.P.z - pred.z) })).sort((p, q) => p.dd - q.dd);
    const chasers = byDist.slice(0, 2).filter((c, i) => c.dd < (i === 0 ? 30 : 16));
    chasers.forEach((c, i) => {
      // útočící tým se k míči jen dotáhne (o míči rozhoduje plánovač), bránící ho jde odkopnout nebo zpracovat;
      // druhý dobíhající jde kousek vedle (dorážka / jištění)
      let u = bu; let l = bl;
      if (side === att) { const me = uL(c.a); const D = hyp(me.u - bu, me.l - bl) || 1; const k = Math.min(1.9, D) / D; u = bu + (me.u - bu) * k; l = bl + (me.l - bl) * k; }
      if (i) { u -= side === att ? 2.2 : -2.2; l += Math.sign(c.a.P.z * d - bl || 1) * 1.5; }
      setUL(c.a, clamp(u, -HL + 0.6, HL - 0.8), clamp(l, -HW + 0.8, HW - 0.8), i === 0 ? 1 : 0.9);
    });
    const busy = new Set(chasers.map((c) => c.a));
    for (const a of free) {
      if (busy.has(a)) continue;
      const me = uL(a);
      if (side === att) {
        // útočníci a záložníci blízko vápna dotahují na dorážku
        if (bu > HL - 34 && (a.slot === 'ÚTO' || (a.slot !== 'OBR' && me.u > HL - 40))) {
          const u = Math.max(a.tx * d, HL - (a.slot === 'ÚTO' ? 9 : 17)); const l = lerp(a.tz * d, bl, 0.35);
          setUL(a, clamp(u, -HL + 0.6, HL - 6), clamp(l, -HW + 0.8, HW - 0.8), 0.85);
        } else a.urg = Math.max(a.urg, 0.6);
      } else {
        // bránící tým se vrací mezi míč a svou branku
        const back = bu < -HL + 34;
        if (back && a.slot !== 'ÚTO') {
          const u = Math.min(a.tx * d, lerp(me.u, bu - 3, 0.5)); const l = lerp(a.tz * d, bl, 0.3);
          setUL(a, clamp(u, -HL + 0.6, HL - 0.8), clamp(l, -HW + 0.8, HW - 0.8), 0.85);
        } else a.urg = Math.max(a.urg, 0.6);
      }
    }
  }
}

/** Rozdělení obranných úkolů: kdo napadá míč, kdo ho jistí a kdo hlídá kterého útočníka. */
function defJobs(W, side, list, oppList, opp) {
  const S = W.S; const d = dirOf(side); const old = W.jobs[side];
  const ref = opp ? opp.P : (W.bi.dest || S.ball);
  const ru = ref.x * d; const rl = ref.z * d;
  if (old && S.t < old.until && W.A[old.first] && !W.A[old.first].leaving) { old.ru = ru; old.rl = rl; return old; }
  const tac = W.tacs[side];
  const free = list.filter((a) => a.slot !== 'BR' && !a.down && !a.leaving);
  const pick = (arr, cost) => arr.map((a) => ({ a, c: cost(a) })).sort((p, q) => p.c - q.c)[0]?.a;
  const toGoal = (m) => { const D = hyp(ru + HL, rl) || 1; return { u: ru - ((ru + HL) / D) * Math.min(m, D * 0.6), l: rl - (rl / D) * Math.min(m, D * 0.6) }; };
  const dist = (a, p) => hyp(a.P.x * d - p.u, a.P.z * d - p.l);
  // poslední dva obránci vystupují neradi, hráč už za míčem má přednost
  const last = free.filter((a) => a.slot === 'OBR').sort((p, q) => (p.P.x - q.P.x) * d).slice(0, 2);
  const c1 = toGoal(2);
  const first = pick(free, (a) => dist(a, c1) + (a.P.x * d > ru + 1 ? 5 : 0) + (last.includes(a) && ru > -32 ? 7 : 0) - (old && old.first === a.P.id ? 4 : 0));
  const rest = free.filter((a) => a !== first);
  const c2 = toGoal(8);
  const cover = tac.press > 35 || ru < 0 ? pick(rest, (a) => dist(a, c2) + (last.includes(a) && ru > -32 ? 5 : 0) - (old && old.cover === a.P.id ? 4 : 0)) : null;
  // osobní hlídání od nejnebezpečnějšího útočníka (nejblíž naší brance)
  const mark = {};
  let pool = rest.filter((a) => a !== cover && (a.slot === 'OBR' || (a.slot === 'ZÁL' && ru < -18)));
  oppList.filter((o) => o !== opp && o.slot !== 'BR' && !(W.runs[o.P.id] && W.runs[o.P.id].off) && o.P.x * d < Math.min(6, ru + 14)).sort((p, q) => (p.P.x - q.P.x) * d).forEach((o) => {
    const m = pick(pool, (a) => hyp(a.P.x - o.P.x, a.P.z - o.P.z) + (a.slot === 'OBR' ? 0 : 4) - (old && old.mark[a.P.id] === o.P.id ? 5 : 0));
    if (m && hyp(m.P.x - o.P.x, m.P.z - o.P.z) < 16) { mark[m.P.id] = o.P.id; pool = pool.filter((a) => a !== m); }
  });
  W.jobs[side] = { first: first && first.P.id, cover: cover && cover.P.id, mark, ru, rl, until: S.t + 0.6 };
  return W.jobs[side];
}

/** Cíl bránícího hráče podle jeho úkolu. Vše se drží na spojnici s vlastní brankou. */
function defTarget(W, a, jobs, shape, shapeUrg, me) {
  if (!jobs) return { tgt: shape, urg: shapeUrg };
  const id = a.P.id; const { ru, rl } = jobs; const D = hyp(ru + HL, rl) || 1;
  const between = (m) => { const k = Math.min(m, D * 0.6) / D; return { u: ru - (ru + HL) * k, l: rl - rl * k }; };
  // rozběhnutý hráč s míčem: kdo je před ním, couvá včas, ne až když je předběhnutý
  const car = W.S.ball.owner && W.A[W.S.ball.owner]; const vu = car && car.side !== a.side ? Math.max(0, -car.P.vx * a.d) : 0;
  const run = clamp((vu - 2) / 3, 0, 1);
  const behind = me.u > ru - 0.5 - vu * 0.9;
  const late = W.beaten && W.beaten.ids.includes(id) && W.S.t < W.beaten.until ? 0.45 : 1;
  const T = W.tacs[a.side]; const press = T.press; const hard = T.tackle === 'tvrde' ? 1 : T.tackle === 'mirne' ? -1 : 0;
  const calm = clamp((ru + 25) / 20, 0, 1); // dál od vlastní branky rozhoduje presink, u vápna se napadá vždy
  if (id === jobs.first) { // zpomaluje hráče s míčem, stojí mu na vnitřní straně a nechává mu cestu ven
    const p = between(Math.max(1.1, lerp(2.4, 9 - press * 0.08, calm) - hard * 0.7)); const inner = -Math.sign(rl || 1) * 1.5;
    return { tgt: { u: p.u, l: p.l + inner }, urg: (behind ? 0.95 : Math.max(0.3 + press * 0.007, 0.75 * run)) * late };
  }
  if (id === jobs.cover) return { tgt: between(lerp(8, 15 - press * 0.12, calm)), urg: (behind ? 0.95 : Math.max(0.55, 0.75 * run)) * late };
  const obr = a.slot === 'OBR';
  // společná linie: kus za míčem, u vápna se zastaví a neustupuje až do brány
  const trap = !!T.trap; const step = trap && W.kick && W.A[W.kick.by] && W.A[W.kick.by].side !== a.side ? 3.5 : 0; // past: při přihrávce soupeře celá řada vystoupí
  const lineU = step + clamp(ru - (trap ? 6 : 9), Math.min(-38, Math.max(ru - 3, -HL + 6)), -4 + (trap ? 5 : 0) + (W.tacs[a.side].line - 50) * 0.3);
  // vysoká obrana nechala za sebou prostor: linie neustupuje, dokud za ni nejde míč
  if (obr && W.high && W.high.side === a.side && W.S.t < W.high.until) return { tgt: { u: clamp(ru - 4, -24, -10), l: lerp(shape.l, rl, 0.2) }, urg: 0.6 };
  // vysoký presink: celý tým se stahuje k míči, nízký: zalezlý blok
  if (!obr && shape && calm > 0) { const k = (press - 50) / 50; shape = k > 0 ? { u: lerp(shape.u, ru - 4, 0.45 * k * calm), l: lerp(shape.l, rl, 0.4 * k * calm) } : { u: shape.u + k * 8 * calm, l: shape.l }; shapeUrg = Math.max(shapeUrg, 0.4 + Math.max(0, k) * 0.4); }
  let tgt = obr ? { u: lineU, l: lerp(shape.l, rl, 0.2) } : shape;
  let urg = shapeUrg;
  const o = W.A[jobs.mark[id]];
  if (o) {
    const ou = o.P.x * a.d; const ol = o.P.z * a.d;
    const danger = clamp((-ru - 8) / 22, 0, 1); // čím blíž naší brance, tím těsněji
    const m = { u: Math.max(ou - 2.4, -HL + 4), l: ol + clamp(rl - ol, -1.2, 1.2) };
    tgt = { u: lerp(tgt.u, m.u, obr ? (trap ? 0 : 0.2 + 0.5 * danger) : 0.35 * danger), l: lerp(tgt.l, m.l, 0.35 + 0.4 * danger) };
    urg = Math.max(urg, 0.5 + 0.35 * danger);
  }
  if (trap && obr) return { tgt: { u: Math.min(lineU, Math.max(ru - 3 - vu * 0.6, -38)), l: tgt.l }, urg: Math.max(urg, 0.8) * late }; // celá řada ve stejné výšce
  if (behind && ru < 8 && a.slot !== 'ÚTO') { tgt = { u: Math.min(tgt.u, Math.max(ru - 4 - vu, -HL + 6)), l: tgt.l }; urg = Math.max(urg, obr ? 0.95 : 0.88); }
  return { tgt, urg: urg * late };
}

function ownerDefault(W, a, oppList) {
  const d = a.d; const u = a.P.x * d; const l = a.P.z * d;
  let near = 99;
  for (const o of oppList) {
    const du = o.P.x * d - u; const dl = o.P.z * d - l;
    if (du > -1 && du < 9 && Math.abs(dl) < 6) near = Math.min(near, hyp(du, dl));
  }
  if (W.S.done) setUL(a, u, l, 0); // fáze doběhla (pauza / čekání na další minutu): jen si drží míč
  else if (near > (breaking(W, a.side) ? 4 : 7) && u < HL - 18) setUL(a, u + 5, l + (a.tz * d - l) * 0.15, breaking(W, a.side) ? 0.66 : 0.42);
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
const SP_START = { predni: [9, 5], stred: [10, 0], zadni: [10, -6], penalta: [15, 0], hranice: [20, 0] }; // odkud hráč nabíhá: metry od brány a strana kopu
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
      const tgt = sp.tgt && list.find((a) => a.P.id === sp.tgt); const z0 = SP_START[sp.zone];
      if (tgt && tgt !== taker && z0) put(tgt, HL - z0[0], z0[1] * s);
      if (sp.short) { const n = outf.filter((a) => a !== tgt && !back.includes(a)).sort((p, q) => hyp(p.P.x * d - bu, p.P.z * d - bl) - hyp(q.P.x * d - bu, q.P.z * d - bl))[0]; if (n) put(n, bu - 8, bl - s * 8); }
      const gk = list.find((a) => a.slot === 'BR'); if (gk) { if (W.gkUp && W.gkUp.id === gk.P.id) put(gk, HL - 8, -1.5 * s, 1); else put(gk, -HL + 14, 0, 0.45); } // prohráváme: brankář jde do vápna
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
  if (sp.type === 'free' && sp.kind) { // nebezpečný přímý kop: zeď, vápno plné hráčů, dva vzadu
    const boxL = [-3, 3, -6.5, 6.5, 0, 10, -10, 8]; const s = Math.sign(bl) || 1;
    const outf = list.filter((a) => a.slot !== 'BR' && a !== taker).sort((p, q) => p.depth - q.depth);
    if (att) {
      outf.slice(0, 2).forEach((a, k) => put(a, 2 + k * 5, k ? 12 : -12));
      outf.slice(2).reverse().forEach((a, k) => (k < 6 ? put(a, HL - 14, boxL[k] + 1.2) : put(a, HL - 27, (k % 2 ? 1 : -1) * 12)));
      const tgt = sp.tgt && list.find((a) => a.P.id === sp.tgt); const z0 = SP_START[sp.zone];
      if (tgt && tgt !== taker) { if (sp.kind === 'short') put(tgt, bu - 1, bl - s * 4); else if (z0) put(tgt, HL - Math.max(13.5, z0[0]), z0[1] * s); }
      if (taker) put(taker, bu - 1.1, bl, 0.6);
    } else { // bu, bl jsou v souřadnicích bránícího týmu, jeho branka je na -HL
      const D = hyp(bu + HL, bl); const nx = -(bu + HL) / D; const nl = -bl / D; const n = sp.kind === 'cross' ? 2 : 4;
      const wall = outf.slice(-n); W.wall = wall.map((a) => a.P.id); const rest = outf.slice(0, -n);
      wall.forEach((a, k) => { const o = (k - (n - 1) / 2) * 0.75 - s * 0.9; put(a, bu + nx * 9.4 - nl * o, bl + nl * 9.4 + nx * o); });
      rest.forEach((a, k) => put(a, -HL + 12.5, boxL[k] ?? 12));
    }
    const gk = list.find((a) => a.slot === 'BR'); if (gk) { if (att && W.gkUp && W.gkUp.id === gk.P.id) put(gk, HL - 12, 2, 1); else if (att) put(gk, -HL + 14, 0, 0.45); else put(gk, -HL + 1.2, -0.9 * s, 0.5); }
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
