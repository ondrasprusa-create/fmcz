// PitchSim – na rendereru nezávislá simulace dění na hřišti. Engine (simulateMinute) určuje, CO se v minutě stane;
// tahle simulace to věrohodně odehraje: hráči s omezenou rychlostí a zrychlením, míč s fyzikou, týmový tvar,
// presink, náběhy, brankář, standardky. API viz README.md.
import { HL, HW, clamp, hyp, lerp, wrapAng, other, dirOf, makeRng } from './pitch.js';
import { stepFreeBall } from './ball.js';
import { computeTargets, isOffside } from './shape.js';
import { chasePoint } from './decisions.js';
import { steer } from './agents.js';
import { tacOf, active, mTick, slotPositions, hudPing } from './port.js';
import { startPhase, startAsk, runPlan } from './planner.js';
import { kickoffUL, agentsOf } from './shape.js';

const SUB_H = 1 / 50; // max. délka vnitřního kroku (s simulačního času)

function lineupSig(m) {
  return ['home', 'away'].map((s) => {
    const T = m.teams[s]; const t = tacOf(T);
    return `${T.formation}:${t.line}:${t.width}:${active(T).map((e) => `${e.id}@${e.sx},${e.sy},${e.slot},${e.injured ? 1 : 0}`).join(';')}`;
  }).join('/');
}

function makeState(match) {
  return {
    t: 0, players: {},
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, kind: null },
    focus: null, celeb: null, cards: [], overlay: null, caption: null,
    shown: match.score ? { ...match.score } : { home: 0, away: 0 }, pending: null,
    netShake: null, attack: null, bigUntil: 0, done: true,
    tick: -1, minute: 0, possession: null, setpiece: null, cut: 0, scale: 1,
  };
}

export function createPitchSim(match, opts = {}) {
  const W = {
    S: makeState(match), A: {}, m: null, tk: -1, requested: -1, newPhase: false, sig: undefined,
    rng: opts.rng || makeRng(opts.seed ?? ((Math.random() * 2 ** 31) >>> 0)),
    bi: { target: null, dest: null, held: null, noCollect: false, noTrap: false, inNet: 0, out: null, plane: null, noGoal: false, lastTouch: null, lastSide: null, place: null, looseT: 0 },
    poss: null, setpiece: null, tacs: { home: tacOf(null), away: tacOf(null) }, runs: {}, ovr: {}, press: { home: [], away: [] }, jobs: { home: null, away: null }, support: { home: [], away: [] },
    kick: null, next: null, plan: null, redHold: new Set(), ownT: 0, scale: 1, slowNow: false,
    trace: opts.trace ? [] : null, initial: true,
  };
  W.onOut = onOut; W.onGoalLine = onGoalLine;
  W.log = (o) => { if (W.trace) W.trace.push({ t: W.S.t, tk: W.tk, ...o }); };
  W.receive = (id, how) => receive(W, id, how);
  W.startKick = (k) => startKick(W, k);
  W.setLeaving = (a) => setLeaving(W, a);
  sync(W, match);
  W.initial = false;
  const sim = {
    state: W.S,
    step: (dt, ctl) => step(W, dt, ctl || {}),
    sync: (m) => sync(W, m),
    party: (p) => startParty(W, typeof p === 'string' ? { side: p } : p),
    get trace() { return W.trace; },
    _world: W,
  };
  return sim;
}

