// Plánovač: události jedné minuty z enginu → „scénář držení míče“ (beaty), který hráči odehrají
// skutečným pohybem tak, aby minuta skončila přesně daným výsledkem (střelec p, asistence a, gól/zákrok/mimo/tyč,
// ofsajd, penalta, karty…). Klidné minuty = kombinace s občasnou ztrátou nebo autem.
import { HL, HW, BOX_D, PEN_D, GOAL_HW, GOAL_H, G, clamp, hyp, other, dirOf, toW } from './pitch.js';
import { airKick, groundKick, airAt, DEC as DEC_ } from './ball.js';
import { agentsOf, gkOf, isOffside, offLine, setpieceReady, kickoffUL } from './shape.js';
import { choosePass, planPass, planBehind, findIntercept } from './decisions.js';
import { mTick, autoSlowCheck, capOf, holdK, wasting } from './port.js';

const SHOT_KINDS = ['goal', 'save', 'miss', 'post'];
const ang = (fx, fz, tx, tz) => Math.atan2(tz - fz, tx - fx);
const dist = (a, b) => hyp(a.x - b.x, a.z - b.z);
const nearestOf = (W, side, p, filt) => {
  let best = null; let bd = 1e9;
  for (const a of agentsOf(W, side)) { if (filt && !filt(a)) continue; const d = hyp(a.P.x - p.x, a.P.z - p.z); if (d < bd) { bd = d; best = a; } }
  return best;
};
const ownerA = (W) => (W.S.ball.owner ? W.A[W.S.ball.owner] : null);
const sgnL = (a) => (a ? Math.sign(a.latM || (a.P.z * a.d) || 1) || 1 : 1);

/* =================== start fáze =================== */
export function startPhase(W, ctl) {
  const m = W.m; const S = W.S;
  const tk = mTick(m);
  const jump = W.tk < 0 ? 1 : tk - W.tk;
  const prevReq = W.requested;
  W.newPhase = false;
  W.tk = tk; S.tick = tk; S.minute = m.minute;
  const evts = m.events.filter((e) => (e.tick ?? e.minute) === tk);
  const vmode = ctl.vmode || 'full';
  W.runs = {};
  let beats;
  if (jump > 1 && prevReq !== tk - 1) beats = cutTo(W, m);
  else {
    try { beats = buildPlan(W, m, evts, vmode); } catch (err) { W.log({ e: 'planError', msg: String(err && err.message) }); beats = [{ k: 'wait', dur: 0.5 }]; }
    attachCaptions(beats, evts, vmode);
  }
  S.pending = { ...m.score };
  if (!beats.some((b) => b.k === 'celebrate')) S.shown = { ...m.score };
  W.plan = { beats, i: 0, tk, t0: S.t, evts };
  S.done = false;
  autoSlowCheck(W, m, evts, ctl, tk, jump);
  W.log({ e: 'phase', minute: m.minute, extra: m.extra || 0, kinds: evts.map((e) => e.kind), beats: beats.map((b) => b.k) });
}

function cutTo(W, m) {
  // přeskok o víc minut (simulace do konce apod.): střih – hráči i míč se přenesou bez animace
  const S = W.S;
  S.cut += 1;
  S.shown = { ...m.score }; S.focus = null; S.celeb = null; S.overlay = null;
  const lastE = m.events[m.events.length - 1];
  if (lastE) S.caption = capOf(lastE);
  W.kick = null; W.setpiece = null; W.poss = null; W.lead = null; W.spSpot = null;
  Object.assign(W.bi, { target: null, dest: null, held: null, noCollect: false, noTrap: false, inNet: 0, out: null, plane: null, noGoal: false, place: null });
  Object.assign(S.ball, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, kind: null });
  for (const a of Object.values(W.A)) {
    if (a.leaving) { delete W.A[a.P.id]; delete S.players[a.P.id]; continue; }
    const k = kickoffUL(a, W.tacs[a.side]);
    a.P.x = (a.slot === 'BR' ? -HL + 4 : k.u) * a.d; a.P.z = k.l * a.d; a.P.vx = 0; a.P.vz = 0; a.P.speed = 0; a.P.action = null;
  }
  W.next = m.status === 'finished' ? null : { type: 'kickoff', side: null };
  return m.status === 'finished' ? [{ k: 'overlay', text: 'KONEC ZÁPASU', sub: `${m.score.home}:${m.score.away}`, tone: '#e2e8f0', dur: 2.4, wait: 2.4 }] : [{ k: 'wait', dur: 0.2 }];
}

/* =================== stavba plánu =================== */
function buildPlan(W, m, evts, vmode) {
  const R = W.rng;
  const beats = [];
  const tk = mTick(m);
  if (W.gkUp && W.gkUp.tk !== tk) { W.gkBack = W.gkUp.id; W.gkUp = null; } // další minuta: brankář už jen běží zpět
  const find = (k) => evts.find((e) => e.kind === k);
  const nick = (s) => (m.teams[s] ? m.teams[s].nick : '');
  if (tk === 0) {
    W.next = { type: 'kickoff', side: null };
    beats.push({ k: 'setup', sp: { type: 'kickoff', side: null, walk: true }, dur: 0.6 });
    beats.push({ k: 'overlay', text: 'ÚVODNÍ HVIZD', sub: `${m.teams.home.name} – ${m.teams.away.name}`, tone: '#e2e8f0', dur: 2.2, wait: 1.9, slow: true });
    return beats;
  }
  const wStart = evts.find((e) => e.kind === 'whistle' && /Začíná/.test(e.text || ''));
  const wEnd = evts.find((e) => e.kind === 'whistle' && /Konec/.test(e.text || ''));
  if (wStart && !W.next && !W.lead) W.next = { type: 'kickoff', side: null };
  const pen = find('penalty');
  const spE = pen || evts.find((e) => e.sp && (SHOT_KINDS.includes(e.kind) || e.kind === 'play')) || null; // penalta, roh nebo přímý kop
  const res = evts.find((e) => SHOT_KINDS.includes(e.kind) && !(spE && (e.sp || e.pen)));
  const off = find('offside');
  const counter = find('counter');
  const press = find('press');
  const play = evts.find((e) => e.kind === 'play' && !e.sp);
  const S = res ? res.side : off ? off.side : play ? play.side : (W.poss || 'home');
  const os = other(S);
  W.S.attack = S;
  const inS = (id) => !!(id && W.A[id] && W.A[id].side === S && !W.A[id].leaving);
  const capUsed = new Set();
  const cap = (b, e) => { if (e && !capUsed.has(e.id)) { b.cap = e; capUsed.add(e.id); } return b; };

  let ps;
  if (spE) {
    const G = setPiecePlan(W, m, evts, beats, spE, pen, cap);
    evts.filter((e) => e.kind === 'yellow' || e.kind === 'red').forEach((e) => beats.push(cap({ k: 'card', id: e.p, side: e.side, color: e.kind === 'yellow' ? '#facc15' : '#ef4444', red: e.kind === 'red', slow: true }, e)));
    if (G || !res) return finish(); // po gólu nebo bez brejku minuta končí standardkou
  }
  // --- 1) rozehrání (standardka z minulé minuty) ---
  let restart = null;
  if (W.next) {
    restart = { ...W.next };
    W.next = null;
    if (!restart.side) restart.side = S;
    ps = restart.side;
  } else if (ownerA(W) && ownerA(W).slot === 'BR' && W.bi.held) {
    restart = { type: 'gk', side: ownerA(W).side };
    ps = restart.side;
  } else {
    const o = ownerA(W);
    ps = o ? o.side : W.poss;
    if (!ps) { beats.push({ k: 'collect', side: S }); ps = S; }
  }
  // hlavní akce – střelec/asistent
  let shooter = res ? res.p : off ? off.p : pen ? pen.p : null;
  let assist = res ? res.a : off ? off.a : null;
  if ((res || off || pen) && !inS(shooter)) {
    const f = agentsOf(W, S).filter((a) => a.slot !== 'BR').sort((p, q) => q.depth - p.depth)[0];
    W.log({ e: 'fallbackShooter', want: shooter });
    shooter = f ? f.P.id : null;
  }
  if (!inS(assist) || assist === shooter) assist = null;
  const shA = shooter && W.A[shooter]; const asA = assist && W.A[assist];
  const isHdr = !!(res && (res.hdr || res.how === 'volej' || res.how === 'nuzky') && assist && !res.pen);

  if (restart) {
    beats.push({ k: 'restart', rs: restart, slow: restart.type === 'penalty' });
    beats.push(firstPass(restart));
  }
  // --- 2) fauly a karty (mimo penaltu) ---
  const cards = evts.filter((e) => (e.kind === 'yellow' || e.kind === 'red') && !capUsed.has(e.id));
  const fouls = [...cards];
  if (!res && !pen && !off && vmode !== 'key') {
    (m.fouls || []).filter((f) => f.minute === m.minute && !(m.extra) && !cards.some((c) => c.p === f.p)).slice(0, 1).forEach((f) => fouls.push({ kind: 'foul', side: f.side, p: f.p }));
  }
  fouls.slice(0, 2).forEach((X) => {
    const V = other(X.side);
    if (W.A[X.p] && !W.A[X.p].leaving) {
      if (ps !== V) { beats.push({ k: 'win', side: V }); ps = V; }
      beats.push({ k: 'foul', by: X.p, side: V, slow: X.kind !== 'foul' });
      if (X.kind !== 'foul') beats.push(cap({ k: 'card', id: X.p, side: X.side, color: X.kind === 'yellow' ? '#facc15' : '#ef4444', red: X.kind === 'red', slow: true }, X));
      beats.push({ k: 'restart', rs: { type: 'free', side: V, at: 'foul' } }, { k: 'pass', side: V, to: 'auto', style: 'auto', fwd: 0.6 });
    } else if (X.kind !== 'foul') beats.push(cap({ k: 'card', id: X.p, side: X.side, color: X.kind === 'yellow' ? '#facc15' : '#ef4444', red: X.kind === 'red', slow: true }, X));
  });

  // --- 3) hlavní akce ---
  const hold = vmode === 'key' ? [0.3, 0.6] : vmode === 'ext' ? [0.5, 0.9] : [0.7, 1.3];
  const H = () => hold[0] + R() * (hold[1] - hold[0]);
  if (!res && !pen && !off) {
    if (ps !== S) { beats.push({ k: 'win', side: S }); ps = S; if (W.tacs[S].counter) beats.push({ k: 'carry', id: 'owner', side: S, ahead: 16, dur: 2.2, urg: 0.9 }); } // zisk a hned dopředu
    const n = vmode === 'key' ? 1 : vmode === 'ext' ? 2 : 2 + (R() < 0.5 ? 1 : 0);
    const pp = play && inS(play.p) ? play.p : null;
    for (let i = 0; i < n; i++) beats.push({ k: 'pass', side: S, to: i === n - 1 && pp ? pp : 'auto', style: 'auto', fwd: 0.35, hold: H() });
    if (wasting(W, S) && m.minute >= 75 && R() < 0.5) beats.push({ k: 'carry', id: 'owner', side: S, to: { u: HL - 5, l: (R() < 0.5 ? -1 : 1) * (HW - 4) }, dur: 5, urg: 0.6 }, { k: 'wait', dur: 2.5 }); // míč u rohového praporku
    if (!wEnd && R() < (vmode === 'key' ? 0.1 : 0.2)) beats.push({ k: 'out', side: S });
  } else {
    if (counter) {
      if (ps !== S) { beats.push({ k: 'win', side: S, deep: true }); ps = S; }
      beats.push({ k: 'overlay', text: 'PROTIÚTOK!', sub: nick(S), team: S, tone: '#38bdf8', dur: 1.2, wait: 0 });
    } else if (press) {
      if (ps === S) { beats.push({ k: 'win', side: os }); }
      beats.push({ k: 'win', side: S, by: inS(press.p) ? press.p : null, mode: 'tackle' });
      beats.push({ k: 'overlay', text: 'ZISK MÍČE!', sub: nick(S), team: S, tone: '#e879f9', dur: 1.2, wait: 0 });
      ps = S;
    } else if (ps !== S) { beats.push({ k: 'win', side: S }); ps = S; }
    // náběhy do zón
    const runs = {};
    const sL = sgnL(shA); const aL = sgnL(asA);
    if (shA) {
      if (off) runs[shooter] = { uLine: 2.6, l: sL * 7, off: true, urg: 0.7 };
      else if (pen) runs[shooter] = { u: 33, l: sL * 8, urg: 0.7 };
      else if (isHdr) runs[shooter] = { u: HL - 9, l: -aL * 3, urg: 0.7 };
      else if (res.ls) runs[shooter] = { u: 22, l: sL * 6, urg: 0.65 };
      else runs[shooter] = { u: counter ? 30 : 34, l: sL * 6, urg: 0.75 };
    }
    if (asA) runs[assist] = isHdr ? { u: 30, l: aL * 26, urg: 0.7 } : { u: counter ? 18 : 25, l: aL * 13, urg: 0.65 };
    beats.push({ k: 'runs', runs });
    const nb = counter || press ? 0 : vmode === 'key' || off ? 1 : 2;
    for (let i = 0; i < nb; i++) beats.push({ k: 'pass', side: S, to: 'auto', style: 'auto', fwd: 1.0, exclude: [shooter], hold: H() });
    const big = !!(res && (res.big || res.pen)) || !!pen;
    if (off) {
      if (assist) beats.push({ k: 'pass', side: S, to: assist, style: 'auto', hold: H() });
      beats.push({ k: 'pass', side: S, to: shooter, style: 'through', offside: true, hold: 0.3, slow: true, focus: true });
      beats.push(cap({ k: 'whistleOff', p: shooter, side: S, slow: true }, off));
    } else if (isHdr) {
      {
        beats.push({ k: 'pass', side: S, to: assist, style: 'auto', hold: H(), zone: { u: 32, l: aL * 25 } });
        beats.push({ k: 'carry', id: assist, side: S, to: { u: HL - 11, l: aL * 26 }, dur: 2.6, urg: 0.75, slow: true, big });
      }
      beats.push({ k: 'pass', side: S, to: shooter, style: 'cross', noTrap: true, header: true, hstyle: res.how === 'nuzky' || res.how === 'rybicka' ? res.how : null, hold: 0.15, slow: true, focus: true, big });
      beats.push({ k: 'shot', p: shooter, side: S, result: res.kind, header: true, volley: res.how === 'volej', how: res.how || null, slow: true, big, resCap: res.kind !== 'goal' ? res : null });
    } else {
      pushChance(W, beats, { S, res, shooter, assist, counter, big, sL, aL, H });
      // dorážka: první střelu brankář vyrazí před sebe, střelec dobíhá
      if (res.kind === 'goal' && res.how === 'dorazka') beats.push({ k: 'shot', p: shooter, side: S, result: 'save', parry: true, ls: !!res.ls, slow: true, big });
      const nog = res.how === 'nogoal';
      beats.push({ k: 'shot', p: shooter, side: S, result: nog ? 'goal' : res.kind, nogoal: nog, how: res.how || null, cl: res.c || null, ls: !!res.ls, slow: true, big, resCap: res.kind !== 'goal' ? res : null });
    }
    if (res && res.kind === 'goal') {
      const gl = (m.goals || []).filter((g) => (g.tick ?? g.minute) === tk && g.side === S).slice(-1)[0];
      beats.push(cap({ k: 'celebrate', side: S, id: shooter, dur: 3.4, slow: true, text: 'GÓÓÓL!', sub: gl ? `${gl.name}${gl.pen ? ' (pen.)' : ''}, ${m.score.home}:${m.score.away}` : `${m.score.home}:${m.score.away}`, tone: m.teams[S].isUser ? '#34d399' : '#fb7185' }, res));
    } else if (res && res.how === 'nogoal') {
      beats.push({ k: 'overlay', text: 'GÓL NEUZNÁN', sub: { ofsajd: 'Ofsajd', faul: 'Faul v útoku', ruka: 'Ruka' }[res.why] || '', team: S, tone: '#f87171', dur: 2.4, wait: 2.2, slow: true, next: { type: 'goalkick', side: os, x: dirOf(S) * (HL - 5.5), z: 0 } });
    } else if (res && (res.kind === 'save' || res.kind === 'post')) beats.push({ k: 'collect', side: os, after: true });
    else if (res && res.kind === 'miss') beats.push({ k: 'wait', dur: 0.8, untilOut: true });
    if (res && res.kind !== 'goal' && res) capUsed.add(res.id);
    if (pen) capUsed.add(pen.id);
    [counter, press].forEach((e) => { if (e) { const fb = beats.find((x) => !x.cap && !x.resCap && x.k !== 'celebrate'); if (fb) cap(fb, e); } });
  }
  // --- 4) doplňky ---
  evts.filter((e) => e.kind === 'injury').forEach((e) => beats.push(cap({ k: 'down', id: e.p, dur: 2.2, wait: 1.3, slow: true }, e)));
  evts.filter((e) => e.kind === 'sub').forEach((e) => beats.push(cap({ k: 'overlay', text: 'STŘÍDÁNÍ', sub: (e.text || '').replace(/^Střídání \([^)]*\): /, ''), team: e.side, tone: '#38bdf8', dur: 1.8, wait: 1.0 }, e)));
  if (wEnd && m.minute >= 45) beats.push(cap({ k: 'halfend', text: m.minute >= 90 ? 'KONEC ZÁPASU' : 'POLOČAS', sub: `${m.score.home}:${m.score.away}`, final: m.minute >= 90 }, wEnd));
  return finish();

  function finish() {
    if (spE && !res) {
      evts.filter((e) => e.kind === 'injury').forEach((e) => beats.push(cap({ k: 'down', id: e.p, dur: 2.2, wait: 1.3, slow: true }, e)));
      evts.filter((e) => e.kind === 'sub').forEach((e) => beats.push(cap({ k: 'overlay', text: 'STŘÍDÁNÍ', sub: (e.text || '').replace(/^Střídání \([^)]*\): /, ''), team: e.side, tone: '#38bdf8', dur: 1.8, wait: 1.0 }, e)));
      if (wEnd && m.minute >= 45) beats.push(cap({ k: 'halfend', text: m.minute >= 90 ? 'KONEC ZÁPASU' : 'POLOČAS', sub: `${m.score.home}:${m.score.away}`, final: m.minute >= 90 }, wEnd));
    }
    beats._used = capUsed;
    return beats;
  }
  function firstPass(rs) { return firstPassFor(W, rs); }
}

