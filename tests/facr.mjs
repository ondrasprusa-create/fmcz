// Kontrola importu fotbal.cz: soupisky, nové III. třídy, několik sezón pyramidy.
// Spuštění: ./tests/build-engine.sh && node tests/facr.mjs [klub] [sezóny]
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
const clubId = process.argv[2] || 'tatobity';
const seasons = +(process.argv[3] || 3);
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
['L9CL', 'L9LBJ', 'L9LBS', 'L9SM'].forEach((id) => {
  const L = E.LEAGUE_BY_ID[id]; if (!L) return fail('chybí liga ' + id);
  const cl = E.INITIAL_LEAGUES[id]; cl.forEach((c) => { if (!E.CLUB_BY_ID[c]) fail('neznámý klub ' + c); });
  console.log(id, L.full, cl.length, 'klubů, nadřazená', L.upTo);
});
console.log('Pod OP Liberec:', (E.CZ_KIDS.P8LB || []).map((l) => l.id).join(', '));
if (!E.CLUB_BY_ID[clubId]) { console.log('klub neexistuje', clubId); process.exit(1); }
let g = E.createGame(clubId, 'Test');
const sq = g.players[clubId] || [];
console.log(`\n${E.CLUB_BY_ID[clubId].name} (${E.userLeague(g)}): ${sq.length} hráčů – ${sq.slice(0, 6).map((p) => `${p.name} ${p.pos} ${p.age} CA${p.ovr}`).join(', ')}`);
const sl = g.players['slavia-praha'];
if (sl) console.log('Slavia:', sl.slice(0, 5).map((p) => `${p.name} ${p.pos} ${p.age} ${p.nat} CA${p.ovr}`).join(', '));
for (let s = 0; s < seasons; s++) {
  const t0 = Date.now(); let n = 0;
  while (!g.seasonOver && n < 300) {
    n++;
    if (E.euroDue(g)) { const f = E.euroFixture(g); const m = E.simulateToEnd(E.createMatch(g, { ...f, euro: true })); E.advanceEuro(g, m); continue; }
    if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); continue; }
    E.advanceRound(g, null);
  }
  if (!g.seasonOver) fail('sezóna neskončila');
  const lid = E.userLeague(g);
  const sizes = ['L8LB', 'L8CL', 'L8SM', 'L9CL', 'L9LBJ', 'L9LBS', 'L9SM', 'L5LBK'].map((id) => `${id}:${g.leagues[id] ? g.leagues[id].clubs.length : '-'}`).join(' ');
  console.log(`sezóna ${s + 1}: ${n} kol, ${Date.now() - t0} ms, ${lid}, ${sizes}`);
  E.startNewSeason(g);
}
const allIds = Object.values(g.leagues).flatMap((l) => l.clubs || []);
const dup = allIds.filter((x, i) => allIds.indexOf(x) !== i);
if (dup.length) fail('klub ve dvou soutěžích: ' + [...new Set(dup)].slice(0, 5));
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
