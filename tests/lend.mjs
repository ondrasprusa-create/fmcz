// Poskytnutí hráče na jeden zápas jiného týmu (B-tým, mládež) na zvolený počet minut.
// Spuštění: bash tests/build-engine.sh && node tests/lend.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const id = ['cze-004', 'cze-001', 'cze-002'].find((c) => { const g = E.createGame(c, 'T'); return g.reserveId && g.players[g.reserveId] && g.academy; });
if (!id) { console.log('žádný klub s B-týmem a akademií'); process.exit(1); }
const g = E.createGame(id, 'T');
const A = g.players[g.clubId];
const old = A.find((p) => p.age >= 24);
const young = A.find((p) => p.age <= 19) || (() => { const p = A.find((x) => x !== old); p.age = 19; return p; })();
// cíle
const tOld = E.lendTargets(g, old.id);
console.log('cíle pro', old.name, old.age, tOld.join(','));
if (!tOld.includes('B')) fail('B-tým chybí mezi cíli');
if (tOld.includes('U19')) fail('starší hráč smí do U19');
if (E.setLend(g, old.id, 'U19', 90).ok) fail('starší hráč poslán do U19');
// B-tým, poločas
let r = E.setLend(g, old.id, 'B', 45); console.log(r.ok || r.error);
if (!old.lend || old.lend.min !== 45 || old.lend.to !== 'B') fail('poskytnutí do B se neuložilo');
// mládež, 30 minut
const yc = E.lendTargets(g, young.id).find((c) => c !== 'B' && c !== 'U21') || 'U21';
r = E.setLend(g, young.id, yc, 30); console.log(r.ok || r.error);
if (!young.lend || young.lend.to !== yc) fail('poskytnutí do mládeže se neuložilo');
// zrušení a znovu
E.setLend(g, young.id, ''); if (young.lend) fail('zrušení nefunguje');
E.setLend(g, young.id, yc, 30);
// odehrát pár kol
[old, young].forEach((p) => { p.injury = 0; p.suspended = 0; p.fitness = 100; });
const b0 = old.bapps || 0; const g0 = young.gapps || 0;
let msgs = 0;
for (let i = 0; i < 6 && (old.lend || young.lend); i++) { [old, young].forEach((p) => { p.injury = 0; p.suspended = 0; p.fitness = 100; }); E.advanceRound(g, null); }
const oq = g.players[g.clubId].find((x) => x.id === old.id) || old;
if (oq.lend) fail('poskytnutí do B se po zápase nezrušilo');
if ((oq.bapps || 0) !== b0 + 1) fail(`za B odehrál ${(oq.bapps || 0) - b0} zápasů místo 1`);
if (!g.players[g.clubId].some((x) => x.id === old.id) || g.players[g.reserveId].some((x) => x.id === old.id)) fail('hráč nezůstal v A-týmu');
if (young.lend) fail(`poskytnutí do ${yc} se po zápase nezrušilo`);
if ((young.gapps || 0) !== g0 + 1) fail(`za ${yc} odehrál ${(young.gapps || 0) - g0} zápasů místo 1`);
const m = g.inbox.filter((x) => /poskytnutí hráči/.test(x.title));
m.forEach((x) => console.log('\n' + x.title + '\n' + x.body));
if (m.length < 2) fail('chybí zprávy o zápasech');
// limit
const five = A.filter((p) => p !== old && p.age >= 20).slice(0, 6);
const res = five.map((p) => E.setLend(g, p.id, 'B', 90));
if (!res[5] || !res[5].error) fail('limit 5 hráčů na zápas nefunguje');
console.log(errs ? `\n${errs} chyb` : '\nOK – 0 chyb');
process.exit(errs ? 1 : 0);
