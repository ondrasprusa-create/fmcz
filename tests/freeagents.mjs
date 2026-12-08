// Volní hráči: doplňují se, během roku podepisují v AI klubech, agenti je nabízejí nám a z nabídky jde začít jednat.
// Spuštění: bash tests/build-engine.sh && node tests/freeagents.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
for (const id of ['cze-001', 'cze-043', 'tatobity']) {
  if (!E.CLUB_BY_ID[id]) { console.log('přeskakuji', id); continue; }
  const g = E.createGame(id, 'Test');
  g.freeAgents = [];
  if (g.players[g.clubId].length > 28) g.players[g.clubId] = g.players[g.clubId].slice(0, 28); // s plným kádrem (32) agenti nevolají
  E.topUpFreeAgents(g, 99);
  const n0 = g.freeAgents.length;
  if (n0 < 20) fail(`${id}: po doplnění jen ${n0} volných hráčů`);
  // 12 týdnů: podpisy v AI klubech a nabídky agentů
  let signed = 0; let offers = 0;
  for (let w = 0; w < 12; w++) {
    g.date = E.addDays ? E.addDays(g.date, 7) : g.date;
    const mv = E.freeAgentTick(g); signed += mv.length;
    mv.forEach((m) => { if (!g.players[m.to].some((p) => p.name === m.name)) fail(`${id}: ${m.name} není v kádru ${m.to}`); if (g.freeAgents.some((p) => p.name === m.name && p.ovr === m.ovr)) fail(`${id}: ${m.name} zůstal mezi volnými`); });
    const ao = E.agentOfferTick(g); if (ao) offers++;
    g.inbox.forEach((m) => { if (m.agentOffer && m.agentOffer.status === 'pending' && w % 2) E.respondAgentOffer(g, m.id, false); });
  }
  console.log(`${id}: volných ${n0} → ${g.freeAgents.length}, podpisů v AI klubech ${signed}, nabídek agentů ${offers}`);
  if (signed < 3) fail(`${id}: za 12 týdnů podepsali jen ${signed} volní hráči`);
  if (offers < 1) fail(`${id}: žádná nabídka agenta`);
  // nabídka → jednání
  for (let i = 0; i < 40 && !g.inbox.some((m) => m.agentOffer && m.agentOffer.status === 'pending'); i++) E.agentOfferTick(g);
  const m = g.inbox.find((x) => x.agentOffer && x.agentOffer.status === 'pending');
  if (!m) { fail(`${id}: nepřišla nabídka agenta`); continue; }
  const r = E.respondAgentOffer(g, m.id, true);
  if (r.error) fail(`${id}: jednání se nespustilo: ${r.error}`);
  else if (!r.bid || !g.bids.some((b) => b.id === r.bid && b.status === 'talk')) fail(`${id}: chybí rozjednaný přestup`);
  else if (m.agentOffer.status !== 'talk') fail(`${id}: stav nabídky ${m.agentOffer.status}`);
}
console.log(`Hotovo, chyb: ${errs}`);
process.exit(errs ? 1 : 0);
