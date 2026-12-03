// Souboj o hráče: soupeři si vyhlédnou volné hráče (i mimo okno), je to předem vidět, a když jednání prohrajeme, hráč opravdu podepíše u nich.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const lgOf = {}; Object.entries(E.INITIAL_LEAGUES).forEach(([l, ids]) => ids.forEach((id) => { lgOf[id] = l; }));
const cid = Object.keys(lgOf).find((id) => E.LEAGUE_BY_ID[lgOf[id]].tier === 8 && E.LEAGUE_BY_ID[lgOf[id]].country === 'CZE' && !E.RESERVE_PARENT[id]);
const where = (g, pid) => Object.keys(g.players).filter((id) => g.players[id].some((p) => p.id === pid));
const plus = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const free = (g) => g.market.filter((e) => e.source === 'free');

// 1) zájem je vidět předem a v den dohody hráč podepíše, i když je okno zavřené
{
  let announced = 0; let signed = 0;
  for (let i = 0; i < 12; i++) {
    const g = E.createGame(cid, 'T'); g.date = '2026-10-05';
    if (E.huntTick(g).length) fail('soupeř podepsal bez předchozího zájmu');
    const hunts = Object.entries(g.hunt); announced += hunts.length;
    hunts.forEach(([pid, h]) => { if (h.clubId === cid || !g.players[h.clubId]) fail('zájem má neplatný klub'); if (where(g, pid).length) fail('zájem o hráče, který má klub'); });
    g.date = plus(g.date, 14);
    E.huntTick(g);
    hunts.forEach(([pid, h]) => { const w = where(g, pid); if (w.length === 1 && w[0] === h.clubId) signed++; else fail(`hráč je v klubech: ${w.join(',') || 'nikde'}`); if (g.market.some((e) => e.player.id === pid) || g.freeAgents?.some((p) => p.id === pid)) fail('podepsaný hráč zůstal volný'); });
  }
  console.log(`zájem soupeřů: ${announced}, podepsáno ${signed}`);
  if (!announced) fail('soupeři o volné hráče nestojí');
}
// 2) o vyhlédnutého hráče jednáme my: klub se stane konkurencí, do týdne nepodepíše potají, a podle výsledku končí u nás, nebo u nich
for (const how of ['win', 'leave', 'late', 'withdraw']) {
  let n = 0;
  for (let i = 0; i < 40 && n < 4; i++) {
    const g = E.createGame(cid, 'T'); g.date = '2026-10-05';
    E.huntTick(g);
    const e = free(g).find((x) => E.huntOf(g, x.player.id)); if (!e) continue;
    const pid = e.player.id; const club = g.hunt[pid].clubId;
    const r = E.talkOpen(g, e.id); if (r.error) continue;
    const b = g.bids.find((x) => x.id === r.bid); if (b.status !== 'talk') continue;
    n++;
    if (!b.rival || b.rival.clubId !== club) { fail('vyhlédnutý klub není v jednání jako konkurence'); continue; }
    if (!b.termsDue || E.huntOf(g, pid)) fail('souboj nemá lhůtu nebo klub hráče dál hlídá i bokem');
    g.date = plus(g.date, 1); E.huntTick(g);
    if (where(g, pid).length) fail('soupeř podepsal hráče uprostřed našeho jednání');
    if (how === 'win') {
      g.balance = 1e7; if (g.budget) g.budget.wage = 1e6;
      E.talkTerms(g, b.id, { wage: E.talkWageNeed(g, b, e, 1, 'rotace', 0) * 1.3, years: 1, role: 'rotace' });
    } else if (how === 'leave') E.talkLeave(g, b.id);
    else if (how === 'withdraw') E.answerBid(g, b.id, 'withdraw');
    else { g.date = plus(b.termsDue, 1); E.bidTick(g); }
    const w = where(g, pid); const want = how === 'win' ? cid : club;
    if (w.length !== 1 || w[0] !== want) fail(`${how}: hráč skončil v ${w.join(',') || 'ničem'}, čekal jsem ${want}`);
    if (g.market.some((x) => x.player.id === pid)) fail(`${how}: hráč zůstal na trhu`);
  }
  console.log(`${how}: ${n} soubojů`);
  if (!n) fail(`${how}: žádný souboj k ověření`);
}
console.log(`Hotovo, chyb: ${errs}`);
process.exit(errs ? 1 : 0);