/* ---------------- hráči ---------------- */
function agentInfo(a, e, sp) {
  const at = e.at || {};
  const pac = at.pac ?? clamp((e.ovr || 60) + 2, 30, 95);
  a.e = e; a.slot = e.slot; a.role = e.role || e.slot;
  a.sx = sp.sx; a.sy = sp.sy;
  a.depth = (100 - sp.sy) / 100 + (sp.extra ? 0.05 : 0);
  a.latM = (8 + sp.sx * 0.84 - 50) * 0.68;
  a.vmax = (7.15 + pac * 0.023) * (e.slot === 'BR' ? 0.92 : 1) * (e.injured ? 0.72 : 1);
  a.acc = 3.6 + pac * 0.014;
  Object.assign(a.P, { slot: e.slot, num: e.num ?? a.P.num, name: e.name, h: e.h || 182, ft: e.ft || 'P', nat: e.nat || 'CZE', injured: !!e.injured, lea: (e.at && e.at.lea) || 0, age: e.age || 0 });
}
function makeAgent(W, e, side, sp, spawn) {
  const P = { id: e.id, side, num: e.num ?? 0, slot: e.slot, name: e.name, h: 182, ft: 'P', nat: 'CZE', x: 0, z: 0, vx: 0, vz: 0, heading: side === 'home' ? 0 : Math.PI, speed: 0, action: null, injured: false, leaving: false };
  const a = { P, side, d: dirOf(side), phase: W.rng() * 6.28, tx: 0, tz: 0, urg: 0, face: undefined, leaving: false, down: 0, dive: false, spt: null, sptT: 0 };
  agentInfo(a, e, sp);
  if (spawn === 'kickoff') {
    const k = kickoffUL(a, W.tacs[side]);
    P.x = (a.slot === 'BR' ? -HL + 4 : k.u) * a.d; P.z = k.l * a.d;
  } else { P.x = -3 * a.d; P.z = -HW; P.heading = Math.PI / 2; }
  a.tx = P.x; a.tz = P.z;
  W.A[e.id] = a; W.S.players[e.id] = P;
  return a;
}

export function sync(W, m) {
  if (!m || !m.teams) return;
  W.m = m;
  const tk = mTick(m);
  if (tk !== W.tk && !W.newPhase) {
    W.newPhase = true;
    W.redHold = new Set(m.events.filter((e) => (e.tick ?? e.minute) === tk && e.kind === 'red').map((e) => e.p));
  }
  W.tacs = { home: tacOf(m.teams.home), away: tacOf(m.teams.away) };
  const sig = lineupSig(m);
  if (sig === W.sig) return;
  W.sig = sig;
  for (const side of ['home', 'away']) {
    const T = m.teams[side];
    const sp = slotPositions(T);
    const alive = new Set();
    active(T).forEach((e) => {
      alive.add(e.id);
      const a = W.A[e.id];
      if (!a) makeAgent(W, e, side, sp[e.id], W.initial ? 'kickoff' : 'bench');
      else { agentInfo(a, e, sp[e.id]); if (a.leaving && !e.sentOff) { a.leaving = false; a.P.leaving = false; } }
    });
    Object.values(W.A).forEach((a) => {
      if (a.side !== side || alive.has(a.P.id)) return;
      if (W.redHold.has(a.P.id)) return; // vyloučený odejde až po ukázání karty
      setLeaving(W, a);
    });
  }
}
export function setLeaving(W, a) {
  if (a.leaving) return;
  a.leaving = true; a.P.leaving = true; a.leaveT = W.S.t;
  if (W.S.ball.owner === a.P.id) dropBall(W);
  if (W.bi.target === a.P.id) W.bi.target = null;
}
function dropBall(W) {
  const B = W.S.ball;
  B.owner = null; W.bi.held = null;
  B.y = Math.min(B.y, 1.2);
}

/* Hráči neprocházejí jeden druhým: kdo je blíž než 0,6 m, ten se plynule odtlačí (jako SeparationBehavior v knihovně Yuka). */
const SEP = 0.6;
function separate(W, h) {
  const L = Object.values(W.A).filter((a) => !a.leaving && !(a.down && W.S.t < a.down)); const own = W.S.ball.owner;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const p = L[i].P; const q = L[j].P; const dx = p.x - q.x; const dz = p.z - q.z;
    if (Math.abs(dx) > SEP || Math.abs(dz) > SEP) continue;
    const d = hyp(dx, dz); if (d >= SEP) continue;
    const k = Math.min(0.5, h * 6) * (SEP - d); const ux = d > 1e-3 ? dx / d : 1; const uz = d > 1e-3 ? dz / d : 0;
    const wp = p.id === own ? 0.15 : q.id === own ? 0.85 : 0.5; // hráč s míčem skoro neuhne
    p.x += ux * k * wp * 2; p.z += uz * k * wp * 2; q.x -= ux * k * (1 - wp) * 2; q.z -= uz * k * (1 - wp) * 2;
  }
}

