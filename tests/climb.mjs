// Cesta z okresu nahoru: dotace za postup, cena talentu podle potenciálu, výchovné a podíl z dalšího prodeje odchovance.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const lgOf = {}; Object.entries(E.INITIAL_LEAGUES).forEach(([l, ids]) => ids.forEach((id) => { lgOf[id] = l; }));
const cid = Object.keys(lgOf).find((id) => E.LEAGUE_BY_ID[lgOf[id]].tier === 8 && E.LEAGUE_BY_ID[lgOf[id]].country === 'CZE' && !E.RESERVE_PARENT[id]);
const g = E.createGame(cid, 'T');
// dotace
const b0 = g.balance; const L7 = E.LEAGUE_DEFS.find((l) => l.country === 'CZE' && l.tier === 7);
const v = E.promoGrant(g, L7);
console.log('dotace za postup do 7. ligy:', v);
if (!(v > 0) || g.balance !== b0 + v) fail('dotace za postup nepřišla');
// příjmy drží úroveň soutěže: stejný kádr ve vyšší soutěži má vyšší základ
const fb8 = E.financeBase(g); const keep = g.clubs[cid].lg; g.clubs[cid].lg = E.LEAGUE_DEFS.find((l) => l.country === 'CZE' && l.tier === 5).id;
const fb5 = E.financeBase(g); g.clubs[cid].lg = keep;
console.log('základ příjmů 8. liga / 5. liga:', fb8, fb5);
if (!(fb5 > fb8 * 1.5)) fail('příjmy po postupu nerostou');
// cena talentu
const tal = { age: 17, ovr: 45, pa: 80, value: 50000 };
const tv = E.talentValue(tal); console.log('talent PA 80:', tv, '| bez potenciálu:', E.talentValue({ age: 25, ovr: 45, pa: 46, value: 50000 }));
if (!E.isTalent(tal) || tv < 1e6 || tv > 4e6) fail(`cena talentu mimo 1–4 mil.: ${tv}`);
// výchovné a podíl z dalšího prodeje
const p = [...g.players[cid]].sort((a, b) => a.ovr - b.ovr)[0]; p.j = { s: 1, ca: p.ovr };
const buyer = Object.keys(g.players).find((id) => id !== cid && id !== g.reserveId && g.clubs[id]);
const b1 = g.balance; const r = E.sellPlayer(g, p.id, 100000, buyer);
console.log('prodej odchovance za 100 000:', r.ok || r.error, '| do pokladny', g.balance - b1);
if (r.error) fail(r.error); else {
  if (g.balance - b1 !== 115000) fail('výchovné 15 % nepřišlo');
  const b2 = g.balance; E.aiMovePlayer(g, p, buyer, Object.keys(g.players).find((id) => id !== cid && id !== buyer && id !== g.reserveId && g.clubs[id]), 1000000);
  console.log('další prodej za 1 mil.: podíl', g.balance - b2);
  if (g.balance - b2 !== 150000) fail('podíl 15 % z dalšího prodeje nepřišel');
}
// absolvent akademie v okresním klubu nedostane pevných 400 týdně
{
  const h = E.createGame(cid, 'T'); const c = Object.keys(h.academy.sq).find((k) => h.academy.sq[k].length);
  const y = h.academy.sq[c][0]; y.age = 17; y.wage = 0;
  const r = E.promoteYouth(h, y.id, 'A'); const avg = h.players[cid].reduce((t, p) => t + p.wage, 0) / h.players[cid].length;
  console.log('absolvent do A-týmu:', r.ok || r.error, 'plat', y.wage, 'průměr kádru', Math.round(avg));
  if (r.error || !(y.wage < 400 && y.wage <= avg * 1.5)) fail('absolvent v okresu má přemrštěný plat');
}
// prodej v jednací místnosti: rozumné snižování požadavku vede k vyšší ceně, přehnané požadavky k odchodu kupce
{
  const pro = Object.keys(lgOf).find((id) => E.LEAGUE_BY_ID[lgOf[id]].tier === 2 && E.LEAGUE_BY_ID[lgOf[id]].country === 'CZE');
  const mk = (h, i, amount) => { const p = h.players[h.clubId][i]; h.inbox.unshift({ id: 'neg' + i, offer: { playerId: p.id, clubId: Object.keys(h.players).find((id) => id !== h.clubId && id !== h.reserveId && h.clubs[id]), amount, status: 'pending' } }); return p; };
  let sold = 0; let higher = 0; let walked = 0;
  for (let i = 0; i < 12; i++) {
    const h = E.createGame(pro, 'T'); h.date = h.date || '2026-07-10';
    const p = mk(h, i, 1000000); const o = h.inbox[0].offer;
    E.sellTalkOpen(h, 'neg' + i);
    let ask = 1400000;
    while (o.status === 'pending') { const r = E.sellTalkAsk(h, 'neg' + i, { amount: ask }); if (r.error) { fail(r.error); break; } ask = Math.round(ask * 0.95); }
    if (o.status === 'accepted') { sold++; if (o.amount > 1000000) higher++; if (h.players[h.clubId].some((x) => x.id === p.id)) fail('prodaný hráč zůstal v kádru'); }
    if (o.status === 'withdrawn') walked++;
  }
  console.log(`prodej: prodáno ${sold}, z toho dráž ${higher}, kupec odešel ${walked}`);
  if (!higher) fail('vyjednávání nikdy nezvedlo cenu');
  // urážka: 5× požadavek trojnásobku
  const h = E.createGame(pro, 'T'); mk(h, 0, 1000000); const o = h.inbox[0].offer; E.sellTalkOpen(h, 'neg0');
  for (let k = 0; k < 5 && o.status === 'pending'; k++) E.sellTalkAsk(h, 'neg0', { amount: 3000000 });
  if (o.status !== 'withdrawn') fail('kupec po přehnaných požadavcích neodešel');
  // splátky a podíl z dalšího prodeje
  const h2 = E.createGame(pro, 'T'); const p2 = mk(h2, 1, 1000000); const o2 = h2.inbox[0].offer; E.sellTalkOpen(h2, 'neg1');
  const b0 = h2.balance; E.sellTalkAsk(h2, 'neg1', { amount: 1000000, split: true, sellOn: 10 });
  if (o2.status !== 'accepted') fail('kupec nepřijal svou vlastní cenu se splátkami');
  else {
    const got = h2.balance - b0; const rec = (h2.receivables || []).reduce((t, x) => t + x.amount, 0);
    console.log('splátky: teď', got, 'později', rec, 'podíl', p2.ourCut);
    if (rec <= 0 || got >= 1000000) fail('druhá splátka se neodložila');
    h2.season += 1; const b1 = h2.balance; E.payInstallments(h2);
    if (h2.balance - b1 !== rec) fail('druhá splátka nepřišla');
    const holder = Object.keys(h2.players).find((id) => h2.players[id].some((x) => x.id === p2.id));
    if (holder) { const b2 = h2.balance; E.aiMovePlayer(h2, p2, holder, Object.keys(h2.players).find((id) => id !== holder && id !== h2.clubId && h2.clubs[id]), 2000000); if (h2.balance - b2 < 200000) fail('podíl 10 % z dalšího prodeje nepřišel'); }
  }
}
// růst mladých: v okrese poloviční proti 1. lize, soupeřům rostou mladí také během sezóny
{
  const grow = (tier) => { const c = JSON.parse(JSON.stringify(g)); c.clubs[cid].lg = E.LEAGUE_DEFS.find((l) => l.country === 'CZE' && l.tier === tier).id; c.training = { focus: 'taktika', int: 'mid', days: tier >= 6 ? [0, 1, 0, 1, 0, 0, 0] : [1, 1, 1, 1, 1, 0, 0] }; const sq = c.players[cid]; sq.forEach((x) => Object.assign(x, { age: 18, ovr: 30, pa: 60, injury: 0 })); for (let i = 0; i < 30; i++) E.trainingWeek(c); return sq.reduce((t, x) => t + x.ovr - 30 + (x.tp || 0), 0) / sq.length; }; // i rozpracovaný bod tréninku (tp)
  const low = grow(9); const top = grow(1); console.log(`růst osmnáctiletých tréninkem za 30 týdnů: okres +${low.toFixed(2)}, 1. liga +${top.toFixed(2)}`);
  if (!(low > 0 && low < top * 0.65 && low > top * 0.35)) fail('růst v okrese není zhruba poloviční');
  const opp = g.leagues[E.userLeague(g)].clubs.find((c) => c !== cid && g.players[c]); g.players[opp].forEach((x) => { x.age = 18; x.pa = x.ovr + 20; x.apps = 10; x.tk = 0; }); const s0 = g.players[opp].reduce((t, x) => t + x.ovr, 0); E.developmentTick(g);
  if (!(g.players[opp].reduce((t, x) => t + x.ovr, 0) > s0)) fail('mladí soupeřů během sezóny nerostou');
}
// soupeři: morálka podle výsledků a rozestavení podle hráčů, které mají
{
  const c = E.createGame(cid, 'T'); const ids = c.leagues[E.userLeague(c)].clubs.filter((x) => x !== cid && c.players[x]); const avg = (id) => c.players[id].reduce((t, p) => t + p.morale, 0) / c.players[id].length;
  for (let r = 0; r < 8; r++) { const f = c.fixtures[c.round].find((x) => x.home === cid || x.away === cid); E.advanceRound(c, f ? E.simulateToEnd(E.createMatch(c, f, true)) : null); }
  const T = E.computeTable(c).filter((r) => ids.includes(r.id)); const top = (avg(T[0].id) + avg(T[1].id)) / 2; const low = (avg(T[T.length - 1].id) + avg(T[T.length - 2].id)) / 2;
  if (!(top > low + 5)) fail(`morálka vedoucích soupeřů ${top.toFixed(0)} není vyšší než posledních ${low.toFixed(0)}`);
  ids.forEach((o) => { c.players[o] = c.players[o].filter((p) => p.pos !== 'OBR').concat(c.players[o].filter((p) => p.pos === 'OBR').slice(0, 3)); c.aiTactics[o].formation = '5-3-2'; }); const off = ids.map((o) => E.createMatch(c, { id: 'f', home: cid, away: o }, true).teams.away.onPitch.filter((p) => p.pos !== p.slot).length);
  if (off.reduce((a, b) => a + b, 0) / off.length > 1.2) fail(`soupeři se třemi obránci dál hrají na pět vzadu: ${off.join(',')}`);
}
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