/* =================== standardky =================== */
// dohraje, co zbylo z minulé minuty (aut, výkop…); vrací stranu, která má míč
function openPlay(W, beats, S) {
  const o = ownerA(W); let rs = null;
  if (W.next) { rs = { ...W.next }; W.next = null; if (!rs.side) rs.side = S; } else if (o && o.slot === 'BR' && W.bi.held) rs = { type: 'gk', side: o.side };
  if (rs) { beats.push({ k: 'restart', rs }, firstPassFor(W, rs)); return rs.side; }
  if (!o && !W.poss) { beats.push({ k: 'collect', side: S }); return S; }
  return o ? o.side : W.poss;
}
/* Co standardce předchází: faul na konkrétním hráči, nebo centr sražený za branku. */
function leadBeats(W, beats, kind, S, lead, capE) {
  const ok = (id, sd) => id && W.A[id] && W.A[id].side === sd && !W.A[id].leaving;
  W.spSpot = null; W.foulSpot = null;
  if (openPlay(W, beats, S) !== S) beats.push({ k: 'win', side: S });
  const z = lead.z || 1;
  if (kind === 'corner') {
    beats.push({ k: 'pass', side: S, to: 'auto', style: 'auto', fwd: 1, hold: 0.4 });
    beats.push({ k: 'carry', id: 'owner', side: S, to: { u: HL - 12, l: z * 22 }, dur: 3, urg: 0.8, slow: true });
    beats.push({ k: 'deflect', side: S, slow: true });
    beats.push({ k: 'overlay', text: 'ROH', sub: W.m.teams[S].nick, team: S, tone: '#fbbf24', dur: 1.4, wait: 0.5, slow: true });
    return;
  }
  const on = ok(lead.on, S) ? lead.on : (nearestOf(W, S, toW(S, HL - 20, z * 8), (a) => a.slot !== 'BR') || { P: {} }).P.id;
  const by = ok(lead.by, other(S)) ? lead.by : null; const pen = kind === 'pen';
  beats.push({ k: 'pass', side: S, to: on, style: 'auto', hold: 0.4, chaser: by });
  beats.push({ k: 'carry', id: on, side: S, to: pen ? { u: HL - 11, l: z * 6 } : { u: HL - 24, l: z * 8 }, dur: 5, urg: 0.75, slow: true, chaser: by });
  const f = { k: 'foul', by, on, side: S, pen, danger: !pen, slow: true, big: true };
  if (capE) f.cap = capE;
  beats.push(f);
  beats.push({ k: 'overlay', text: pen ? 'PENALTA!' : 'PŘÍMÝ KOP', sub: W.m.teams[S].nick, team: S, tone: '#fbbf24', dur: 1.8, wait: 0.9, slow: true });
}
const spRestart = (kind, side, x) => ({ type: kind === 'pen' ? 'penalty' : kind === 'fk' ? 'free' : 'corner', at: 'sp', side, ...x });
/* Hra čeká na trenéra: přehraje faul nebo roh, zavolá onAsk a hráči se zatím staví. */
export function startAsk(W) {
  const A = W.m.spAsk; const beats = []; W.runs = {};
  leadBeats(W, beats, A.kind, A.side, A.lead || {});
  beats.push({ k: 'ask' }, { k: 'restart', rs: spRestart(A.kind, A.side, { taker: A.lead && A.lead.tk, kind: 'shot' }), slow: true, max: 60 });
  W.lead = { kind: A.kind, side: A.side };
  W.plan = { beats, i: 0, tk: W.tk, t0: W.S.t, evts: [] };
  W.S.done = false;
  W.log({ e: 'ask', kind: A.kind, side: A.side });
}
/* Standardka podle události z enginu. Vrací true, když padl gól. */
function setPiecePlan(W, m, evts, beats, spE, pen, cap) {
  const S = spE.side; const os = other(S); const kind = pen ? 'pen' : spE.sp; const lead = spE.lead || {};
  if (spE.gkUp) { const gk = gkOf(W, S); if (gk) W.gkUp = { id: gk.P.id, tk: mTick(m) }; } // brankář jde do vápna soupeře
  const led = W.lead && W.lead.kind === kind && W.lead.side === S; W.lead = null;
  const ok = (id) => !!(id && W.A[id] && W.A[id].side === S && !W.A[id].leaving);
  if (!led) leadBeats(W, beats, kind, S, lead, pen || null);
  const shots = evts.filter((e) => SHOT_KINDS.includes(e.kind) && e.side === S && (pen ? e.pen : e.sp));
  let r = shots[0] || null;
  const rebound = shots[1] || null; // dorážka: první míč obrana odvrátí na hranici vápna
  const tk = ok(pen ? (r && r.p) : spE.tk) ? (pen ? r.p : spE.tk) : null;
  const shooter = r && ok(r.p) ? r.p : null;
  const ls = !!(r && r.ls); const direct = kind === 'fk' && r && !r.a && !rebound; const short = spE.dv === 'kratce';
  const zone = spE.spz || 'zadni';
  const rs = spRestart(kind, S, { taker: tk || undefined, kind: kind === 'fk' ? (direct ? 'shot' : ls ? 'short' : 'cross') : undefined, short: kind === 'corner' && short, tgt: shooter && shooter !== tk ? shooter : null, zone });
  const rb = { k: 'restart', rs, slow: true, big: !!pen };
  if (pen && led) cap(rb, pen);
  beats.push(rb);
  const shot = (x) => ({ k: 'shot', p: shooter, side: S, result: r.kind, slow: true, big: true, resCap: r.kind !== 'goal' ? r : null, ...x });
  const helper = () => beats.push({ k: 'pass', side: S, to: 'auto', style: 'ground', maxD: 18, fwd: -0.3, exclude: shooter ? [shooter] : [], hold: 0, slow: true });
  if (pen) {
    if (r) beats.push(shot({ p: shooter || tk, pen: true, aimDir: r.pdir || null, aimHigh: !!r.phigh, dive: r.pdive || null }));
  } else if (!r || rebound) { // obrana odvrátí, nebo brankář sebere
    if (short) helper();
    const E = r || spE;
    beats.push({ k: 'deliver', side: S, zone, fast: spE.dv === 'prudky', low: spE.dv === 'zeme', out: spE.spx || 'clear', who: spE.clr || null, edge: !!rebound, slow: true, endCap: E });
    cap({}, E);
    if (rebound && ok(rebound.p)) { r = rebound; beats.push({ k: 'shot', p: r.p, side: S, result: r.kind, ls: true, slow: true, big: true, resCap: r.kind !== 'goal' ? r : null }); } else r = null;
  } else if (direct) beats.push(shot({ fk: true, ls: true, aim: r.aim || 'kolem' }));
  else if (r.hdr) {
    beats.push({ k: 'pass', side: S, to: shooter, style: 'cross', noTrap: true, header: true, hold: 0, spZone: zone, fast: spE.dv === 'prudky', slow: true, focus: true, big: true });
    beats.push(shot({ header: true }));
  } else {
    if (short && kind === 'corner') helper();
    beats.push({ k: 'pass', side: S, to: shooter, style: 'ground', hold: 0.1, spZone: kind === 'fk' && ls ? 'vedle' : zone, slow: true, focus: true, big: true });
    beats.push(shot({ ls }));
  }
  if (r && r.kind !== 'goal') cap({}, r);
  if (r && r.kind === 'goal') {
    const gl = (m.goals || []).filter((g) => (g.tick ?? g.minute) === mTick(m) && g.side === S).slice(-1)[0];
    beats.push(cap({ k: 'celebrate', side: S, id: r.p, dur: 3.4, slow: true, text: 'GÓÓÓL!', sub: gl ? `${gl.name}${gl.pen ? ' (pen.)' : ''}, ${m.score.home}:${m.score.away}` : `${m.score.home}:${m.score.away}`, tone: m.teams[S].isUser ? '#34d399' : '#fb7185' }, r));
    return true;
  }
  if (r && (r.kind === 'save' || r.kind === 'post')) beats.push({ k: 'collect', side: os, after: true });
  else if (r) beats.push({ k: 'wait', dur: 0.8, untilOut: true });
  return false;
}
// cíl míče ze standardky v týmových souřadnicích; s = strana, ze které se kope
export function spZoneUL(zone, s) {
  return { predni: { u: HL - 5.2, l: s * 4.6 }, stred: { u: HL - 5.4, l: 0 }, zadni: { u: HL - 5.6, l: -s * 5 }, penalta: { u: HL - 11, l: 0 }, hranice: { u: HL - 19, l: 0 } }[zone] || { u: HL - 7, l: 0 };
}
const spAim = (W, side, zone) => {
  const B = W.S.ball; const q = W.setpiece || W.spSpot || B; const d = dirOf(side); const s = Math.sign(q.z * d) || 1;
  if (zone === 'vedle') return toW(side, q.x * d - 1, q.z * d - s * 4.5);
  const p = spZoneUL(zone, s); return toW(side, p.u, p.l);
};
function firstPassFor(W, rs) {
  const R = W.rng;
  {
    if (rs.type === 'kickoff') return { k: 'pass', side: rs.side, to: 'auto', style: 'ground', maxD: 22, fwd: -0.6, hold: 0.3 };
    if (rs.type === 'goalkick') return R() < 0.65 ? { k: 'pass', side: rs.side, to: 'auto', style: 'ground', maxD: 30, fwd: 0.2 } : { k: 'pass', side: rs.side, to: 'auto', style: 'long', fwd: 1.5, maxD: 55 };
    if (rs.type === 'throw') return { k: 'pass', side: rs.side, to: 'auto', style: 'throw', maxD: 18, fwd: 0.4 };
    if (rs.type === 'corner') return { k: 'pass', side: rs.side, to: 'auto', style: 'ground', maxD: 16, fwd: -0.3 };
    if (rs.type === 'gk') return { k: 'pass', side: rs.side, to: 'auto', style: 'gk', maxD: 55, fwd: 0.6, hold: 0.9 };
    return { k: 'pass', side: rs.side, to: 'auto', style: 'auto', fwd: 0.6 };
  }
}