function moveAgent(W, a, h) {
  const P = a.P;
  if (a.down && W.S.t < a.down) { const k = Math.exp(-5 * h); P.vx *= k; P.vz *= k; P.x += P.vx * h; P.z += P.vz * h; P.speed = hyp(P.vx, P.vz); return; } // leží po faulu
  // s míčem u nohy je každý pomalejší než bez něj
  steer(P, a, a.tx, a.tz, W.S.ball.owner === P.id ? Math.min(a.urg, W.beaten && W.beaten.by === P.id && W.S.t < W.beaten.until ? 0.88 : 0.66) : a.urg, h);
  P.speed = hyp(P.vx, P.vz);
  const B = W.S.ball;
  let want = P.speed > 1.4 ? Math.atan2(P.vz, P.vx) : a.face !== undefined ? a.face : Math.atan2(B.z - P.z, B.x - P.x);
  if (B.owner === P.id && P.speed > 0.4) want = Math.atan2(P.vz, P.vx);
  if (P.action && (P.action.type === 'pass' || P.action.type === 'shot' || P.action.type === 'cross' || P.action.type === 'throw')) want = P.action.dir;
  if (P.action && (P.action.type === 'heel' || P.action.type === 'bicycle')) want = P.action.dir + Math.PI; // patička a nůžky: zády k bráně
  if (P.action && P.action.type === 'diveHeader') want = P.action.dir;
  const dh = wrapAng(want - P.heading);
  const turn = (P.speed > 5 ? 5 : 9) * h;
  P.heading = wrapAng(P.heading + clamp(dh, -turn, turn));
}

