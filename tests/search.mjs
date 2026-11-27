// Sledované soutěže (statistiky bez plné simulace), vyhledávání hráčů, nabídka z vyhledávání.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('slavia-praha', 'T');
const lid = 'L3A';
let r = E.watchLeague(g, lid, true); console.log(r.ok || r.error);
if (!E.isTracked(g, lid)) fail('soutěž se nesleduje');
for (let i = 0; i < 8; i++) E.advanceRound(g, null);
const sc = E.topScorers(g, 5, lid);
console.log('Střelci ČFL A po 8 kolech:', sc.map((p) => `${p.name} ${p.goals} (${p.apps} záp., známka ${(p.rs / p.rn).toFixed(2)})`).join('; '));
if (!sc.length) fail('žádní střelci ve sledované soutěži');
const pool = E.searchPool(g);
console.log('Hledání: hráčů', pool.length);
const hit = pool.find(({ p, cid }) => cid && g.clubs[cid].lg === lid && p.goals > 0);
r = E.marketEntryFor(g, hit.p.id); const e = g.market.find((x) => x.id === r.entryId);
console.log('Nabídka z hledání:', hit.p.name, '→ cena', e && e.price, e && e.sourceName);
r = E.makeBid(g, e.id, e.price * 1.3); console.log(r.ok || r.error);
// sezóna dál: sledované soupisky přežijí přechod sezóny
while (!g.seasonOver) { if (E.euroDue(g)) { const f = E.euroFixture(g); E.advanceEuro(g, E.simulateToEnd(E.createMatch(g, { ...f, euro: true }))); } else if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); } else E.advanceRound(g, null); }
E.startNewSeason(g);
const kept = g.leagues[lid].clubs.filter((id) => g.players[id]).length;
console.log('Po nové sezóně načtených klubů ČFL A:', kept, '/', g.leagues[lid].clubs.length);
if (kept < g.leagues[lid].clubs.length) fail('sledovaná soutěž ztratila soupisky');
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
