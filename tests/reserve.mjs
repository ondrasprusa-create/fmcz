// B-tým: žádný hráč nesmí být lepší než základ A-týmu a měsíční příjmy klubu s B-týmem musí pokrýt podstatnou část mezd.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; let n = 0;
const lgOf = {}; Object.entries(E.INITIAL_LEAGUES).forEach(([l, ids]) => ids.forEach((id) => { lgOf[id] = l; }));
const parents = [...new Set(Object.values(E.RESERVE_PARENT))].filter((p) => E.LEAGUE_BY_ID[lgOf[p]] && E.LEAGUE_BY_ID[lgOf[p]].tier >= 5);
for (const p of parents.filter((_, i) => i % 5 === 0).slice(0, 30)) {
  const g = E.createGame(p, 'T'); if (!g.reserveId) continue; n++;
  const a11 = [...g.players[p]].sort((x, y) => y.ovr - x.ovr)[10].ovr;
  const over = g.players[g.reserveId].filter((x) => x.ovr >= a11);
  const inc = E.monthlyIncome(g); const bill = E.wageBill(g) * 4.33;
  if (inc.sponsor + inc.tv < bill * 0.6) { errs++; console.log('CHYBA: příjmy nepokryjí mzdy', E.CLUB_BY_ID[p].name, inc.sponsor + inc.tv, Math.round(bill)); }
  if (over.length) { errs++; console.log('CHYBA:', E.CLUB_BY_ID[p].name, over.map((x) => `${x.name} ${x.ovr}`).join(', '), '>= A11', a11); }
}
console.log(`klubů s B-týmem: ${n}`);
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