/* ---------------- míč ---------------- */
function startKick(W, k) {
  const a = W.A[k.by]; const P = a && a.P;
  const t = W.S.t;
  if (P) {
    const dir = k.dir !== undefined ? k.dir : P.heading;
    P.action = { type: k.type, t0: t, dur: k.dur ?? (k.wind + 0.38), dir, foot: k.foot || (P.ft === 'L' ? 'L' : 'R'), side: k.side || null, high: !!k.high };
  }
  W.kick = { ...k, at: t + (k.wind || 0) };
}
function releaseKick(W) {
  const k = W.kick; W.kick = null;
  const B = W.S.ball; const bi = W.bi;
  const a = W.A[k.by];
  const r = k.solve(W);
  if (!r) return;
  k.held = !!bi.held;
  B.owner = null; bi.held = null; bi.place = null;
  B.vx = r.vx; B.vy = r.vy; B.vz = r.vz;
  B.kind = r.kind || k.kind || 'pass';
  bi.target = r.to || null; bi.dest = r.dest || null; bi.noTrap = !!r.noTrap; W.crossTo = r.noTrap ? r.to : null; bi.arriveT = W.S.t + (r.T || 0);
  bi.noCollect = !!r.noCollect; bi.noGoal = r.noGoal ?? true; bi.out = null; bi.inNet = 0;
  bi.lastTouch = k.by; bi.lastSide = a ? a.side : bi.lastSide; bi.looseT = 0;
  if (a && a.P.action) a.P.action.dir = Math.atan2(r.vz, r.vx);
  if (W.setpiece && !k.keepSp) { W.setpiece = null; W.S.setpiece = null; }
  W.log({ e: 'kick', kind: B.kind, by: k.by, side: a && a.side, to: r.to || null, speed: Math.sqrt(r.vx * r.vx + r.vy * r.vy + r.vz * r.vz), x: B.x, z: B.z, offside: r.to && a && W.A[r.to] && W.A[r.to].side === a.side ? isOffside(W, r.to) : false, planOff: !!k.planOff, restart: k.restart || null, d: r.dest ? hyp(r.dest.x - B.x, r.dest.z - B.z) : null, y0: B.y, slot: a && a.slot, held: !!(k.held) });
  if (k.onRelease) k.onRelease(W, r);
}
function receive(W, id, how) {
  const a = W.A[id]; if (!a) return;
  const B = W.S.ball; const bi = W.bi;
  const fast = hyp(B.vx, B.vz) > 4;
  if (W.won && W.won.side !== a.side) W.won = { side: a.side, t: W.setpiece ? -99 : W.S.t }; else if (!W.won) W.won = { side: a.side, t: -99 };
  B.owner = id; bi.target = null; bi.dest = null; bi.noTrap = false; bi.out = null; bi.inNet = 0; bi.place = null; bi.plane = null; bi.held = how === 'hands' ? 'hands' : null; bi.noCollect = false; bi.noGoal = false;
  bi.lastTouch = id; bi.lastSide = a.side;
  W.poss = a.side; W.ownT = W.S.t;
  B.kind = how === 'hands' ? 'held' : 'dribble';
  if (fast && !a.P.action) a.P.action = { type: how === 'hands' ? 'catch' : 'trap', t0: W.S.t, dur: 0.4, dir: Math.atan2(-B.vz, -B.vx), foot: a.P.ft === 'L' ? 'L' : 'R', side: null, high: B.y > 1 };
  W.log({ e: 'recv', id, side: a.side });
}
function attachBall(W, h) {
  const B = W.S.ball; const a = W.A[B.owner];
  if (!a) { B.owner = null; return; }
  const P = a.P; const bi = W.bi;
  let fx; let fz; let fy;
  if (bi.held) {
    const over = bi.held === 'over';
    fx = P.x + Math.cos(P.heading) * (over ? 0.05 : 0.32); fz = P.z + Math.sin(P.heading) * (over ? 0.05 : 0.32); fy = over ? 2.15 : 1.05;
  } else {
    fx = P.x + Math.cos(P.heading) * 0.58; fz = P.z + Math.sin(P.heading) * 0.58; fy = 0;
    // v otevřené hře hráč míč u nohy za čáru nevyveze
    if (!W.setpiece && !bi.out) { fx = clamp(fx, -HL + 0.3, HL - 0.3); fz = clamp(fz, -HW + 0.3, HW - 0.3); }
  }
  const k = Math.min(1, h * 13);
  const ox = B.x; const oy = B.y; const oz = B.z;
  let nx = B.x + (fx - B.x) * k; let ny = B.y + (fy - B.y) * k; let nz = B.z + (fz - B.z) * k;
  // omezení rychlosti míče u nohy (žádné skoky)
  const mv = hyp(nx - ox, nz - oz, ny - oy); const lim = (P.speed + 9) * h;
  if (mv > lim) { const s = lim / mv; nx = ox + (nx - ox) * s; ny = oy + (ny - oy) * s; nz = oz + (nz - oz) * s; }
  B.x = nx; B.y = ny; B.z = nz;
  B.vx = (nx - ox) / h; B.vy = (ny - oy) / h; B.vz = (nz - oz) / h;
}
function stepBall(W, h) {
  const B = W.S.ball; const bi = W.bi;
  if (W.kick && W.S.t >= W.kick.at) releaseKick(W);
  if (B.owner) {
    attachBall(W, h);
    if (!W.setpiece && !bi.held && !bi.out && (Math.abs(B.x) > HL + 0.05 || Math.abs(B.z) > HW + 0.05)) {
      const o = W.A[B.owner];
      bi.lastTouch = B.owner; bi.lastSide = o ? o.side : bi.lastSide;
      dropBall(W); B.vx *= 0.3; B.vz *= 0.3;
      bi.out = Math.abs(B.z) > HW ? { type: 'touch', x: clamp(B.x, -HL + 1, HL - 1), z: Math.sign(B.z) * HW, t: W.S.t } : { type: 'goalline', end: Math.sign(B.x), x: Math.sign(B.x) * HL, z: clamp(B.z, -HW, HW), t: W.S.t };
      onOut(W, bi.out);
    }
    return;
  }
  if (bi.place) {
    const p = bi.place; const k = Math.min(1, h * 7);
    const ox = B.x; const oy = B.y; const oz = B.z;
    B.x += (p.x - B.x) * k; B.z += (p.z - B.z) * k; B.y += (0 - B.y) * k;
    B.vx = (B.x - ox) / h; B.vy = (B.y - oy) / h; B.vz = (B.z - oz) / h;
    if (hyp(B.x - p.x, B.z - p.z) < 0.02 && B.y < 0.02) { B.x = p.x; B.z = p.z; B.y = 0; B.vx = B.vy = B.vz = 0; bi.place = null; bi.placed = true; }
    return;
  }
  stepFreeBall(W, h);
  if (bi.inNet || bi.out) return;
  // převzetí přihrávky
  if (bi.target && !bi.noTrap) {
    const a = W.A[bi.target];
    if (!a || a.leaving) bi.target = null;
    else {
      const reach = a.slot === 'BR' ? 1.5 : 1.3;
      if (hyp(B.x - a.P.x, B.z - a.P.z) < reach && B.y < (a.slot === 'BR' ? 2.2 : 1.7)) receive(W, a.P.id, a.slot === 'BR' && B.y > 0.6 && W.poss !== a.side ? 'hands' : null);
    }
    return;
  }
  if (bi.noCollect || bi.noTrap) return;
  // volný míč: nejbližší hráč si ho vezme
  const sp = hyp(B.vx, B.vz);
  if (sp < 16 && B.y < 1.0) {
    let best = null; let bd = sp < 6 ? 1.0 : 0.8;
    for (const a of Object.values(W.A)) {
      if (a.leaving || (a.down && W.S.t < a.down)) continue;
      const dd = hyp(B.x - a.P.x, B.z - a.P.z);
      if (dd < bd) { bd = dd; best = a; }
    }
    if (best) receive(W, best.P.id);
  }
}
function onOut(W, out) {
  const bi = W.bi;
  W.poss = null; bi.target = null; bi.noTrap = false;
  const last = bi.lastSide || 'home';
  let next;
  if (out.type === 'touch') next = { type: 'throw', side: other(last), x: out.x, z: out.z };
  else {
    const defSide = out.end < 0 ? 'home' : 'away';
    const sz = Math.sign(out.z) || 1;
    if (last === defSide) next = { type: 'corner', side: other(defSide), x: out.end * (HL - 0.3), z: sz * (HW - 0.3) };
    else next = { type: 'goalkick', side: defSide, x: out.end * (HL - 5.5), z: sz * 4.5 };
  }
  W.next = next;
  W.log({ e: 'out', type: out.type, next: next.type, side: next.side });
}
function onGoalLine(W, g) {
  W.poss = null; W.bi.target = null;
  W.log({ e: 'goalline', inNet: true, end: Math.sign(g.x), z: g.z, y: g.y });
}

