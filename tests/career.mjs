// Herní kariéra hráče (p.car): řádek za sezónu a klub, přestup během sezóny rozdělí statistiky, součty sedí.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('cze-009', 'T');
const cid = g.clubId; const R = E.roundsOf(g);
const other = Object.keys(g.players).find((id) => id !== cid && g.players[id].length > 15);
const play = () => {
  const f = g.fixtures[g.round].find((x) => x.home === cid || x.away === cid);
  E.advanceRound(g, f ? E.simulateToEnd(E.createMatch(g, f)) : null);
};
while (g.round < Math.floor(R / 2)) play();
// ručně přesuneme hráče z jiného klubu k nám, jako by přestoupil
const mover = g.players[other].reduce((b, p) => ((p.apps || 0) > (b.apps || 0) ? p : b));
const half = { apps: mover.apps, goals: mover.goals || 0 };
g.players[other] = g.players[other].filter((p) => p !== mover); g.players[cid].push(mover);
while (g.round < R) play();
const full = { apps: mover.apps, goals: mover.goals || 0 };
const season = g.season;
E.startNewSeason(g);
const rows = (mover.car || []).filter((r) => r[0] === season);
console.log('přestupující hráč:', mover.name, JSON.stringify(rows));
if (rows.length !== 2) fail(`čekal jsem 2 řádky (starý a nový klub), je ${rows.length}`);
else {
  if (rows[0][1] !== other || rows[1][1] !== cid) fail('kluby v řádcích nesedí');
  if (rows[0][2] !== half.apps) fail(`zápasy ve starém klubu ${rows[0][2]} ≠ ${half.apps}`);
  if (rows[0][2] + rows[1][2] !== full.apps) fail('součet zápasů nesedí');
  if (rows[0][3] + rows[1][3] !== full.goals) fail('součet gólů nesedí');
}
const stay = g.players[cid].find((p) => p !== mover && (p.car || []).length);
if (!stay) fail('hráči našeho klubu nemají kariéru');
else if (stay.car.filter((r) => r[0] === season).length !== 1) fail('hráč bez přestupu má mít jeden řádek za sezónu');
const n = Object.values(g.players).flat().filter((p) => !(p.car || []).length).length;
console.log('hráčů bez řádku po sezóně (noví mladíci):', n);
console.log('Hotovo, chyb:', errs);