/* Jak se k zakončení nohou dojde. Střelce i asistenta určil engine, tady se vybírá druh akce, aby šance nebyly stejné.
   Na taktice záleží: hra po křídlech = víc zpětných přihrávek a změn strany, středem a krátké přihrávky = víc narážeček. */
function pushChance(W, beats, { S, res, shooter, assist, counter, big, sL, aL, H }) {
  const tac = W.tacs[S];
  const draw = (o) => { const e = Object.entries(o); let x = W.rng() * e.reduce((t, [, w]) => t + w, 0); for (const [k, w] of e) { x -= w; if (x <= 0) return k; } return e[0][0]; };
  const pass = (to, style, zone, x = {}) => beats.push({ k: 'pass', side: S, to, style, hold: H() * 0.7, zone, slow: true, big, ...x });
  const carry = (id, u, l, dur, x = {}) => beats.push({ k: 'carry', id, side: S, to: { u, l }, dur, urg: 0.8, slow: true, big, ...x });
  const toAssist = (x = {}) => beats.push({ k: 'pass', side: S, to: assist, style: 'auto', hold: H(), exclude: [shooter], ...x });
  let kind;
  if (res.how === 'pulka') { // prázdná branka: střela z vlastní poloviny
    pass(shooter, 'auto', { u: -8, l: sL * 6 }, { focus: true });
    carry(shooter, -1, sL * 4, 0.9, { urg: 0.9 });
    W.log({ e: 'chance', kind: 'pulka' });
    return;
  }
  if (!res.ls && res.kind === 'goal' && res.how === 'patka') { // zády k bráně: přihrávka zezadu a patička
    if (assist) { toAssist(); carry(assist, 26, aL * 6, 1.0, { big: false }); }
    pass(shooter, 'ground', { u: HL - 11, l: sL * 2 }, { focus: true });
    W.log({ e: 'chance', kind: 'patka' });
    return;
  }
  if (!res.ls && res.kind === 'goal' && res.how === 'zakrut') { // z křídla do středu a zakroutit k zadní tyči
    if (assist) toAssist();
    pass(shooter, assist ? 'ground' : 'auto', { u: 26, l: sL * 19 });
    carry(shooter, HL - 19, sL * 14, 1.8, { focus: true });
    carry(shooter, HL - 18, sL * 8, 0.9, { urg: 0.9 });
    W.log({ e: 'chance', kind: 'zakrut' });
    return;
  }
  if (res.ls) {
    if (assist) toAssist();
    pass(shooter, assist ? 'ground' : 'auto', { u: 22, l: sL * 5 }, { focus: true });
    carry(shooter, 26, sL * 3, 0.9, { urg: 0.6 });
    kind = 'zdalky';
  } else if (assist) {
    const wing = tac.through === 'kridla' ? 2.2 : tac.through === 'stred' ? 0.4 : 1;
    const short = tac.passing < 35 ? 1.8 : tac.passing > 65 ? 0.5 : 1;
    kind = counter ? 'unik' : draw({ unik: big ? 4 : 2, zpetna: 3 * wing, narazecka: 2.4 * short / wing, strana: 1.6 * wing / short, hranice: 2.4 * short });
    if (kind === 'narazecka') {
      pass(shooter, 'auto', { u: 22, l: sL * 8 });
      pass(assist, 'ground', { u: 28, l: aL * 4 });
      pass(shooter, 'through', { u: HL - 13, l: sL * 6 }, { hold: 0.15, focus: true });
      carry(shooter, HL - 11, sL * 4, 0.5);
    } else {
      toAssist({ high: kind === 'unik' });
      if (kind === 'unik') {
        carry(assist, 14, aL * 10, 1.6, { ifBehind: 6, big: false, high: true });
        pass(shooter, 'through', { u: HL - 18, l: sL * 5 }, { focus: true, beat: true, high: true, hold: 0.2 });
        carry(shooter, HL - 9, sL * 3, 1.2);
      } else if (kind === 'zpetna') {
        carry(assist, HL - 7, aL * 19, 3.4, { big: false });
        pass(shooter, 'ground', { u: HL - 13, l: -aL * 1 }, { hold: 0.2, focus: true });
      } else if (kind === 'strana') {
        carry(assist, HL - 15, aL * 24, 2.4, { big: false });
        pass(shooter, 'ground', { u: HL - 8, l: -aL * 5 }, { hold: 0.2, focus: true });
      } else {
        carry(assist, 27, aL * 8, 1.6, { big: false });
        pass(shooter, 'ground', { u: HL - 18, l: sL * 6 }, { focus: true });
        carry(shooter, HL - 16, sL * 3, 0.6);
      }
    }
  } else {
    kind = counter ? 'solo' : draw({ solo: big ? 2 : 1, klicka: 2, hranice: 2 });
    if (kind === 'klicka') { // z křídla do středu
      pass(shooter, 'auto', { u: 24, l: sL * 22 });
      carry(shooter, HL - 17, sL * 18, 2.4, { focus: true });
      carry(shooter, HL - 14, sL * 7, 1.3, { urg: 0.9 });
    } else if (kind === 'hranice') {
      pass(shooter, 'auto', { u: 28, l: sL * 4 });
      carry(shooter, HL - 17, -sL * 3, 1.4, { focus: true });
    } else {
      pass(shooter, 'auto', { u: 22, l: sL * 7 }, { beat: true, high: true });
      carry(shooter, HL - 11, sL * 4, 3, { focus: true, urg: 0.9 });
    }
  }
  W.log({ e: 'chance', kind });
}

function attachCaptions(beats, evts, vmode) {
  const used = beats._used || new Set();
  beats.forEach((b) => { if (b.cap) used.add(b.cap.id); if (b.resCap) used.add(b.resCap.id); });
  let list = evts.filter((e) => !used.has(e.id) && !(e.kind === 'whistle' && /Úvodní/.test(e.text || '') && false));
  if (vmode === 'key') list = list.filter((e) => e.kind !== 'play');
  list.forEach((e) => {
    const b = beats.find((x) => !x.cap && !x.resCap && x.k !== 'celebrate');
    if (b) b.cap = e; else beats.push({ k: 'wait', dur: 0.8, cap: e });
  });
}

/* =================== běh plánu =================== */
export function runPlan(W, h) {
  const pl = W.plan; const S = W.S;
  if (!pl) { W.slowNow = false; return; }
  let guard = 0;
  if (W.bi.out && W.next && pl.i < pl.beats.length && !pl.outSeen && (pl.recov || 0) < 3) {
    pl.outSeen = true;
    const b = pl.beats[pl.i];
    const expects = (b.k === 'shot' && b.st) || b.k === 'out' || b.k === 'deflect' || (b.k === 'deliver' && b.st) || (b.k === 'wait' && b.untilOut) || b.k === 'halfend' || b.k === 'celebrate';
    const later = pl.beats.slice(pl.i + 1).some((x) => ['pass', 'carry', 'shot', 'win', 'foul'].includes(x.k)) && !pl.beats.slice(0, pl.i).some((x) => x.k === 'shot');
    if (!expects && later) {
      // míč nečekaně opustil hřiště: dohrát standardkou a pokračovat ve scénáři
      const rs = { ...W.next }; W.next = null;
      const need = pl.beats.slice(pl.i + 1).find((x) => x.side && ['pass', 'carry', 'shot'].includes(x.k));
      const ins = [{ k: 'restart', rs }, firstPassFor(W, rs)];
      if (need && need.side !== rs.side) ins.push({ k: 'win', side: need.side });
      if (b._s && BEATS[b.k] && BEATS[b.k].abort) BEATS[b.k].abort(W, b);
      // rozehraný beat se po standardce zopakuje od začátku (např. přihrávka na střelce)
      if (['pass', 'carry', 'shot', 'win', 'foul'].includes(b.k)) {
        const fresh = {};
        Object.keys(b).forEach((k) => { if (!/^(_s|_t0|st|rid|pl|act|whistle|w|pt|durX|jumped|resolved|hit|c)$/.test(k)) fresh[k] = b[k]; });
        ins.push(fresh);
      }
      pl.beats.splice(pl.i + 1, 0, ...ins);
      pl.i++;
      pl.recov = (pl.recov || 0) + 1;
      W.log({ e: 'recoverOut', type: rs.type });
    }
  }
  if (!W.bi.out) pl.outSeen = false;
  while (pl.i < pl.beats.length && guard++ < 8) {
    const b = pl.beats[pl.i];
    if (!b._s) {
      b._s = true; b._t0 = S.t;
      if (b.cap) S.caption = capOf(b.cap);
      if (b.big) S.bigUntil = Math.max(S.bigUntil || 0, S.t + 2.6);
      const fn = BEATS[b.k];
      if (fn && fn.start) fn.start(W, b);
    }
    W.slowNow = !!b.slow;
    if (b.chaser && W.A[b.chaser] && S.ball.owner !== b.chaser) { const c = W.A[b.chaser]; setO(W, b.chaser, S.ball.x - c.d * 5, S.ball.z, 0.85); } // faulující se drží poblíž
    if (b.high && !(b.beat && b.st)) W.high = { side: other(b.side), until: S.t + 0.2 };
    const fn = BEATS[b.k];
    let done = fn ? fn.update(W, b, h) : true;
    if (!done && S.t - b._t0 > (b.max ?? MAXT[b.k] ?? 12)) { W.log({ e: 'stall', k: b.k, i: pl.i, st: b.st, ph: b.phase, own: S.ball.owner, tgt: W.bi.target, sp: W.setpiece && W.setpiece.type, kick: !!W.kick, out: !!W.bi.out, net: W.bi.inNet, nt: W.bi.noTrap, nc: W.bi.noCollect, b: [S.ball.x.toFixed(1), S.ball.y.toFixed(1), S.ball.z.toFixed(1), Math.hypot(S.ball.vx, S.ball.vz).toFixed(1)], rid: b.rid, w: b.w && W.A[b.w] ? [W.A[b.w].P.x.toFixed(1), W.A[b.w].P.z.toFixed(1), W.A[b.w].tx.toFixed(1), W.A[b.w].tz.toFixed(1), W.A[b.w].urg, W.A[b.w].P.speed.toFixed(1), !!W.A[b.w].down] : null, op: S.ball.owner && W.A[S.ball.owner] ? [W.A[S.ball.owner].P.x.toFixed(1), W.A[S.ball.owner].P.z.toFixed(1)] : null, tp: W.bi.target && W.A[W.bi.target] ? [W.A[W.bi.target].P.x.toFixed(1), W.A[W.bi.target].P.z.toFixed(1)] : null }); if (fn && fn.abort) fn.abort(W, b); done = true; }
    if (!done) return;
    if (fn && fn.end) fn.end(W, b);
    pl.i++;
  }
  if (pl.i >= pl.beats.length && !S.done) {
    S.done = true; W.slowNow = false;
    W.runs = {};
    W.log({ e: 'phaseEnd', dur: S.t - pl.t0 });
  }
}
const MAXT = { deflect: 9, deliver: 9, ask: 1, restart: 26, pass: 13, shot: 11, win: 11, foul: 18, collect: 8, carry: 8, out: 7, celebrate: 6 };

