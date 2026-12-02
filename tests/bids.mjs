// Vyjednávání přestupů: nabídka klubu, protinávrh, osobní podmínky, prodej přes listinu.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const day = (g, n = 1) => { for (let i = 0; i < n; i++) { const d = new Date(g.date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); E.advanceDays(g, d.toISOString().slice(0, 10)); } };
const g = E.createGame('cze-009', 'T');
g.budget.transfer = 1e9; g.balance = 2e9; g.budget.wage = 1e9;
const lg = g.market.filter((e) => e.price > 0 && !E.makeBid(structuredClone(g), e.id, e.price).error); // bez hvězd, které klub soupeři neprodá
console.log('trh:', g.market.length, 'placených', lg.length);
// 1) nízká nabídka -> odmítnutí / protinávrh
const e1 = lg[0];
let r = E.makeBid(g, e1.id, Math.round(e1.price * 0.6)); console.log('nabídka 60 %:', r.ok || r.error);
day(g, 4); let b = E.bidsOf(g)[0]; console.log(' -> stav', b.status, b.counter || '');
if (b.status === 'pending') fail('klub neodpověděl');
// 2) plná cena -> terms -> podpis
const e2 = lg[1];
r = E.makeBid(g, e2.id, Math.round(e2.price * 1.25)); day(g, 4); b = E.bidsOf(g).find((x) => x.entryId === e2.id); console.log('nabídka 125 %:', b.status);
if (b.status !== 'terms' && b.status !== 'failed') fail('klub nepřijal plnou cenu: ' + b.status);
if (b.status === 'terms') {
  const d = E.termsDemand(g, b, g.market.find((x) => x.id === e2.id), 3);
  r = E.negotiateTerms(g, b.id, Math.round(d * 0.9), 3); console.log('plat 90 %:', r.warn || r.ok || r.error);
  if (b.status === 'terms') { r = E.negotiateTerms(g, b.id, Math.round(d * 1.05), 3); console.log('plat 105 %:', r.warn || r.ok || r.error); }
  console.log(' -> stav', b.status, 'v kádru:', g.players[g.clubId].some((p) => p.id === b.pid));
  if (b.status === 'done' && !g.players[g.clubId].some((p) => p.id === b.pid)) fail('hráč po podpisu není v kádru');
}
// 3) volný hráč -> rovnou osobní podmínky
const fa = g.market.find((e) => !e.price);
if (fa) { r = E.makeBid(g, fa.id, 0); const bf = E.bidsOf(g)[0]; console.log('volný hráč:', bf.status); if (bf.status !== 'terms') fail('volný hráč nejde rovnou na podmínky'); }
// 4) prodej přes listinu
const p = g.players[g.clubId].sort((a, c) => c.ovr - a.ovr)[8];
r = E.setListing(g, p.id, Math.round(p.value * 1.0)); console.log('listina:', r.ok);
let offers = 0;
for (let i = 0; i < 45; i++) { day(g, 1); offers = g.inbox.filter((m) => m.offer && m.offer.playerId === p.id).length; if (offers) break; }
const of = g.inbox.find((m) => m.offer && m.offer.playerId === p.id);
console.log('nabídky na hráče z listiny do 45 dní:', offers, of ? `${of.offer.amount} (požadováno ${p.ask})` : '');
if (!offers) fail('na hráče z listiny nepřišla nabídka');
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
