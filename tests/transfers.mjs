// Smlouvy, AI přestupy, rozhovory hráčů přes více sezón.
// Spuštění: ./tests/build-engine.sh && node tests/transfers.mjs [klub] [sezóny]
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
const clubId = process.argv[2] || 'slavia-praha';
const seasons = +(process.argv[3] || 2);
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame(clubId, 'Test');
console.log(`${E.CLUB_BY_ID[clubId].name}: profesionální klub = ${E.proClub(g, clubId)}`);
const seen = new Set();
const count = (re) => g.inbox.filter((m) => re.test(m.title) && !seen.has(m.id) && seen.add(m.id)).length;
for (let s = 0; s < seasons; s++) {
  let n = 0; const tally = { zpravy: 0, leto: 0, pred: 0, konec: 0, talk: 0, klauz: 0, slib: 0 };
  while (!g.seasonOver && n < 500) {
    n++;
    if (E.euroDue(g)) { const f = E.euroFixture(g); const m = E.simulateToEnd(E.createMatch(g, { ...f, euro: true })); E.advanceEuro(g, m); }
    else if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); }
    else { const f = (g.fixtures[g.round] || []).find((x) => x.home === g.clubId || x.away === g.clubId); E.advanceRound(g, f ? E.simulateToEnd(E.createMatch(g, f)) : null); }
    g.inbox.filter((m) => m.talk && m.talk.status === 'pending').forEach((m) => { tally.talk++; E.respondTalk(g, m.id, Math.floor(Math.random() * m.talk.opts.length)); });
    tally.zpravy += count(/^Přestup(ové zprávy)?:/); tally.pred += count(/předsmlouvu/); tally.klauz += count(/^Klauzule/); tally.slib += count(/slib/);
  }
  if (!g.seasonOver) fail('sezóna neskončila');
  E.startNewSeason(g);
  tally.leto += count(/^Letní přestupy/); tally.konec += count(/^Konec smluv/);
  const ids = Object.values(g.players).flat().map((p) => p.id);
  if (new Set(ids).size !== ids.length) fail('hráč ve dvou klubech');
  const sizes = Object.entries(g.players).filter(([id]) => g.clubs[id]).map(([, sq]) => sq.length);
  const bad = sizes.filter((x) => x < 16 || x > 34).length;
  if (bad) fail(`${bad} kádrů mimo 16–34 hráčů`);
  const sq = g.players[g.clubId];
  const noCe = E.proClub(g, g.clubId) ? sq.filter((p) => !p.ce && !p.loan).length : sq.filter((p) => p.ce).length;
  if (noCe) fail(`${noCe} hráčů s chybnou smlouvou (pro=${E.proClub(g, g.clubId)})`);
  console.log(`sezóna ${s + 1}: ${n} kroků · zprávy o přestupech ${tally.zpravy} · letní (výkon) ${tally.leto} · předsmlouvy ${tally.pred} · konec smluv ${tally.konec} · klauzule ${tally.klauz} · rozhovory ${tally.talk} · sliby ${tally.slib} · volní hráči ${g.freeAgents.length} · kádr ${sq.length}`);
}
const sample = g.inbox.find((m) => /^Letní přestupy|^Přestupové zprávy/.test(m.title));
if (sample) console.log('\nUkázka:', sample.title, '\n' + sample.body.split('\n').slice(0, 4).join('\n'));
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