const setO = (W, id, x, z, urg = 1, face) => { if (id && W.A[id]) W.ovr[id] = { x, z, urg, ...(face !== undefined ? { face } : {}) }; };

function restartSpot(W, rs) {
  if (rs.type === 'kickoff') return { x: 0, z: 0 };
  if (rs.at === 'sp' && rs.type !== 'penalty') {
    const d = dirOf(rs.side);
    if (rs.type === 'corner') { const q = W.spSpot || { z: rs.z || 1 }; return { x: d * (HL - 0.3), z: Math.sign(q.z || 1) * (HW - 0.3) }; }
    const q = W.foulSpot || { x: d * (HL - 24), z: 7 }; W.spSpot = { x: d * clamp(q.x * d, HL - 30, HL - 18), z: clamp(q.z, -22, 22) }; return W.spSpot;
  }
  if (rs.type === 'penalty') return { x: dirOf(rs.side) * (HL - PEN_D), z: 0 };
  if (rs.at === 'foul' && W.foulSpot) return { x: clamp(W.foulSpot.x, -HL + 1, HL - 1), z: clamp(W.foulSpot.z, -HW + 1, HW - 1) };
  if (rs.type === 'throw') return { x: clamp(rs.x, -HL + 2, HL - 2), z: Math.sign(rs.z || 1) * HW };
  if (rs.type === 'corner') return { x: Math.sign(rs.x) * (HL - 0.3), z: Math.sign(rs.z || 1) * (HW - 0.3) };
  return { x: clamp(rs.x ?? 0, -HL + 1, HL - 1), z: clamp(rs.z ?? 0, -HW + 1, HW - 1) };
}
const HANDS = new Set(['throw', 'goalkick', 'corner', 'penalty']);
const MINW = { kickoff: 1.0, throw: 0.7, goalkick: 1.3, corner: 1.6, free: 1.1, penalty: 2.2, gk: 0.9 };

function pickTaker(W, rs, spot) {
  const side = rs.side;
  if (rs.taker && W.A[rs.taker] && !W.A[rs.taker].leaving) return rs.taker;
  const list = agentsOf(W, side);
  if (rs.type === 'goalkick') { const g = gkOf(W, side); if (g) return g.P.id; }
  if (rs.type === 'kickoff') { const f = list.filter((a) => a.slot !== 'BR').sort((p, q) => q.depth - p.depth)[0]; return f && f.P.id; }
  if (rs.type === 'corner') {
    const c = list.filter((a) => a.slot === 'ZÁL' || a.slot === 'ÚTO').sort((p, q) => ((q.e.at && q.e.at.cro) || 50) - ((p.e.at && p.e.at.cro) || 50))[0];
    if (c) return c.P.id;
  }
  const n = nearestOf(W, side, spot, (a) => a.slot !== 'BR');
  return n ? n.P.id : list[0] && list[0].P.id;
}