/* ---------------- oslava titulu / vítězství v poháru po konci zápasu ---------------- */
// hráči slavícího týmu se seběhnou do hloučku u středového kruhu (blíž ke kameře) a slaví, soupeři stojí.
// S trofejí: po chvíli dojde kapitán ke stolku s trofejí, tým se za ním postaví do oblouku a kapitán ji zvedá nad hlavu.
const PARTY_HUDDLE = 4.2; // s, pak kapitán jde pro trofej
const PARTY_LIFT = 3.0; // s chůze ke stolku, pak zvedání
function startParty(W, o) {
  if (W.party) return;
  const side = o.side; const S = W.S; const C = { x: 0, z: o.trophy ? 4.5 : 9 }; // s trofejí hlouček dál od stolku
  const mates = agentsOf(W, side);
  const cap = mates.filter((a) => a.slot !== 'BR').sort((p, q) => (q.P.lea + q.P.age * 0.5) - (p.P.lea + p.P.age * 0.5))[0] || mates[0]; // kapitán = největší vůdce
  const ids = mates.map((a) => a.P.id);
  if (cap) { ids.splice(ids.indexOf(cap.P.id), 1); ids.unshift(cap.P.id); }
  W.party = { side, C, ids, t0: S.t, trophy: o.trophy || null, fx: o.fx || 0 };
  W.setpiece = null; W.poss = null; W.next = null; W.bi.noCollect = true; W.bi.target = null;
  if (S.ball.owner) S.ball.owner = null;
  if (o.trophy) Object.assign(S.ball, { x: -20, y: 0, z: -22, vx: 0, vy: 0, vz: 0 }); // míč pryč od stolku s trofejí
  S.celeb = { side, id: cap ? cap.P.id : null, until: null };
  S.party = { side, x: C.x, z: C.z, trophy: W.party.trophy, fx: W.party.fx, t0: S.t, lifter: cap ? cap.P.id : null, lift: null, stand: W.party.trophy ? { x: 0, z: 12.5 } : null };
  S.focus = null; S.overlay = null;
}
function partyTick(W) {
  const S = W.S; const Pa = W.party; const { side, C, ids } = Pa;
  if (!S.party) S.party = { side, x: C.x, z: C.z, trophy: Pa.trophy, fx: Pa.fx, t0: Pa.t0, lifter: ids[0] || null, lift: null, stand: Pa.trophy ? { x: 0, z: 12.5 } : null };
  if (!S.celeb) S.celeb = { side, id: ids[0] || null, until: null };
  const el = S.t - Pa.t0;
  const toCam = Math.PI / 2; // +z = ke kameře
  if (Pa.trophy && el > PARTY_HUDDLE) {
    // trofej: kapitán u stolku čelem ke kameře, ostatní v oblouku za ním
    const st = S.party.stand; const lid = ids[0];
    if (!S.party.front) { S.party.front = true; S.party.x = st.x + 0.85; S.party.z = st.z; } // kamera míří na kapitána
    const a0 = W.A[lid];
    if (a0) {
      W.ovr[lid] = { x: st.x + 0.85, z: st.z + 0.1, urg: 0.45, face: toCam }; // vedle stolku, čelem ke kameře
      const near = Math.hypot(a0.P.x - (st.x + 0.85), a0.P.z - (st.z + 0.1)) < 0.6;
      if (S.party.lift == null && (near || el > PARTY_HUDDLE + PARTY_LIFT + 2)) S.party.lift = S.t;
      if (S.party.lift != null) { a0.P.action = { type: 'lift', t0: S.party.lift, dur: 1e6, dir: toCam, foot: null, side: null, high: false }; a0.P.heading = toCam; }
      else if (a0.P.action && a0.P.action.type === 'celebrate') a0.P.action = null;
    }
    const rest = ids.slice(1); const n = rest.length;
    rest.forEach((id, i) => {
      const a = W.A[id]; if (!a) return;
      const row = i % 2; const k = n > 1 ? i / (n - 1) : 0.5;
      const ang = Math.PI * (0.18 + 0.64 * k); // oblouk za kapitánem
      const r = 3.0 + row * 1.6;
      W.ovr[id] = { x: st.x + 0.85 - Math.cos(ang) * r * 1.15, z: st.z - 0.8 - Math.sin(ang) * r * 0.8, urg: 0.5, face: toCam };
      const lifted = S.party.lift != null;
      if (!a.P.action && (lifted || W.rng() < 0.02)) a.P.action = { type: 'celebrate', t0: S.t, dur: 1.2 + W.rng() * 1.4, dir: toCam, foot: null, side: null, high: false };
    });
  } else {
    ids.forEach((id, i) => {
      const a = W.A[id]; if (!a) return;
      const ang = (i / ids.length) * Math.PI * 2; const r = 2.4 + (i % 2) * 1.7;
      W.ovr[id] = { x: C.x + Math.cos(ang) * r, z: C.z + Math.sin(ang) * r, urg: 0.8 };
      if (!a.P.action) a.P.action = { type: 'celebrate', t0: S.t, dur: 1.4 + W.rng() * 1.6, dir: Math.atan2(C.z - a.P.z, C.x - a.P.x), foot: null, side: null, high: false };
    });
  }
  // poražení pomalu odcházejí na druhou stranu hřiště, ať nestojí v záběru
  agentsOf(W, other(side)).forEach((a, i) => { W.ovr[a.P.id] = Pa.trophy ? { x: (i - 5) * 4, z: -24, urg: 0.22 } : { x: a.P.x, z: a.P.z, urg: 0.1 }; });
}

