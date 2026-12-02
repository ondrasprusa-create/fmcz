// Stadion: start podle soutěže, vstupné jako dřív, postup → výjimka → pronájem, stavba, dotace, půjčka.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const ok = (c, m) => { if (!c) { errs++; console.log('CHYBA:', m); } };
const cz = (t) => E.LEAGUE_DEFS.find((l) => l.country === 'CZE' && l.tier === t);
const mid = (t) => { const ids = E.INITIAL_LEAGUES[cz(t).id].filter((id) => !E.RESERVE_PARENT[id]); return [...ids].sort((a, b) => E.CLUB_BY_ID[b].base - E.CLUB_BY_ID[a].base)[ids.length >> 1]; };
const days = (g, n) => { for (let i = 0; i < n; i++) { const d = new Date(`${g.date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); g.date = d.toISOString().slice(0, 10); E.stadDay(g, g.date); } };
const games = {};
for (let t = 1; t <= 9; t++) {
  const g = games[t] = E.createGame(mid(t), 'T');
  ok(!E.stadMissing(g).parts.length && !E.stadRented(g), `${t}. úroveň nezačíná s vyhovujícím stadionem`);
  const old = E.financeBase(g) * E.homeGateK(g) * E.fanK(g); const now = E.stadGate(g).gate;
  ok(Math.abs(now / old - 1) < 0.05, `${t}. úroveň: vstupné ${now} místo ${Math.round(old)}`);
  ok(E.stadGate(g, 9).att === E.stadCap(g), `${t}. úroveň: návštěva přesahuje kapacitu`);
  ok(E.stadGate(g, 3).gate > now, `${t}. úroveň: vyprodáno nevydělá víc`);
}
// postup: dotace s rozpočtem stadionu a prvními příjmy musí na povinné stavby stačit
for (let t = 7; t >= 2; t--) {
  const g = games[t]; E.stadOf(g); g.clubs[g.clubId].lg = cz(t - 1).id;
  E.promoGrant(g, cz(t - 1)); g.season += 1; E.stadSeason(g, true);
  const M = E.stadMissing(g);
  ok(t === 7 || M.parts.length > 0, `postup do ${t - 1}. ligy nic nevyžaduje`);
  ok(!E.stadRented(g), 'výjimka po postupu neplatí');
  const st0 = g.budget.stadium; let spent = 0; let guard = 0;
  if (M.own > st0) E.setStadBudget(g, Math.min(M.own, g.budget.transfer + st0)); // trenér přesune peníze z přestupů
  while (E.stadMissing(g).parts.length && guard++ < 30) {
    for (const k of E.stadMissing(g).parts) { const O = E.stadOffer(g, k); if (!O || O.building) continue; const b = g.balance; let r = E.stadBuild(g, k); if (r.ok) { ok(b - g.balance === O.own && O.own < O.cost, 'dotace se nezapočítala'); spent += O.own; } else E.stadBuild(g, k, true); }
    days(g, 30);
  }
  console.log(`postup do ${t - 1}. ligy: chybělo ${M.own}, rozpočet stadionu ${st0}, hotovo za ${guard * 30} dní${E.stadOf(g).loan ? ', s půjčkou' : ''}, pokladna ${g.balance}`);
  ok(!E.stadMissing(g).parts.length && guard * 30 < 330, `postup do ${t - 1}. ligy: stadion se za sezónu nestihl`);
}
// bez stavby: druhá sezóna v pronájmu, poloviční vstupné
{
  const g = E.createGame(mid(5), 'T'); E.stadOf(g); const full = E.stadGate(g).gate;
  g.clubs[g.clubId].lg = cz(4).id; g.season += 1; E.stadSeason(g, true); const grace = E.stadGate(g).gate; g.season += 1; E.stadSeason(g, false);
  ok(E.stadRented(g), 'po výjimce se nehraje v pronájmu'); ok(E.stadGate(g).gate < grace, 'pronájem nic nestojí');
  ok(E.createMatch(g, { id: 'x', home: g.clubId, away: Object.keys(g.players).find((i) => i !== g.clubId && i !== g.reserveId) }).rented, 'zápas v pronájmu nemá menší výhodu domácích');
  g.clubs[g.clubId].lg = cz(5).id; ok(!E.stadRented(g), 'po sestupu zůstal pronájem'); ok(full > 0, 'nulové vstupné');
}
// půjčka: jen jedna, splatí se přesně
{
  const g = E.createGame(mid(3), 'T'); const r = E.stadBuild(g, 'cabins', true); ok(r.ok, `půjčka nejde: ${r.error}`);
  const L = { ...E.stadOf(g).loan }; ok(E.stadBuild(g, 'lights', true).error, 'šly dvě půjčky'); const b = g.balance; days(g, 1130);
  ok(!E.stadOf(g).loan && b - g.balance === L.left, 'půjčka se nesplatila přesně'); ok(E.stadOf(g).lv.cabins === 3, 'stavba na půjčku neskončila');
  const t = g.budget.transfer + g.budget.stadium; E.setStadBudget(g, t + 5e9); ok(g.budget.stadium === t && g.budget.transfer === 0, 'posuvník vyrobil peníze');
}
// 3D podoba: doma vlastní stadion, venku stadion soupeře, v pronájmu a na neutrální půdě ne náš
{
  const g = E.createGame(mid(6), 'T'); const opp = Object.keys(g.players).find((i) => i !== g.clubId && i !== g.reserveId && g.clubs[i]); E.stadOf(g).lv.lights = 2; E.stadOf(g).build = [{ k: 'stands' }];
  const a = E.groundOf(g, { homeId: g.clubId, awayId: opp }); ok(a.lights === 2 && a.stands === 1 && a.build[0] === 'stands' && a.fill > 0 && a.fill <= 1, 'domácí 3D stadion neodpovídá stavu klubu');
  const b = E.groundOf(g, { homeId: opp, awayId: g.clubId }); ok(b.stands >= 0 && b.lights === undefined && b.fill > 0.4, 'stadion soupeře');
  ok(E.groundOf(g, { homeId: g.clubId, awayId: opp, rented: true }).lights === undefined && E.groundOf(g, { homeId: g.clubId, awayId: opp, neutral: true }) === null, 'pronájem nebo neutrální půda ukazuje náš stadion');
}
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb'); process.exit(errs ? 1 : 0);
