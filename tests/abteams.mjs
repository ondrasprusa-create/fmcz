// Cizí kluby: hráči mezi A-týmem a B-týmem. Spuštění: bash tests/build-engine.sh && node tests/abteams.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
const t0 = Date.now();
const g = E.createGame('cze-001', 'T');
const pairs = E.aiResPairs(g);
console.log(`založení hry ${Date.now() - t0} ms, párů A/B: ${pairs.length}`);
ok(pairs.length >= 15, `páry A-tým/B-tým načtené (${pairs.length})`);
ok(!pairs.some(([a, b]) => a === g.clubId || b === g.reserveId), 'náš klub a naše rezerva nejsou v párech');
ok(pairs.every(([a, b]) => { const A = [...g.players[a]].sort((x, y) => y.ovr - x.ovr); return g.players[b].every((p) => p.ovr <= A[10].ovr); }), 'B-tým není silnější než základ A-týmu');
const ids = new Set(Object.values(g.players).flat().map((p) => p.id));
let total = 0; const all = () => Object.values(g.players).flat().length; const n0 = all();
// sezóna
let weeks = 0; let gotMsg = false; const seen = new Set();
const kinds = { dolu: 0, nahoru: 0, zpet: 0 };
while (!g.seasonOver && weeks < 400) {
  if (E.euroDue(g)) { const f = E.euroFixture(g); E.advanceEuro(g, E.simulateToEnd(E.createMatch(g, { ...f, euro: true }))); } else if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); } else E.advanceRound(g, null);
  weeks += 1;
  if (g.inbox.some((m) => m.title === 'Přesuny mezi A-týmy a B-týmy')) gotMsg = true;
  (g.abLog || []).forEach((m) => seen.add(`${m.d}|${m.pid}|${m.kind}`));
}
seen.forEach((k) => { kinds[k.split('|')[2]] += 1; });
total = seen.size;
console.log('přesuny za sezónu:', JSON.stringify(kinds));
ok(kinds.dolu > 5 && kinds.nahoru > 3 && kinds.zpet > 3, 'hráči se během sezóny přesouvají oběma směry');
const dup = Object.values(g.players).flat().map((p) => p.id); ok(new Set(dup).size === dup.length, 'žádný hráč není ve dvou klubech');
ok(E.aiResPairs(g).every(([a, b]) => g.players[a].length >= 18 && g.players[b].length >= 14), 'kádry mají dost hráčů');
ok(gotMsg, 'přišla zpráva o přesunech');
E.startNewSeason(g);
ok(E.aiResPairs(g).length >= 15, `po nové sezóně páry zůstaly (${E.aiResPairs(g).length})`);
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
