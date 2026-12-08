// Oslavy: titul a postup se poznají hned, jak jsou jisté (ne až na konci sezóny), a jen jednou.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const lgOf = {}; Object.entries(E.INITIAL_LEAGUES).forEach(([l, ids]) => ids.forEach((id) => { lgOf[id] = l; }));
const run = (cid, boost) => {
  const g = E.createGame(cid, 'T');
  if (boost) g.players[cid].forEach((p) => { p.ovr = 96; p.fitness = 100; });
  const R = E.roundsOf(g); let first = null; let msgs = 0;
  while (g.round < R) {
    const f = g.fixtures[g.round].find((x) => x.home === cid || x.away === cid);
    const m = f ? E.simulateToEnd(E.createMatch(g, f)) : null;
    if (m) { const us = f.home === cid ? 'home' : 'away'; const d = m.score[us] - m.score[us === 'home' ? 'away' : 'home']; const live = E.clinchState(g, d > 0 ? 3 : d === 0 ? 1 : 0); if (E.clinchNew(g, live) && first == null) first = { live, round: g.round + 1 }; }
    const before = g.celebr && g.celebr.kind;
    E.advanceRound(g, m);
    if (boost) g.players[cid].forEach((p) => { p.ovr = 96; p.fitness = 100; p.injury = 0; p.suspended = 0; });
    if (g.celebr && g.celebr.kind !== before) msgs++;
  }
  const t = E.computeTable(g); const me = t.find((r) => r.id === cid);
  return { g, first, msgs, pos: me.pos, R };
};
const top = Object.keys(lgOf).find((id) => E.LEAGUE_BY_ID[lgOf[id]].tier === 1 && E.LEAGUE_BY_ID[lgOf[id]].country === 'CZE');
const a = run(top, true);
console.log('1. liga, posílený tým:', a.pos, '. místo, oslava', a.g.celebr && a.g.celebr.kind, 'v', a.g.celebr && a.g.celebr.round, '. kole z', a.R, '| živě po hvizdu:', JSON.stringify(a.first));
if (a.pos !== 1 || !a.g.celebr || a.g.celebr.kind !== 'titul') fail('mistr nedostal oslavu');
if (a.g.celebr && a.g.celebr.round >= a.R) console.log('  (titul až v posledním kole)');
if (a.msgs !== 1) fail(`titul oznámen ${a.msgs}×`);
if (!a.g.inbox.some((x) => /MISTŘI/.test(x.title))) fail('chybí zpráva o titulu');
if (a.first && a.first.round > a.g.celebr.round) fail('živá kontrola přišla později než po kole');
const lower = Object.keys(lgOf).find((id) => { const L = E.LEAGUE_BY_ID[lgOf[id]]; return L.tier === 5 && L.country === 'CZE' && L.up > 0 && !E.RESERVE_PARENT[id]; });
const b = run(lower, true);
console.log('Divize, posílený tým:', b.pos, '. místo, oslava', b.g.celebr && b.g.celebr.kind, 'v', b.g.celebr && b.g.celebr.round, '. kole, postup', b.g.celebr && b.g.celebr.up, '| zpráv', b.msgs);
if (!b.g.celebr || !b.g.celebr.up) fail('postup bez oslavy');
const c = run(top, false);
const ct = E.computeTable(c.g); const cme = ct.find((r) => r.id === top);
console.log('1. liga bez posílení:', cme.pos, '. místo, oslava', c.g.celebr ? c.g.celebr.kind : 'žádná');
if (c.g.celebr && cme.pos !== 1) fail('oslava titulu, ale tým není první');
if (!c.g.celebr && cme.pos === 1) fail('mistr bez oslavy');
console.log(errs ? `Chyb: ${errs}` : 'Hotovo, chyb: 0');
