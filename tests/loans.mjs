// Hostování: žádost, nabídky do pošty, návrat na konci sezóny; lavička 11. Spuštění: bash tests/build-engine.sh && node tests/loans.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
ok(E.BENCH_SIZE === 11, 'lavička má 11 míst');
const g = E.createGame('cze-005', 'T');
g.balance = 1e9; g.budget.transfer = 1e9; g.budget.wage = 1e9;
ok(g.bench.length === 11, `lavička v nové hře: ${g.bench.length}`);
ok(E.transferWindow(g).open, 'okno otevřené');
const free = (x) => { x.players[x.clubId] = [...x.players[x.clubId]].sort((a, b) => b.ovr - a.ovr).slice(0, 25); x.lineup = x.lineup.map((id) => (x.players[x.clubId].some((p) => p.id === id) ? id : null)); x.bench = x.bench.filter((id) => x.players[x.clubId].some((p) => p.id === id)); };
free(g);
// žádost o hostování: náhradníci jiných klubů
const others = Object.keys(g.players).filter((id) => id !== g.clubId && id !== g.reserveId && g.clubs[id] && !E.RESERVE_PARENT[id]);
let got = 0; let asked = 0; let refused = 0;
for (const cid of others) {
  const sq = [...g.players[cid]].sort((a, b) => b.ovr - a.ovr).slice(18);
  for (const p of sq) {
    if (got >= 2) break;
    asked += 1;
    const r = E.requestLoan(g, p.id, 1);
    if (r.ok) got += 1; else refused += 1;
    ok(!(r.ok && r.error), 'odpověď');
  }
  if (got >= 2) break;
}
ok(got === 2, `přišli 2 hráči na hostování (žádostí ${asked})`);
const loaned = g.players[g.clubId].filter((p) => p.loan);
ok(loaned.length === 2 && loaned.every((p) => p.loan.from && p.loan.w >= p.wage), 'hráči mají značku hostování a nižší plat');
const again = E.requestLoan(g, loaned[0].id, 1); ok(again.error, 'o hráče, který už je u nás, nejde žádat');
// klubový základ nepůjčí skoro nikdy
const top = Object.keys(g.players).filter((id) => others.includes(id)).map((id) => [...g.players[id]].sort((a, b) => b.ovr - a.ovr)[0]);
let topOk = 0; top.slice(0, 10).forEach((p) => { if (E.requestLoan(g, p.id, 1).ok) topOk += 1; });
ok(topOk <= 2, `opory klubů se půjčují jen výjimečně (${topOk}/10)`);
// nabídky do pošty
const h = E.createGame('cze-005', 'T'); h.balance = 1e9; h.budget.transfer = 1e9; h.budget.wage = 1e9; free(h);
let offers = 0; let tries = 0;
while (offers < 3 && tries < 40) { tries += 1; const id = E.loanOfferTick(h); if (id) { offers += 1; const m = h.inbox.find((x) => x.id === id); ok(m && m.loanOffer && m.loanOffer.status === 'pending', 'nabídka v poště'); const r = E.respondLoanOffer(h, id, offers === 1); ok(offers === 1 ? !!r.ok : !!r.ok, `odpověď na nabídku ${offers}: ${r.ok || r.error}`); } }
ok(offers >= 2, `nabídky hostování: ${offers}`);
ok(h.players[h.clubId].filter((p) => p.loan).length === 1, 'přijatá nabídka = 1 hráč na hostování');
// nabídky chodí samy během okna
const k = E.createGame('cze-005', 'T'); free(k); k.budget.wage = 1e9;
for (let i = 0; i < 4; i++) E.advanceRound(k, null);
ok(k.inbox.some((m) => m.loanOffer), 'během léta přišla nabídka hostování');
// náš hráč na hostování jinde
const o = E.createGame('cze-005', 'T');
const sqO = [...o.players[o.clubId]].sort((a, b) => a.ovr - b.ovr);
const pl = sqO[Math.floor(sqO.length / 2)];
ok(E.toggleLoanListed(o, pl.id).ok && pl.loanListed, 'nabídnout k hostování');
let oid = null; for (let i = 0; i < 30 && !oid; i++) oid = E.loanOutOfferTick(o, true);
ok(!!oid, 'přišel zájem o hostování našeho hráče');
if (oid) {
  const wb0 = E.wageBill(o);
  const off = o.inbox.find((m) => m.id === oid).loanOutOffer;
  const r = E.respondLoanOutOffer(o, oid, true);
  ok(r.ok && !o.players[o.clubId].some((p) => p.id === pl.id) && o.players[off.cid].some((p) => p.id === pl.id), `hráč odešel na hostování (${r.ok || r.error})`);
  ok(E.wageBill(o) < wb0, 'mzdy klesly o podíl, který platí druhý klub');
  ok(o.lineup.every((id) => id !== pl.id) && o.bench.every((id) => id !== pl.id), 'hráč zmizel ze sestavy');
  E.startNewSeason(o);
  ok(o.players[o.clubId].some((p) => p.id === pl.id && !p.loan) && !(o.loanOut || []).length, 'po sezóně se vrátil');
}
// návrat na konci sezóny
E.startNewSeason(g);
ok(!g.players[g.clubId].some((p) => p.loan), 'po sezóně se hostování vrátila');
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
