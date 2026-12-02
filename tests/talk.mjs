// Jednací místnost: živé vyjednávání s klubem (peníze, výměna, trpělivost) a s hráčem.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const fresh = () => { const g = E.createGame('cze-009', 'T'); g.budget.transfer = 1e9; g.balance = 2e9; g.budget.wage = 1e9; return g; };
const bid = (g, id) => E.bidsOf(g).find((x) => x.id === id);
const paid = (g) => g.market.filter((e) => e.price > 0 && e.source === 'league' && e.player.age < 33 && !E.talkOpen(structuredClone(g), e.id).error); // bez hvězd, které klub soupeři neprodá

// 1) urážlivé nabídky: manažer odejde a hráč je do konce okna blokovaný
{
  const g = fresh(); const e = paid(g)[0];
  const r = E.talkOpen(g, e.id); const b = bid(g, r.bid);
  if (!b || b.status !== 'talk' || b.talk.phase !== 'club') fail('jednání se neotevřelo');
  if (b.talk.cur < b.ask) fail('první cena manažera je pod jeho minimem');
  let n = 0; let amt = Math.round(b.ask * 0.3);
  while (b.status === 'talk' && n < 8) { E.talkOffer(g, b.id, { amount: amt }); amt += 1000; n++; }
  console.log('urážky: odešel po', n, 'nabídkách, stav', b.status);
  if (b.status !== 'failed') fail('manažer po urážkách neodešel');
  if (!E.talkOpen(g, e.id).error) fail('po odchodu od stolu jde jednat znovu');
}
// 2) postupné přiblížení: dohoda mezi minimem a první cenou, pak plat s hráčem
{
  let done = 0; let tried = 0;
  for (let k = 0; k < 6 && !done; k++) {
    const g = fresh(); const e = paid(g)[k]; if (!e) break; tried++;
    const b = bid(g, E.talkOpen(g, e.id).bid);
    const open = b.talk.cur;
    let amt = Math.round(b.ask * 0.85);
    while (b.status === 'talk' && b.talk.phase === 'club') { const r = E.talkOffer(g, b.id, { amount: amt }); if (r.error) { fail(r.error); break; } amt = Math.round(amt * 1.06); }
    if (b.talk.phase !== 'player') { console.log('klub nedohodnut:', b.status, b.note || ''); continue; }
    if (b.amount < b.ask * 0.97 || b.amount > open) fail(`dohodnutá cena ${b.amount} mimo rozmezí ${b.ask}–${open}`);
    const need = E.talkWageNeed(g, b, g.market.find((x) => x.id === b.entryId), 3, 'rotace', 0);
    let w = Math.round(need * 0.85);
    while (b.status === 'talk') { const r = E.talkTerms(g, b.id, { wage: w, years: 3, role: 'rotace' }); if (r.error) { fail(r.error); break; } w = Math.round(w * 1.05); }
    console.log(`hráč ${b.name}: cena ${b.amount} (min ${b.ask}, start ${open}), stav ${b.status}, zpráv ${b.talk.log.length}`);
    if (b.status === 'done') { done++; if (!g.players[g.clubId].some((p) => p.id === b.pid)) fail('hráč po podpisu není v kádru'); }
  }
  if (!done) fail(`žádný z ${tried} přestupů nedošel k podpisu`);
}
// 3) výměna: náš hráč odchází do prodávajícího klubu
{
  let ok = false;
  for (let k = 0; k < 8 && !ok; k++) {
    const g = fresh(); const e = paid(g)[k]; if (!e) break;
    const our = g.players[g.clubId].filter((p) => p.pos !== 'BR' && E.talkSwapValue(g, e, p).v > 0).sort((a, c) => c.value - a.value);
    if (!our.length) continue;
    const s = our[0]; const sv = E.talkSwapValue(g, e, s).v;
    const b = bid(g, E.talkOpen(g, e.id).bid);
    let amt = Math.max(0, Math.round(b.ask - sv));
    while (b.status === 'talk' && b.talk.phase === 'club') { const r = E.talkOffer(g, b.id, { amount: amt, swap: [s.id] }); if (r.error) { fail(r.error); break; } amt = Math.round(amt * 1.08 + 10000); }
    if (b.talk.phase !== 'player') continue;
    const need = E.talkWageNeed(g, b, g.market.find((x) => x.id === b.entryId), 3, 'rotace', 0);
    E.talkTerms(g, b.id, { wage: need, years: 3, role: 'rotace' });
    if (b.status !== 'done') continue;
    ok = true;
    const gone = !g.players[g.clubId].some((p) => p.id === s.id);
    const there = g.players[e.clubId].some((p) => p.id === s.id);
    console.log(`výměna: ${s.name} (hodnota pro ně ${sv}) odešel: ${gone}, je v novém klubu: ${there}, doplatek ${b.amount}`);
    if (!gone || !there) fail('hráč z výměny nepřešel do prodávajícího klubu');
  }
  if (!ok) console.log('výměnu se nepodařilo dotáhnout (hráč odmítl), přeskočeno');
}
// 4) volný hráč jde rovnou za agentem, odchod od stolu
{
  const g = fresh(); const fa = g.market.find((e) => !e.price);
  if (fa) { const b = bid(g, E.talkOpen(g, fa.id).bid); console.log('volný hráč: fáze', b.talk.phase, b.status); if (b.status === 'talk' && b.talk.phase !== 'player') fail('volný hráč nejde rovnou za agentem'); }
  const e = paid(g)[2]; const b2 = bid(g, E.talkOpen(g, e.id).bid); E.talkLeave(g, b2.id);
  if (b2.status !== 'withdrawn') fail('odchod z jednání nefunguje');
}
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
