// Je každý taktický pokyn na hřišti vidět? Stejné zápasy, mění se jen pokyn domácích a měří se, co hráči dělají.
// Spuštění: bash tests/build-engine.sh && node tools/tac_check.mjs [zápasů]
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const seedR = (n) => { let rs = n; Math.random = () => { rs = (rs + 0x6d2b79f5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
seedR(3); const E = await import('../tests/engine.mjs'); const { createPitchSim } = await import('../src/match/sim/sim.js');
const N = +(process.argv[2] || 6); const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const g = E.createGame('cze-001', 'T'); const fx = g.fixtures.slice(1, 4).flat().slice(0, N);
function run(tac, lead) {
  const M = { hold: [], len: [], wing: [], ls: [], pressD: [], fwdDef: [], gain: [], slide: 0, win: 0, line: [], flat: [], restart: [], passes: 0, width: [], off: 0 };
  fx.forEach((f, i) => {
    seedR(50 + i); let m = E.createMatch(g, f); m.teams.home.tac = { ...m.teams.home.tac, ...tac }; m.teams.away.tac = { ...m.teams.away.tac, tackle: 'normal', counter: false, trap: false, waste: false };
    if (lead) { m.score.home = 3; } let want = false; const ctl = { running: true, speed: 4, vmode: 'full', frozen: false, done: () => { want = true; }, onHud() {} };
    const sim = createPitchSim(m, { seed: i + 1, trace: true }); const W = sim._world; let ti = 0; let nx = 0; let own = null; let ot = 0; let won = null; let spT = null; let lastHold = null; let lastSide = null; let slT = null;
    W.onTick = () => {
      const S = W.S; const B = S.ball; const o = B.owner && S.players[B.owner]; const late = !lead || m.minute >= 66;
      if (o && lastSide === 'away' && o.side === 'home' && !W.setpiece && o.slot !== 'BR') won = { t: S.t, x: B.x }; if (o) lastSide = o.side;
      if (B.owner !== own) { if (own && S.players[own] && S.players[own].side === 'home' && !B.owner) lastHold = S.t - ot; own = B.owner; ot = S.t; }
      if (won && S.t - won.t > 4) { if (W.poss === 'home' && !W.setpiece) M.gain.push(B.x - won.x); won = null; }
      if (W.setpiece && W.setpiece.side === 'home' && W.setpiece.type !== 'kickoff') { if (spT === null) spT = S.t; } else if (spT !== null) { if (late) M.restart.push(S.t - spT); spT = null; }
      for (; ti < sim.trace.length; ti++) { const x = sim.trace[ti]; if (x.e === 'kick' && x.side === 'home' && x.to && !x.restart && ['pass', 'lofted', 'through'].includes(x.kind) && late) { M.passes++; M.len.push(x.d); const r = S.players[x.to]; if (r) M.wing.push(Math.abs(r.z) > 18 ? 100 : 0); if (lastHold !== null) M.hold.push(Math.min(6, lastHold)); } if (x.e === 'win' && x.side === 'home') M.win++; if (x.e === 'shot' && x.side === 'home' && !x.pen && !x.fk && !x.header) M.ls.push(x.dist > 21 ? 100 : 0); if (x.e === 'offside' && x.side === 'away') M.off++; }
      if (S.t < nx || W.setpiece) return; nx = S.t + 0.2; const H = Object.values(S.players).filter((p) => p.side === 'home' && p.slot !== 'BR'); const sl = H.find((p) => p.action && p.action.type === 'slide'); if (sl && sl.action.t0 !== slT) { slT = sl.action.t0; M.slide++; }
      if (W.poss === 'away' && o && o.side === 'away' && o.slot !== 'BR') { const bx = B.x; if (bx > -20) M.pressD.push(avg(H.map((p) => Math.hypot(p.x - o.x, p.z - o.z)).sort((a, b) => a - b).slice(0, 4))); M.fwdDef.push(avg(H.filter((p) => p.slot === 'ÚTO').map((p) => p.x))); if (bx > -10 && bx < 25) { const D = H.filter((p) => p.slot === 'OBR').map((p) => p.x); M.line.push(avg(D)); const c = avg(D); const E2 = [...D].sort((a, b) => Math.abs(a - c) - Math.abs(b - c)).slice(0, -1); M.flat.push(Math.max(...E2) - Math.min(...E2)); } /* jeden vystupuje k míči */ }
      if (W.poss === 'home' && B.x > -10) M.width.push(Math.max(...H.map((p) => p.z)) - Math.min(...H.map((p) => p.z)));
    };
    let k = 0; while (k++ < 160000) { sim.step(1 / 60, ctl); if (want) { want = false; m = E.simulateMinute(m); if (m.spAsk) m = E.decideSetPiece(m, {}); if (m.paused) m = { ...m, paused: false, alert: null }; if (m.status === 'halftime') m = { ...m, status: 'live' }; if (lead) m = { ...m, score: { home: 3, away: 0 } }; sim.sync(m); } if (m.status === 'finished' && sim.state.done) break; }
  });
  return { drzeni: avg(M.hold), delka: avg(M.len), kridla: avg(M.wing), dalka: avg(M.ls), odstup: avg(M.pressD), hroty: avg(M.fwdDef), zisk: avg(M.gain), skluzy: M.slide / N, rada: avg(M.line), rovna: avg(M.flat), standardka: avg(M.restart), sirka: avg(M.width), ofsajdy: M.off / N };
}
const ONLY = process.argv[3] ? new RegExp(process.argv[3]) : /./;
const T = [
  ['Tempo 10 → 90', { tempo: 10 }, { tempo: 90 }, 'drzeni', -0.25, 's drží míč před přihrávkou'],
  ['Přihrávky krátké → dlouhé', { passing: 5 }, { passing: 95 }, 'delka', 3, 'm délka přihrávky'],
  ['Útok středem → po křídlech', { through: 'stred' }, { through: 'kridla' }, 'kridla', 12, '% přihrávek na křídlo'],
  ['Šířka 10 → 90', { width: 10 }, { width: 90 }, 'sirka', 4, 'm šíře týmu s míčem'],
  ['Presink 10 → 90', { press: 10 }, { press: 90 }, 'odstup', -1.2, 'm čtyři nejbližší od soupeře s míčem'],
  ['Obranná linie 10 → 90', { line: 10 }, { line: 90 }, 'rada', 6, 'm poloha obrany'],
  ['Protiútoky: útočníci bez míče', { counter: false }, { counter: true }, 'hroty', 3, 'm poloha útočníků při bránění'],
  ['Protiútoky: postup po zisku', { counter: false }, { counter: true }, 'zisk', 2, 'm dopředu za 4 s po zisku'],
  ['Souboje opatrně → tvrdě', { tackle: 'mirne' }, { tackle: 'tvrde' }, 'skluzy', 3, 'skluzů na zápas'],
  ['Ofsajdová past', { trap: false }, { trap: true }, 'rada', 1.5, 'm poloha obrany (vystupuje)'],
  ['Zdržování za stavu 3:0', { waste: false }, { waste: true }, 'standardka', 1, 's do rozehrání', true],
  ['Zdržování: držení míče', { waste: false }, { waste: true }, 'drzeni', 0.4, 's drží míč před přihrávkou', true],
  ['Střely z dálky málo → často', { ls: 'malo' }, { ls: 'hodne' }, 'dalka', 8, '% střel z dálky'],
];
let bad = 0; const memo = {}; const R = (t, l) => (memo[JSON.stringify(t) + !!l] = memo[JSON.stringify(t) + !!l] || run(t, l));
T.filter((x) => ONLY.test(x[0])).forEach(([n, a, b, k, min, u, lead]) => { const x = R(a, lead)[k]; const y = R(b, lead)[k]; const ok = min > 0 ? y - x >= min : y - x <= min; if (!ok) bad++; console.log(`${ok ? 'OK   ' : 'SLABÉ'} ${n.padEnd(34)} ${x.toFixed(1)} → ${y.toFixed(1)} ${u}`); });
console.log(bad ? `${bad} pokynů není dost vidět` : 'OK – 0 chyb'); process.exit(bad ? 1 : 0);
