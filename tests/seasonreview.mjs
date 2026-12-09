// Sezóna v číslech: MVP sezóny, lídři týmu a srovnání s ligou na konci sezóny.
// Spuštění: bash tests/build-engine.sh && node tests/seasonreview.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('cze-001', 'T');
let n = 0;
while (!g.seasonOver && n < 400) {
  if (E.euroDue(g)) { const f = E.euroFixture(g); E.advanceEuro(g, E.simulateToEnd(E.createMatch(g, { ...f, euro: true }))); } else if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); } else E.advanceRound(g, null);
  n++;
}
if (!g.seasonOver) fail('sezóna neskončila');
const H = g.history[g.history.length - 1];
console.log('MVP v historii:', JSON.stringify(H.mvp));
if (!H.mvp || !H.mvp.name) fail('MVP se neuložilo do historie');
if (!g.inbox.some((m) => /^MVP sezóny/.test(m.title))) fail('chybí zpráva o MVP');
const R = E.seasonReview(g);
console.log('MVP', R.mvp && `${R.mvp.name} ${R.mvp.pos} ${R.mvp.apps} záp. ${R.mvp.goals} g. ${R.mvp.assists} as.`, 'mladý', R.young && R.young.name);
if (!R.mvp || R.mvp.apps < R.rounds * 0.3) fail('MVP odehrál málo zápasů');
const L = R.leaders;
console.log('střelec', L.goals && `${L.goals.name} ${L.goals.goals}`, 'asistence', L.assists && `${L.assists.name} ${L.assists.assists}`, 'známka', L.rating && (L.rating.rs / L.rating.rn).toFixed(2));
const sq = g.players[g.clubId];
const maxG = Math.max(...sq.map((p) => p.goals || 0));
if (!L.goals || L.goals.goals !== maxG) fail('nejlepší střelec týmu nesedí');
if (R.young && R.young.age > 21) fail('mladý hráč je starší než 21');
console.log('liga střelci', R.league.goals.map((x) => `${x.p.name} ${x.p.goals}`).join(', '));
if (R.league.goals.length < 3) fail('chybí střelci ligy');
for (let i = 1; i < R.league.goals.length; i++) if (R.league.goals[i].p.goals > R.league.goals[i - 1].p.goals) fail('střelci ligy nejsou seřazení');
if (!R.league.mvp) fail('chybí hráč sezóny v lize');
console.log('tým vs liga', R.team.map((t) => `${t.k} ${t.v.toFixed(1)} (${t.rank}/${t.n})`).join(', '));
if (R.team.length < 5) fail('chybí srovnání týmu s ligou');
if (!R.rows.length || R.rows.some((r) => !r.p.apps)) fail('tabulka hráčů je prázdná nebo s hráči bez zápasu');
const fa = (g.freeAgents || [])[0];
if (fa) Object.assign(fa, { goals: 6, assists: 3, apps: 16 });
E.startNewSeason(g);
const inGame = fa && [...(g.freeAgents || []), ...Object.values(g.players).flat()].find((p) => p.id === fa.id);
if (inGame && (inGame.goals || inGame.apps)) fail('volný hráč si nesl statistiky do nové sezóny');
if ((g.freeAgents || []).some((p) => p.goals || p.apps)) fail('volní hráči mají statistiky z minulé sezóny');
// oprava starých uložených her: před 1. kolem nikdo nesmí mít góly
const cid = g.leagues[E.userLeague(g)].clubs.find((c) => c !== g.clubId && g.players[c]);
const bad = g.players[cid][0]; Object.assign(bad, { goals: 6, assists: 3, apps: 16 });
delete g.statFix; E.ensureStatFix(g);
if (bad.goals || bad.apps) fail('oprava nevynulovala góly z minulé sezóny');
if (E.topScorers(g, 5).length) fail(`před začátkem sezóny jsou v tabulce střelci: ${E.topScorers(g, 5).map((p) => p.name).join(', ')}`);
if (g.history[g.history.length - 1].mvp == null) fail('MVP zmizelo z historie po startu nové sezóny');
console.log(errs ? `Hotovo, chyb: ${errs}` : 'Hotovo, 0 chyb');
process.exit(errs ? 1 : 0);