/* ---------------- krok simulace ---------------- */
function tickWorld(W, h) {
  const S = W.S;
  S.t += h;
  W.ovr = {};
  runPlan(W, h);
  if (W.party) partyTick(W);
  // přijímající hráč dobíhá míč, který ho minul nebo zůstal ležet
  const bi = W.bi; const B = S.ball;
  if (!B.owner && bi.target && !bi.noTrap && !W.kick && W.A[bi.target]) {
    const a = W.A[bi.target];
    const passed = S.t > (bi.arriveT || 0) + 0.05 || !bi.dest;
    if (passed && S.t > (bi.arriveT || 0) + 1.2 && hyp(B.x - a.P.x, B.z - a.P.z) > 5) { if (bi.missLog !== bi.arriveT) { bi.missLog = bi.arriveT; W.log({ e: 'missed', id: bi.target }); } bi.target = null; bi.dest = null; }
    else if (passed || !W.ovr[bi.target]) { const p = chasePoint(W, a); W.ovr[bi.target] = { x: p.x, z: p.z, urg: 1 }; }
  }
  computeTargets(W);
  for (const a of Object.values(W.A)) moveAgent(W, a, h);
  separate(W, h);
  stepBall(W, h);
  // úklid
  for (const id of Object.keys(W.A)) {
    const a = W.A[id];
    if (a.P.action && S.t > a.P.action.t0 + a.P.action.dur) { a.P.action = null; a.dive = false; }
    if (a.leaving && (Math.abs(a.P.z) >= HW + 1.2 || S.t - a.leaveT > 14)) { delete W.A[id]; delete S.players[id]; if (S.ball.owner === id) dropBall(W); }
  }
  if (S.overlay && S.t > S.overlay.until) S.overlay = null;
  if (S.cards.length) S.cards = S.cards.filter((c) => S.t < c.until);
  if (S.focus && S.t > S.focus.until) S.focus = null;
  if (S.celeb && S.t > S.celeb.until) S.celeb = null;
  if (S.netShake && S.t > S.netShake.until) S.netShake = null;
  S.possession = W.poss;
  S.setpiece = W.setpiece ? { type: W.setpiece.type, side: W.setpiece.side, x: W.setpiece.x, z: W.setpiece.z, taker: W.setpiece.taker || null } : null;
  if (W.onTick) W.onTick(W, h);
}

