// Letní příprava: víc turnajů najednou, žádný turnaj, přáteláky. Spuštění: bash tests/build-engine.sh && node tests/preseason.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
const czL = (t) => E.LEAGUE_DEFS.find((L) => L.country === 'CZE' && L.tier === t).id;
for (const cid of [E.INITIAL_LEAGUES[czL(1)][1], E.INITIAL_LEAGUES[czL(2)][3], E.INITIAL_LEAGUES[czL(4)][5]]) {
  const g = E.createGame(cid, 'T');
  const offers = E.preOffers(g);
  ok(offers.length === 3, `${cid}: tři pozvánky (${offers.length})`);
  const teams = offers.flatMap((P) => P.teams.slice(1));
  ok(new Set(teams).size === teams.length, `${cid}: soupeři se v turnajích neopakují`);
  ok(g.prep && !g.prep.seen, `${cid}: okno se má ukázat`);
  // dva turnaje a tři přáteláky
  ok(E.decidePreseason(g, [offers[0].id, offers[2].id]).ok, 'potvrzení výběru');
  ok(g.prep.seen && E.preOffers(g).length === 0, 'po výběru už nic nečeká');
  ok(E.preList(g).filter((P) => P.status === 'accepted').length === 2 && offers[1].status === 'declined', 'dva přihlášené, jeden odmítnutý');
  const opps = Object.keys(g.clubs).filter((id) => id !== g.clubId && id !== g.reserveId && !teams.includes(id) && !E.RESERVE_PARENT[id]).slice(0, 4);
  for (let i = 0; i < 3; i++) ok(E.scheduleFriendly(g, 0, opps[i], true).ok, `přátelák ${i + 1}`);
  ok(E.scheduleFriendly(g, 0, opps[3], true).error, 'čtvrtý přátelák se před ligou nevejde');
  let n = 0; let last = '';
  while (E.euroDue(g) && n < 20) {
    const q = E.dueExtra(g); const d = E.extraDateISO(g, q);
    ok(d > last && d < E.nextEventInfo({ ...g, friendlies: [], pres: [] }).date, `${cid}: datum zápasu ${d} je po předchozím a před ligou`);
    last = d;
    const f = E.euroFixture(g); E.advanceEuro(g, E.simulateToEnd(E.createMatch(g, { ...f, euro: true }))); n += 1;
  }
  ok(n === 7, `${cid}: odehráno 2×2 turnajové zápasy a 3 přáteláky (${n})`);
  ok(E.preList(g).filter((P) => P.status === 'done' && P.place >= 1).length === 2, 'oba turnaje dohrané s umístěním');
  // žádný turnaj
  const h = E.createGame(cid, 'T');
  E.decidePreseason(h, []);
  ok(E.preList(h).every((P) => P.status === 'declined') && !E.euroDue(h), `${cid}: bez turnaje nic nehraje`);
}
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