const nearestThree = (W, side, p) => agentsOf(W, side).filter((a) => a.slot !== 'BR' && !(W.setpiece && W.setpiece.taker === a.P.id)).sort((a, b) => dist(a.P, p) - dist(b.P, p)).slice(0, 3);
const BEATS = {
  setup: {
    start(W, b) { W.setpiece = { ...b.sp }; W.poss = null; W.bi.noCollect = true; },
    update(W, b) { return W.S.t - b._t0 >= b.dur; },
  },
  runs: { update(W, b) { W.runs = { ...b.runs }; return true; } },
  wait: { update(W, b) { return W.S.t - b._t0 >= (b.dur || 0) && (!b.untilOut || W.bi.out || W.S.t - b._t0 > 4); } },
  overlay: {
    start(W, b) { W.S.overlay = { text: b.text, sub: b.sub, team: b.team, tone: b.tone, until: W.S.t + (b.dur || 1.5) }; if (b.next) W.next = b.next; },
    update(W, b) { return W.S.t - b._t0 >= (b.wait ?? 0); },
  },
  card: {
    start(W, b) {
      const S = W.S;
      S.cards.push({ id: b.id, color: b.color, until: S.t + 2.0 });
      if (W.A[b.id]) S.focus = { id: b.id, side: b.side, until: S.t + 2.0 };
    },
    update(W, b) { return W.S.t - b._t0 >= 1.4; },
    end(W, b) { if (b.red) { W.redHold.delete(b.id); const a = W.A[b.id]; if (a && (!W.m || isSentOff(W.m, b.id))) W.setLeaving(a); } },
  },
  down: {
    start(W, b) {
      const a = W.A[b.id];
      W.S.overlay = { text: 'ZRANĚNÍ', sub: a ? a.P.name : '', team: a && a.side, tone: '#f87171', until: W.S.t + 1.6 };
      if (a && W.S.ball.owner !== b.id) a.down = W.S.t + b.dur;
    },
    update(W, b) { return W.S.t - b._t0 >= (b.wait ?? 1.2); },
  },
  halfend: {
    start(W, b) {
      const S = W.S;
      S.overlay = { text: b.text, sub: b.sub, tone: '#e2e8f0', until: S.t + 2.4 };
      W.setpiece = { type: 'kickoff', side: null, walk: true };
      W.poss = null; W.bi.noCollect = true; W.bi.target = null;
      W.next = b.final ? null : { type: 'kickoff', side: null };
    },
    update(W, b) { return W.S.t - b._t0 >= 2.4; },
  },
  collect: {
    update(W, b) {
      const B = W.S.ball; const bi = W.bi;
      if (bi.out || bi.inNet) return true;
      if (W.kick) return false;
      if (B.owner) { const a = W.A[B.owner]; return !b.after || a.side === b.side || W.S.t - b._t0 > 0.2; }
      if (W.S.t - b._t0 < (b.after ? 0.25 : 0)) return false;
      if (!b.c || !W.A[b.c]) {
        const pred = { x: B.x + B.vx * 0.6, z: B.z + B.vz * 0.6 };
        const n = nearestOf(W, b.side, pred, (a) => !(a.down && W.S.t < a.down));
        b.c = n && n.P.id;
      }
      if (!b.c) return true;
      bi.target = b.c; bi.noCollect = false; bi.noTrap = false;
      setO(W, b.c, B.x + B.vx * 0.35, B.z + B.vz * 0.35, 1);
      return false;
    },
  },
  restart: {
    start(W, b) {
      const rs = b.rs; const S = W.S;
      b.spot = restartSpot(W, rs);
      if (rs.type === 'gk') { b.phase = 'gk'; W.poss = rs.side; S.attack = rs.side; return; }
      b.taker = pickTaker(W, rs, b.spot);
      let partner = null;
      if (rs.type === 'kickoff') { const pa = agentsOf(W, rs.side).filter((a) => a.slot !== 'BR' && a.P.id !== b.taker).sort((p, q) => q.depth - p.depth)[0]; partner = pa && pa.P.id; }
      W.setpiece = { type: rs.type, kind: rs.kind, short: !!rs.short, tgt: rs.tgt || null, zone: rs.zone || null, side: rs.side, x: b.spot.x, z: b.spot.z, taker: b.taker, partner };
      W.poss = rs.side; S.attack = rs.side;
      W.bi.noCollect = true; W.bi.target = null; W.bi.placed = false; W.bi.noTrap = false;
      b.phase = 'fetch';
      if (rs.type === 'kickoff' && dist(S.ball, b.spot) > 2.5) {
        const n = W.S.ball.owner ? W.A[W.S.ball.owner] : (() => { let best = null; let bd = 1e9; Object.values(W.A).forEach((a) => { if (a.leaving || a.P.id === b.taker) return; const d = dist(a.P, S.ball); if (d < bd) { bd = d; best = a; } }); return best; })();
        b.fetcher = n ? n.P.id : b.taker;
      } else b.fetcher = b.taker;
    },
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi; const rs = b.rs;
      if (b.phase === 'gk') return S.t - b._t0 >= MINW.gk && !!B.owner;
      const spot = b.spot;
      const taker = W.A[b.taker];
      if (!taker) { W.setpiece = null; return true; }
      const hands = HANDS.has(rs.type);
      if (b.phase === 'fetch') {
        if (!B.owner && !bi.place && dist(B, spot) < 0.3 && hyp(B.vx, B.vz) < 0.3 && B.y < 0.05) { b.phase = 'ready'; b.readyT = S.t; return false; }
        if (b.relay) { // míč letí k rozehrávajícímu na středu
          if (W.kick) return false;
          if (B.owner === b.taker) { b.relay = false; return false; }
          if (!B.owner && !bi.target) bi.target = b.taker;
          if (B.owner && B.owner !== b.taker) b.relay = false;
          { const stopped = hyp(B.vx, B.vz) < 2; setO(W, b.taker, stopped ? B.x : bi.dest ? bi.dest.x : spot.x, stopped ? B.z : bi.dest ? bi.dest.z : spot.z, 0.9); }
          return false;
        }
        const fid = B.owner === b.taker ? b.taker : b.fetcher;
        const f = W.A[fid] || taker;
        if (B.owner !== f.P.id) {
          setO(W, f.P.id, B.x, B.z, 0.8);
          if (B.owner) setO(W, B.owner, W.A[B.owner].P.x, W.A[B.owner].P.z, 0);
          if (dist(f.P, B) < 0.9 && B.y < 2.3 && hyp(B.vx, B.vz) < 4.5) W.receive(f.P.id, hands ? 'hands' : null);
          return false;
        }
        // f drží míč
        if (f.P.id !== b.taker) {
          // výkop: míč pošle na rozehrávajícího, který čeká na středu
          if (W.kick) return false;
          setO(W, f.P.id, f.P.x, f.P.z, 0);
          if (S.t - W.ownT < 0.6) return false;
          const d = dist(f.P, spot);
          const style = d > 26 ? 'lofted' : 'ground';
          W.startKick({ by: f.P.id, type: f.slot === 'BR' && bi.held ? 'throw' : 'pass', wind: 0.2, high: style !== 'ground', dir: ang(B.x, B.z, spot.x, spot.z), restart: 'relay', keepSp: true,
            solve: (W2) => { const v = style === 'ground' ? groundKick(W2.S.ball.x, W2.S.ball.z, spot.x - 0.6 * dirOf(rs.side), spot.z, 3) : airKick(W2.S.ball.x, W2.S.ball.y, W2.S.ball.z, spot.x - 0.6 * dirOf(rs.side), 0.2, spot.z, clamp(0.9 + d / 20, 1.3, 3.2)); return { ...v, to: b.taker, dest: { x: spot.x - 0.6 * dirOf(rs.side), z: spot.z }, kind: 'restart' }; } });
          b.relay = true;
          return false;
        }
        if (hands && !bi.held) bi.held = 'hands';
        const stand = rs.type === 'throw' ? spot : spot;
        setO(W, taker.P.id, stand.x, stand.z, 0.62);
        if (dist(taker.P, spot) < (rs.type === 'throw' ? 0.35 : 0.75)) {
          if (rs.type === 'throw') { bi.held = 'over'; b.phase = 'ready'; b.readyT = S.t; return false; }
          B.owner = null; bi.held = null; bi.place = { x: spot.x, z: spot.z }; bi.placed = false; bi.noCollect = true;
          b.phase = 'place';
        }
        return false;
      }
      if (b.phase === 'place') { if (bi.placed || (!bi.place && dist(B, spot) < 0.05)) { b.phase = 'ready'; b.readyT = S.t; } return false; }
      if (b.phase === 'ready') {
        const minT = (MINW[rs.type] || 1) * (rs.type !== 'penalty' && rs.side && wasting(W, rs.side) ? 4 : 1); // zdržování: standardky se rozehrávají pomalu
        return S.t - b.readyT >= minT && (setpieceReady(W, 2.6) || S.t - b.readyT > minT + 4.5);
      }
      return false;
    },
    abort(W) { W.setpiece = null; W.bi.place = null; },
  },
  pass: {
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi;
      const el = S.t - b._t0;
      if (!b.st) {
        let oid = B.owner; let placed = false;
        if (!oid && W.setpiece && W.setpiece.taker && !bi.place && dist(B, W.setpiece) < 0.4) { oid = W.setpiece.taker; placed = true; }
        if (!oid) {
          if (W.kick || bi.target || bi.out || bi.inNet) return false;
          const n = nearestOf(W, b.side, B); if (n) { bi.target = n.P.id; bi.noCollect = false; setO(W, n.P.id, B.x, B.z, 0.9); }
          return false;
        }
        const o = W.A[oid];
        if (!o) return true;
        if (o.side !== b.side) { W.log({ e: 'mismatch', k: 'pass' }); return true; }
        let rid = b.to === 'auto' ? b.rid || null : b.to;
        if (rid && (!W.A[rid] || W.A[rid].leaving)) rid = null;
        if (rid === oid) return true;
        const gkHands = o.slot === 'BR' && bi.held;
        if (!placed && S.t - W.ownT < (b.hold ?? 0.6) * holdK(W, b.side) + (gkHands ? (wasting(W, b.side) ? 3 : 0.6) : 0)) return false;
        if (!rid) { rid = choosePass(W, oid, { fwd: b.fwd ?? 0.5, exclude: b.exclude, maxD: b.maxD }); b.rid = rid; }
        if (!rid || rid === oid) return true;
        const r = W.A[rid];
        const sp = !!W.setpiece && ['throw', 'goalkick', 'corner'].includes(W.setpiece.type);
        if (b.offside) { if (!isOffside(W, rid, -0.5) && el < 9) { setO(W, oid, o.P.x, o.P.z, 0.15); return false; } } else if (!sp && isOffside(W, rid, b.to === 'auto' ? 1.3 : 1.6)) {
          if (b.to === 'auto' && el > 0.8) b.rid = null;
          if (b.to !== 'auto') { const ol = offLine(W, b.side); setO(W, rid, (ol - 3) * r.d, r.P.z, 1); setO(W, oid, o.P.x, o.P.z, 0.15); }
          if (el < 9) return false;
        }
        const d = dist(r.P, B);
        if (b.to !== 'auto' && !placed && !gkHands && d > 46 && el < 6) { setO(W, oid, o.P.x + (r.P.x - o.P.x) * 0.3, o.P.z + (r.P.z - o.P.z) * 0.3, 0.75); return false; }
        let style = b.style;
        if (style === 'auto' || style === 'gk') style = gkHands ? (d < 24 ? 'throw' : 'long') : d > 30 ? 'lofted' : 'ground';
        if (style === 'long' && d < 26 && !gkHands) style = 'ground';
        if (b.header) {
          style = 'cross';
          const ou = o.P.x * o.d;
          if (!placed && ou < HL - 24 && el < 7) { const p = toW(b.side, HL - 12, (Math.sign(o.P.z * o.d) || 1) * 24); setO(W, oid, p.x, p.z, 0.8); return false; }
          const ru = r.P.x * r.d;
          if (b.spZone && b.P === undefined) b.P = spAim(W, b.side, b.spZone);
          if (b.spZone && dist(r.P, b.P) > 9 && el < 5) { setO(W, rid, b.P.x - r.d * 4, b.P.z, 0.9); return false; }
          if (!b.spZone && ru < HL - 15 && el < 10) { setO(W, rid, ...Object.values(toW(b.side, HL - 10, clamp(r.P.z * r.d, -6, 6))), 0.95); return false; }
        }
        if (style === 'through' && d > 30) style = d > 34 ? 'lofted' : 'ground';
        const aim = b.spZone ? (b.P || (b.P = spAim(W, b.side, b.spZone))) : b.header ? toW(b.side, HL - 7.5, clamp(r.P.z * r.d, -5, 5)) : b.zone && d < 34 ? toW(b.side, b.zone.u, b.zone.l) : null;
        const behind = b.beat && b.zone && b.style === 'through'; const goal = behind && toW(b.side, HL - 8, b.zone.l * 0.5);
        if (b.lob === undefined) b.lob = W.rng() < 0.5; // po zemi, nebo vzduchem přes obranu
        if (behind) style = b.lob && d > 12 ? 'lofted' : 'through';
        const plan = (W2) => (behind ? planBehind(W2, rid, style, goal) : planPass(W2, rid, style, aim, b.spZone && b.header ? { fast: b.fast } : undefined));
        const pl0 = plan(W);
        if (placed) {
          const a0 = ang(B.x, B.z, pl0.P.x, pl0.P.z);
          setO(W, oid, B.x - Math.cos(a0) * 0.45, B.z - Math.sin(a0) * 0.45, 0.55, a0);
          if (dist(o.P, B) > 0.75) return false;
        }
        const type = style === 'cross' ? 'cross' : style === 'throw' ? 'throw' : 'pass';
        const wind = placed ? 0.12 : type === 'throw' ? 0.38 : type === 'cross' ? 0.22 : style === 'lofted' || style === 'long' ? 0.2 : 0.15;
        b.pl = pl0; b.rid = rid; b.style = style;
        if (type === 'throw' && !bi.held) bi.held = 'over';
        const rsType = W.setpiece ? W.setpiece.type : null;
        W.startKick({ by: oid, type, wind, dir: ang(B.x, B.z, pl0.P.x, pl0.P.z), high: style !== 'ground' && style !== 'through', planOff: !!b.offside, restart: rsType,
          solve: (W2) => {
            if (b.to === 'auto' && !b.offside && !sp && isOffside(W2, rid, 0.2)) {
              const alt = choosePass(W2, oid, { fwd: 0.2, exclude: [rid, ...(b.exclude || [])] });
              if (alt && !isOffside(W2, alt, 0.2)) { W2.log({ e: 'repick', from: rid, to: alt }); rid = alt; b.rid = alt; }
            }
            const pl = plan(W2);
            b.pl = pl;
            if (b.beat) W2.beaten = { ids: agentsOf(W2, other(b.side)).filter((x) => x.slot !== 'BR' && dist(x.P, W2.A[rid].P) < (behind ? 25 : 8)).map((x) => x.P.id), by: rid, until: W2.S.t + 4 }; // míč za obranu: linie se musí nejdřív otočit
            if (b.offside) W2.offSpot = { x: W2.A[rid] ? W2.A[rid].P.x : pl.P.x, z: W2.A[rid] ? W2.A[rid].P.z : pl.P.z };
            return { ...pl.v, to: rid, dest: pl.P, kind: style === 'cross' ? 'cross' : style === 'throw' ? 'throw' : style === 'lofted' || style === 'long' ? 'lofted' : style === 'through' ? 'through' : 'pass', noTrap: !!b.noTrap, T: pl.T };
          } });
        b.st = 'fly';
        if (b.focus) S.focus = { id: rid, side: b.side, until: S.t + 3 };
        return false;
      }
      const r = W.A[b.rid];
      if (!r) return true;
      const P = bi.dest || (b.pl && b.pl.P) || r.P;
      if (W.kick) { setO(W, b.rid, P.x, P.z, 0.9); return false; }
      if (b.noTrap) {
        setO(W, b.rid, P.x, P.z, 1);
        const J = b.hstyle === 'nuzky' ? { type: 'bicycle', lead: 0.42, dur: 1.6 } : b.hstyle === 'rybicka' ? { type: 'diveHeader', lead: 0.3, dur: 1.7 } : { type: 'header', lead: 0.32, dur: 0.75 };
        if (!b.jumped && S.t >= bi.arriveT - J.lead) {
          b.jumped = true;
          r.P.action = { type: J.type, t0: S.t, dur: J.dur, dir: ang(r.P.x, r.P.z, dirOf(b.side) * HL, 0), foot: r.P.ft === 'L' ? 'L' : 'R', side: null, high: true };
        }
        return S.t >= bi.arriveT - 1e-6 || !!B.owner;
      }
      const dB = dist(B, r.P);
      if (dB < 4.5) setO(W, b.rid, B.x + B.vx * 0.12, B.z + B.vz * 0.12, 1); else if (W.S.t <= bi.arriveT + 0.05) setO(W, b.rid, P.x, P.z, 1);
      if (B.owner) return true;
      if (bi.out || bi.inNet) return true;
      if (!bi.target && S.t < bi.arriveT + 1.0) bi.target = b.rid;
      return S.t > bi.arriveT + 2.5 && !bi.target && hyp(B.vx, B.vz) < 0.5;
    },
  },
  ask: { update(W) { W.askDone = true; return true; } },
  // centr sražený obráncem za branku
  deflect: {
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi; const d = dirOf(b.side);
      if (bi.out) { if (bi.out.type === 'goalline') W.spSpot = { x: d * HL, z: bi.out.z || B.z }; W.next = null; return true; }
      if (b.st === 'kick') { if (!W.kick) b.st = 'fly'; return false; }
      if (b.st === 'fly') {
        const f = W.A[b.by];
        if (f && !b.hit) {
          setO(W, b.by, B.x + B.vx * 0.1, B.z + B.vz * 0.1, 1);
          if (dist(f.P, B) < 1.5 || S.t - b.t1 > 0.7) {
            b.hit = true; const s = Math.sign(B.z) || 1; const gx = d * (HL + 2);
            f.P.action = { type: 'tackle', t0: S.t, dur: 0.5, dir: ang(f.P.x, f.P.z, B.x, B.z), foot: 'R', side: null, high: false };
            const tx = gx - B.x; const tz = clamp(B.z * 0.85, -26, 26) - B.z + s * 1.5; const D = hyp(tx, tz) || 1;
            { const sp = Math.max(11, Math.sqrt(2 * DEC_ * D) + 5); B.vx = (tx / D) * sp; B.vz = (tz / D) * sp; } B.vy = 2.6; bi.lastTouch = b.by; bi.lastSide = other(b.side); bi.noCollect = true; bi.noGoal = true; bi.target = null;
            W.log({ e: 'deflect', by: b.by, side: b.side });
          }
        }
        return false;
      }
      const o = ownerA(W);
      if (!o || o.side !== b.side) { if (!o && !W.kick && !bi.target) { const n = nearestOf(W, b.side, B); if (n) { bi.target = n.P.id; bi.noCollect = false; } } return S.t - b._t0 > 6; }
      const f = nearestOf(W, other(b.side), o.P, (a) => a.slot !== 'BR'); if (!f) return true;
      b.by = f.P.id; const inU = o.P.x * d > HL - 22;
      setO(W, b.by, o.P.x + d * 2, o.P.z - Math.sign(o.P.z || 1) * 1, 1);
      if (!inU) { const p = toW(b.side, HL - 11, (Math.sign(o.P.z * d) || 1) * 21); setO(W, o.P.id, p.x, p.z, 0.8); if (S.t - b._t0 < 5) return false; }
      if (dist(f.P, o.P) > 3.2 && S.t - b._t0 < 4) return false;
      const T = { x: f.P.x, z: f.P.z }; b.t1 = S.t + 0.2; b.st = 'kick';
      W.startKick({ by: o.P.id, type: 'cross', wind: 0.2, dir: ang(B.x, B.z, T.x, T.z), solve: (W2) => ({ ...groundKick(W2.S.ball.x, W2.S.ball.z, W2.A[b.by] ? W2.A[b.by].P.x : T.x, W2.A[b.by] ? W2.A[b.by].P.z : T.z, 12), kind: 'cross', noCollect: true }) });
      return false;
    },
  },
  // standardka bez zakončení: obránce odvrátí, nebo brankář sebere
  deliver: {
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi; const os = other(b.side);
      if (b.st === 'end') return S.t - b.t2 > 0.9;
      if (!b.st) {
        const placed = !B.owner && W.setpiece && !bi.place && dist(B, W.setpiece) < 0.4; const oid = B.owner || (placed && W.setpiece.taker);
        if (!oid || !W.A[oid]) { if (!W.kick && !bi.target && !bi.out) { const n = nearestOf(W, b.side, B); if (n) { bi.target = n.P.id; bi.noCollect = false; } } return false; }
        if (W.A[oid].side !== b.side) return true;
        if (!b.P) b.P = spAim(W, b.side, b.zone);
        const P = b.P; const g = gkOf(W, os);
        if (b.out === 'caught') b.who = g ? g.P.id : null;
        if (!b.who || !W.A[b.who] || W.A[b.who].side !== os || W.A[b.who].leaving) { const n = nearestOf(W, os, P, (a) => a.slot !== 'BR'); b.who = n && n.P.id; }
        if (placed) { const a0 = ang(B.x, B.z, P.x, P.z); setO(W, oid, B.x - Math.cos(a0) * 0.45, B.z - Math.sin(a0) * 0.45, 0.55, a0); if (dist(W.A[oid].P, B) > 0.75) return false; } else if (S.t - W.ownT < 0.35) return false;
        const d = dist(B, P); const T = b.low ? null : clamp(d / (b.fast ? 21 : 16), 0.8, 2.1);
        W.startKick({ by: oid, type: 'cross', wind: 0.2, high: !b.low, dir: ang(B.x, B.z, P.x, P.z), restart: W.setpiece ? W.setpiece.type : null,
          solve: (W2) => { const B2 = W2.S.ball; const v = b.low ? groundKick(B2.x, B2.z, P.x, P.z, 9) : airKick(B2.x, B2.y, B2.z, P.x, b.out === 'caught' ? 2.1 : 1.9, P.z, T); b.at = W2.S.t + v.T; return { ...v, kind: 'cross', noCollect: true }; } });
        b.st = 'fly'; S.focus = { id: b.who, side: os, until: S.t + 2.5 };
        return false;
      }
      const w = W.A[b.who]; if (!w) return true;
      setO(W, b.who, b.P.x, b.P.z, 1);
      nearestThree(W, b.side, b.P).forEach((a, i) => setO(W, a.P.id, b.P.x - a.d * (0.9 + i * 0.5), b.P.z + (i - 1) * 1.1, 0.95));
      if (W.kick || !b.at) return false;
      if (!b.jump && S.t > b.at - 0.3) { b.jump = true; w.P.action = { type: b.out === 'caught' ? 'catch' : b.low ? 'tackle' : 'header', t0: S.t, dur: 0.75, dir: ang(w.P.x, w.P.z, B.x, B.z), foot: 'R', side: null, high: true }; }
      if (S.t < b.at) return false;
      if (b.endCap) S.caption = capOf(b.endCap);
      if (b.out === 'caught') { if (dist(w.P, B) > 3 && S.t < b.at + 0.5) return false; W.receive(b.who, 'hands'); } else {
        const back = w.d; const sz = Math.sign(B.z) || W.rng.sign();
        B.vx = back * (b.edge ? 7 : W.rng.range(11, 15)); B.vz = b.edge ? -B.z * 0.4 : sz * W.rng.range(2, 8); B.vy = b.edge ? 3.2 : W.rng.range(5, 7);
        bi.lastTouch = b.who; bi.lastSide = os; bi.noCollect = false; bi.target = null; bi.noGoal = true; W.poss = null;
      }
      W.log({ e: 'deliver', out: b.out, who: b.who, side: b.side, zone: b.zone, d: dist(w.P, B) });
      b.st = 'end'; b.t2 = S.t; return false;
    },
  },
  carry: {
    update(W, b) {
      const B = W.S.ball;
      if (b.id === 'owner') { const o = ownerA(W); if (!o || o.side !== b.side) return W.S.t - b._t0 > 2; b.id = o.P.id; }
      const a = W.A[b.id];
      if (!a) return true;
      if (B.owner !== b.id) return W.S.t - b._t0 > 1.5 || (B.owner && W.A[B.owner].side !== a.side);
      if (b.ifBehind !== undefined && a.P.x * a.d > b.ifBehind) return true;
      if (b.focus) W.S.focus = { id: b.id, side: a.side, until: W.S.t + 2.5 };
      if (b.ahead) { b.to = { u: Math.min(HL - 14, a.P.x * a.d + b.ahead), l: a.P.z * a.d * 0.85 }; b.ahead = 0; }
      const p = toW(a.side, b.to.u, b.to.l);
      p.x = clamp(p.x, -HL + 2, HL - 2); p.z = clamp(p.z, -HW + 2, HW - 2);
      setO(W, b.id, p.x, p.z, b.urg ?? 0.75);
      if (b.durX === undefined) b.durX = Math.min(7, Math.max(b.dur || 2, dist(a.P, p) / 6.2 + 0.4));
      return dist(a.P, p) < 1.3 || W.S.t - b._t0 > b.durX;
    },
  },
  out: {
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi;
      if (bi.out) return true;
      if (b.st) return false;
      const o = ownerA(W);
      if (!o || o.side !== b.side) return !!o || S.t - b._t0 > 3;
      if (S.t - W.ownT < 0.7) return false;
      const sz = Math.sign(o.P.z) || 1;
      const tx = clamp(o.P.x + o.d * (3 + W.rng() * 9), -HL + 3, HL - 3); const tz = sz * (HW + 2.5);
      W.startKick({ by: o.P.id, type: 'pass', wind: 0.15, dir: ang(B.x, B.z, tx, tz), solve: (W2) => ({ ...groundKick(W2.S.ball.x, W2.S.ball.z, tx, tz, 4.5), kind: 'pass', noCollect: true }) });
      b.st = 'kick';
      return false;
    },
  },
  whistleOff: {
    start(W, b) {
      const S = W.S; const a = W.A[b.p];
      S.overlay = { text: 'OFSAJD', sub: a ? a.P.name : '', team: a && a.side, tone: '#facc15', until: S.t + 1.6 };
      const sp = W.offSpot || (a ? { x: a.P.x, z: a.P.z } : { x: 0, z: 0 });
      W.next = { type: 'free', side: other(b.side), x: sp.x, z: sp.z };
      W.log({ e: 'offside', p: b.p, side: b.side });
    },
    update(W, b) {
      const B = W.S.ball;
      if (B.owner) setO(W, B.owner, W.A[B.owner].P.x, W.A[B.owner].P.z, 0.1);
      W.poss = null;
      return W.S.t - b._t0 >= 1.3;
    },
  },
  win: {
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi;
      if (W.setpiece) return false;
      if (!b.st) {
        if (!B.owner) {
          if (W.kick || (bi.target && !bi.noTrap) || bi.out || bi.inNet) return false;
          const n = nearestOf(W, b.side, B, (a) => a.slot !== 'BR' || dist(a.P, B) < 12);
          if (n) { bi.target = n.P.id; bi.noCollect = false; setO(W, n.P.id, B.x, B.z, 1); }
          return false;
        }
        const o = W.A[B.owner];
        if (o.side === b.side) return true;
        if (S.t - W.ownT < 0.35) return false;
        let w = b.by && W.A[b.by] && !W.A[b.by].leaving ? W.A[b.by] : nearestOf(W, b.side, o.P, (a) => a.slot !== 'BR');
        if (!w) return true;
        if (o.slot === 'BR') {
          // brankář odkopne a soupeř vyhraje druhý míč
          const rid = choosePass(W, o.P.id, { fwd: 1.2, maxD: 60 });
          const r = rid && W.A[rid];
          if (r) {
            const P = { x: clamp(r.P.x, -HL + 3, HL - 3), z: clamp(r.P.z, -HW + 2, HW - 2) };
            const ww = nearestOf(W, b.side, P, (a) => a.slot !== 'BR');
            if (ww) {
              const dd = dist(B, P);
              b.st = 'icpt'; b.w = ww.P.id; b.pt = P;
              W.startKick({ by: o.P.id, type: 'pass', wind: 0.2, high: true, dir: ang(B.x, B.z, P.x, P.z),
                solve: (W2) => ({ ...airKick(W2.S.ball.x, W2.S.ball.y, W2.S.ball.z, P.x, 0.3, P.z, clamp(0.9 + dd / 20, 1.3, 3.2)), to: ww.P.id, dest: P, kind: 'lofted' }) });
              return false;
            }
          }
        }
        const mode = b.mode || (W.rng() < ({ mirne: 0.8, tvrde: 0.2 }[W.tacs[b.side].tackle] ?? 0.5) ? 'intercept' : 'tackle');
        if (mode === 'intercept') {
          const rid = choosePass(W, o.P.id, { fwd: 0.3 });
          if (rid) {
            const pl = planPass(W, rid, 'ground');
            const ic = findIntercept(W, b.side, pl, w.P.id);
            if (ic) {
              b.st = 'icpt'; b.w = ic.id; b.pt = ic.pt;
              W.startKick({ by: o.P.id, type: 'pass', wind: 0.15, dir: ang(B.x, B.z, pl.P.x, pl.P.z),
                solve: (W2) => { const B2 = W2.S.ball; const v2 = groundKick(B2.x, B2.z, pl.P.x, pl.P.z, hyp(pl.v.vx, pl.v.vz) > 0 ? Math.max(1, hyp(pl.v.vx, pl.v.vz) - DEC_ * pl.T) : 10); return { ...v2, to: ic.id, dest: ic.pt, kind: 'pass', T: ic.t }; } });
              return false;
            }
          }
        }
        b.st = 'tackle'; b.w = w.P.id;
        return false;
      }
      const w = W.A[b.w];
      if (!w) return true;
      if (B.owner && W.A[B.owner] && W.A[B.owner].side === b.side) { W.log({ e: 'win', by: B.owner, side: b.side }); return true; }
      if (bi.out || bi.inNet) return true;
      if (b.st === 'icpt') {
        if (W.kick) { setO(W, b.w, b.pt.x, b.pt.z, 1); return false; }
        if (B.owner) { b.st = 'tackle'; return false; } // přihrávka došla – dobýt míč skluzem
        const dB = dist(B, w.P);
        if (dB < 3.5) setO(W, b.w, B.x + B.vx * 0.1, B.z + B.vz * 0.1, 1); else setO(W, b.w, b.pt.x, b.pt.z, 1);
        if (!bi.target && S.t < bi.arriveT + 1.0) bi.target = b.w;
        if (!bi.target && !B.owner) b.st = 'tackle';
        return false;
      }
      // tackle
      const o = B.owner ? W.A[B.owner] : null;
      if (!o) { bi.target = b.w; bi.noCollect = false; setO(W, b.w, B.x, B.z, 1); return false; }
      setO(W, b.w, B.x + o.P.vx * 0.5, B.z + o.P.vz * 0.5, 1);
      setO(W, o.P.id, o.P.x + Math.cos(o.P.heading) * 1.2, o.P.z + Math.sin(o.P.heading) * 1.2, 0.18);
      const dd = Math.min(dist(w.P, o.P) - 0.3, dist(w.P, B));
      if (!b.act && dd < 1.3) {
        const slide = dd > (W.tacs[b.side].tackle === 'tvrde' ? 0.5 : 0.9) && W.rng() < ({ mirne: 0.15, tvrde: 1 }[W.tacs[b.side].tackle] ?? 0.6);
        b.act = S.t;
        w.P.action = { type: slide ? 'slide' : 'tackle', t0: S.t, dur: slide ? 0.9 : 0.55, dir: ang(w.P.x, w.P.z, o.P.x, o.P.z), foot: w.P.ft === 'L' ? 'L' : 'R', side: null, high: false };
      }
      if (b.act && S.t - b.act > 0.22) { W.receive(b.w); W.log({ e: 'win', by: b.w, side: b.side }); return true; }
      return false;
    },
  },
  foul: {
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi;
      if (W.setpiece) return false;
      if (b.whistle) { W.poss = b.side; return S.t - b.whistle > (b.pen || b.danger ? 1.3 : 0.9); }
      const o = B.owner ? W.A[B.owner] : null;
      if (!o) {
        if (W.kick || bi.target || bi.out || bi.inNet) return false;
        const n = nearestOf(W, b.side, B); if (n) { bi.target = n.P.id; bi.noCollect = false; }
        return false;
      }
      const vic = (b.pen || b.danger) && W.A[b.on];
      if (o.side !== b.side) {
        if (!vic) return S.t - b._t0 > 5; // nemá ho faulovaný tým
        setO(W, b.on, B.x, B.z, 1); setO(W, o.P.id, o.P.x, o.P.z, 0.1); // penaltě a nebezpečnému přímáku musí předcházet faul: hráč si míč vezme zpátky
        if (dist(vic.P, o.P) < 1.4 || S.t - b._t0 > 8) W.receive(b.on);
        return false;
      }
      if (b.pen && S.t - b._t0 < 12 && (o.P.x * o.d < HL - 15 || Math.abs(o.P.z) > 18)) { const p = toW(b.side, HL - 11, clamp(o.P.z * o.d, -9, 9)); setO(W, o.P.id, p.x, p.z, 0.85); return false; } // faul na penaltu až ve vápně
      const late = S.t - b._t0 > 12;
      let f = W.A[b.by];
      if (!f || f.leaving) { f = nearestOf(W, other(b.side), o.P, (a) => a.slot !== 'BR'); if (!f) return true; b.by = f.P.id; }
      const dd = Math.min(dist(f.P, o.P) - 0.3, dist(f.P, B));
      setO(W, f.P.id, B.x + o.P.vx * 0.5, B.z + o.P.vz * 0.5, 1);
      if (dd > 10) setO(W, o.P.id, o.P.x + (f.P.x - o.P.x) * 0.15, o.P.z + (f.P.z - o.P.z) * 0.15, 0.32);
      else if (!b.pen && !b.danger && o.P.x * o.d > 14) setO(W, o.P.id, o.P.x - o.d * 5, o.P.z, 0.5); // obyčejný faul ne před vápnem, tam patří jen nebezpečné standardky
      else if (!b.pen) setO(W, o.P.id, o.P.x + Math.cos(o.P.heading), o.P.z + Math.sin(o.P.heading), 0.25);
      if (!b.act && late && dd > 1.3) { const n = nearestOf(W, other(b.side), o.P, (a) => a.slot !== 'BR'); if (n) { b.by = n.P.id; f = n; } }
      if (!b.act && (dd < 1.3 || S.t - b._t0 > 15)) {
        const slide = !!b.pen || !!b.danger || dd > 0.9 || W.rng() < 0.5;
        b.act = S.t;
        f.P.action = { type: slide ? 'slide' : 'tackle', t0: S.t, dur: slide ? 0.9 : 0.55, dir: ang(f.P.x, f.P.z, o.P.x, o.P.z), foot: f.P.ft === 'L' ? 'L' : 'R', side: null, high: false };
      }
      if (b.act && S.t - b.act > 0.25) {
        W.foulSpot = { x: o.P.x, z: o.P.z };
        o.down = S.t + 2.6; f.down = S.t + 0.8;
        o.P.action = { type: 'fall', t0: S.t, dur: 2.6, dir: o.P.heading, foot: null, side: null, high: false };
        S.focus = { id: o.P.id, side: o.side, until: S.t + 2.2 };
        if (!b.pen && !b.danger) S.overlay = { text: 'FAUL', sub: `${f.P.name} na hráče ${o.P.name}`, team: f.side, tone: '#fbbf24', until: S.t + 1.5 };
        B.owner = null; bi.held = null; B.vx = o.P.vx * 0.4; B.vz = o.P.vz * 0.4; bi.noCollect = true; bi.target = null;
        W.poss = b.side;
        b.whistle = S.t;
        W.log({ e: 'foul', by: b.by, on: o.P.id, side: b.side, pen: !!b.pen });
      }
      return false;
    },
  },
  shot: {
    update(W, b) {
      const S = W.S; const B = S.ball; const bi = W.bi;
      if (b.resolved) { S.bigUntil = Math.max(S.bigUntil, S.t + 0.3); return S.t - b.resolved > 0.35; }
      const sh = W.A[b.p];
      if (!sh) { W.log({ e: 'noShooter' }); return true; }
      if (b.how === 'cara' && !b.hit) {
        if (!b.clA || !W.A[b.clA]) { const df = (W.A[b.cl] && W.A[b.cl].side !== b.side) ? W.A[b.cl] : nearestOf(W, other(b.side), { x: dirOf(b.side) * HL, z: 0 }, (a) => a.slot !== 'BR'); b.clA = df && df.P.id; b.lz = clamp(sh.P.z * 0.25, -2.4, 2.4); }
        if (b.clA) setO(W, b.clA, dirOf(b.side) * (HL - 0.6), b.lz, 1);
      }
      if (!b.st) {
        if (b.header && (W.crossTo !== b.p || B.owner || hyp(B.x - sh.P.x, B.z - sh.P.z) > 2.2)) { W.log({ e: 'headerFallback', d: hyp(B.x - sh.P.x, B.z - sh.P.z) }); b.header = false; }
        if (b.header && b.volley) {
          W.crossTo = null;
          W.startKick({ by: b.p, type: 'shot', wind: 0.06, dir: ang(B.x, B.z, dirOf(b.side) * HL, 0), solve: (W2) => releaseShot(W2, b, sh, false) });
          b.st = 'wind';
          return false;
        }
        if (b.header) {
          W.crossTo = null;
          if (b.how === 'nuzky') W.shotT = S.t;
          releaseShot(W, b, sh, true);
          b.st = 'fly';
          return false;
        }
        const placed = (b.pen || b.fk) && !B.owner && W.setpiece && dist(B, W.setpiece) < 0.4;
        if (placed) {
          const gx = dirOf(b.side) * HL; const a0 = ang(B.x, B.z, gx, 0);
          setO(W, b.p, B.x - Math.cos(a0) * 0.4, B.z - Math.sin(a0) * 0.4, 0.5, a0);
          if (dist(sh.P, B) > 0.75) return false;
          W.startKick({ by: b.p, type: 'shot', wind: 0.12, dir: a0, solve: (W2) => releaseShot(W2, b, sh, false) });
          b.st = 'wind';
          return false;
        }
        if (B.owner !== b.p) {
          if (!B.owner && !W.kick && !bi.out && !bi.inNet && bi.target !== b.p) { bi.target = b.p; bi.noTrap = false; bi.noCollect = false; bi.dest = null; }
          const ow = B.owner && W.A[B.owner]; // přihrávka k střelci nedošla: dojde si pro míč sám
          if (ow && S.t - b._t0 > 0.8 && ow.slot !== 'BR') {
            setO(W, b.p, B.x, B.z, 1); setO(W, B.owner, ow.P.x, ow.P.z, 0.15);
            if (dist(sh.P, ow.P) < 1.3) { if (ow.side !== b.side) sh.P.action = { type: 'tackle', t0: S.t, dur: 0.5, dir: ang(sh.P.x, sh.P.z, B.x, B.z), foot: 'R', side: null, high: false }; W.receive(b.p); }
          }
          if (!B.owner && !W.kick && bi.target === b.p && hyp(B.vx, B.vz) < 2) setO(W, b.p, B.x, B.z, 1);
          return false;
        }
        if (S.t - W.ownT < (b.ls ? 0.35 : 0.25)) return false;
        const gx = dirOf(b.side) * HL;
        const su = sh.P.x * sh.d;
        if (b.how !== 'pulka' && su < (b.ls ? 22 : 30) && S.t - b._t0 < 5)  { const p = toW(b.side, b.ls ? 26 : HL - 13, clamp(sh.P.z * sh.d, -12, 12)); setO(W, b.p, p.x, p.z, 0.8); return false; }
        const heel = b.how === 'patka' && b.result === 'goal';
        W.startKick({ by: b.p, type: heel ? 'heel' : 'shot', wind: heel ? 0.16 : 0.22, dir: ang(B.x, B.z, gx, 0), solve: (W2) => releaseShot(W2, b, sh, false) });
        b.st = 'wind';
        S.focus = { id: b.p, side: b.side, until: S.t + 2.8 };
        return false;
      }
      if (b.st === 'wind') { if (!W.kick) b.st = 'fly'; return false; }
      // let: brankář reaguje
      const dv = W.dive;
      if (dv && W.A[dv.id]) {
        const g = W.A[dv.id];
        if (S.t >= dv.at) {
          if (!dv.started) {
            dv.started = true; g.dive = dv.type === 'dive';
            g.P.action = { type: dv.type, t0: S.t, dur: dv.type === 'dive' ? 1.1 : 0.7, dir: ang(g.P.x, g.P.z, dv.x, dv.z), foot: null, side: dv.side, high: dv.high };
          }
          setO(W, dv.id, dv.x, dv.z, 1);
        } else setO(W, dv.id, g.P.x, g.P.z, 0.2);
      }
      S.bigUntil = b.big ? Math.max(S.bigUntil, S.t + 0.8) : S.bigUntil;
      if (b.result === 'goal' && bi.inNet) return resolve(W, b, 'goal');
      if ((b.result === 'miss' || b.result === 'post' || b.result === 'save') && b.hit) return resolve(W, b, b.result);
      if (b.result === 'miss' && bi.out) return resolve(W, b, 'miss');
      return false;
    },
    end(W) { W.dive = null; },
    abort(W) { W.dive = null; W.bi.plane = null; W.bi.noCollect = false; },
  },
  celebrate: {
    start(W, b) {
      const S = W.S; const a = W.A[b.id];
      S.shown = { ...S.pending };
      S.celeb = { side: b.side, id: b.id, until: S.t + b.dur };
      S.overlay = { text: b.text, sub: b.sub, team: b.side, goal: true, tone: b.tone, until: S.t + b.dur };
      S.netShake = { side: b.side === 'home' ? 1 : 0, until: S.t + 1.1 };
      if (a) S.focus = { id: b.id, side: b.side, until: S.t + b.dur, celeb: true };
      W.next = { type: 'kickoff', side: other(b.side) };
      W.poss = null; W.runs = {};
      W.bi.noCollect = true; W.bi.target = null;
      const d = dirOf(b.side);
      const sz = a ? (Math.sign(a.P.z) || 1) : 1;
      b.C = { x: d * (HL - 7), z: sz * (HW - 7) };
      if (a) a.P.action = { type: 'celebrate', t0: S.t, dur: b.dur - 0.4, dir: ang(a.P.x, a.P.z, b.C.x, b.C.z), foot: null, side: null, high: false };
    },
    update(W, b) {
      const S = W.S;
      const a = W.A[b.id];
      const c = a ? a.P : b.C;
      if (a) setO(W, b.id, b.C.x, b.C.z, 0.85);
      for (const m of agentsOf(W, b.side)) {
        if (m === a || m.slot === 'BR') continue;
        if (dist(m.P, c) > 38) continue;
        const k = (m.P.num || 3) % 6;
        setO(W, m.P.id, c.x - dirOf(b.side) * (1.4 + (k % 3) * 0.9), c.z + (k - 2.5) * 1.1, 0.75);
      }
      for (const m of agentsOf(W, other(b.side))) {
        const k = kickoffUL(m, W.tacs[m.side]);
        setO(W, m.P.id, (m.slot === 'BR' ? -HL + 1 : k.u) * m.d, (m.slot === 'BR' ? 0 : k.l) * m.d, 0.3);
      }
      return S.t - b._t0 >= b.dur;
    },
  },
};

