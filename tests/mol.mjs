// MOL Cup: losování, průběh kol, zápasy uživatele, vítěz -> Evropská liga.
// Spuštění: ./tests/build-engine.sh && node tests/mol.mjs [klub] [sezóny]
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
const clubId = process.argv[2] || 'slavia-praha';
const seasons = +(process.argv[3] || 2);
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame(clubId, 'Test');
const name = (id) => (E.CLUB_BY_ID[id] ? E.CLUB_BY_ID[id].name : id);
for (let s = 0; s < seasons; s++) {
  const M = g.mol;
  if (!M) { console.log('bez MOL Cupu'); break; }
  console.log(`\nSezóna ${s + 1}: ${M.count} klubů, vstup ${M.entry.map((e) => e.length).join('/')}, cíle ${M.targets.join('/')}, my: ${M.user.in ? 've hře' : 'ne'}`);
  let n = 0;
  while (!g.seasonOver && n < 400) {
    n++;
    if (E.euroDue(g)) {
      const q = E.dueExtra(g);
      const f = E.euroFixture(g); const m = E.simulateToEnd(E.createMatch(g, { ...f, euro: true }));
      if (q.src === 'mol') console.log(`  ${q.label} (po ${q.after}. kole): ${name(m.homeId)} – ${name(m.awayId)} ${m.score.home}:${m.score.away}`);
      E.advanceEuro(g, m); continue;
    }
    if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); continue; }
    E.advanceRound(g, null);
  }
  if (!g.seasonOver) fail('sezóna neskončila');
  M.rounds.forEach((r) => {
    if (!r.done) fail(`kolo ${r.id} nedohráno`);
    const ids = [...r.byes, ...(r.ties || []).flatMap((t) => [t.h, t.a])];
    if (new Set(ids).size !== ids.length) fail(`kolo ${r.id}: klub dvakrát`);
    const up = (r.ties || []).filter((t) => t.w && E.CLUB_BY_ID[t.w] && t.w !== t.h && t.w !== t.a).length;
    if (up) fail(`kolo ${r.id}: vítěz mimo zápas`);
    const surprise = (r.ties || []).filter((t) => g.clubs[t.w] && g.clubs[t.h] && E.LEAGUE_BY_ID[g.clubs[t.w].lg].tier > E.LEAGUE_BY_ID[g.clubs[t.w === t.h ? t.a : t.h].lg].tier).length;
    console.log(`  ${r.label.padEnd(12)} po ${String(r.after).padStart(2)}. kole: ${String((r.ties || []).length).padStart(3)} zápasů, ${String(r.byes.length).padStart(3)} volný los, překvapení ${surprise}`);
  });
  const F = M.rounds[7].ties[0];
  console.log(`  Finále: ${name(F.h)} – ${name(F.a)} ${F.hg}:${F.ag}${F.pen ? ' pen.' : ''} → vítěz ${name(M.winner)}; náš výsledek: ${M.user.result || '-'}; vyděláno ${M.user.earned}`);
  E.startNewSeason(g);
  const ent = g.cups && g.cups.entrants && g.cups.entrants[M.winner];
  const L = g.clubs[M.winner] && E.LEAGUE_BY_ID[g.clubs[M.winner].lg];
  console.log(`  Vítěz v další sezóně v Evropě: ${ent ? ent.start : 'ne'} (${L ? L.short : '?'})`);
  if (!ent && L && L.tier <= 2) fail('vítěz poháru nedostal evropský pohár');
}
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
