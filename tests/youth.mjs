// Mládež: kategorie podle úrovně klubu, síla pod A-týmem, víc sezón, převod staré akademie.
// Spuštění: ./tests/build-engine.sh && node tests/youth.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const top11 = (arr) => { const v = arr.map((p) => p.ovr).sort((a, b) => b - a).slice(0, 11); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0; };
const playSeason = (g) => {
  let n = 0;
  while (!g.seasonOver && n < 400) {
    n++;
    if (E.euroDue(g)) { const f = E.euroFixture(g); const m = E.simulateToEnd(E.createMatch(g, { ...f, euro: true })); E.advanceEuro(g, m); continue; }
    if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); continue; }
    E.advanceRound(g, null);
  }
  if (!g.seasonOver) fail('sezóna neskončila');
  return E.startNewSeason(g) || g;
};
const check = (g, label) => {
  const A = g.academy; const cats = A.cats;
  if (!cats || !cats.length) return fail(`${label}: žádné kategorie`);
  const a = top11(g.players[g.clubId]);
  const y = top11(A.sq[cats[0]]);
  if (y > a) fail(`${label}: nejstarší mládež (${cats[0]} ${y.toFixed(1)}) silnější než A-tým (${a.toFixed(1)})`);
  Object.keys(A.sq).forEach((c) => { if (!cats.includes(c) && A.sq[c].length) fail(`${label}: hráči v neaktivní kategorii ${c}`); });
  cats.forEach((c) => { if (!A.lg[c]) fail(`${label}: chybí soutěž ${c}`); (A.sq[c] || []).forEach((p) => { if (p.age > 13 + 10 && !p.ydec) fail(`${label}: ${p.name} ${p.age} let v ${c}`); }); });
  console.log(`${label}: ${cats.join(' ')} | A ${a.toFixed(1)} | ${cats.map((c) => `${c} ${top11(A.sq[c]).toFixed(0)}/${A.sq[c].length}`).join(', ')}`);
};
for (const id of ['slavia-praha', 'hejnice-1945-b', 'tatobity']) {
  if (!E.CLUB_BY_ID[id]) { console.log('přeskakuji', id); continue; }
  let g = E.createGame(id, 'Test');
  check(g, `${id} start`);
  for (let s = 1; s <= 3; s++) { g = playSeason(g); check(g, `${id} sezóna ${s + 1}`); }
}
// převod staré uložené hry: akademie s 10 kategoriemi a silnými talenty
{
  const id = 'hejnice-1945-b';
  const g = E.createGame(id, 'Test');
  const A = g.academy;
  const tmpl = A.sq[A.cats[0]][0];
  ['U21', 'U19', 'U18', 'U17', 'U16', 'U15', 'U14', 'U13', 'U11', 'U9'].forEach((c, i) => {
    const age = { U21: 20, U19: 19, U18: 18, U17: 17, U16: 16, U15: 15, U14: 14, U13: 13, U11: 11, U9: 8 }[c];
    A.sq[c] = Array.from({ length: 15 }, (_, k) => ({ ...tmpl, id: `old-${c}-${k}`, name: `Starý ${c} ${k}`, age, pa: 62, ovr: c === 'U21' ? 55 : 40 }));
    A.lg[c] = A.lg[A.cats[0]];
  });
  delete A.v2; delete A.cats;
  E.ensureV10(g); // načtení uložené hry volá migrace
  E.ensureYouthV2(g);
  if (!A.v2 || !A.cats) fail('převod: chybí v2');
  check(g, 'převod staré akademie');
  if (!g.inbox.some((m) => m.title === 'Změna v mládeži klubu')) fail('převod: chybí zpráva šéfa mládeže');
}
console.log(errs ? `\n${errs} chyb` : '\n0 chyb');
process.exit(errs ? 1 : 0);
