// Hráči A-týmu nominovaní i na zápasy B-týmu: zůstávají v A-týmu, za béčko nastoupí a počítají se jim zápasy B.
// Spuštění: bash tests/build-engine.sh && node tests/dual.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const id = ['cze-004', 'cze-001', 'cze-002'].find((c) => { const g = E.createGame(c, 'T'); return g.reserveId && g.players[g.reserveId]; });
if (!id) { console.log('žádný klub s B-týmem'); process.exit(1); }
const g = E.createGame(id, 'T');
const A = g.players[g.clubId];
const starter = A.find((p) => p.id === g.lineup[5]);
const picks = [starter, ...[...A].filter((p) => p !== starter).sort((a, b) => a.ovr - b.ovr).slice(0, 5)];
picks.slice(0, 5).forEach((p) => { const r = E.toggleDual(g, p.id); if (r.error) fail(r.error); });
if (!E.toggleDual(g, picks[5].id).error) fail('šestý hráč prošel přes limit');
if (E.toggleDual(g, g.players[g.reserveId][0].id).error === undefined) fail('hráč B-týmu jde nominovat');
const duals = picks.slice(0, 5);
duals.forEach((p) => { p.fitness = 100; p.injury = 0; p.suspended = 0; });
const b0 = Object.fromEntries(duals.map((p) => [p.id, p.bapps || 0]));
let rounds = 0;
for (let i = 0; i < 4; i++) {
  duals.forEach((p) => { p.fitness = 100; p.injury = 0; p.suspended = 0; });
  E.advanceRound(g, null); rounds++;
}
duals.forEach((p) => {
  const inA = g.players[g.clubId].some((x) => x.id === p.id);
  const inB = g.players[g.reserveId].some((x) => x.id === p.id);
  if (!inA) fail(`${p.name} zmizel z A-týmu`);
  if (inB) fail(`${p.name} zůstal v kádru B-týmu`);
  const q = g.players[g.clubId].find((x) => x.id === p.id) || p;
  if ((q.bapps || 0) - b0[p.id] < 2) fail(`${p.name} odehrál za B jen ${(q.bapps || 0) - b0[p.id]} z ${rounds} kol`);
});
{ const q = g.players[g.clubId].find((x) => x.id === starter.id); if (!(q.apps >= 3)) fail(`hráč základní sestavy ${q.name} nehrál za A (${q.apps})`); }
console.log(`${id}: B-tým ${E.CLUB_BY_ID[g.reserveId].name}, nominovaní: ${duals.map((p) => { const q = g.players[g.clubId].find((x) => x.id === p.id) || p; return `${p.name} ${q.bapps - b0[p.id]} záp. B, ${q.apps} záp. A`; }).join('; ')}`);
// zrušení nominace
E.toggleDual(g, duals[0].id);
if (g.players[g.clubId].find((x) => x.id === duals[0].id).dual) fail('nominace nejde zrušit');
console.log(`Hotovo, chyb: ${errs}`);
process.exit(errs ? 1 : 0);
