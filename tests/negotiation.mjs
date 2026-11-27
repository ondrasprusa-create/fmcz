// Hlubší vyjednávání: zájem hráče, přesvědčování, splátky, role, bonus, konkurence, lhůta.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const day = (g, n = 1) => { for (let i = 0; i < n; i++) { const d = new Date(g.date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); E.advanceDays(g, d.toISOString().slice(0, 10)); } };
// amatér: Hejnice – zájem podle kraje a úrovně
const h = E.createGame('hejnice-1945-b', 'T');
E.buildShadow(h); await new Promise((r) => { const i = setInterval(() => { if (!E.SHADOW.building) { clearInterval(i); r(); } }, 30); });
const pool = E.searchPool(h);
const cnt = [0, 0, 0, 0];
pool.forEach(({ p, cid }) => { if (cid && h.clubs[cid]) cnt[E.playerInterest(h, p, cid).lvl]++; });
console.log('Hejnice – zájem hráčů (nemá / váhá / zajímá / velký):', cnt.join(' / '));
const far = pool.find(({ p, cid }) => cid && h.clubs[cid] && E.CLUB_BY_ID[cid].region !== 'LBK' && h.clubs[cid].lg && E.LEAGUE_BY_ID[h.clubs[cid].lg].tier <= 3);
if (far) { const it = E.playerInterest(h, far.p, far.cid); console.log('Hráč 1.–3. ligy z jiného kraje:', far.p.name, '→', it.label, it.r.map((x) => x[1]).join('; ')); if (it.lvl > 0) fail('profík z jiného kraje by šel do okresu'); }
const near = pool.find(({ p, cid }) => cid && h.clubs[cid] && E.CLUB_BY_ID[cid].region === 'LBK' && E.LEAGUE_BY_ID[h.clubs[cid].lg].tier >= 9);
if (near) { const it = E.playerInterest(h, near.p, near.cid); console.log('Hráč III. třídy z Libereckého kraje:', near.p.name, '→', it.label); }
// profi: Boleslav – splátky, % z prodeje, role, konkurence
const g = E.createGame('mlada-boleslav', 'T'); g.budget.transfer = 1e9; g.balance = 2e9; g.budget.wage = 1e9;
const e = g.market.find((x) => x.price > 0 && E.playerInterest(g, x.player, x.clubId).lvl > 0);
let r = E.makeBid(g, e.id, Math.round(E.askingPrice(g, e) * 1.15), { split: true, sellOn: 10 });
console.log('Nabídka se splátkami:', r.ok || r.error);
day(g, 4); let b = E.bidsOf(g)[0];
console.log(' -> klub:', b.status, b.rival ? `konkurence ${E.CLUB_BY_ID[b.rival.clubId].name} ${b.rival.wage}` : 'bez konkurence', 'lhůta', b.termsDue);
if (b.status === 'terms') {
  const d = E.termsDemand(g, b, g.market.find((x) => x.id === b.entryId), 3, 'zaklad', 4);
  r = E.negotiateTerms(g, b.id, Math.max(d, b.rival ? b.rival.wage : 0) * 1.03, 3, { role: 'zaklad', bonus: 4 });
  console.log(' -> smlouva:', r.ok || r.warn || r.error);
  const p = g.players[g.clubId].find((x) => x.id === b.pid);
  if (r.ok && !p) fail('hráč není v kádru');
  if (p) console.log(' -> slib role:', !!p.prom, 'podíl z prodeje:', p.sellOn && p.sellOn.pct, 'splátky:', (g.installments || []).length);
}
// lhůta: druhý hráč, nechat vypršet
const e2 = g.market.find((x) => x.price > 0 && x.id !== e.id && E.playerInterest(g, x.player, x.clubId).lvl > 0);
if (e2) { E.makeBid(g, e2.id, Math.round(E.askingPrice(g, e2) * 1.2)); day(g, 4); const b2 = E.bidsOf(g).find((x) => x.entryId === e2.id); day(g, 7); console.log('Lhůta 5 dní uplynula:', b2.status, b2.note || ''); if (b2.status === 'terms') fail('lhůta nevypršela'); }
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