function isSentOff(m, id) {
  for (const s of ['home', 'away']) { const e = (m.teams[s].onPitch || []).find((x) => x.id === id); if (e) return !!e.sentOff; }
  return true;
}

function resolve(W, b, kind) {
  if (!b.resolved) {
    b.resolved = W.S.t;
    if (b.resCap) W.S.caption = capOf(b.resCap);
    W.log({ e: 'shotEnd', result: kind, p: b.p, side: b.side });
  }
  return false;
}

/** Výpočet střely podle výsledku z enginu. Volá se v okamžiku kontaktu s míčem. */
function releaseShot(W, b, sh, header) {
  const S = W.S; const B = S.ball; const bi = W.bi; const R = W.rng;
  W.shotT = S.t; // po střele se o volný míč bojuje (shape.js looseBall)
  const d = dirOf(b.side);
  const gx = d * HL;
  const def = other(b.side);
  const g = gkOf(W, def);
  const gz = g ? g.P.z : 0;
  const y0 = B.y;
  let zt; let yt;
  const res = b.result;
  if (res === 'goal') {
    let sgn = gz > 0.35 ? -1 : gz < -0.35 ? 1 : R.sign();
    zt = sgn * R.range(1.9, 3.25);
    if (Math.abs(zt - gz) < 2.3) { sgn = -sgn; zt = sgn * R.range(2.2, 3.25); }
    yt = header ? R.range(0.15, 1.1) : R() < 0.3 ? R.range(1.6, 2.15) : R.range(0.15, 1.2);
    if (b.pen) { zt = R.sign() * R.range(1.6, 3.15); yt = R.range(0.2, 1.7); if (Math.abs(zt - gz) < 1.5) zt = -zt; }
  } else if (res === 'save') {
    zt = clamp(gz + R.range(-1.9, 1.9), -GOAL_HW + 0.35, GOAL_HW - 0.35);
    yt = header ? R.range(0.3, 1.5) : R.range(0.2, 1.8);
  } else if (res === 'post') {
    if (R() < 0.7) { zt = R.sign() * (GOAL_HW - 0.02); yt = R.range(0.3, 2.1); } else { zt = R.range(-2.8, 2.8); yt = GOAL_H - 0.02; }
  } else {
    if (R() < 0.55 || header || hyp(gx - B.x, B.z) < 9) { zt = R.sign() * R.range(4.3, 7.5); yt = R.range(0.2, header ? 1.2 : 1.8); } else { zt = R.range(-3, 3); yt = R.range(2.8, 4.0); }
  }
  // podoba akce z enginu (resolveShot: extra.how)
  if (res === 'goal' && b.how === 'tyc') { zt = (Math.sign(zt) || 1) * (GOAL_HW - 0.14); yt = R.range(0.3, 1.9); }
  if (res === 'goal' && b.how === 'chyba') { zt = clamp(gz + R.sign() * R.range(0.3, 0.55), -GOAL_HW + 0.3, GOAL_HW - 0.3); yt = R.range(0.1, 0.35); }
  if (res === 'goal' && b.how === 'lob') { yt = R.range(0.9, 1.8); }
  const side0 = Math.sign(B.z) || R.sign();
  if (res === 'goal' && b.how === 'zakrut') { zt = -side0 * R.range(2.3, 3.0); yt = R.range(0.7, 1.9); } // k zadní tyči
  if (res === 'goal' && b.how === 'sibenice') { zt = R.sign() * R.range(2.6, 3.25); yt = R.range(1.95, 2.25); }
  if (res === 'goal' && b.how === 'jesle') { zt = clamp(gz + R.range(-0.15, 0.15), -GOAL_HW + 0.5, GOAL_HW - 0.5); yt = 0.1; }
  if (res === 'goal' && b.how === 'patka') yt = R.range(0.1, 0.5);
  if (res === 'goal' && (b.how === 'prazdna' || b.how === 'pulka')) { zt = R.range(-1.6, 1.6); yt = b.how === 'pulka' ? R.range(0.3, 1.6) : R.range(0.1, 0.6); }
  if (res === 'post' && b.how === 'brevno') { zt = R.range(-2.8, 2.8); yt = GOAL_H - 0.02; }
  if (res === 'save' && b.how === 'cara' && b.clA) zt = b.lz;
  // trenérova volba: kam letí přímý kop nebo penalta
  const near = Math.sign(B.z) || 1; const zd = (k) => (k === 'R' ? d : k === 'L' ? -d : 0); // strany z pohledu střelce
  if (b.fk) {
    const A = { kolem: [near * R.range(2.4, 3), R.range(0.8, 1.6)], pres: [near * R.range(1.4, 2.7), R.range(1.85, 2.2)], pod: [near * R.range(0.8, 2.4), 0.1], brankar: [-near * R.range(2.1, 2.9), R.range(0.7, 1.8)] }[b.aim] || [near * 2.6, 1.6];
    [zt, yt] = A;
    if (res === 'miss') { if (b.aim === 'pres') yt = R.range(2.95, 3.7); else zt = Math.sign(zt) * R.range(4.3, 5.4); }
    if (res === 'save') zt = gz + clamp(zt - gz, -2, 2);
    if (res === 'post') { zt = Math.sign(zt) * (GOAL_HW - 0.02); yt = Math.max(0.4, Math.min(yt, 2)); }
    (W.wall || []).forEach((id) => { const a = W.A[id]; if (a) a.P.action = { type: 'header', t0: S.t + 0.1, dur: 0.75, dir: a.P.heading, foot: null, side: null, high: true }; });
  }
  if (b.pen && b.aimDir) {
    const c = b.aimDir === 'C';
    zt = c ? R.range(-0.35, 0.35) : zd(b.aimDir) * R.range(2.1, 3.05); yt = b.aimHigh && !c ? R.range(1.5, 2.1) : R.range(0.15, 0.7);
    if (res === 'miss') { if (b.aimHigh || c) yt = R.range(2.9, 3.8); else zt = zd(b.aimDir) * R.range(4.1, 5.2); }
    if (res === 'save' && !c) zt = zd(b.aimDir) * R.range(1.6, 2.4);
  }
  const V = b.how === 'lob' && res === 'goal' ? R.range(12.5, 14.5) : b.how === 'chyba' && res === 'goal' ? R.range(16, 19) : b.how === 'patka' ? R.range(13, 16) : b.how === 'nuzky' ? R.range(19, 23) : b.how === 'sibenice' ? R.range(28.5, 31.5) : b.how === 'prazdna' && res === 'goal' ? R.range(14, 18) : b.how === 'pulka' ? R.range(26, 29) : header ? R.range(13, 17) : b.fk ? R.range(19.5, 21.5) : b.pen ? R.range(21, 26) : b.ls ? R.range(27, 31.5) : R.range(25, 30);
  const D = hyp(gx - B.x, zt - B.z);
  const T = D / (V * 0.985);
  const low = b.fk && b.aim === 'pod';
  const v = low ? groundKick(B.x, B.z, gx + d, zt, 13) : airKick(B.x, y0, B.z, gx, yt, zt, T);
  if (b.fk && b.aim === 'kolem') { const c = -near * 7; v.vz -= 0.5 * c * T; bi.curl = { az: c, until: S.t + T }; } // zatočený míč
  if (res === 'goal' && b.how === 'zakrut') { const c = side0 * 8; v.vz -= 0.5 * c * T; bi.curl = { az: c, until: S.t + T }; } // začne mířit ven a stočí se k tyči
  bi.noGoal = res !== 'goal'; bi.noCollect = true; bi.target = null; bi.noTrap = false; bi.out = null; bi.inNet = 0;
  // brankář / tyč
  W.dive = null;
  if (res === 'post') {
    bi.plane = { x: gx - d * 0.12, fn: (W2, hit) => {
      const B2 = W2.S.ball;
      B2.x = hit.x; B2.y = hit.y; B2.z = hit.z;
      const bar = Math.abs(hit.y - GOAL_H) < 0.12;
      B2.vx = -B2.vx * 0.42; B2.vz = bar ? R.range(-2, 2) : -Math.sign(hit.z) * R.range(2, 4.5) + B2.vz * 0.2;
      B2.vy = bar ? -Math.abs(B2.vy) * 0.3 - 1 : B2.vy * 0.4;
      W2.bi.noCollect = false; W2.bi.lastTouch = null;
      b.hit = true;
      W2.log({ e: 'post', bar });
    } };
  }
  const gkGone = g && ((W.gkUp && W.gkUp.id === g.P.id) || W.gkBack === g.P.id) && Math.abs(g.P.x - gx) > 12; // brankář šel do vápna soupeře a nestihl se vrátit
  if (gkGone) W.log({ e: 'emptyNet', gk: g.P.id });
  if (g && !gkGone) { // brankář daleko od branky (šel do vápna soupeře) nezasahuje
    const xp0 = g.P.x;
    const xp = d * Math.min(d * xp0, HL - 0.35);
    const useX = d * B.x < d * xp - 0.5 ? xp : gx - d * 0.4;
    const tc = (useX - B.x) / v.vx;
    const C = airAt({ x: B.x, y: y0, z: B.z }, v, tc); if (low) C.y = 0.1; if (bi.curl && bi.curl.until > S.t) C.z += 0.5 * bi.curl.az * tc * tc;
    const lat = C.z - gz; const sg = Math.sign(lat) || 1;
    const facing = Math.atan2(0, -d);
    const leftZ = Math.sin(facing + Math.PI / 2);
    const sideLR = sg * leftZ > 0 ? 'L' : 'R';
    if (res === 'save' && b.how === 'cara' && b.clA && W.A[b.clA]) {
      // brankář je překonaný, míč z čáry vykopne obránce
      W.dive = { id: g.P.id, at: S.t + 0.15, x: useX, z: gz - Math.sign(lat || 1) * 1.2, type: 'dive', side: sideLR === 'L' ? 'R' : 'L', high: false };
      const cl = W.A[b.clA];
      bi.plane = { x: gx - d * 0.6, fn: (W2, hit) => {
        const B2 = W2.S.ball; B2.x = hit.x; B2.y = hit.y; B2.z = hit.z;
        B2.vx = -d * R.range(9, 13); B2.vy = R.range(3, 6); B2.vz = R.range(-5, 5);
        W2.bi.noGoal = true; W2.bi.noCollect = false; W2.bi.lastTouch = cl.P.id; W2.bi.lastSide = def; W2.poss = null;
        cl.P.action = { type: hit.y > 1.2 ? 'header' : 'tackle', t0: W2.S.t, dur: 0.6, dir: ang(cl.P.x, cl.P.z, -d * 30, 0), foot: 'R', side: null, high: hit.y > 1.2 };
        b.hit = true;
        W2.log({ e: 'lineClear', by: cl.P.id });
      } };
    } else if (res === 'save') {
      const catchIt = Math.abs(lat) < 0.75 && C.y < 1.6 && !b.parry;
      const bodyZ = C.z - sg * Math.min(0.85, Math.abs(lat));
      W.dive = { id: g.P.id, at: S.t + 0.1, x: useX, z: bodyZ, type: catchIt ? 'catch' : 'dive', side: catchIt ? null : sideLR, high: C.y > 1.3 };
      const grab = b.parry ? false : catchIt ? R() < 0.85 : R() < 0.3;
      const corner = false; // rohy rozhoduje engine, aby u každého našeho rohu šlo vybírat
      bi.plane = { x: useX, fn: (W2, hit) => {
        const B2 = W2.S.ball; const bi2 = W2.bi;
        B2.x = hit.x; B2.y = hit.y; B2.z = hit.z;
        b.hit = true;
        bi2.lastTouch = g.P.id; bi2.lastSide = def;
        if (grab) { W2.receive(g.P.id, 'hands'); if (g.P.action) g.P.action.type = catchIt ? 'catch' : 'dive'; }
        else if (corner) { B2.vx = d * R.range(5, 7); B2.vz = (Math.sign(hit.z) || 1) * R.range(5.5, 7.5); B2.vy = R.range(5.2, 6.5); bi2.noGoal = true; bi2.noCollect = true; }
        else if (b.parry) { B2.vx = -d * R.range(3.5, 5); B2.vz = R.range(-1.5, 1.5); B2.vy = R.range(0.6, 1.4); bi2.noGoal = true; bi2.noCollect = false; bi2.noTrap = false; bi2.target = b.p; } // dorážku si vezme jen střelec
        else { B2.vx = -d * R.range(5, 9); B2.vz = (Math.sign(hit.z) || 1) * R.range(3, 7); B2.vy = R.range(1, 3); bi2.noGoal = true; bi2.noCollect = false; }
        if (!grab) W2.poss = null;
        W2.log({ e: 'save', by: g.P.id, grab, corner, reach: hyp(g.P.x - hit.x, g.P.z - hit.z) });
      } };
    } else if (res === 'goal' && b.how === 'jesle') {
      W.dive = { id: g.P.id, at: S.t + 0.12, x: useX, z: gz + R.range(-0.2, 0.2), type: 'catch', side: null, high: true }; // brankář jde rukama nahoru, míč projde dole
    } else if (res === 'goal' && b.how === 'chyba') {
      W.dive = { id: g.P.id, at: S.t + 0.1, x: useX, z: C.z, type: 'catch', side: null, high: false }; // míč mu proklouzne
    } else if (res === 'goal') {
      const reach = Math.max(0, Math.abs(lat) - 1.7);
      W.dive = { id: g.P.id, at: S.t + 0.2, x: useX, z: gz + sg * Math.min(reach, 1.3), type: 'dive', side: sideLR, high: C.y > 1.3 };
    } else if (res === 'post' || (res === 'miss' && Math.abs(C.z) < 5.5 && C.y < 2.6)) {
      W.dive = { id: g.P.id, at: S.t + 0.18, x: useX, z: gz + sg * Math.min(Math.max(0, Math.abs(lat) - 1.6), 1.1), type: 'dive', side: sideLR, high: C.y > 1.3 };
    }
  }
  if (g && b.pen && b.dive && W.dive && b.dive !== b.aimDir) { // brankář šel jinam
    const z = zd(b.dive); W.dive = b.dive === 'C' ? { id: g.P.id, at: S.t + 0.3, x: g.P.x, z: gz, type: 'catch', side: null, high: false } : { ...W.dive, at: S.t + 0.1, z: gz + z * 2, type: 'dive', side: z * Math.sin(Math.atan2(0, -d) + Math.PI / 2) > 0 ? 'L' : 'R' };
  }
  if (header) {
    const keep = sh.P.action && ['header', 'bicycle', 'diveHeader'].includes(sh.P.action.type);
    sh.P.action = keep ? sh.P.action : { type: 'header', t0: S.t, dur: 0.6, dir: Math.atan2(v.vz, v.vx), foot: null, side: null, high: true };
    B.owner = null; B.vx = v.vx; B.vy = v.vy; B.vz = v.vz; B.kind = b.how === 'nuzky' ? 'shot' : 'header';
    bi.lastTouch = sh.P.id; bi.lastSide = sh.side; bi.held = null;
    W.poss = null;
    W.log({ e: 'kick', kind: 'header', by: sh.P.id, side: sh.side, speed: v.speed, x: B.x, z: B.z, headDist: hyp(B.x - sh.P.x, B.z - sh.P.z), y: B.y });
  }
  W.log({ e: 'shot', by: sh.P.id, side: sh.side, result: res, how: b.how || null, header, pen: !!b.pen, fk: !!b.fk, aim: b.aim || null, dir: b.aimDir || null, dive: b.dive || null, near, d, gkz: W.dive ? W.dive.z : null, ls: !!b.ls, speed: v.speed, T, zt, yt, dist: hyp(gx - B.x, B.z) });
  W.poss = null;
  return { ...v, kind: 'shot', noCollect: true, noGoal: res !== 'goal', T };
}