function targetScale(W, ctl) {
  const sp = Math.max(0.5, ctl.speed || 1);
  const slow = W.slowNow || (W.S.focus && W.S.t < W.S.focus.until);
  if (ctl.vmode === 'key') return slow ? 1 : sp * 2.4; // sestřih: klidné pasáže výrazně rychleji, ať je rozdíl proti celému zápasu znát
  if (ctl.vmode === 'ext') return slow ? sp : sp * 1.7;
  return sp;
}

function step(W, dt, ctl) {
  const S = W.S;
  if (ctl.frozen) { hudPing(S, ctl); return; }
  dt = clamp(dt || 0, 0, 0.1);
  if (W.newPhase && W.m) startPhase(W, ctl);
  // trenér má rozhodnout o standardce: nejdřív se přehraje, co jí předcházelo
  const q = W.m && W.m.spAsk;
  if (q && !q.ready && S.done && !W.newPhase && W.askTk !== W.tk) { W.askTk = W.tk; W.askDone = false; startAsk(W); }
  if (W.askDone && q && !q.ready && ctl.onAsk) { W.askDone = false; ctl.onAsk(); }
  const want = targetScale(W, ctl);
  W.scale += (want - W.scale) * Math.min(1, dt * 5);
  if (Math.abs(want - W.scale) < 0.02) W.scale = want;
  S.scale = W.scale;
  const T = dt * W.scale;
  const n = Math.max(1, Math.ceil(T / SUB_H - 1e-9));
  const h = T / n;
  if (h > 0) for (let i = 0; i < n; i++) tickWorld(W, h);
  const m = W.m;
  if (S.done && ctl.running && m && m.status === 'live' && !m.paused && W.requested !== W.tk) {
    W.requested = W.tk;
    if (ctl.done) ctl.done();
  }
  hudPing(S, ctl);
}
